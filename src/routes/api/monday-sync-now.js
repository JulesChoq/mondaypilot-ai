import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "base44:runtime";
import { requireUserRoute } from "@/lib/auth-middleware";
import { runWebhookSync } from "@/lib/monday-webhooks.server";

// Called by the daily sync workflow, which runs as an admin. The mirror runs in the background
// (it writes every board and item), and the run is recorded so the dashboard shows the last sync.
export const Route = createFileRoute("/api/monday-sync-now")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Admin access required" }, { status: 403 });
        }

        waitUntil(runWebhookSync(context.getBase44().asServiceRole));
        return Response.json({ ok: true });
      },
    },
  },
});