import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "base44:runtime";
import {
  exchangeMondayCode,
  fetchMondayAccount,
  isMondayOAuthConfigured,
  saveMondayConnection,
  verifyOAuthState,
} from "@/lib/monday-oauth.server";
import { runWebhookSync } from "@/lib/monday-webhooks.server";

const APP_URL = "https://pilot-monday-flow.base44.app";

const back = (params) =>
  Response.redirect(`${APP_URL}/integrations?${new URLSearchParams(params).toString()}`, 302);

// Monday sends the browser here after the user approves access.
export const Route = createFileRoute("/api/public-routes/monday-oauth")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const url = new URL(request.url);
        const failure = url.searchParams.get("error");
        if (failure) return back({ monday: "error", reason: failure });

        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (!isMondayOAuthConfigured() || !code || !(await verifyOAuthState(state))) {
          return back({ monday: "error", reason: "invalid_request" });
        }

        try {
          const base44 = context.getBase44().asServiceRole;
          const token = await exchangeMondayCode(code);
          const account = await fetchMondayAccount(token.access_token);
          await saveMondayConnection(base44, token, account, account?.email ?? "");
          waitUntil(runWebhookSync(base44).catch(() => null));
          return back({ monday: "connected" });
        } catch {
          return back({ monday: "error", reason: "exchange_failed" });
        }
      },
    },
  },
});