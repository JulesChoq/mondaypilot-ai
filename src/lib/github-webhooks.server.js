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

export function githubEventRecord(eventName, payload) {
  const pullRequest = payload?.pull_request ?? null;
  const record = {
    event_type: HANDLED.includes(eventName) ? eventName : "other",
    action: String(payload?.action ?? ""),
    repo: String(payload?.repository?.full_name ?? ""),
    pr_title:
      pullRequest?.title ??
      (eventName === "push" ? String(payload?.ref ?? "").replace("refs/heads/", "") : ""),
    actor: String(payload?.sender?.login ?? ""),
    branch: String(pullRequest?.head?.ref ?? ""),
    merged: Boolean(pullRequest?.merged),
    url: String(pullRequest?.html_url ?? payload?.compare ?? ""),
    received_at: new Date().toISOString(),
  };
  if (pullRequest?.number) record.pr_number = pullRequest.number;
  return record;
}