import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isMondayConfigured, syncMondayBoards } from "@/lib/monday.server";
import { loadHolidayCalendar, loadHolidayOverlap } from "@/lib/holidays.server";
import { statusTone, totalsByTone } from "@/lib/status";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "").slice(0, 10));

const healthLabel = (score) => (score >= 85 ? "Healthy" : score >= 65 ? "Watch" : "At risk");

function boardHealth(items = []) {
  const today = new Date().toISOString().slice(0, 10);
  const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const counts = { done: 0, working: 0, review: 0, stuck: 0, idle: 0 };
  let overdue = 0;
  let dueSoon = 0;
  let unassigned = 0;

  for (const item of items) {
    const tone = statusTone(item.status_label || "");
    counts[tone] += 1;

    const due = String(item.due_date ?? "").slice(0, 10);
    if (tone !== "done" && isDay(due)) {
      if (due < today) overdue += 1;
      else if (due <= weekAhead) dueSoon += 1;
    }

    if (!String(item.owner_name ?? "").trim()) unassigned += 1;
  }

  const total = items.length;
  if (total === 0) {
    return { total: 0, score: 0, label: "No items", completion: 0, ...counts, overdue, dueSoon, unassigned };
  }

  const risk = (counts.stuck + overdue * 1.25 + dueSoon * 0.5 + unassigned * 0.4) / total;
  const score = Math.round(Math.max(0, Math.min(100, 100 - risk * 100)));

  return {
    total,
    score,
    label: healthLabel(score),
    completion: Math.round((counts.done / total) * 100),
    ...counts,
    overdue,
    dueSoon,
    unassigned,
  };
}

function boardHolidayClashes(items = [], calendar) {
  if (!calendar?.ok) return [];

  const clashes = new Map();
  for (const item of items) {
    const due = String(item.due_date ?? "").slice(0, 10);
    if (!isDay(due) || due < calendar.today) continue;
    if (statusTone(item.status_label || "") === "done") continue;

    const holiday = calendar.byDate[due];
    if (!holiday) continue;

    const entry = clashes.get(due) ?? {
      date: due,
      name: holiday.name,
      countries: holiday.countries,
      count: 0,
    };
    entry.count += 1;
    clashes.set(due, entry);
  }

  return [...clashes.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [boardPage, itemPage, syncPage, healthPage, calendar] = await Promise.all([
      base44.entities.Board.filter({}, { sort: "-item_count", limit: 40 }),
      base44.entities.MondayItem.filter({}, { sort: "-monday_updated_at", limit: 8 }),
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 500 }),
      loadHolidayCalendar(),
    ]);

    const itemsByBoard = new Map();
    for (const item of pageItems(healthPage)) {
      const list = itemsByBoard.get(item.board_id) ?? [];
      list.push(item);
      itemsByBoard.set(item.board_id, list);
    }

    const boards = pageItems(boardPage).map((board) => {
      const items = itemsByBoard.get(board.monday_board_id) ?? [];
      return {
        ...board,
        health: boardHealth(items),
        holidays: boardHolidayClashes(items, calendar),
      };
    });

    const holidayItems = pageItems(healthPage)
      .filter((item) => {
        const due = String(item.due_date ?? "").slice(0, 10);
        return (
          isDay(due) &&
          due >= calendar.today &&
          statusTone(item.status_label || "") !== "done" &&
          Boolean(calendar.byDate?.[due])
        );
      })
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))
      .slice(0, 12)
      .map((item) => {
        const due = String(item.due_date).slice(0, 10);
        return {
          id: item.id,
          name: item.name,
          board_name: item.board_name || "",
          status: item.status_label || "",
          owner: item.owner_name || "",
          due,
          holiday_name: calendar.byDate[due].name,
          holiday_countries: calendar.byDate[due].countries,
        };
      });

    const scored = boards.filter((board) => board.health.total > 0);
    const score = scored.length
      ? Math.round(scored.reduce((sum, board) => sum + board.health.score, 0) / scored.length)
      : 0;

    return {
      configured: isMondayConfigured(),
      boards,
      holidayItems,
      recentItems: pageItems(itemPage),
      lastSync: pageItems(syncPage)[0] ?? null,
      kpis: { ...totalsByTone(boards), score, scoreLabel: healthLabel(score) },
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

    return {
      board,
      items,
      health: boardHealth(items),
      holidays: await loadHolidayOverlap(items, { upcoming: 4 }),
    };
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

export const getCalendarData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [itemPage, calendar] = await Promise.all([
      base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 500 }),
      loadHolidayCalendar({ includePast: true }),
    ]);

    const items = pageItems(itemPage)
      .map((item) => ({
        id: item.id,
        name: item.name,
        board: item.board_name || "",
        status: item.status_label || "",
        owner: item.owner_name || "",
        due: String(item.due_date ?? "").slice(0, 10),
      }))
      .filter((item) => isDay(item.due));

    return {
      today: new Date().toISOString().slice(0, 10),
      items,
      holidays: calendar.byDate ?? {},
      holidayOk: Boolean(calendar.ok),
    };
  });

export const getHolidays = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const items = pageItems(
      await base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 400 }),
    );
    return loadHolidayOverlap(items);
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