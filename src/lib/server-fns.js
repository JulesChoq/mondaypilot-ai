import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isMondayConfigured, syncMondayBoards } from "@/lib/monday.server";
import { loadHolidayCalendar, loadHolidayOverlap } from "@/lib/holidays.server";
import { generateBrief, loadLatestBrief } from "@/lib/daily-brief.server";
import {
  WEBHOOK_EVENTS,
  loadMondayWebhookStatus,
  registerMondayWebhooks,
} from "@/lib/monday-webhooks.server";
import {
  MONDAY_REDIRECT_URI,
  clearMondayConnection,
  createOAuthState,
  isMondayOAuthConfigured,
  loadMondayConnection,
  mondayAuthorizeUrl,
} from "@/lib/monday-oauth.server";
import { statusTone, totalsByTone } from "@/lib/status";
import { loadLatestOAuthAttempt } from "@/lib/monday-oauth-session.server";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

// Writes to Board, MondayItem, SyncLog and DailyBrief are admin-only in the entity rules,
// so anything that performs them with the service role must be admin-only too.
function requireAdmin(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Admin access required"), { status: 403 });
  }
}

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

function boardHolidayConflicts(items = [], calendar) {
  if (!calendar?.ok) return [];

  return items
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
    .map((item) => {
      const due = String(item.due_date).slice(0, 10);
      return {
        id: item.id,
        name: item.name,
        status: item.status_label || "",
        due,
        holiday: calendar.byDate[due].name,
      };
    });
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [boardPage, syncPage, healthPage, calendar, brief, connection] = await Promise.all([
      base44.entities.Board.filter({}, { sort: "-item_count", limit: 40 }),
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 500 }),
      loadHolidayCalendar(),
      loadLatestBrief(base44),
      loadMondayConnection(base44.asServiceRole),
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
        conflicts: boardHolidayConflicts(items, calendar),
      };
    });

    const scored = boards.filter((board) => board.health.total > 0);
    const score = scored.length
      ? Math.round(scored.reduce((sum, board) => sum + board.health.score, 0) / scored.length)
      : 0;

    return {
      configured: isMondayConfigured() || Boolean(connection),
      boards,
      lastSync: pageItems(syncPage)[0] ?? null,
      brief,
      liveSync: {
        boards: boards.length,
        liveBoards: boards.filter(
          (board) => (board.webhook_events ?? []).length >= WEBHOOK_EVENTS.length,
        ).length,
      },
      kpis: { ...totalsByTone(boards), score, scoreLabel: healthLabel(score) },
    };
  });

export const generateDailyBrief = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    try {
      return await generateBrief(context.getBase44().asServiceRole);
    } catch {
      return null;
    }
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
    requireAdmin(context);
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

export const getMondayWebhookStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => loadMondayWebhookStatus(context.getBase44()));

export const enableMondayWebhooks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    requireAdmin(context);
    return registerMondayWebhooks(context.getBase44().asServiceRole);
  });

export const getMondayConnection = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const [connection, attempt] = await Promise.all([
      loadMondayConnection(service),
      context.user?.role === "admin" ? loadLatestOAuthAttempt(service, context.user.id) : null,
    ]);
    return {
      attempt,
      oauthConfigured: isMondayOAuthConfigured(),
      redirectUri: MONDAY_REDIRECT_URI,
      connected: Boolean(connection),
      accountName: connection?.account_name ?? "",
      connectedAt: connection?.connected_at ?? null,
      canManage: context.user?.role === "admin",
    };
  });

export const startMondayOAuth = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    if (!isMondayOAuthConfigured()) {
      throw Object.assign(
        new Error("Save MONDAY_CLIENT_ID and MONDAY_CLIENT_SECRET in Secrets first."),
        { status: 400 },
      );
    }
    return {
      url: mondayAuthorizeUrl(await createOAuthState(context.getBase44().asServiceRole, context.user.id)),
    };
  });

export const disconnectMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    await clearMondayConnection(context.getBase44().asServiceRole);
    return { connected: false };
  });

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    const records = pageItems(
      await context.getBase44().entities.AppSettings.list("-created_date", 1),
    );
    const settings = records[0] ?? null;

    return {
      github: {
        repo: settings?.github_repo ?? "",
        branch: settings?.github_branch || "main",
        approvals: settings?.github_approvals ?? 1,
      },
    };
  });

export const saveGithubSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      repo: z.string().trim().max(160).default(""),
      branch: z.string().trim().max(80).default("main"),
      approvals: z.coerce.number().int().min(0).max(10).default(1),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context);
    const base44 = context.getBase44();
    const records = pageItems(await base44.entities.AppSettings.list("-created_date", 1));
    const record = {
      github_repo: data.repo,
      github_branch: data.branch || "main",
      github_approvals: data.approvals,
    };
    if (records[0]) return base44.entities.AppSettings.update(records[0].id, record);
    return base44.entities.AppSettings.create(record);
  });

export const getIntegrationStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [syncPage, boardCount, connection] = await Promise.all([
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.Board.count({}),
      loadMondayConnection(base44.asServiceRole),
    ]);
    return {
      mondayConfigured: isMondayConfigured() || Boolean(connection),
      boardCount,
      lastSync: pageItems(syncPage)[0] ?? null,
    };
  });