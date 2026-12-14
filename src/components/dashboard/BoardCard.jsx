import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Flag } from "lucide-react";
import StatusBar from "./StatusBar";
import { SCORE_COLORS } from "@/lib/status";
import { shortDate } from "@/lib/format";

export default function BoardCard({ board }) {
  const total = board.statuses.reduce((sum, s) => sum + s.count, 0);
  const scoreColor = SCORE_COLORS[board.healthLabel] ?? "#8b93a1";
  const conflicts = board.conflicts ?? [];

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

      {total === 0 ? <p className="mt-4 text-xs text-muted-foreground">No items yet</p> : null}

      {conflicts.length > 0 ? (
        <div className="mt-4 rounded-xl border border-primary/25 bg-primary/6 p-3">
          <div className="flex items-center gap-1.5">
            <Flag className="h-3 w-3 text-primary" strokeWidth={2} />
            <span className="text-[10px] uppercase tracking-[0.12em] text-primary">
              Holiday conflicts to resolve
            </span>
            <span className="ml-auto font-mono text-[10px] text-primary/80">{conflicts.length}</span>
          </div>

          <ul className="mt-2 space-y-1.5">
            {conflicts.slice(0, 3).map((conflict) => (
              <li key={conflict.id} className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[11px] text-foreground/85">{conflict.name}</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {conflict.holiday} · {shortDate(conflict.due)}
                </span>
              </li>
            ))}
            {conflicts.length > 3 ? (
              <li className="text-[10px] text-muted-foreground">
                +{conflicts.length - 3} more
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </Link>
  );
}