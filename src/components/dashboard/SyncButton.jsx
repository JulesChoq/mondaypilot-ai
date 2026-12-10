import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { syncMondayNow } from "@/lib/server-fns";
import { relativeTime } from "@/lib/format";

export default function SyncButton({ onSynced, lastSync }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await syncMondayNow();
      if (result?.status === "error") setMessage(result.message ?? "Sync failed");
      else {
        setMessage(`${result.items} items from ${result.boards} boards`);
        onSynced?.();
      }
    } catch (error) {
      setMessage(error?.message ?? "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/60 px-4 py-2.5 text-[12px] text-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} strokeWidth={1.8} />
        {busy ? "Syncing…" : "Sync boards"}
      </button>
      <span className="h-4 font-mono text-[10px] tracking-tight text-muted-foreground">
        {message ?? (lastSync?.created_date ? `Synced ${relativeTime(lastSync.created_date)}` : "")}
      </span>
    </div>
  );
}