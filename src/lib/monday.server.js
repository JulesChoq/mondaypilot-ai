import { secrets } from "base44:runtime";
import { resolveMondayToken } from "@/lib/monday-oauth.server";

const MONDAY_ENDPOINT = "https://api.monday.com/v2";
const MONDAY_API_VERSION = "2024-10";
const MAX_BOARDS = 25;
const MAX_ITEMS_PER_BOARD = 300;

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

export function isMondayConfigured() {
  return Boolean(secrets.get("MONDAY_API_TOKEN"));
}

export async function mondayGraphql(query, variables, accessToken) {
  const token =
    accessToken ||
    String(secrets.get("MONDAY_API_TOKEN") ?? "")
      .replace(/^Bearer\s+/i, "")
      .trim();
  if (!token) {
    throw Object.assign(new Error("Monday API token is not configured yet."), { status: 400 });
  }

  const response = await fetch(MONDAY_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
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

function buildItemRow(board, item, columns) {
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
  };
}

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export async function syncMondayBoards(base44) {
  const token = await resolveMondayToken(base44);
  const data = await mondayGraphql(BOARDS_QUERY, null, token);
  const boards = Array.isArray(data?.boards) ? data.boards : [];

  const existing = new Map(
    pageItems(await base44.entities.Board.filter({}, { limit: 200 })).map((board) => [
      String(board.monday_board_id),
      board,
    ]),
  );

  const syncedAt = new Date().toISOString();
  let itemTotal = 0;

  for (const board of boards) {
    const rawItems = board.items_page?.items ?? [];
    const columns = detectColumns(rawItems);
    const rows = rawItems.map((item) => buildItemRow(board, item, columns));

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

    const match = existing.get(String(board.id));
    if (match) await base44.entities.Board.update(match.id, record);
    else await base44.entities.Board.create(record);

    await base44.entities.MondayItem.deleteMany({ board_id: String(board.id) });
    for (let index = 0; index < rows.length; index += 100) {
      await base44.entities.MondayItem.bulkCreate(rows.slice(index, index + 100));
    }

    itemTotal += rows.length;
  }

  return { status: "success", boards: boards.length, items: itemTotal, syncedAt };
}