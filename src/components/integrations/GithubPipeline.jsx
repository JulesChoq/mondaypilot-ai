import { useEffect, useState } from "react";
import { Github } from "lucide-react";
import { relativeTime } from "@/lib/format";

const WEBHOOK_PATH = "/api/public-routes/github-events";
const label = "text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70";
const mono = "mt-1 break-all font-mono text-[11px] text-foreground/80";

export default function GithubPipeline({ pipeline }) {
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const data = pipeline?.data;
  const events = data?.events ?? [];
  const repo = data?.repo ?? "";
  const ready = Boolean(data?.webhookReady);
  const canView = data?.canViewEvents !== false;

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
            <Github className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="text-[13px] font-medium tracking-tight">GitHub pipeline</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Backup, pull-request gate and webhook
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {repo ? "Repo connected" : "Set the repo in Settings"}
        </span>
      </div>

      <div className="mt-4 grid gap-4 text-[12px] leading-relaxed text-muted-foreground md:grid-cols-3">
        <div>
          <p className={label}>Repository</p>
          <p className={mono}>{repo || "No repository recorded yet"}</p>
          <p className="mt-1">
            Branch {data?.branch || "main"} · {data?.approvals ?? 1} required approval
            {(data?.approvals ?? 1) === 1 ? "" : "s"}. Backup runs both ways: every saved version
            pushes to the repo, and commits come back in through Base44&apos;s Git sync.
          </p>
        </div>
        <div>
          <p className={label}>Webhook endpoint</p>
          <p className={mono}>
            {origin}
            {WEBHOOK_PATH}
          </p>
          <p className="mt-1">
            In GitHub → Settings → Webhooks: payload URL above, content type application/json,
            secret = the value of GITHUB_WEBHOOK_SECRET.{" "}
            {ready
              ? "Secret is set."
              : "Secret is not set yet: add GITHUB_WEBHOOK_SECRET on the dashboard's Secrets page, then paste the same value in GitHub. Until then this endpoint answers “secret not configured” and records nothing."}
          </p>
        </div>
        <div>
          <p className={label}>Events</p>
          <p className="mt-1">Pull requests · Pull request reviews · Pushes</p>
          <p className="mt-1">
            Every delivery is checked against GitHub&apos;s signature before it is recorded, so only
            real events from the repo land here.
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-border/60 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Pull-request activity
          </p>
          <span className="text-[11px] text-muted-foreground">
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
        </div>

        {!canView ? (
          <p className="mt-2 text-[12px] text-muted-foreground">
            Webhook activity is visible to admins, in Settings.
          </p>
        ) : events.length ? (
          <div className="mt-1">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex flex-wrap items-baseline gap-2 border-b border-border/40 py-1.5 text-[12px] last:border-0"
              >
                <span className="font-mono text-[11px] text-muted-foreground">
                  {event.pr_number ? `#${event.pr_number}` : event.event_type}
                </span>
                <span className="text-foreground">{event.pr_title || event.event_type}</span>
                <span className="text-muted-foreground">
                  {event.action}
                  {event.merged ? " · merged" : ""}
                </span>
                {event.actor ? <span className="text-muted-foreground">by {event.actor}</span> : null}
                <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                  {relativeTime(event.received_at)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">
            No events yet. Once the webhook is added, opening a pull request shows up here within
            seconds.
          </p>
        )}
      </div>
    </section>
  );
}