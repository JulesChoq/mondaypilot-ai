import { secrets } from "base44:runtime";

const AUTHORIZE_URL = "https://auth.monday.com/oauth2/authorize";
const TOKEN_URL = "https://auth.monday.com/oauth2/token";
const GRAPHQL_ENDPOINT = "https://api.monday.com/v2";
const MONDAY_API_VERSION = "2024-10";
const APP_URL = "https://pilot-monday-flow.base44.app";
const STATE_TTL_MS = 10 * 60 * 1000;

export const MONDAY_REDIRECT_URI = `${APP_URL}/api/public-routes/monday-oauth`;

const clientId = () => String(secrets.get("MONDAY_CLIENT_ID") ?? "").trim();
const clientSecret = () => String(secrets.get("MONDAY_CLIENT_SECRET") ?? "").trim();

export function isMondayOAuthConfigured() {
  return Boolean(clientId() && clientSecret());
}

const encoder = new TextEncoder();

async function signState(payload) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(clientSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function createOAuthState() {
  const payload = `${crypto.randomUUID()}.${Date.now() + STATE_TTL_MS}`;
  return `${payload}.${await signState(payload)}`;
}

export async function verifyOAuthState(state) {
  const parts = String(state ?? "").split(".");
  if (parts.length !== 3) return false;
  const [nonce, expires, signature] = parts;
  if (!nonce || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return (await signState(`${nonce}.${expires}`)) === signature;
}

export function mondayAuthorizeUrl(state) {
  const params = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: MONDAY_REDIRECT_URI,
    state,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeMondayCode(code) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: clientId(),
      client_secret: clientSecret(),
      code,
      redirect_uri: MONDAY_REDIRECT_URI,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.access_token) {
    throw new Error(
      payload?.error_description ||
        payload?.error ||
        `Monday token exchange failed (${response.status})`,
    );
  }
  return payload;
}

export async function fetchMondayAccount(accessToken) {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: accessToken,
      "API-Version": MONDAY_API_VERSION,
    },
    body: JSON.stringify({ query: "query MondayPilotMe { me { id name email } }" }),
  });
  const payload = await response.json().catch(() => null);
  return payload?.data?.me ?? null;
}

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export async function loadMondayConnection(base44) {
  const records = pageItems(
    await base44.entities.MondayConnection.filter({}, { sort: "-created_date", limit: 1 }),
  );
  return records[0] ?? null;
}

export async function saveMondayConnection(base44, token, account, connectedBy) {
  await base44.entities.MondayConnection.deleteMany({});
  return base44.entities.MondayConnection.create({
    access_token: token.access_token,
    scope: token.scope ?? "",
    account_id: String(account?.id ?? ""),
    account_name: account?.name ?? "",
    account_email: account?.email ?? "",
    connected_by: connectedBy ?? "",
    connected_at: new Date().toISOString(),
  });
}

export async function clearMondayConnection(base44) {
  await base44.entities.MondayConnection.deleteMany({});
}

// A stored OAuth connection wins; the personal token in Secrets stays as the fallback.
export async function resolveMondayToken(base44) {
  const connection = await loadMondayConnection(base44);
  if (connection?.access_token) return connection.access_token;

  const personal = String(secrets.get("MONDAY_API_TOKEN") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  return personal || null;
}