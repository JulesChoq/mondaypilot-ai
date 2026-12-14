const encoder = new TextEncoder();
const TTL = 10 * 60 * 1000;
const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hash = async (text) => base64url(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const items = (page) => Array.isArray(page) ? page : (page?.items ?? []);

export async function createOAuthState(base44, userId) {
  const state = random();
  const verifier = random();
  await base44.entities.MondayOAuthSession.create({
    state_hash: await hash(state), code_verifier: verifier, initiated_by: userId,
    expires_at: new Date(Date.now() + TTL).toISOString(), status: "pending",
  });
  return { state, codeChallenge: await hash(verifier) };
}

export async function verifyOAuthState(state, base44) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state ?? "")) return null;
  const page = await base44.entities.MondayOAuthSession.filter({ state_hash: await hash(state) }, { limit: 1 });
  return items(page)[0] ?? null;
}

export async function verifyMondayOAuthCallback({ request, context }) {
  const state = new URL(request.url).searchParams.get("state");
  return verifyOAuthState(state, context.getBase44().asServiceRole);
}

export async function loadLatestOAuthAttempt(base44, userId) {
  const page = await base44.entities.MondayOAuthSession.filter({ initiated_by: userId }, { sort: "-created_date", limit: 1 });
  const record = items(page)[0];
  if (!record) return null;
  const expired = ["pending", "exchanging"].includes(record.status) && Date.parse(record.expires_at) <= Date.now();
  return { status: expired ? "error" : record.status, failureCode: expired ? "expired_state" : record.failure_code };
}