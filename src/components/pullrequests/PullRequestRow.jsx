import { Check, ExternalLink, Loader2 } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { approvePullRequest } from "@/lib/server-fns";

export default function PullRequestRow({ pull, required, onApproved }) {
  const approve = useServerFn(approvePullRequest);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const approved = pull.approvals >= required;
  const canApprove = !approved && !pull.isMine;

  const submit = async () => {
    setBusy(true);
    setMessage("");
    try {
      await approve({ data: { number: pull.number, comment: note } });
      setNote("");
      setMessage("Approved on GitHub");
      onApproved();
    } catch (error) {
      setMessage(error?.message ?? "GitHub refused the approval");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-border/50 py-3 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[11px] text-muted-foreground">#{pull.number}</span>
            <a
              href={pull.url}
              target="_blank"
              rel="noreferrer"
              className="text-[13px] font-medium tracking-tight hover:underline"
            >
              {pull.title}
            </a>
            <ExternalLink className="h-3 w-3 text-muted-foreground" strokeWidth={1.8} />
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {pull.author} · {pull.head} → {pull.base} · {pull.approvals} of {required} approval
            {required === 1 ? "" : "s"}
            {pull.draft ? " · draft" : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canApprove ? (
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Note (optional)"
              maxLength={1000}
              className="h-8 w-40 text-[12px]"
            />
          ) : null}

          {approved ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-primary">
              <Check className="h-3 w-3" strokeWidth={2.4} />
              Approved
            </span>
          ) : pull.isMine ? (
            <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Your PR
            </span>
          ) : (
            <Button size="sm" onClick={submit} disabled={busy} className="h-8 gap-1.5 text-[12px]">
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
              )}
              Approve
            </Button>
          )}
        </div>
      </div>

      {pull.changesRequested ? (
        <p className="mt-1.5 text-[11px] text-destructive">Changes were requested on this PR</p>
      ) : null}
      {message ? <p className="mt-1.5 text-[11px] text-muted-foreground">{message}</p> : null}
    </div>
  );
}