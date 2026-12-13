import { Flag } from "lucide-react";
import { shortDate } from "@/lib/format";

export default function HolidayRow({ holiday }) {
  const flagged = (holiday.dueCount ?? 0) > 0;

  return (
    <div className="border-b border-border/40 pb-2.5 last:border-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[12px] text-foreground/85">{holiday.name}</span>
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {holiday.countries.join(" · ")}
        </span>
      </div>

      <div className="mt-1 flex items-center gap-2">
        <span className="font-mono text-[11px] text-muted-foreground">{shortDate(holiday.date)}</span>
        {flagged ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-[10px] text-destructive">
            <Flag className="h-2.5 w-2.5" strokeWidth={2.2} />
            {holiday.dueCount} {holiday.dueCount === 1 ? "project due" : "projects due"}
          </span>
        ) : null}
      </div>

      {flagged ? (
        <ul className="mt-1.5 space-y-0.5">
          {holiday.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="truncate text-foreground/75">{item.name}</span>
              <span className="shrink-0 truncate text-muted-foreground">{item.board}</span>
            </li>
          ))}
          {holiday.dueCount > holiday.items.length ? (
            <li className="text-[11px] text-muted-foreground">
              +{holiday.dueCount - holiday.items.length} more
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}