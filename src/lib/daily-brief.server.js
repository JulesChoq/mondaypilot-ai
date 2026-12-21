import { ALL_DEPARTMENTS, UNASSIGNED_DEPARTMENT } from "@/lib/departments";
import { loadHolidayCalendar } from "@/lib/holidays.server";
import { writeHolidayBrief } from "@/lib/brief-agent.server";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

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

  // The analyst agent works out which deadlines sit on a public holiday, then writes the brief.
  const { brief } = await writeHolidayBrief(base44, { department, boards, items, calendar });

  const actions = Array.isArray(brief?.actions)
    ? brief.actions.slice(0, 5).map((action) => ({
        title: String(action?.title ?? "").slice(0, 160),
        detail: String(action?.detail ?? "").slice(0, 200),
        board: String(action?.board ?? "").slice(0, 120),
      }))
    : [];

  return await base44.entities.DailyBrief.create({
    headline: String(brief?.headline ?? "Holiday deadline check").slice(0, 160),
    summary: String(brief?.summary ?? "").slice(0, 900),
    actions,
    generated_at: new Date().toISOString(),
    boards_covered: boards.length,
    items_covered: items.length,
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