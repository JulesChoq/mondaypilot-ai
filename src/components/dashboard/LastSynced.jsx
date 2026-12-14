import { History } from "lucide-react";
import { relativeTime } from "@/lib/format";

export default function LastSynced({ lastSync, live = false }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {live ? (
        <span
          title="Monday sends a webhook on every change, so this view re-syncs automatically."
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-primary"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          Webhook live
        </span>
      ) : null}
      {lastSync?.created_date ? (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-tight text-muted-foreground">
          <History className="h-3 w-3" strokeWidth={1.8} />
          Updated {relativeTime(lastSync.created_date)}
        </span>
      ) : null}
    </span>
  );
}