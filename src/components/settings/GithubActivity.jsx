import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import useAuthedData from "@/lib/useAuthedData";
import { getGithubActivity } from "@/lib/server-fns";
import { relativeTime } from "@/lib/format";

const WEBHOOK_PATH = "/api/public-routes/github-events";

const STATUS_CLASS = {
  processed: "border-primary/30 bg-primary/10 text-primary",
  ignored: "border-border/70 bg-secondary/60 text-muted-foreground",
  duplicate: "border-border/70 bg-secondary/60 text-muted-foreground",
  error: "border-destructive/30 bg-destructive/10 text-destructive",
};

const mono = "font-mono text-[11px] text-muted-foreground";

export default function GithubActivity() {
  const [origin, setOrigin] = useState("");
  const { data, loading, error } = useAuthedData(getGithubActivity);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const events = data?.events ?? [];
  const ready = Boolean(data?.webhookReady);

  return (
    <section className="panel mt-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
            <ShieldCheck className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="text-[13px] font-medium tracking-tight">GitHub activity</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Merged pull requests · delivery log
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          Admin only
        </span>
      </div>

      <div className="mt-4 grid gap-3 text-[12px] leading-relaxed text-muted-foreground md:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
            Payload URL
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-foreground/80">
            {origin}
            {WEBHOOK_PATH}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">Secret</p>
          <p className="mt-1">
            {ready
              ? "GITHUB_WEBHOOK_SECRET is set. Every delivery is verified before it is recorded."
              : "GITHUB_WEBHOOK_SECRET is not set yet, so deliveries are refused with 503. Add it on the Secrets page."}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-border/60 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Recent deliveries
          </p>
          <span className="text-[11px] text-muted-foreground">
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
        </div>

        {loading ? <p className="mt-2 text-[12px] text-muted-foreground">Loading…</p> : null}
        {error ? <p className="mt-2 text-[12px] text-muted-foreground">{error}</p> : null}

        {!loading && !error && events.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted-foreground">
            No deliveries yet. Once the webhook is added in GitHub, the first ping and every pull
            request shows up here.
          </p>
        ) : null}

        {events.map((event) => (
          <div key={event.id} className="border-b border-border/40 py-2 last:border-0">
            <div className="flex flex-wrap items-baseline gap-2 text-[12px]">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] ${STATUS_CLASS[event.status] ?? STATUS_CLASS.ignored}`}
              >
                {event.status || "recorded"}
              </span>
              <span className={`${mono} text-foreground/80`}>
                {event.pr_number ? `#${event.pr_number}` : event.event_type}
              </span>
              <span className="text-foreground">{event.pr_title || event.event_type}</span>
              <span className="text-muted-foreground">
                {event.action}
                {event.merged ? " · merged" : ""}
              </span>
              {event.author ? <span className="text-muted-foreground">by {event.author}</span> : null}
              <span className={`${mono} ml-auto`} title={event.received_at || ""}>
                {event.received_at ? relativeTime(event.received_at) : ""}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2 text-[11px] text-muted-foreground">
              {event.repo ? <span className="font-mono">{event.repo}</span> : null}
              {event.delivery_id ? (
                <span className="font-mono">delivery {event.delivery_id.slice(0, 8)}</span>
              ) : null}
              {event.url ? (
                <a
                  href={event.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Open on GitHub
                </a>
              ) : null}
            </div>
            {event.error ? (
              <p className="mt-1 text-[11px] text-destructive">{event.error}</p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}