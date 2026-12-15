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

export async function syncMondayBoards(base44) {
  const data = await mondayGraphql(base44, BOARDS_QUERY);
  const boards = Array.isArray(data?.boards) ? data.boards : [];
  const entities = serviceClient(base44).entities;

  const existing = new Map(
    pageItems(await entities.Board.filter({}, { limit: 200 })).map((board) => [
      String(board.monday_board_id),
      board,
    ]),
  );

  const syncedAt = new Date().toISOString();
  let itemTotal = 0;

  for (const board of boards) {
    const rawItems = board.items_page?.items ?? [];
    const columns = detectColumns(rawItems);
    const match = existing.get(String(board.id));
    // Each department has its own Monday workspace, so the workspace name is the department.
    // Boards that sit outside a workspace keep whatever an admin assigned in Settings.
    const department =
      String(board.workspace?.name ?? "").trim() ||
      String(match?.department ?? "").trim() ||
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
      synced_at: syncedAt,
    };

    if (match) await entities.Board.update(match.id, record);
    else await entities.Board.create({ ...record, department });

    await entities.MondayItem.deleteMany({ board_id: String(board.id) });
    for (let index = 0; index < rows.length; index += 100) {
      await entities.MondayItem.bulkCreate(rows.slice(index, index + 100));
    }

    itemTotal += rows.length;
  }

  return { status: "success", boards: boards.length, items: itemTotal, syncedAt };
}