import { useEffect, useState } from "react";
import { Copy, ExternalLink, PlugZap, Unplug } from "lucide-react";
import { disconnectMonday, getMondayConnection, startMondayOAuth } from "@/lib/server-fns";

export default function MondayOAuthConnect() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [copied, setCopied] = useState(false);
  const [authUrl, setAuthUrl] = useState("");

  useEffect(() => {
    const load = () =>
      getMondayConnection()
        .then(setStatus)
        .catch(() => setStatus(null));
    load();

    const outcome = new URLSearchParams(window.location.search).get("monday");
    if (outcome === "error") setMessage("Monday did not finish the connection — try again.");
    if (outcome === "connected") setMessage("Monday is connected.");

    // The sign-in finishes in its own tab, so re-read the connection when this page regains focus.
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const { url } = await startMondayOAuth();
      // Monday's sign-in page refuses to render inside a frame, so it opens in its own tab.
      const opened = window.open(url, "_blank");
      if (opened) {
        opened.opener = null;
        setMessage("Finish signing in to Monday in the new tab, then come back here.");
      } else {
        setAuthUrl(url);
        setMessage("Your browser blocked the new tab — use the link below to sign in.");
      }
    } catch (error) {
      setMessage(error?.message ?? "Could not start the Monday sign-in");
    } finally {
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
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Redirect URL to register in Monday
        </p>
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
      </div>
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
      {authUrl ? (
        <a
          href={authUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary underline underline-offset-2"
        >
          <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
          Open Monday sign-in
        </a>
      ) : null}
      {message ? <p className="text-[11px] text-muted-foreground">{message}</p> : null}
    </div>
  );
}