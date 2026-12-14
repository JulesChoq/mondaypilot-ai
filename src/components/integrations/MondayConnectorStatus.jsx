import { CheckCircle2, Loader2, Plug } from "lucide-react";
import useAuthedData from "@/lib/useAuthedData";
import { getMondayConnection } from "@/lib/server-fns";

export default function MondayConnectorStatus() {
  const { data, loading, error } = useAuthedData(getMondayConnection);
  const problem = error || data?.error;

  return (
    <div className="space-y-1.5 rounded-xl border border-border/70 bg-secondary/30 p-3">
      <p className="flex items-center gap-2 text-[12px] text-foreground">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : data?.connected ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> : <Plug className="h-3.5 w-3.5" />}
        {loading ? "Checking the Monday.com connector…" : data?.connected ? `Connected as ${data.accountName}` : "Monday.com connector not connected"}
      </p>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {data?.connected
          ? "Boards are read through the shared Monday.com connector and refresh themselves when Monday sends a change."
          : "Connect the Monday.com connector for this app; its shared account then supplies every board and item."}
      </p>
      {problem ? <p role="alert" className="text-[11px] text-destructive">{problem}</p> : null}
    </div>
  );
}