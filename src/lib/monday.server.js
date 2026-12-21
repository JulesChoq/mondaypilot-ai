import { UNASSIGNED_DEPARTMENT } from "@/lib/departments";

const MONDAY_ENDPOINT = "https://api.monday.com/v2";
const MONDAY_API_VERSION = "2024-10";
const MAX_BOARDS = 25;
const MAX_ITEMS_PER_BOARD = 300;

// Workspace-registered monday.com connector, consented once for the whole app (shared account).
export const MONDAY_CONNECTOR_ID = "6b204530f7bf457e7d63a1bd";

const BOARDS_QUERY = `
query MondayPilotBoards {
  boards(limit: ${MAX_BOARDS}, state: active) {
    id
    name
    board_kind
    url
    workspace {
      name
    }
    items_page(limit: ${MAX_ITEMS_PER_BOARD}) {
      items {
        id
        name
        updated_at
        url
        group {
          title
        }
        column_values {
          id
          text
          type
        }
      }
    }
  }
}`;

const serviceClient = (base44) => base44.asServiceRole ?? base44;

// The connector token lives with the platform: nothing is read from app secrets.
async function mondayAccessToken(base44) {
  try {
    const connection = await serviceClient(base44).connectors.getWorkspaceConnection(
      MONDAY_CONNECTOR_ID,
    );
    const token = String(connection?.accessToken ?? "").trim();
    return token || null;
  } catch {
    return null;
  }
}

export async function isMondayConnected(base44) {
  return Boolean(await mondayAccessToken(base44));
}

export async function mondayGraphql(base44, query, variables) {
  const token = await mondayAccessToken(base44);
  if (!token) {
    throw Object.assign(
      new Error("Monday.com is not connected yet. Connect the Monday.com connector first."),
      { status: 400 },
    );
  }

  const response = await fetch(MONDAY_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "API-Version": MONDAY_API_VERSION,
    },
    body: JSON.stringify(variables ? { query, variables } : { query }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error_message || `Monday API responded with ${response.status}`);
  }
  if (payload?.errors?.length) {
    throw new Error(payload.errors[0]?.message || "Monday API returned an error");
  }
  return payload?.data;
}

// Reads the connected account behind the connector, for the integrations page.
export async function mondayStatus(base44) {
  if (!(await isMondayConnected(base44))) {
    return { connected: false, accountName: "", error: null };
  }
  try {
    const data = await mondayGraphql(base44, "query MondayPilotConnectionCheck { me { id name } }");
    if (!data?.me?.id) {
      return { connected: false, accountName: "", error: "Monday could not verify this connection." };
    }
    return { connected: true, accountName: data.me.name || "your Monday account", error: null };
  } catch (error) {
    return {
      connected: false,
      accountName: "",
      error: error?.message || "Could not verify the Monday.com connector.",
    };
  }
}

function detectColumns(items) {
  const buckets = { status: {}, people: {}, date: {} };
  for (const item of items) {
    for (const column of item.column_values ?? []) {
      const bucket =
        column.type === "status" || column.type === "color"
          ? "status"
          : column.type === "people"
            ? "people"
            : column.type === "date"
              ? "date"
              : null;
      if (bucket) buckets[bucket][column.id] = (buckets[bucket][column.id] ?? 0) + 1;
    }
  }
  const mostCommon = (bucket) =>
    Object.entries(bucket).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    status: mostCommon(buckets.status),
    people: mostCommon(buckets.people),
    date: mostCommon(buckets.date),
  };
}

function buildItemRow(board, item, columns, department) {
  const text = (columnId) =>
    columnId
      ? String(item.column_values?.find((column) => column.id === columnId)?.text ?? "").trim()
      : "";

  return {
    monday_item_id: String(item.id),
    board_id: String(board.id),
    board_name: board.name,
    name: item.name,
    group_title: item.group?.title ?? "",
    status_label: text(columns.status),
    owner_name: text(columns.people),
    due_date: text(columns.date),
    monday_updated_at: item.updated_at ?? "",
    item_url: item.url ?? "",
    department,
  };
}

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const ITEM_FIELDS = [
  "board_name",
  "name",
  "group_title",
  "status_label",
  "owner_name",
  "due_date",
  "monday_updated_at",
  "item_url",
  "department",
];

