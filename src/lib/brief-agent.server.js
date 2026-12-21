import { chat, maxIterations, toolDefinition } from "@tanstack/ai";
import { z } from "zod";
import { gatewayModel } from "@/lib/ai.server";
import { buildReschedulePlan, dayLabel } from "@/lib/reschedule.server";

const DAY_MS = 86400000;
const isoDay = (date) => date.toISOString().slice(0, 10);
const daysAway = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

// What the agent has to hand back. Kept loose on purpose: a shape the model can
// always satisfy, and the caller trims the list lengths afterwards.
export const BRIEF_SHAPE = z.object({
  headline: z.string(),
  summary: z.string(),
  actions: z.array(z.object({ title: z.string(), detail: z.string(), board: z.string() })),
});

const SYSTEM_PROMPT = [
  "You are the monday_analyst agent for MondayPilot, a Monday.com portfolio dashboard.",
  "Your subject is one thing only: the deadlines that fall on a public holiday.",
  "Every fact comes from your tools. Never invent an item, board, person, holiday or date.",
].join(" ");

// The agent reads the holiday conflicts through its tools, so the judgement about
// which deadlines are exposed is its own rather than a pre-written paragraph.
export async function writeHolidayBrief(base44, { department, boards, items, calendar }) {
  const plan = buildReschedulePlan(items, calendar, { horizonDays: 365, holidaysOnly: true });
  const conflicts = plan.conflicts ?? [];
  const today = plan.today ?? isoDay(new Date());

  const deadlines = conflicts.slice(0, 25).map((conflict) => ({
    item: conflict.name,
    board: conflict.board,
    owner: conflict.owner || "unassigned",
    status: conflict.status || "No status",
    due: conflict.due,
    due_label: conflict.due_label,
    days_away: daysAway(today, conflict.due),
    holiday: conflict.reason,
    holiday_countries: conflict.countries,
    next_working_day: conflict.recommended_label,
    shift_days: conflict.shift_days,
  }));

  const boardsAffected = [...new Set(conflicts.map((conflict) => conflict.board).filter(Boolean))];

  const holidayDeadlines = toolDefinition({
    name: "holidayDeadlines",
    description:
      "Every unfinished deadline whose due date falls on a public holiday, nearest first, with the holiday name, the countries observing it, how many days away it is and the next working day to move it to. Also returns totals. Call this first.",
    inputSchema: z.object({}),
  }).server(() => ({
    calendar_ok: plan.ok,
    today,
    horizon_days: plan.horizon_days,
    total: conflicts.length,
    boards_affected: boardsAffected,
    deadlines,
    truncated: conflicts.length > deadlines.length,
    message: plan.ok ? "" : plan.message,
  }));

  const upcomingHolidays = toolDefinition({
    name: "upcomingHolidays",
    description:
      "The next public holidays across the tracked countries, each with how many unfinished deadlines already fall on that day. Use it to judge the holiday window around the conflicts.",
    inputSchema: z.object({ count: z.number().int().min(1).max(20).optional() }),
  }).server(({ count = 6 } = {}) => {
    const duePerDay = new Map();
    for (const conflict of conflicts) {
      duePerDay.set(conflict.due, (duePerDay.get(conflict.due) ?? 0) + 1);
    }

    const holidays = Object.values(calendar?.byDate ?? {})
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, count)
      .map((holiday) => ({
        date: holiday.date,
        day: dayLabel(holiday.date),
        name: holiday.name,
        countries: holiday.countries ?? [],
        deadlines_on_day: duePerDay.get(holiday.date) ?? 0,
      }));

    return { today, holidays };
  });

  const scopeLabel =
    department === "all" ? "the whole company portfolio" : `the ${department} department only`;

  const prompt = [
    `Write today's brief. Today is ${today} (UTC). You are covering ${scopeLabel}: ${boards.length} boards and ${items.length} mirrored items.`,
    "",
    "Work in this order:",
    "1. Call holidayDeadlines. It lists every unfinished deadline that lands on a public holiday.",
    "2. If that list is empty, say so plainly; do not fall back to other risks.",
    "3. Call upcomingHolidays only if the wider holiday window helps you judge urgency.",
    "",
    "Then write:",
    "- headline: the single most urgent holiday conflict, at most 12 words, plain words, no date, no greeting, no emoji. With no conflicts, say plainly that no deadline lands on a holiday.",
    "- summary: 2 to 4 sentences, at most 90 words, plain prose, no markdown. Name the deadlines, their boards, their owners and the holiday each one lands on, and say why it matters: nobody is working, approvals slip, a deliverable is due on a closed day. Use real counts.",
    "- actions: 3 to 5 concrete next steps, most urgent first. Each needs a short imperative title, a detail quoting the real item, the holiday and the next working day it should move to, and the board name.",
    "- If the holiday calendar could not be reached, say the check could not run and stop there.",
    "- Write in English, and translate any non-English status labels.",
  ].join("\n");

  const result = await chat({
    adapter: gatewayModel(base44),
    threadId: `daily-brief-${department}-${today}`,
    systemPrompts: [SYSTEM_PROMPT],
    messages: [{ role: "user", content: prompt }],
    tools: [holidayDeadlines, upcomingHolidays],
    agentLoopStrategy: maxIterations(4),
    outputSchema: BRIEF_SHAPE,
  });

  return { brief: result, plan, total: conflicts.length };
}