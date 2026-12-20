import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { loadHolidayCalendar } from "@/lib/holidays.server";
import { buildReschedulePlan, rescheduleEmailPayload } from "@/lib/reschedule.server";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export const Route = createFileRoute("/api/holiday-reschedule")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const base44 = context.getBase44().asServiceRole;
        const [itemPage, calendar, users] = await Promise.all([
          base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 600 }),
          loadHolidayCalendar(),
          base44.entities.User.list(),
        ]);

        const plan = buildReschedulePlan(pageItems(itemPage), calendar);

        // The recommendation goes to the app's owner. Their address lives in the database, never here.
        const owner = users.find((person) => person.role === "admin");

        return Response.json(rescheduleEmailPayload(plan, owner?.email ?? ""));
      },
    },
  },
});