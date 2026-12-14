import { waitUntil } from "base44:runtime";
import { exchangeMondayCode, fetchMondayAccount, isMondayOAuthConfigured, saveMondayConnection } from "@/lib/monday-oauth.server";
import { safeMondayErrorCode } from "@/lib/monday-oauth-errors";
import { runWebhookSync } from "@/lib/monday-webhooks.server";

export const mondayOAuthRedirect = (params) => Response.redirect(
  `https://pilot-monday-flow.base44.app/integrations?${new URLSearchParams(params)}`, 302,
);

export async function completeMondayOAuth({ request, context }) {
  const session = context.caller;
  const base44 = context.getBase44().asServiceRole;
  const params = new URL(request.url).searchParams;
  const back = (reason) => mondayOAuthRedirect({ monday: "error", reason });
  if (session.status === "connected") return mondayOAuthRedirect({ monday: "connected" });
  if (session.status === "error") return back(session.failure_code || "invalid_state");
  if (Date.parse(session.expires_at) <= Date.now()) {
    await base44.entities.MondayOAuthSession.update(session.id, {
      status: "error", failure_code: "expired_state", code_verifier: "",
    });
    return back("expired_state");
  }
  if (session.status !== "pending") return back("in_progress");

  const claimed = await base44.entities.MondayOAuthSession.updateMany(
    { id: session.id, status: "pending", expires_at: { $gt: new Date().toISOString() } },
    { $set: { status: "exchanging" } },
  );
  if (claimed.updated !== 1) return back("in_progress");

  let failureCode = "token_exchange_failed";
  try {
    const issuer = params.get("iss");
    const code = params.get("code");
    if (!isMondayOAuthConfigured()) failureCode = "configuration_missing";
    else if (issuer !== null && issuer !== "https://auth.monday.com") failureCode = "unexpected_issuer";
    else if (params.has("error")) failureCode = safeMondayErrorCode(params.get("error"), "authorization_failed");
    else if (!code) failureCode = "missing_code";
    else if (code.length > 8192) failureCode = "invalid_request";
    else {
      const token = await exchangeMondayCode(code, session.code_verifier, issuer);
      const account = await fetchMondayAccount(token.access_token).catch(() => null);
      failureCode = "save_failed";
      await saveMondayConnection(base44, token, account, session.initiated_by);
      await base44.entities.MondayOAuthSession.update(session.id, {
        status: "connected", failure_code: "", code_verifier: "",
      });
      waitUntil(runWebhookSync(base44).catch(() => null));
      return mondayOAuthRedirect({ monday: "connected" });
    }
  } catch (error) {
    failureCode = safeMondayErrorCode(error?.oauthCode, failureCode);
  }
  await base44.entities.MondayOAuthSession.update(session.id, {
    status: "error", failure_code: failureCode, code_verifier: "",
  });
  return back(failureCode);
}