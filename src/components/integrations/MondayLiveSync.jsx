import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { enableMondayWebhooks, getMondayWebhookStatus } from "@/lib/server-fns";

export default function MondayLiveSync() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getMondayWebhookStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  const live = Boolean(status && status.boards > 0 && status.liveBoards === status.boards);

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await enableMondayWebhooks();
      setStatus(await getMondayWebhookStatus());
      setMessage(
        result.failed
          ? `${result.created} subscriptions added, ${result.failed} failed`
          : `Live sync on for ${result.boards} ${result.boards === 1 ? "board" : "boards"}`,
      );
    } catch (error) {
      setMessage(error?.message ?? "Could not turn on live sync");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5 border-t border-border/60 pt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Radio className={`h-3 w-3 ${live ? "text-primary" : ""}`} strokeWidth={1.8} />
          {live
            ? `Live sync on · ${status.liveBoards} ${status.liveBoards === 1 ? "board" : "boards"}`
            : status?.liveBoards
              ? `Live sync on ${status.liveBoards} of ${status.boards} boards`
              : "Live sync off"}
        </span>
        {!live ? (
          <button
            type="button"
            onClick={enable}
            disabled={busy}
            className="rounded-full border border-border/80 bg-card/60 px-3 py-1.5 text-[11px] text-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary disabled:opacity-60"
          >
            {busy ? "Connecting…" : "Turn on"}
          </button>
        ) : null}
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {message ??
          "With live sync on, Monday calls this app whenever an item is created, renamed, moved or deleted, and the boards re-sync within a minute."}
      </p>
    </div>
  );
}