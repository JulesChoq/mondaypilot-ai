import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { syncMondayBoards } from "@/lib/monday.server";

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

        const service = context.getBase44().asServiceRole;

        try {
          const result = await syncMondayBoards(service);
          await service.entities.SyncLog.create({
            status: "success",
            boards_synced: result.boards,
            items_synced: result.items,
          });
          return Response.json({ status: "success", ...result });
        } catch (error) {
          const message = error?.message ?? "Scheduled sync failed";
          await service.entities.SyncLog.create({
            status: "error",
            boards_synced: 0,
            items_synced: 0,
            message,
          });
          return Response.json({ status: "error", message }, { status: 500 });
        }
      },
    },
  },
});