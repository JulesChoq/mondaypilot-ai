import { secrets } from "base44:runtime";

const encoder = new TextEncoder();
const HANDLED = ["pull_request", "pull_request_review", "push", "ping"];

export function githubSecret() {
  return secrets.get("GITHUB_WEBHOOK_SECRET") || "";
}

async function hmacHex(secret, body) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// GitHub signs the raw request body with the webhook secret; an unsigned request is refused.
export async function verifyGithubSignature(secret, body, header) {
  if (!secret || !header) return false;
  const expected = `sha256=${await hmacHex(secret, body)}`;
  if (expected.length !== header.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ header.charCodeAt(index);
  }
  return difference === 0;
}

// The governance log cares about one thing above all: a pull request that reached main.
export function isMergedPullRequest(eventName, payload) {
  return (
    eventName === "pull_request" &&
    String(payload?.action ?? "") === "closed" &&
    payload?.pull_request?.merged === true
  );
}

export function githubEventRecord(eventName, payload, extra = {}) {
  const pullRequest = payload?.pull_request ?? null;
  const record = {
    event_type: HANDLED.includes(eventName) ? eventName : "other",
    action: String(payload?.action ?? ""),
    repo: String(payload?.repository?.full_name ?? ""),
    pr_title:
      pullRequest?.title ??
      (eventName === "push" ? String(payload?.ref ?? "").replace("refs/heads/", "") : ""),
    actor: String(payload?.sender?.login ?? ""),
    author: String(pullRequest?.user?.login ?? ""),
    branch: String(pullRequest?.head?.ref ?? ""),
    merged: Boolean(pullRequest?.merged),
    url: String(pullRequest?.html_url ?? payload?.compare ?? ""),
    received_at: new Date().toISOString(),
    ...extra,
  };
  if (pullRequest?.number) record.pr_number = pullRequest.number;
  return record;
}

// GitHub retries a delivery it could not confirm and lets you redeliver one by hand, so the same
// X-GitHub-Delivery id can arrive more than once. Base44 entities have no unique index, so this is
// a read-before-write check: two deliveries of one id racing within the same instant could both
// pass it. Retries arrive seconds apart, so the window does not open in practice.
export async function findDelivery(base44, deliveryId) {
  if (!deliveryId) return null;
  const page = await base44.entities.GithubEvent.filter(
    { delivery_id: deliveryId },
    { limit: 1 },
  );
  return (Array.isArray(page) ? page : (page?.items ?? []))[0] ?? null;
}