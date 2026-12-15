import { secrets } from "base44:runtime";
import { mondayGraphql, syncMondayBoards } from "@/lib/monday.server";

// Incoming webhooks must reach the published app, not the dev preview.
const WEBHOOK_BASE = "https://pilot-monday-flow.base44.app";
const WEBHOOK_PATH = "/api/public-routes/monday-sync";
// Monday does not sign its payloads, so the URL carries a shared key. It is read from the
// secret store, never from the source, so the endpoint cannot be driven by guesswork.
const webhookKey = () => String(secrets.get("MONDAY_WEBHOOK_SECRET") ?? "").trim();
// Monday signs board-webhook requests with the monday app's Signing Secret (HS256 JWT in Authorization).
const signingSecret = () => String(secrets.get("MONDAY_SIGNING_SECRET") ?? "").trim();

export const WEBHOOK_EVENTS = [
  "create_item",
  "change_column_value",
  "change_name",
  "item_deleted",
  "item_archived",
];

const SYNC_THROTTLE_MS = 60 * 1000;

const CREATE_WEBHOOK = `mutation MondayPilotWebhook($boardId: ID!, $url: String!, $event: WebhookEventType!) {
  create_webhook(board_id: $boardId, url: $url, event: $event) {
    id
    board_id
  }
}`;

const BOARD_IDS_QUERY = `query MondayPilotBoardIds {
  boards(limit: 25, state: active) {
    id
  }
}`;

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export function isWebhookKey(value) {
  const key = webhookKey();
  return key.length > 0 && String(value ?? "") === key;
}

const b64urlBytes = (value) => {
  const padded = String(value).replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

// Verifies the signature Monday puts in the Authorization header, never the payload.
export async function verifyMondayJwt(authHeader) {
  const secret = signingSecret();
  if (!secret) return null;

  const [header, payload, signature] = String(authHeader ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim()
    .split(".");
  if (!header || !payload || !signature) return null;

  try {
    const { alg } = JSON.parse(new TextDecoder().decode(b64urlBytes(header)));
    if (alg !== "HS256") return null;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      b64urlBytes(signature),
      new TextEncoder().encode(`${header}.${payload}`),
    );
    if (!valid) return null;

    const claims = JSON.parse(new TextDecoder().decode(b64urlBytes(payload)));
    if (claims?.exp && Date.now() / 1000 > claims.exp) return null;
    return claims;
  } catch {
    return null;
  }
}

const webhookUrl = () => {
  const key = webhookKey();
  if (!key) throw new Error("Monday webhook key is not configured");
  return `${WEBHOOK_BASE}${WEBHOOK_PATH}?key=${encodeURIComponent(key)}`;
};

export async function registerMondayWebhooks(base44) {
  const url = webhookUrl();
  const data = await mondayGraphql(base44, BOARD_IDS_QUERY);
  const boardIds = (data?.boards ?? []).map((board) => String(board.id));

  const existing = new Map(
    pageItems(await base44.entities.Board.filter({}, { limit: 200 })).map((board) => [
      String(board.monday_board_id),
      board,
    ]),
  );

  let created = 0;
  let failed = 0;
  const failures = [];

  for (const boardId of boardIds) {
    const record = existing.get(boardId);
    const registered = new Set(record?.webhook_events ?? []);

    const outcomes = await Promise.all(
      WEBHOOK_EVENTS.filter((event) => !registered.has(event)).map(async (event) => {
        try {
          await mondayGraphql(
            base44,
            CREATE_WEBHOOK,
            {
              boardId: String(boardId),
              url,
              event,
            },
          );
          return { event, ok: true };
        } catch (error) {
          // Monday rejects a second subscription of the same event, which means it is already live.
          if (/already exists/i.test(error?.message ?? "")) return { event, ok: true };
          return { event, ok: false, message: error?.message ?? "Unknown error" };
        }
      }),
    );

    for (const outcome of outcomes) {
      if (outcome.ok) registered.add(outcome.event);
      else {
        failed += 1;
        if (failures.length < 3) failures.push(outcome.message);
      }
    }

    created += outcomes.filter((outcome) => outcome.ok).length;

    const events = WEBHOOK_EVENTS.filter((event) => registered.has(event));
    if (record) await base44.entities.Board.update(record.id, { webhook_events: events });
  }

  return {
    boards: boardIds.length,
    events: WEBHOOK_EVENTS.length,
    created,
    failed,
    failures,
  };
}

export async function loadMondayWebhookStatus(base44) {
  const boards = pageItems(await base44.entities.Board.filter({}, { limit: 200 }));
  const liveBoards = boards.filter(
    (board) => (board.webhook_events ?? []).length >= WEBHOOK_EVENTS.length,
  ).length;
  return { boards: boards.length, liveBoards, events: WEBHOOK_EVENTS.length };
}

export async function runWebhookSync(base44) {
  const recent = pageItems(
    await base44.entities.SyncLog.filter({}, { sort: "-created_date", limit: 1 }),
  )[0];

  if (recent?.created_date && Date.now() - new Date(recent.created_date).getTime() < SYNC_THROTTLE_MS) {
    return { status: "throttled" };
  }

  try {
    const result = await syncMondayBoards(base44);
    await base44.entities.SyncLog.create({
      status: "success",
      boards_synced: result.boards,
      items_synced: result.items,
    });
    return { status: "success", ...result };
  } catch (error) {
    await base44.entities.SyncLog.create({
      status: "error",
      boards_synced: 0,
      items_synced: 0,
      message: error?.message ?? "Webhook sync failed",
    });
    return { status: "error", message: error?.message ?? "Webhook sync failed" };
  }
}