import { CheckCircle2, KeyRound, Loader2, RefreshCw } from "lucide-react";
import useMondayToken from "@/components/integrations/useMondayToken";

export default function MondayTokenConnect({ onSynced }) {
  const { data, loading, error, reload, busy, sync, feedback, syncError } = useMondayToken(onSynced);
  const problem = error || data?.error || syncError;
  return (
    <div className="space-y-2 rounded-xl border border-border/70 bg-secondary/30 p-3">
      <p className="flex items-center gap-2 text-[12px] text-foreground">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : data?.connected ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> : <KeyRound className="h-3.5 w-3.5" />}
        {loading ? "Checking personal API token…" : data?.connected ? `Connected as ${data.accountName}` : "Personal API token connection"}
      </p>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {data?.configured
          ? "Uses the saved personal token tied to your Monday user. No OAuth sign-in or developer app is needed."
          : "The app owner needs to save a Monday personal API token as MONDAY_API_TOKEN before syncing."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => reload()} disabled={loading || busy} className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-3 py-1.5 text-[11px] text-foreground hover:border-primary/40 disabled:opacity-60">
          <RefreshCw className="h-3 w-3" />Check connection
        </button>
        {data?.connected && data.canManage ? (
          <button type="button" onClick={() => sync()} disabled={busy || loading} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground disabled:opacity-60">
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}{busy ? "Syncing boards…" : "Sync boards"}
          </button>
        ) : null}
      </div>
      {problem ? <p role="alert" className="text-[11px] text-destructive">{problem}</p> : null}
      {feedback ? <p role="status" className="text-[11px] text-muted-foreground">{feedback}</p> : null}
    </div>
  );
}