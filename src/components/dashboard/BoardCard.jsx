import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import StatusBar from "./StatusBar";
import { SCORE_COLORS, TONE_COLORS, statusTone } from "@/lib/status";
import { shortDate } from "@/lib/format";

export default function BoardCard({ board }) {
  const total = board.statuses.reduce((sum, s) => sum + s.count, 0);
  const holidays = board.holidays ?? [];
  const items = board.items ?? [];
  const scoreColor = SCORE_COLORS[board.healthLabel] ?? "#8b93a1";
  return (
    <Link
      to="/boards/$boardId"
      params={{ boardId: board.id }}
      className="panel lift group block p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-medium leading-tight tracking-tight">{board.name}</h3>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:text-primary" />
      </div>

      <div className="mt-5 flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[30px] leading-none" style={{ color: scoreColor }}>
            {board.score}
          </span>
          <span
            className="text-[10px] uppercase tracking-[0.12em]"
            style={{ color: scoreColor }}
          >
            {board.healthLabel || "no items"}
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">{board.itemCount} items</span>
      </div>

      <div className="mt-4">
        <StatusBar segments={board.statuses} />
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
        {board.statuses.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
            {s.label}
            <span className="text-foreground/70">{s.count}</span>
          </span>
        ))}
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 space-y-1.5 border-t border-border/50 pt-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-2 text-[11.5px]">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: TONE_COLORS[statusTone(item.status)] }}
              />
              <span className="truncate text-foreground/80">{item.name}</span>
              {item.due ? (
                <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">
                  {shortDate(item.due)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {holidays.length > 0 ? (
        <div className="mt-4 space-y-1.5 border-t border-border/50 pt-3">
          {holidays.slice(0, 2).map((holiday) => (
            <div key={holiday.date} className="flex items-center gap-1.5 text-[11px]">
              <CalendarDays className="h-3 w-3 shrink-0 text-primary" strokeWidth={1.8} />
              <span className="truncate text-foreground/80">{holiday.name}</span>
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                {shortDate(holiday.date)}
              </span>
              <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                {holiday.count} {holiday.count === 1 ? "task" : "tasks"}
              </span>
            </div>
          ))}
          {holidays.length > 2 ? (
            <p className="text-[10px] text-muted-foreground">
              +{holidays.length - 2} more holiday clash{holidays.length - 2 === 1 ? "" : "es"}
            </p>
          ) : null}
        </div>
      ) : null}

      {total === 0 ? <p className="mt-4 text-xs text-muted-foreground">No items yet</p> : null}
    </Link>
  );
}