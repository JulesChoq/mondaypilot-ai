import { Flag } from "lucide-react";
import { shortDate } from "@/lib/format";
import { TONE_COLORS, englishStatus, statusTone } from "@/lib/status";

export default function HolidayTasks({ items = [] }) {
  if (items.length === 0) return null;

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Due on a holiday
        </h2>
        <span className="text-[11px] text-muted-foreground">
          {items.length} {items.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="border-b border-border/40 pb-2.5 last:border-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-primary">
                <Flag className="h-2.5 w-2.5" strokeWidth={2.2} />
                Holiday
              </span>
              <span className="truncate text-[13px] tracking-tight">{item.name}</span>
              <span className="truncate text-[11px] text-muted-foreground">{item.board_name}</span>
              <span className="ml-auto flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: TONE_COLORS[statusTone(item.status)] }}
                />
                {englishStatus(item.status) || "No status"}
                <span className="font-mono text-[10px]">{shortDate(item.due)}</span>
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {item.holiday_name}
              {item.holiday_countries?.length ? ` · ${item.holiday_countries.join(" · ")}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}