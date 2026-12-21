import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { runMondaySync } from "@/lib/monday.server";

// Called by the daily sync workflow, which runs as an admin. Mirrors every Monday board
// and item into the app and records the run so the dashboard shows the last sync.
export const Route = createFileRoute("/api/monday-sync-now")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Admin access required" }, { status: 403 });
        }

        const result = await runMondaySync(context.getBase44().asServiceRole);
        return Response.json(result, { status: result.ok ? 200 : 500 });
      },
    },
  },
});