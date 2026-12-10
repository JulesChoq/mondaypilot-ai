export default function IntegrationCard({ icon: Icon, title, subtitle, status, children }) {
  const connected = status === "connected";
  return (
    <section className="panel lift flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {Icon ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
              <Icon className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
            </span>
          ) : null}
          <div>
            <h2 className="text-[13px] font-medium tracking-tight">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </div>
        <span
          className={[
            "shrink-0 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.12em]",
            connected
              ? "bg-primary/12 text-primary"
              : "border border-border/70 text-muted-foreground",
          ].join(" ")}
        >
          {connected ? "Connected" : "Setup"}
        </span>
      </div>
      <div className="mt-4 flex-1 space-y-2 text-[12px] leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}