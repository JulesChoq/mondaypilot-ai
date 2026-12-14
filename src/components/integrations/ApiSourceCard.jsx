import { Globe } from "lucide-react";

export default function ApiSourceCard({ source }) {
  const data = source?.data;

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
            <Globe className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="text-[13px] font-medium tracking-tight">Public holidays</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              date.nager.at · no key, no sign-in
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          Public API
        </span>
      </div>

      <div className="mt-4 grid gap-4 text-[12px] leading-relaxed text-muted-foreground md:grid-cols-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">Endpoint</p>
          <p className="mt-1 font-mono text-[11px] text-foreground/80">
            GET /api/v3/publicholidays
          </p>
          <p className="mt-1">
            Called live on each dashboard load and matched against due dates. Nothing is stored.
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
            Coverage
          </p>
          <div className="mt-1 space-y-1">
            {(data?.countries ?? []).map((country) => (
              <div key={country.code} className="flex items-baseline justify-between gap-2">
                <span>{country.name}</span>
                <span className="font-mono text-[11px] text-foreground/80">{country.code}</span>
              </div>
            ))}
            {!data?.countries?.length ? <span>Waiting for the first call…</span> : null}
          </div>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">Right now</p>
          <p className="mt-1">
            {source?.loading
              ? "Calling the holiday API…"
              : data?.ok
                ? `${data.flaggedCount} ${data.flaggedCount === 1 ? "holiday clash" : "holiday clashes"} across ${data.projectCount} due ${data.projectCount === 1 ? "project" : "projects"}.`
                : (data?.message ?? "Holiday calendar unavailable right now.")}
          </p>
        </div>
      </div>
    </section>
  );
}