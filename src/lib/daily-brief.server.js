import { statusTone } from "@/lib/status";
import { ALL_DEPARTMENTS, UNASSIGNED_DEPARTMENT } from "@/lib/departments";
import { loadHolidayCalendar } from "@/lib/holidays.server";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const day = (value) => String(value ?? "").slice(0, 10);

// A brief is reused for this long before it is rewritten.
const MAX_AGE_MS = 8 * 60 * 60 * 1000;

export function isBriefFresh(brief) {
  if (!brief?.generated_at) return false;
  const time = new Date(brief.generated_at).getTime();
  if (Number.isNaN(time)) return false;
  return Date.now() - time < MAX_AGE_MS;
}

export async function loadLatestBrief(base44, department = ALL_DEPARTMENTS) {
  const page = await base44.entities.DailyBrief.filter({ department }, { sort: "-generated_at", limit: 1 });
  return pageItems(page)[0] ?? null;
}

function buildSnapshot(boards, items, calendar) {
  const today = new Date().toISOString().slice(0, 10);
  const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const itemsByBoard = new Map();
  for (const item of items) {
    const list = itemsByBoard.get(item.board_id) ?? [];
    list.push(item);
    itemsByBoard.set(item.board_id, list);
  }

  const stuck = [];
  const overdue = [];
  const dueSoon = [];
  const holidayConflicts = [];

  for (const item of items) {
    const tone = statusTone(item.status_label || "");
    const due = day(item.due_date);
    const row = { board: item.board_name, name: item.name, status: item.status_label || "", due };

    if (tone === "stuck") stuck.push(row);
    if (tone !== "done" && isDay(due)) {
      if (due < today) overdue.push(row);
      else if (due <= weekAhead) dueSoon.push(row);
      if (due >= today && calendar?.ok && calendar.byDate?.[due]) {
        holidayConflicts.push({ ...row, holiday: calendar.byDate[due].name });
      }
    }
  }

  const boardSummary = boards.map((board) => {
    const boardItems = itemsByBoard.get(board.monday_board_id) ?? [];
    const tones = { done: 0, working: 0, review: 0, stuck: 0, idle: 0 };
    let boardOverdue = 0;
    for (const item of boardItems) {
      tones[statusTone(item.status_label || "")] += 1;
      const due = day(item.due_date);
      if (statusTone(item.status_label || "") !== "done" && isDay(due) && due < today) boardOverdue += 1;
    }
    return {
      board: board.name,
      items: boardItems.length,
      done: tones.done,
      in_progress: tones.working,
      stuck: tones.stuck,
      overdue: boardOverdue,
      completion_pct: boardItems.length ? Math.round((tones.done / boardItems.length) * 100) : 0,
    };
  });

  return {
    today,
    totals: { boards: boards.length, items: items.length, stuck: stuck.length, overdue: overdue.length, due_this_week: dueSoon.length },
    boards: boardSummary,
    stuck: stuck.slice(0, 10),
    overdue: overdue.slice(0, 10),
    due_this_week: dueSoon.slice(0, 10),
    holiday_conflicts: holidayConflicts.slice(0, 8),
  };
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string", description: "The most important finding, at most 10 words, no date, no greeting, no emoji." },
    summary: { type: "string", description: "2 to 4 plain sentences, at most 90 words." },
    actions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          board: { type: "string" },
        },
        required: ["title", "detail", "board"],
      },
    },
  },
  required: ["headline", "summary", "actions"],
};

export async function generateBrief(base44, department = ALL_DEPARTMENTS) {
  const scope = department === ALL_DEPARTMENTS ? {} : { department };
  const [boardPage, itemPage, calendar] = await Promise.all([
    base44.entities.Board.filter(scope, { sort: "-item_count", limit: 40 }),
    base44.entities.MondayItem.filter(scope, { sort: "due_date", limit: 500 }),
    loadHolidayCalendar(),
  ]);

  const boards = pageItems(boardPage);
  const items = pageItems(itemPage);
  if (boards.length === 0) return null;

  const snapshot = buildSnapshot(boards, items, calendar);

  const prompt = [
    "You are the operations analyst for MondayPilot, a Monday.com portfolio dashboard.",
    department === ALL_DEPARTMENTS
      ? `Write this morning's portfolio brief for the leadership team. Today is ${snapshot.today} (UTC).`
      : `Write this morning's brief for the ${department} team, covering only their boards. Today is ${snapshot.today} (UTC).`,
    "",
    "Rules:",
    "- Ground every claim in the DATA below. Never invent boards, people, dates or numbers.",
    "- headline: lead with the single most important finding in plain words, at most 10 words. Never a date, never the words 'portfolio report', no greeting, no emoji.",
    "- summary: 2 to 4 sentences, at most 90 words, plain prose, no markdown. Focus on what needs attention: stuck and overdue work, holiday conflicts on deadlines, and which boards are slipping. Use real counts and board names.",
    "- actions: 3 to 5 concrete next steps, most urgent first. Each has a short imperative title, a detail quoting the supporting fact, and the board name it belongs to.",
    "- Write in English. Translate any non-English status labels.",
    "",
    `DATA:\n${JSON.stringify(snapshot)}`,
  ].join("\n");

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: RESPONSE_SCHEMA,
  });

  const actions = Array.isArray(result?.actions)
    ? result.actions.slice(0, 5).map((action) => ({
        title: String(action?.title ?? "").slice(0, 160),
        detail: String(action?.detail ?? "").slice(0, 200),
        board: String(action?.board ?? "").slice(0, 120),
      }))
    : [];

  return await base44.entities.DailyBrief.create({
    headline: String(result?.headline ?? "Portfolio brief").slice(0, 160),
    summary: String(result?.summary ?? "").slice(0, 900),
    actions,
    generated_at: new Date().toISOString(),
    boards_covered: snapshot.totals.boards,
    items_covered: snapshot.totals.items,
    department,
  });
}

// One company-wide brief for admins, plus one per department so each team reads its own work.
const MAX_DEPARTMENT_BRIEFS = 10;

export async function generateBriefs(base44) {
  const boards = pageItems(await base44.entities.Board.filter({}, { limit: 200 }));
  const departments = [
    ...new Set(
      boards
        .map((board) => String(board.department ?? "").trim())
        .filter((name) => name && name !== UNASSIGNED_DEPARTMENT),
    ),
  ].slice(0, MAX_DEPARTMENT_BRIEFS);

  const company = await generateBrief(base44, ALL_DEPARTMENTS);
  if (!company) return null;

  for (const department of departments) {
    await generateBrief(base44, department);
  }
  return company;
}