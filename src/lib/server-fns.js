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

export const getFxRates = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async () => {
    const symbols = ["EUR", "GBP", "JPY"];
    try {
      const response = await fetch(
        `https://api.frankfurter.app/latest?from=USD&to=${symbols.join(",")}`,
      );
      if (!response.ok) throw new Error(`Rates API responded with ${response.status}`);
      const payload = await response.json();
      return {
        ok: true,
        source: "frankfurter.app",
        base: payload.base ?? "USD",
        date: payload.date ?? "",
        rates: symbols
          .filter((code) => payload.rates?.[code])
          .map((code) => ({ code, rate: Number(payload.rates[code]).toFixed(4) })),
      };
    } catch (error) {
      return {
        ok: false,
        source: "frankfurter.app",
        base: "USD",
        date: "",
        rates: [],
        message: error?.message ?? "Rates unavailable",
      };
    }
  });

export const getIntegrationStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [syncPage, boardPage] = await Promise.all([
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.Board.filter({}, { limit: 1 }),
    ]);
    return {
      mondayConfigured: isMondayConfigured(),
      boardCount: pageItems(boardPage).length,
      lastSync: pageItems(syncPage)[0] ?? null,
    };
  });