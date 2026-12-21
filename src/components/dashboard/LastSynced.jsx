import { History } from "lucide-react";
import { relativeTime } from "@/lib/format";

export default function LastSynced({ lastSync }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {lastSync?.created_date ? (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-tight text-muted-foreground">
          <History className="h-3 w-3" strokeWidth={1.8} />
          Updated {relativeTime(lastSync.created_date)}
        </span>
      ) : null}
    </span>
  );
}