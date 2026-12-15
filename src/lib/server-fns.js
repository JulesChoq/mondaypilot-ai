import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isMondayConnected, mondayStatus, syncMondayBoards } from "@/lib/monday.server";
import { loadHolidayCalendar, loadHolidayOverlap } from "@/lib/holidays.server";
import { generateBriefs, loadLatestBrief } from "@/lib/daily-brief.server";
import { ALL_DEPARTMENTS, UNASSIGNED_DEPARTMENT } from "@/lib/departments";
import {
  WEBHOOK_EVENTS,
  loadMondayWebhookStatus,
  registerMondayWebhooks,
} from "@/lib/monday-webhooks.server";
import { githubSecret } from "@/lib/github-webhooks.server";
import { githubJson } from "@/lib/github-api.server";
import { statusTone, totalsByTone } from "@/lib/status";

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
  .validator(z.object({ department: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    // Admins read the company-wide brief; everyone else reads the brief for their own department.
    const isAdmin = context.user?.role === "admin";
    const department = String(context.user?.department ?? "").trim();
    // An admin can preview the dashboard as one department, to see exactly what that team sees.
    const preview = isAdmin ? String(data?.department ?? "").trim().slice(0, 80) : "";
    const scope = preview ? { department: preview } : {};
    const [boardPage, syncPage, healthPage, calendar, brief, departmentList] = await Promise.all([
      base44.entities.Board.filter(scope, { sort: "-item_count", limit: 40 }),
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.MondayItem.filter(scope, { sort: "due_date", limit: 500 }),
      loadHolidayCalendar(),
      loadLatestBrief(base44, isAdmin ? preview || ALL_DEPARTMENTS : department),
      isAdmin ? base44.entities.Board.list({ distinct: "department" }) : Promise.resolve(null),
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
      viewer: { isAdmin, department, preview },
      departments: (departmentList?.items ?? [])
        .map((name) => String(name ?? "").trim())
        .filter((name) => name && name !== UNASSIGNED_DEPARTMENT)
        .sort(),
    };
  });

export const generateDailyBrief = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    try {
      return await generateBriefs(context.getBase44().asServiceRole);
    } catch {
      return null;
    }
  });

// The department list behind an admin's "preview as" control.
export const getPreviewDepartments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user?.role !== "admin") return [];
    const list = await context.getBase44().entities.Board.list({ distinct: "department" });
    return (list?.items ?? [])
      .map((name) => String(name ?? "").trim())
      .filter((name) => name && name !== UNASSIGNED_DEPARTMENT)
      .sort();
  });

export const getBoardDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      boardId: z.string().min(1).max(64),
      department: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    // An admin previewing a department sees that department's boards only, here too.
    const preview = context.user?.role === "admin" ? String(data.department ?? "").trim() : "";
    const boards = pageItems(
      await base44.entities.Board.filter({ monday_board_id: data.boardId }, { limit: 1 }),
    );
    const board = boards[0];
    if (!board) return null;
    if (preview && String(board.department ?? "").trim() !== preview) return null;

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

// Turning live sync on is the only manual step: it subscribes Monday to this app and
// mirrors the boards once, so the dashboard fills without a refresh button.
export const enableMondayWebhooks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    const base44 = context.getBase44().asServiceRole;
    const result = await registerMondayWebhooks(base44);
    const synced = await syncMondayBoards(base44);
    await base44.entities.SyncLog.create({
      status: "success",
      boards_synced: synced.boards,
      items_synced: synced.items,
    });
    return result;
  });

export const getMondayConnection = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const status = await mondayStatus(context.getBase44());
    return { ...status, canManage: context.user?.role === "admin" };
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
    const [syncPage, boardCount] = await Promise.all([
      base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
      base44.entities.Board.count({}),
    ]);
    return {
      mondayConfigured: await isMondayConnected(base44),
      boardCount,
      lastSync: pageItems(syncPage)[0] ?? null,
    };
  });

// Department access: each person only sees their department's boards, items and briefs.
// The user field is locked in the entity rules, so only an admin can set it, from here.
export const getDepartmentSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    const service = context.getBase44().asServiceRole;
    const [boardPage, users] = await Promise.all([
      service.entities.Board.filter({}, { sort: "name", limit: 200 }),
      service.entities.User.list(),
    ]);

    const boards = pageItems(boardPage).map((board) => ({
      id: board.id,
      mondayBoardId: board.monday_board_id,
      name: board.name,
      department: String(board.department ?? "").trim() || UNASSIGNED_DEPARTMENT,
    }));

    const people = users.map((person) => ({
      id: person.id,
      name: person.full_name || person.email,
      email: person.email,
      role: person.role,
      department: String(person.department ?? "").trim(),
    }));

    const departments = [
      ...new Set(
        [...boards.map((board) => board.department), ...people.map((person) => person.department)].filter(
          (name) => name && name !== UNASSIGNED_DEPARTMENT,
        ),
      ),
    ].sort();

    return { boards, users: people, departments };
  });

