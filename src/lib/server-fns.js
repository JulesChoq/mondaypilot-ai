import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isMondayConfigured, syncMondayBoards } from "@/lib/monday.server";
import { loadHolidayOverlap } from "@/lib/holidays.server";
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

    return { board, items, holidays: await loadHolidayOverlap(items, { upcoming: 4 }) };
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