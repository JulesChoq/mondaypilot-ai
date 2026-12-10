import { useState } from "react";
import { KeyRound } from "lucide-react";
import { syncMondayNow } from "@/lib/server-fns";

export default function SetupNotice({ onSynced }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await syncMondayNow();
      if (result?.status === "error") setMessage(result.message ?? "Sync failed");
      else onSynced?.();
    } catch (error) {
      setMessage(error?.message ?? "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel grain relative overflow-hidden p-8">
      <div className="flex items-start gap-4">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
          <KeyRound className="h-4 w-4 text-primary" strokeWidth={1.7} />
        </span>
        <div className="max-w-2xl">
          <h2 className="font-display text-[26px] leading-tight tracking-tight">
            One key and your boards appear here
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            MondayPilot reads your projects and tasks through the Monday API. Add your personal API
            token as the secret named{" "}
            <span className="font-mono text-foreground/80">MONDAY_API_TOKEN</span> in the app's Secrets
            page, then run a sync.
          </p>
          <ol className="mt-4 space-y-1.5 text-[12px] text-muted-foreground">
            <li>1. In Monday, open your avatar menu → Developers → My access tokens.</li>
            <li>2. Copy the token and save it in Secrets as MONDAY_API_TOKEN.</li>
            <li>3. Come back and press Sync boards.</li>
          </ol>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60"
            >
              {busy ? "Syncing…" : "Sync boards"}
            </button>
            {message ? (
              <span className="text-[11px] text-muted-foreground">{message}</span>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}