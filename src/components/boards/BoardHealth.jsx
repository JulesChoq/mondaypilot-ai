import StatusBar from "@/components/dashboard/StatusBar";

const HEALTH_COLORS = {
  Healthy: "#00c875",
  Watch: "#fdab3d",
  "At risk": "#e2445c",
};

export default function BoardHealth({ segments, health }) {
  if (!health) return null;

  const color = HEALTH_COLORS[health.label] ?? "#8b93a1";
  const circumference = 2 * Math.PI * 34;
  const filled = (Math.max(0, Math.min(100, health.score)) / 100) * circumference;

  const stats = [
    {
      label: "Completion",
      value: `${health.completion}%`,
      hint: `${health.done} of ${health.total} done`,
    },
    {
      label: "Overdue",
      value: health.overdue,
      hint: "Past due, still open",
      alert: health.overdue > 0,
    },
    {
      label: "Due in 7 days",
      value: health.dueSoon,
      hint: "Open items closing soon",
    },
    {
      label: "Stuck",
      value: health.stuck,
      hint: "Blocked, waiting or on hold",
      alert: health.stuck > 0,
    },
  ];

  return (
    <section className="panel mt-6 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Board health
        </h2>
        <span
          className="rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.12em]"
          style={{ color, backgroundColor: `${color}1f` }}
        >
          {health.label}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="relative h-[84px] w-[84px] shrink-0">
            <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
              <circle cx="42" cy="42" r="34" fill="none" stroke="hsl(var(--secondary))" strokeWidth="7" />
              <circle
                cx="42"
                cy="42"
                r="34"
                fill="none"
                stroke={color}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${filled} ${circumference}`}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[24px] leading-none">{health.score}</span>
              <span className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                score
              </span>
            </div>
          </div>
          <div className="space-y-1 text-[11px] leading-relaxed text-muted-foreground">
            <p>
              <span className="text-foreground/80">{health.overdue + health.stuck}</span> open{" "}
              {health.overdue + health.stuck === 1 ? "item" : "items"} carrying risk
            </p>
            <p>
              <span className="text-foreground/80">{health.unassigned}</span> unassigned
            </p>
            <p>
              <span className="text-foreground/80">{health.total}</span> items tracked
            </p>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border/60 bg-secondary/40 p-3">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {stat.label}
              </p>
              <p
                className="mt-1 font-display text-[22px] leading-none"
                style={stat.alert ? { color: HEALTH_COLORS["At risk"] } : undefined}
              >
                {stat.value}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-muted-foreground">{stat.hint}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <StatusBar segments={segments} height={8} />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {segments.map((segment) => (
            <span key={segment.label} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: segment.color }} />
              {segment.label}
              <span className="text-foreground/70">{segment.count}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}