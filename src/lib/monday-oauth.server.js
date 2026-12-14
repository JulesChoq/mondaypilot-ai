import { secrets } from "base44:runtime";
import { mondayOAuthError, safeMondayErrorCode } from "@/lib/monday-oauth-errors";
export { createOAuthState, verifyOAuthState } from "@/lib/monday-oauth-session.server";

const AUTHORIZE_URL = "https://auth.monday.com/oauth2/authorize";
const LEGACY_TOKEN_URL = "https://auth.monday.com/oauth2/token";
const TOKEN_URL = "https://auth.monday.com/oauth_ms/oauth/token";
const GRAPHQL_ENDPOINT = "https://api.monday.com/v2";
const MONDAY_API_VERSION = "2024-10";
const APP_URL = "https://pilot-monday-flow.base44.app";

export const MONDAY_REDIRECT_URI = `${APP_URL}/api/public-routes/monday-oauth`;

const clientId = () => String(secrets.get("MONDAY_CLIENT_ID") ?? "").trim();
const clientSecret = () => String(secrets.get("MONDAY_CLIENT_SECRET") ?? "").trim();

export function isMondayOAuthConfigured() {
  return Boolean(clientId() && clientSecret());
}

export function mondayAuthorizeUrl({ state, codeChallenge }) {
  const params = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: MONDAY_REDIRECT_URI,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    force_install_if_needed: "true",
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

async function requestMondayToken(endpoint, fields) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId(), client_secret: clientSecret(), ...fields }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.access_token) {
    throw mondayOAuthError(safeMondayErrorCode(payload?.error));
  }
  return payload;
}

export async function exchangeMondayCode(code, verifier, issuer) {
  // OAuth 2.1 callbacks include iss; legacy callbacks do not. Never reuse a code
  // against another endpoint after a failure: Monday codes are single-use.
  return requestMondayToken(issuer ? TOKEN_URL : LEGACY_TOKEN_URL, {
    grant_type: "authorization_code", code, redirect_uri: MONDAY_REDIRECT_URI,
    ...(issuer ? { code_verifier: verifier } : {}),
  });
}

function tokenFields(token) {
  return {
    access_token: token.access_token,
    refresh_token: token.refresh_token ?? "",
    expires_at: Number(token.expires_in) > 0
      ? new Date(Date.now() + Number(token.expires_in) * 1000).toISOString() : "",
  };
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
  const existing = await loadMondayConnection(base44);
  const data = {
    ...tokenFields(token),
    scope: token.scope ?? "",
    account_id: String(account?.id ?? ""),
    account_name: account?.name ?? "",
    account_email: account?.email ?? "",
    connected_by: connectedBy ?? "",
    connected_at: new Date().toISOString(),
  };
  return existing
    ? base44.entities.MondayConnection.update(existing.id, data)
    : base44.entities.MondayConnection.create(data);
}

export async function clearMondayConnection(base44) {
  await base44.entities.MondayConnection.deleteMany({});
}

// A stored OAuth connection wins; the personal token in Secrets stays as the fallback.
export async function resolveMondayToken(base44) {
  const connection = await loadMondayConnection(base44);
  if (connection?.access_token) {
    if (connection.refresh_token && connection.expires_at &&
        Date.parse(connection.expires_at) <= Date.now() + 120000) {
      const token = await requestMondayToken(TOKEN_URL, {
        grant_type: "refresh_token", refresh_token: connection.refresh_token,
      });
      // Persist the rotated refresh token before making any Monday API calls.
      await base44.entities.MondayConnection.update(connection.id, tokenFields(token));
      return token.access_token;
    }
    return connection.access_token;
  }

  const personal = String(secrets.get("MONDAY_API_TOKEN") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  return personal || null;
}