const sameText = (a, b) => String(a ?? "").trim() === String(b ?? "").trim();

// Only the mirrored fields count: a row whose values match what is stored is left alone.
function itemChanged(current, row) {
  return ITEM_FIELDS.some((field) => !sameText(current[field], row[field]));
}

function boardChanged(current, record) {
  return (
    !sameText(current.name, record.name) ||
    !sameText(current.workspace, record.workspace) ||
    !sameText(current.board_kind, record.board_kind) ||
    !sameText(current.monday_url, record.monday_url) ||
    Number(current.item_count ?? 0) !== Number(record.item_count ?? 0) ||
    JSON.stringify(current.status_breakdown ?? {}) !== JSON.stringify(record.status_breakdown ?? {})
  );
}

// Mirrors one board: the board record and its items are updated in place, and only the rows
// that actually changed are written. Items that disappeared from Monday are removed.
async function syncBoard(entities, board, existingBoard) {
  const rawItems = board.items_page?.items ?? [];
  const columns = detectColumns(rawItems);
  // Each department has its own Monday workspace, so the workspace name is the department.
  // Boards that sit outside a workspace keep whatever an admin assigned in Settings.
  const department =
    String(board.workspace?.name ?? "").trim() ||
    String(existingBoard?.department ?? "").trim() ||
    UNASSIGNED_DEPARTMENT;
  const rows = rawItems.map((item) => buildItemRow(board, item, columns, department));

  const statusBreakdown = {};
  for (const row of rows) {
    const key = row.status_label || "No status";
    statusBreakdown[key] = (statusBreakdown[key] ?? 0) + 1;
  }

  const record = {
    monday_board_id: String(board.id),
    name: board.name,
    workspace: board.workspace?.name ?? "",
    board_kind: board.board_kind ?? "",
    monday_url: board.url ?? "",
    item_count: rows.length,
    status_breakdown: statusBreakdown,
  };

  const counts = { items: rows.length, created: 0, updated: 0, deleted: 0, unchanged: 0 };

  if (!existingBoard) {
    await entities.Board.create({ ...record, department, synced_at: new Date().toISOString() });
  } else if (boardChanged(existingBoard, record)) {
    await entities.Board.update(existingBoard.id, {
      ...record,
      synced_at: new Date().toISOString(),
    });
  }

  const stored = pageItems(
    await entities.MondayItem.filter({ board_id: String(board.id) }, { limit: 500 }),
  );
  const storedById = new Map(stored.map((item) => [String(item.monday_item_id), item]));

  const toCreate = [];
  const toUpdate = [];
  for (const row of rows) {
    const match = storedById.get(row.monday_item_id);
    if (!match) toCreate.push(row);
    else if (itemChanged(match, row)) toUpdate.push({ id: match.id, ...row });
    else counts.unchanged += 1;
  }
  const seen = new Set(rows.map((row) => row.monday_item_id));
  const toDelete = stored
    .filter((item) => !seen.has(String(item.monday_item_id)))
    .map((item) => item.id);

  for (let index = 0; index < toCreate.length; index += 100) {
    await entities.MondayItem.bulkCreate(toCreate.slice(index, index + 100));
  }
  for (let index = 0; index < toUpdate.length; index += 100) {
    await entities.MondayItem.bulkUpdate(toUpdate.slice(index, index + 100));
  }
  if (toDelete.length) await entities.MondayItem.deleteMany({ id: { $in: toDelete } });

  counts.created = toCreate.length;
  counts.updated = toUpdate.length;
  counts.deleted = toDelete.length;
  return counts;
}

