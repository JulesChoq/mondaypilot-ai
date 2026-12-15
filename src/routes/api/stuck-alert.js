import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { statusTone } from "@/lib/status";
import { UNASSIGNED_DEPARTMENT } from "@/lib/departments";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export const Route = createFileRoute("/api/stuck-alert")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const base44 = context.getBase44().asServiceRole;
        const [itemPage, alertPage] = await Promise.all([
          base44.entities.MondayItem.filter({}, { sort: "-monday_updated_at", limit: 600 }),
          base44.entities.StuckAlert.filter({}, { limit: 500 }),
        ]);

        const alerts = pageItems(alertPage);
        const stuck = pageItems(itemPage).filter(
          (item) => statusTone(item.status_label || "") === "stuck",
        );
        const stuckIds = new Set(stuck.map((item) => item.monday_item_id));
        const alertedIds = new Set(alerts.map((alert) => alert.monday_item_id));

        const resolved = alerts
          .filter((alert) => !stuckIds.has(alert.monday_item_id))
          .map((alert) => alert.id);
        if (resolved.length) {
          await base44.entities.StuckAlert.deleteMany({ id: { $in: resolved } });
        }

        const fresh = stuck.filter((item) => !alertedIds.has(item.monday_item_id));
        if (fresh.length) {
          await base44.entities.StuckAlert.bulkCreate(
            fresh.map((item) => ({
              monday_item_id: item.monday_item_id,
              board_id: item.board_id,
              item_name: item.name,
              board_name: item.board_name,
              status_label: item.status_label ?? "",
              alerted_at: new Date().toISOString(),
              department: item.department || UNASSIGNED_DEPARTMENT,
            })),
          );
        }

        const lines = fresh
          .slice(0, 6)
          .map((item) => {
            const owner = String(item.owner_name ?? "").trim();
            return `${item.name} · ${item.board_name}${owner ? ` · ${owner}` : ""}`;
          });

        // Alerts go to the app's owner. Their address lives in the database, never in this file.
        const admins = await base44.entities.User.list();
        const owner = admins.find((person) => person.role === "admin");

        return Response.json({
          recipient: owner?.email ?? "",
          count: fresh.length,
          count_label: fresh.length === 1 ? "1 task" : `${fresh.length} tasks`,
          items_list: lines.join(" · "),
          total_stuck: stuck.length,
          first_item: fresh[0]?.name ?? "",
          first_board: fresh[0]?.board_name ?? "",
        });
      },
    },
  },
});