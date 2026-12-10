import ItemsTable from "./ItemsTable";
import { initials, shortDate } from "@/lib/format";
import { statusTone } from "@/lib/status";

export function toRows(items = []) {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    board: item.board_name,
    status: item.status_label || "No status",
    tone: statusTone(item.status_label),
    owner: initials(item.owner_name),
    ownerName: item.owner_name || "Unassigned",
    due: shortDate(item.due_date),
  }));
}

export default function RecentItems({ items }) {
  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Recently updated
        </h2>
        <span className="text-[11px] text-muted-foreground">{items.length} items</span>
      </div>
      <div className="mt-4">
        <ItemsTable items={toRows(items)} />
      </div>
    </section>
  );
}