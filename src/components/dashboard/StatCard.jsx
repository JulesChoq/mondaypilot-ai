export default function StatCard({ label, value, hint, trend, accent }) {
  return (
    <div className="panel lift group relative overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
        {accent ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} /> : null}
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="font-display text-[40px] leading-none tracking-tight">{value}</span>
        {trend ? (
          <span className="text-[11px] font-medium tracking-tight text-primary">{trend}</span>
        ) : null}
      </div>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    </div>
  );
}