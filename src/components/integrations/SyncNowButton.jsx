import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { syncMondayNow } from "@/lib/server-fns";

export default function SyncNowButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await syncMondayNow();
      setMessage(result?.message ?? "");
    } catch (error) {
      setMessage(error?.message ?? "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-3 py-1.5 text-[11px] font-medium text-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary disabled:opacity-60"
      >
        <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} strokeWidth={1.8} />
        {busy ? "Syncing…" : "Sync now"}
      </button>
      {message ? (
        <span className="font-mono text-[11px] tracking-tight text-muted-foreground">{message}</span>
      ) : null}
    </span>
  );
}