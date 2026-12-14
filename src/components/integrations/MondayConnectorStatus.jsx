import { CheckCircle2, Loader2, Plug, RefreshCw } from "lucide-react";
import useMondaySync from "@/components/integrations/useMondaySync";

export default function MondayConnectorStatus({ onSynced }) {
  const { data, loading, error, reload, busy, sync, feedback, syncError } = useMondaySync(onSynced);
  const problem = error || data?.error || syncError;
  return (
    <div className="space-y-2 rounded-xl border border-border/70 bg-secondary/30 p-3">
      <p className="flex items-center gap-2 text-[12px] text-foreground">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : data?.connected ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> : <Plug className="h-3.5 w-3.5" />}
        {loading ? "Checking the Monday.com connector…" : data?.connected ? `Connected as ${data.accountName}` : "Monday.com connector not connected"}
      </p>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {data?.connected
          ? "Boards are read through the shared Monday.com connector, so no personal API token is involved."
          : "Connect the Monday.com connector for this app; its shared account then supplies every board and item."}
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