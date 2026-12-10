import { Globe2 } from "lucide-react";

export default function MarketPanel({ source, base, rates, note }) {
  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-primary" strokeWidth={1.7} />
          <h3 className="text-[13px] font-medium tracking-tight">Outside data source</h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {source}
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {note ?? "Live FX rates, pulled next to your board metrics."}
      </p>

      <div className="mt-4 space-y-2.5">
        {rates.map((r) => (
          <div key={r.code} className="flex items-baseline justify-between border-b border-border/40 pb-2.5 last:border-0 last:pb-0">
            <span className="text-[12px] text-muted-foreground">
              {base} → <span className="text-foreground/85">{r.code}</span>
            </span>
            <span className="font-mono text-[13px] tracking-tight">{r.rate}</span>
          </div>
        ))}
      </div>
    </section>
  );
}