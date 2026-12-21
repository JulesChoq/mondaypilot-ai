import { englishStatus, statusTone } from "@/lib/status";

const DAY_MS = 86400000;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const COUNTRY_NAMES = {
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  CA: "Canada",
};

const toUtc = (key) => new Date(`${key}T00:00:00Z`);
const isoDay = (date) => date.toISOString().slice(0, 10);

export const dayLabel = (key) =>
  toUtc(key).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const isWeekend = (key) => {
  const day = toUtc(key).getUTCDay();
  return day === 0 || day === 6;
};

// First day on or after `start` that is neither a weekend nor a public holiday.
export function nextWorkingDay(start, byDate = {}, maxDays = 30) {
  for (let offset = 0; offset < maxDays; offset += 1) {
    const key = isoDay(new Date(toUtc(start).getTime() + offset * DAY_MS));
    if (!isWeekend(key) && !byDate[key]) return { date: key, shift: offset };
  }
  return null;
}

// Every unfinished item due within the horizon whose date is a weekend or a public
// holiday, with the next feasible working day suggested for it.
export function buildReschedulePlan(items = [], calendar, { horizonDays = 14, holidaysOnly = false } = {}) {
  if (!calendar?.ok) {
    return {
      ok: false,
      today: calendar?.today ?? null,
      horizon_days: horizonDays,
      conflicts: [],
      message: "The holiday calendar could not be reached.",
    };
  }

  const byDate = calendar.byDate ?? {};
  const lastKey = isoDay(new Date(toUtc(calendar.today).getTime() + horizonDays * DAY_MS));
  const conflicts = [];

  for (const item of items) {
    const due = String(item.due_date ?? "").slice(0, 10);
    if (!DAY_KEY.test(due) || due < calendar.today || due > lastKey) continue;
    if (statusTone(item.status_label || "") === "done") continue;

    const holiday = byDate[due];
    if (!holiday && (holidaysOnly || !isWeekend(due))) continue;

    const target = nextWorkingDay(due, byDate);
    if (!target || target.shift === 0) continue;

    conflicts.push({
      id: item.id,
      name: item.name,
      board: item.board_name || "",
      owner: String(item.owner_name ?? "").trim(),
      status: englishStatus(item.status_label || ""),
      due,
      due_label: dayLabel(due),
      reason: holiday ? holiday.name : "Weekend",
      countries: holiday?.countries ?? [],
      recommended: target.date,
      recommended_label: dayLabel(target.date),
      shift_days: target.shift,
    });
  }

  conflicts.sort((a, b) => a.due.localeCompare(b.due) || String(a.name).localeCompare(String(b.name)));

  return { ok: true, today: calendar.today, horizon_days: horizonDays, conflicts };
}

const shiftLabel = (days) => (days === 1 ? "+1 day" : `+${days} days`);

const itemLine = (entry) =>
  [
    entry.name,
    entry.board ? `(${entry.board})` : "",
    `${entry.due_label} to ${entry.recommended_label}`,
    shiftLabel(entry.shift_days),
  ]
    .filter(Boolean)
    .join(" · ");

const countryList = (codes = []) => codes.map((code) => COUNTRY_NAMES[code] ?? code).join(", ");

// Flattens the plan into the flat variables the email template reads.
export function rescheduleEmailPayload(plan, recipient = "") {
  const conflicts = plan?.conflicts ?? [];
  const count = conflicts.length;
  const [top, ...rest] = conflicts;
  const horizon = plan?.horizon_days ?? 14;

  const shown = rest.slice(0, 5).map(itemLine);
  if (rest.length > 5) shown.push(`+${rest.length - 5} more`);

  return {
    recipient,
    count,
    count_label: `${count} ${count === 1 ? "item" : "items"}`,
    headline:
      count === 1 ? "One due date needs a new day" : `${count} due dates need a new day`,
    summary: `These dates land on a weekend or a public holiday in the next ${Math.round(
      horizon / 7,
    )} weeks. The next working day is proposed for each, skipping weekends and public holidays across the United States, United Kingdom, Germany, France and Canada.`,
    top_item: top?.name ?? "",
    top_meta: [top?.board, top?.owner || "No owner"].filter(Boolean).join(" · "),
    top_from: top?.due_label ?? "",
    top_to: top?.recommended_label ?? "",
    top_reason: top ? (top.countries.length ? `${top.reason} in ${countryList(top.countries)}` : top.reason) : "",
    top_shift: top ? shiftLabel(top.shift_days) : "",
    others_label: rest.length ? "Also moving" : "Nothing else to move",
    others_list: shown.length
      ? shown.join(" · ")
      : `This is the only conflict in the next ${Math.round(horizon / 7)} weeks.`,
  };
}