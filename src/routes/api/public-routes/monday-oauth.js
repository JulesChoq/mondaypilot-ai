import { createFileRoute } from "@tanstack/react-router";
import { createServerOnlyFn } from "@tanstack/react-start";
import { verifyCaller } from "@/lib/auth-middleware";
export const Route = createFileRoute("/api/public-routes/monday-oauth")({
  server: {
    middleware: [verifyCaller(
      createServerOnlyFn(async (args) => {
        const { verifyMondayOAuthCallback } = await import("@/lib/monday-oauth-session.server");
        return verifyMondayOAuthCallback(args);
      }),
      () => Response.redirect("https://pilot-monday-flow.base44.app/integrations?monday=error&reason=invalid_state", 302),
    )],
    handlers: {
      GET: async (args) => {
        const { completeMondayOAuth } = await import("@/lib/monday-oauth-callback.server");
        return completeMondayOAuth(args);
      },
    },
  },
});