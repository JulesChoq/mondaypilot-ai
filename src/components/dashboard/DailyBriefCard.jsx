import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Sunrise } from "lucide-react";
import { generateDailyBrief } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import { relativeTime } from "@/lib/format";

const MAX_AGE_MS = 8 * 60 * 60 * 1000;
// Briefs written before the holiday-deadline brief replaced the old portfolio summary.
const HOLIDAY_BRIEF_SINCE = Date.parse("2026-12-21T00:00:00Z");

const isStale = (brief) => {
  const time = brief?.generated_at ? new Date(brief.generated_at).getTime() : NaN;
  if (!Number.isFinite(time) || time < HOLIDAY_BRIEF_SINCE) return true;
  return Date.now() - time > MAX_AGE_MS;
};

const normaliseActions = (actions = []) =>
  actions.map((action) =>
    typeof action === "string" ? { title: action, detail: "", board: "" } : action,
  );

export default function DailyBriefCard({ brief: initialBrief }) {
  const { user, isLoadingAuth } = useAuth();
  const isAdmin = user?.role === "admin";
  const [brief, setBrief] = useState(initialBrief ?? null);
  const [busy, setBusy] = useState(false);
  const requested = useRef(false);

  const generate = useCallback(async () => {
    setBusy(true);
    try {
      const next = await generateDailyBrief();
      if (next) setBrief(next);
    } catch {
      /* rewriting the shared brief is admin-only */
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (isLoadingAuth || !isAdmin) return;
    if (requested.current) return;
    if (!brief || isStale(brief)) {
      requested.current = true;
      generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoadingAuth, isAdmin]);

  const actions = normaliseActions(brief?.actions);

  return (
    <section className="panel relative overflow-hidden p-6 lg:p-7">
      <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-primary/[0.09] blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          <Sunrise className="h-3.5 w-3.5 text-primary" strokeWidth={1.9} />
          Holiday deadline brief
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] tracking-tight text-muted-foreground">
            {brief?.generated_at ? `generated ${relativeTime(brief.generated_at)}` : busy ? "writing…" : "not written yet"}
          </span>
          {isAdmin ? (
            <button
              type="button"
              onClick={generate}
              disabled={busy}
              aria-label="Rewrite the brief"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} strokeWidth={2} />
            </button>
          ) : null}
        </div>
      </div>

      {!brief ? (
        <div className="relative mt-5 space-y-3">
          <div className="h-7 w-2/3 animate-pulse rounded-lg bg-secondary" />
          <div className="h-3 w-full animate-pulse rounded bg-secondary/70" />
          <div className="h-3 w-11/12 animate-pulse rounded bg-secondary/70" />
          <p className="pt-1 text-[12px] text-muted-foreground">
            {busy
              ? "Checking every due date against the holiday calendar…"
              : "Your brief could not be written right now. Use the refresh button to try again."}
          </p>
        </div>
      ) : (
        <div className="relative">
          <h2 className="mt-4 max-w-2xl font-display text-[26px] leading-[1.15] tracking-tight sm:text-[32px]">
            {brief.headline}
          </h2>

          <div className="mt-3 max-w-2xl space-y-2">
            {String(brief.summary ?? "")
              .split(/\n+/)
              .filter(Boolean)
              .map((paragraph, index) => (
                <p key={index} className="text-[13.5px] leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
          </div>

          {actions.length > 0 ? (
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {actions.map((action, index) => (
                <li
                  key={`${action.title}-${index}`}
                  className="flex gap-3 rounded-xl border border-border/60 bg-background/50 px-3.5 py-3"
                >
                  <span className="mt-0.5 font-mono text-[10px] leading-4 text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium leading-snug tracking-tight">{action.title}</p>
                    {action.detail ? (
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{action.detail}</p>
                    ) : null}
                    {action.board ? (
                      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground/80">
                        {action.board}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </section>
  );
}