export const assignBoardDepartment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      boardId: z.string().min(1).max(64),
      department: z.string().trim().max(80),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context);
    const service = context.getBase44().asServiceRole;
    const department = data.department || UNASSIGNED_DEPARTMENT;

    const board = await service.entities.Board.get(data.boardId);
    if (!board) throw Object.assign(new Error("Board not found"), { status: 404 });

    await service.entities.Board.update(board.id, { department });
    // Items carry the board's department so their reads are scoped the same way.
    await service.entities.MondayItem.updateMany(
      { board_id: board.monday_board_id },
      { $set: { department } },
    );

    return { department };
  });

export const assignUserDepartment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      userId: z.string().min(1).max(64),
      department: z.string().trim().max(80),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context);
    const service = context.getBase44().asServiceRole;
    const typed = data.department.trim();

    // Departments are Monday workspace names: snap a differently-cased entry to the real one,
    // since access rules match the value exactly.
    const boards = pageItems(await service.entities.Board.filter({}, { limit: 200 }));
    const known = boards.map((board) => String(board.department ?? "").trim()).filter(Boolean);
    const department = known.find((name) => name.toLowerCase() === typed.toLowerCase()) ?? typed;

    await service.entities.User.update(data.userId, { department });
    return { department };
  });

// The GitHub pipeline: the repo the app backs up to, and the pull-request events its webhook recorded.
export const getGithubPipeline = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const isAdmin = context.user?.role === "admin";
    // Webhook activity is a governance log: admins read it, everyone else never asks for it.
    const [eventsPage, settingsPage] = await Promise.all([
      isAdmin
        ? base44.entities.GithubEvent.filter({}, { sort: "-received_at", limit: 8 })
        : Promise.resolve(null),
      isAdmin ? base44.entities.AppSettings.list("-created_date", 1) : Promise.resolve(null),
    ]);
    const settings = pageItems(settingsPage ?? [])[0] ?? null;

    return {
      events: pageItems(eventsPage ?? []),
      canViewEvents: isAdmin,
      repo: settings?.github_repo ?? "",
      branch: settings?.github_branch || "main",
      approvals: settings?.github_approvals ?? 1,
      webhookReady: Boolean(githubSecret()),
    };
  });

// The delivery log behind the admin-only GitHub activity section in Settings.
export const getGithubActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    const page = await context
      .getBase44()
      .entities.GithubEvent.filter({}, { sort: "-received_at", limit: 25 });
    return { events: pageItems(page), webhookReady: Boolean(githubSecret()) };
  });

// Pull requests: admins read what is waiting on the repository and approve it on GitHub itself.
export const getPullRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context);
    const records = pageItems(
      await context.getBase44().entities.AppSettings.list("-created_date", 1),
    );
    const settings = records[0] ?? null;
    const repo = String(settings?.github_repo ?? "").trim();
    if (!repo) return { configured: false, pulls: [] };

    const branch = settings?.github_branch || "main";
    const required = settings?.github_approvals ?? 1;

    const [me, openPulls] = await Promise.all([
      githubJson(context, "/user"),
      githubJson(context, `/repos/${repo}/pulls?state=open&per_page=10&sort=updated&direction=desc`),
    ]);

    const pulls = await Promise.all(
      (Array.isArray(openPulls) ? openPulls : []).map(async (pull) => {
        const reviews = await githubJson(
          context,
          `/repos/${repo}/pulls/${pull.number}/reviews?per_page=100`,
        );
        const list = Array.isArray(reviews) ? reviews : [];
        const approvals = list.filter((review) => review.state === "APPROVED");

        return {
          number: pull.number,
          title: pull.title,
          author: pull.user?.login ?? "",
          url: pull.html_url,
          head: pull.head?.ref ?? "",
          base: pull.base?.ref ?? "",
          draft: Boolean(pull.draft),
          approvals: approvals.length,
          approvedBy: approvals.map((review) => review.user?.login).filter(Boolean),
          changesRequested: list.some((review) => review.state === "CHANGES_REQUESTED"),
          isMine: pull.user?.login === me?.login,
        };
      }),
    );

    return { configured: true, repo, branch, required, viewer: me?.login ?? "", pulls };
  });

export const approvePullRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      number: z.coerce.number().int().positive(),
      comment: z.string().max(1000).default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context);
    const records = pageItems(
      await context.getBase44().entities.AppSettings.list("-created_date", 1),
    );
    const repo = String(records[0]?.github_repo ?? "").trim();
    if (!repo) {
      throw Object.assign(new Error("Set the repository in Settings first"), { status: 400 });
    }

    const review = { event: "APPROVE" };
    if (data.comment.trim()) review.body = data.comment.trim();

    const created = await githubJson(context, `/repos/${repo}/pulls/${data.number}/reviews`, {
      method: "POST",
      body: JSON.stringify(review),
    });

    return { state: created?.state ?? "APPROVED" };
  });