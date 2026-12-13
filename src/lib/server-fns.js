import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isMondayConfigured, syncMondayBoards } from "@/lib/monday.server";
import { totalsByTone } from "@/lib/status";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [boardPage, itemPage, syncPage] = await Promise.all([
      base44.entities.Board.filter({}, { sort: "-item_count", limit: 40 }),
      base44.entities.MondayItem.filter({}, { sort: "-monday_updated_at", limit: 8 }),
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
    ]);

    const boards = pageItems(boardPage);
    return {
      configured: isMondayConfigured(),
      boards,
      recentItems: pageItems(itemPage),
      lastSync: pageItems(syncPage)[0] ?? null,
      kpis: totalsByTone(boards),
    };
  });

export const getBoardDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ boardId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const boards = pageItems(
      await base44.entities.Board.filter({ monday_board_id: data.boardId }, { limit: 1 }),
    );
    const board = boards[0];
    if (!board) return null;

    const items = pageItems(
      await base44.entities.MondayItem.filter(
        { board_id: data.boardId },
        { sort: "group_title", limit: 300 },
      ),
    );

    return { board, items };
  });

export const syncMondayNow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    try {
      const result = await syncMondayBoards(base44.asServiceRole);
      await base44.asServiceRole.entities.SyncLog.create({
        status: "success",
        boards_synced: result.boards,
        items_synced: result.items,
      });
      return result;
    } catch (error) {
      await base44.asServiceRole.entities.SyncLog.create({
        status: "error",
        boards_synced: 0,
        items_synced: 0,
        message: error?.message ?? "Sync failed",
      });
      return { status: "error", message: error?.message ?? "Sync failed" };
    }
  });

export const HOLIDAY_COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "CA", name: "Canada" },
];

const dayKey = (value) => {
  const key = String(value ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : null;
};

async function fetchCountryHolidays(year, code) {
  const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`);
  if (!response.ok) throw new Error(`Holiday API responded with ${response.status}`);
  const rows = await response.json();
  return Array.isArray(rows) ? rows : [];
}

export const getHolidays = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const year = new Date().getUTCFullYear();
    const today = new Date().toISOString().slice(0, 10);

    const [itemPage, holidayLists] = await Promise.all([
      base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 400 }),
      Promise.all(
        HOLIDAY_COUNTRIES.flatMap((country) =>
          [year, year + 1].map(async (target) => {
            const list = await fetchCountryHolidays(target, country.code);
            return list.map((row) => ({ ...row, country: country.code }));
          }),
        ),
      ).catch(() => null),
    ]);

    if (!holidayLists) {
      return {
        ok: false,
        source: "date.nager.at",
        countries: HOLIDAY_COUNTRIES,
        today,
        holidays: [],
        flaggedCount: 0,
        projectCount: 0,
        message: "The holiday calendar could not be reached.",
      };
    }

    const dueByDate = new Map();
    for (const item of pageItems(itemPage)) {
      const key = dayKey(item.due_date);
      if (!key) continue;
      const entry = dueByDate.get(key) ?? { count: 0, items: [] };
      entry.count += 1;
      if (entry.items.length < 4) {
        entry.items.push({
          id: item.id,
          name: item.name,
          board: item.board_name || "",
          owner: item.owner_name || "",
          url: item.item_url || "",
        });
      }
      dueByDate.set(key, entry);
    }

    const byDate = new Map();
    for (const row of holidayLists.flat()) {
      if (!row?.date || row.date < today) continue;
      const entry = byDate.get(row.date) ?? {
        date: row.date,
        name: row.name,
        localNames: [],
        countries: [],
      };
      if (!entry.countries.includes(row.country)) entry.countries.push(row.country);
      if (row.localName && !entry.localNames.includes(row.localName)) {
        entry.localNames.push(row.localName);
      }
      byDate.set(row.date, entry);
    }

    const all = [...byDate.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((holiday) => {
        const due = dueByDate.get(holiday.date);
        return { ...holiday, dueCount: due?.count ?? 0, items: due?.items ?? [] };
      });

    const flagged = all.filter((holiday) => holiday.dueCount > 0);

    return {
      ok: true,
      source: "date.nager.at",
      countries: HOLIDAY_COUNTRIES,
      today,
      holidays: all.filter((holiday, index) => holiday.dueCount > 0 || index < 40),
      flaggedCount: flagged.length,
      projectCount: flagged.reduce((sum, holiday) => sum + holiday.dueCount, 0),
    };
  });

export const getIntegrationStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [syncPage, boardCount] = await Promise.all([
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.Board.count({}),
    ]);
    return {
      mondayConfigured: isMondayConfigured(),
      boardCount,
      lastSync: pageItems(syncPage)[0] ?? null,
    };
  });