// Boards that left Monday (deleted or archived) are dropped from the app, with their items.
// Nothing is removed unless Monday confirms the board is gone.
async function removeMissingBoards(base44, entities, missing) {
  const removed = [];
  if (!missing.length) return removed;

  const ids = missing
    .map((board) => String(board.monday_board_id))
    .map((id) => (/^\d+$/.test(id) ? id : JSON.stringify(id)))
    .join(",");

  let alive;
  try {
    const data = await mondayGraphql(
      base44,
      `query MondayPilotBoardCheck { boards(ids: [${ids}]) { id state } }`,
    );
    alive = new Set(
      (data?.boards ?? [])
        .filter((board) => board.state === "active")
        .map((board) => String(board.id)),
    );
  } catch {
    return removed;
  }

  for (const board of missing) {
    if (alive.has(String(board.monday_board_id))) continue;
    await entities.MondayItem.deleteMany({ board_id: String(board.monday_board_id) });
    await entities.Board.delete(board.id);
    removed.push(board.name);
  }
  return removed;
}

export async function syncMondayBoards(base44) {
  const service = serviceClient(base44);
  const data = await mondayGraphql(service, BOARDS_QUERY);
  const boards = Array.isArray(data?.boards) ? data.boards : [];
  const entities = service.entities;

  const existingBoards = pageItems(await entities.Board.filter({}, { limit: 200 }));
  const existingById = new Map(
    existingBoards.map((board) => [String(board.monday_board_id), board]),
  );

  const totals = {
    boards: 0,
    items: 0,
    created: 0,
    updated: 0,
    deleted: 0,
    unchanged: 0,
    removed: [],
    failures: [],
  };

  const runBoard = async (board) => {
    const counts = await syncBoard(entities, board, existingById.get(String(board.id)));
    totals.boards += 1;
    totals.items += counts.items;
    totals.created += counts.created;
    totals.updated += counts.updated;
    totals.deleted += counts.deleted;
    totals.unchanged += counts.unchanged;
  };

  for (const board of boards) {
    try {
      await runBoard(board);
    } catch (error) {
      totals.failures.push({
        board: board.name,
        monday_board_id: String(board.id),
        message: error?.message ?? "Board sync failed",
      });
    }
  }

  // One immediate retry for the boards that failed, in case Monday rate-limited or blipped.
  const retry = totals.failures;
  totals.failures = [];
  for (const failure of retry) {
    const board = boards.find((item) => String(item.id) === failure.monday_board_id);
    try {
      await runBoard(board);
    } catch (error) {
      totals.failures.push({ ...failure, message: error?.message ?? "Board sync failed" });
    }
  }

  const seen = new Set(boards.map((board) => String(board.id)));
  const missing = existingBoards.filter((board) => !seen.has(String(board.monday_board_id)));
  totals.removed = await removeMissingBoards(service, entities, missing);

  return totals;
}

function resultMessage(result) {
  const failed = result.failures ?? [];
  const removed = result.removed ?? [];
  const parts = [`${result.boards} ${result.boards === 1 ? "board" : "boards"}`];
  parts.push(`${result.created} new · ${result.updated} updated · ${result.unchanged} unchanged`);
  if (removed.length) parts.push(`${removed.length} removed`);
  if (failed.length) parts.push(`${failed.length} failed`);
  return parts.join(" · ");
}

// Runs a sync and records it, so the dashboard, the analyst and the button all read one result.
export async function runMondaySync(base44) {
  const service = serviceClient(base44);
  try {
    const result = await syncMondayBoards(service);
    const failed = result.failures ?? [];
    const status = failed.length ? "error" : "success";
    const message = resultMessage(result);

    await service.entities.SyncLog.create({
      status,
      boards_synced: result.boards,
      items_synced: result.items,
      failed_boards: failed.map((failure) => failure.board),
      ...(failed.length
        ? {
            message: `Could not sync ${failed
              .map((failure) => `${failure.board} (${failure.message})`)
              .join(", ")}`,
          }
        : {}),
    });

    return { ...result, status, ok: !failed.length, message };
  } catch (error) {
    const message = error?.message ?? "Sync failed";
    await service.entities.SyncLog.create({
      status: "error",
      boards_synced: 0,
      items_synced: 0,
      failed_boards: [],
      message,
    });
    return {
      status: "error",
      ok: false,
      message,
      boards: 0,
      items: 0,
      created: 0,
      updated: 0,
      deleted: 0,
      unchanged: 0,
      removed: [],
      failures: [],
    };
  }
}