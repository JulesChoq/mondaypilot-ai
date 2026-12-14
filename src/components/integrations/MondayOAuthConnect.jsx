import { useEffect, useState } from "react";
import { Copy, PlugZap, Unplug } from "lucide-react";
import { disconnectMonday, getMondayConnection, startMondayOAuth } from "@/lib/server-fns";

export default function MondayOAuthConnect() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getMondayConnection()
      .then(setStatus)
      .catch(() => setStatus(null));
    if (new URLSearchParams(window.location.search).get("monday") === "error") {
      setMessage("Monday did not finish the connection — try again.");
    }
  }, []);

  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const { url } = await startMondayOAuth();
      window.location.href = url;
    } catch (error) {
      setMessage(error?.message ?? "Could not start the Monday sign-in");
      setBusy(false);
    }
  };

  const disconnect = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await disconnectMonday();
      setStatus(await getMondayConnection());
      setMessage("Disconnected. The personal token in Secrets is used again.");
    } catch (error) {
      setMessage(error?.message ?? "Could not disconnect");
    } finally {
      setBusy(false);
    }
  };

  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(status.redirectUri);
      setCopied(true);
    } catch {
      setMessage("Copy the redirect URL manually.");
    }
  };

  if (!status) return null;

  if (status.connected) {
    return (
      <div className="space-y-1.5 rounded-xl border border-primary/25 bg-primary/[0.06] p-3">
        <p className="text-[12px] text-foreground/90">
          Connected as{" "}
          <span className="font-medium">{status.accountName || "your Monday account"}</span>
        </p>
        {status.canManage ? (
          <button
            type="button"
            onClick={disconnect}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/60 px-3 py-1.5 text-[11px] text-foreground transition-colors duration-300 hover:border-destructive/40 hover:text-destructive disabled:opacity-60"
          >
            <Unplug className="h-3 w-3" strokeWidth={1.8} />
            {busy ? "Working…" : "Disconnect"}
          </button>
        ) : null}
        {message ? <p className="text-[11px] text-muted-foreground">{message}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-border/70 bg-secondary/30 p-3">
      <p className="text-[12px] leading-relaxed">
        {status.oauthConfigured
          ? "Sign in once and the app keeps its own Monday access, separate from any personal token."
          : "Create an app in Monday (Developers → My Apps), add the redirect URL below, then save its client ID and secret in Secrets as MONDAY_CLIENT_ID and MONDAY_CLIENT_SECRET."}
      </p>
      {!status.oauthConfigured ? (
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-md border border-border/70 bg-card/70 px-2 py-1.5 font-mono text-[10px] text-foreground/80">
            {status.redirectUri}
          </code>
          <button
            type="button"
            onClick={copyRedirect}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/80 bg-card/60 px-2.5 py-1.5 text-[11px] text-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary"
          >
            <Copy className="h-3 w-3" strokeWidth={1.8} />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}
      {status.oauthConfigured && status.canManage ? (
        <button
          type="button"
          onClick={connect}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60"
        >
          <PlugZap className="h-3 w-3" strokeWidth={1.8} />
          {busy ? "Opening Monday…" : "Connect Monday"}
        </button>
      ) : null}
      {status.oauthConfigured && !status.canManage ? (
        <p className="text-[11px] text-muted-foreground">Ask an admin to connect Monday.</p>
      ) : null}
      {message ? <p className="text-[11px] text-muted-foreground">{message}</p> : null}
    </div>
  );
}