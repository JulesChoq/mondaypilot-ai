import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { statusTone } from "@/lib/status";

const pageItems = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const day = (value) => String(value ?? "").slice(0, 10);
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export const Route = createFileRoute("/api/digest-summary")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user?.role !== "admin") {
          return Response.json({ error: "Forbidden" }, { status: 403 });
        }

        const base44 = context.getBase44().asServiceRole;
        const [boardPage, itemPage] = await Promise.all([
          base44.entities.Board.filter({}, { sort: "-item_count", limit: 40 }),
          base44.entities.MondayItem.filter({}, { sort: "due_date", limit: 600 }),
        ]);

        const boards = pageItems(boardPage);
        const items = pageItems(itemPage);
        const boardNames = new Map(boards.map((board) => [board.monday_board_id, board.name]));

        const today = new Date().toISOString().slice(0, 10);
        const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

        const counts = { done: 0, working: 0, review: 0, stuck: 0, idle: 0 };
        const stuckItems = [];
        const perBoard = new Map();
        let overdue = 0;
        let dueSoon = 0;
        let unassigned = 0;

        for (const item of items) {
          const tone = statusTone(item.status_label || "");
          counts[tone] += 1;

          const due = day(item.due_date);
          if (tone !== "done" && isDay(due)) {
            if (due < today) overdue += 1;
            else if (due <= weekAhead) dueSoon += 1;
          }

          if (!String(item.owner_name ?? "").trim()) unassigned += 1;
          if (tone === "stuck") stuckItems.push(item);

          const bucket = perBoard.get(item.board_id) ?? { total: 0, done: 0 };
          bucket.total += 1;
          if (tone === "done") bucket.done += 1;
          perBoard.set(item.board_id, bucket);
        }

        const total = items.length;
        const risk = total
          ? (counts.stuck + overdue * 1.25 + dueSoon * 0.5 + unassigned * 0.4) / total
          : 0;
        const score = Math.round(Math.max(0, Math.min(100, 100 - risk * 100)));
        const scoreLabel = score >= 85 ? "Healthy" : score >= 65 ? "Watch" : "At risk";
        const completion = total ? Math.round((counts.done / total) * 100) : 0;

        const headlineParts = [];
        if (counts.stuck) headlineParts.push(`${counts.stuck} stuck`);
        if (overdue) headlineParts.push(`${overdue} overdue`);
        if (dueSoon) headlineParts.push(`${dueSoon} due within 7 days`);
        const headline =
          total === 0
            ? "No synced items yet. Run a sync from the dashboard to fill this digest."
            : headlineParts.length
              ? `${headlineParts.join(", ")} across ${perBoard.size} boards.`
              : "Nothing is blocked or overdue. Every board is moving.";

        const attentionItems = stuckItems
          .slice(0, 5)
          .map((item) => `${item.name} · ${item.board_name}`);
        if (stuckItems.length > 5) attentionItems.push(`+${stuckItems.length - 5} more`);
        const attention = attentionItems.length
          ? attentionItems.join(" · ")
          : "No stuck items right now.";

        const boardsLine = [...perBoard.entries()]
          .sort((a, b) => b[1].total - a[1].total)
          .slice(0, 5)
          .map(([boardId, bucket]) => {
            const name = boardNames.get(boardId) ?? "Board";
            return `${name} ${Math.round((bucket.done / bucket.total) * 100)}% done`;
          })
          .join(" · ");

        const dateLabel = new Date().toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        });

        // The digest goes to the app's owner. Their address lives in the database, never in this file,
        // so the source stays free of personal contact details.
        const admins = await base44.entities.User.list();
        const owner = admins.find((person) => person.role === "admin");

        return Response.json({
          recipient: owner?.email ?? "",
          total,
          boards: boards.length,
          stuck: counts.stuck,
          overdue,
          due_soon: dueSoon,
          done: counts.done,
          completion,
          score,
          score_label: scoreLabel,
          date_label: dateLabel,
          headline,
          attention,
          boards_line: boardsLine || "No boards synced yet.",
        });
      },
    },
  },
});