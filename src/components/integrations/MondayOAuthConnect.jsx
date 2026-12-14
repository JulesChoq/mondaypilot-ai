import { Loader2, Unplug } from "lucide-react";
import MondayOAuthSetup from "@/components/integrations/MondayOAuthSetup";
import useMondayOAuth from "@/components/integrations/useMondayOAuth";

export default function MondayOAuthConnect(props) {
  const connection = useMondayOAuth(props);
  const { status, loading, busy, authUrl, feedback, hasError } = connection;
  if (loading) return (
    <p role="status" className="flex items-center gap-2 text-[11px] text-muted-foreground">
      <Loader2 className="h-3 w-3 animate-spin" />Checking Monday connection…
    </p>
  );
  if (!status) return <p role="alert" className="text-[11px] text-destructive">{feedback}</p>;

  return (
    <div className={status.connected
      ? "space-y-2 rounded-xl border border-primary/25 bg-primary/[0.06] p-3"
      : "space-y-2 rounded-xl border border-border/70 bg-secondary/30 p-3"}>
      {status.connected ? (
        <>
          <p className="text-[12px] text-foreground/90">Connected as <span className="font-medium">{status.accountName || "your Monday account"}</span></p>
          {status.canManage ? (
            <button type="button" onClick={connection.disconnect} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-3 py-1.5 text-[11px] text-foreground hover:border-destructive/40 hover:text-destructive disabled:opacity-60">
              <Unplug className="h-3 w-3" strokeWidth={1.8} />{busy ? "Working…" : "Disconnect"}
            </button>
          ) : null}
        </>
      ) : <MondayOAuthSetup status={status} busy={busy} authUrl={authUrl} onConnect={connection.connect} onError={connection.setError} />}
      {feedback ? <p role={hasError ? "alert" : "status"} className={hasError ? "text-[11px] text-destructive" : "text-[11px] text-muted-foreground"}>{feedback}</p> : null}
    </div>
  );
}