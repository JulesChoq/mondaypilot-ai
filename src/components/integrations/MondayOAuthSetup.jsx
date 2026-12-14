import { useState } from "react";
import { Copy, ExternalLink, PlugZap } from "lucide-react";

export default function MondayOAuthSetup({ status, busy, authUrl, onConnect, onError }) {
  const [copied, setCopied] = useState(false);
  const copyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(status.redirectUri);
      setCopied(true);
    } catch {
      onError("Copy the redirect URL manually from the field above.");
    }
  };
  return (
    <div className="space-y-2">
      <p className="text-[12px] leading-relaxed">
        {status.oauthConfigured
          ? "Sign in once and the app keeps its own Monday access, separate from any personal token."
          : "Create an app in Monday (Developers → My Apps), add the redirect URL below, then save its client ID and secret in Secrets as MONDAY_CLIENT_ID and MONDAY_CLIENT_SECRET."}
      </p>
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Redirect URL to register in Monday</p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 break-all rounded-md border border-border/70 bg-card/70 px-2 py-1.5 font-mono text-[10px] text-foreground/80">{status.redirectUri}</code>
          <button type="button" onClick={copyRedirect} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/80 bg-card/60 px-2.5 py-1.5 text-[11px] text-foreground hover:border-primary/40 hover:text-primary">
            <Copy className="h-3 w-3" strokeWidth={1.8} />{copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      {status.oauthConfigured && status.canManage ? (
        <button type="button" onClick={onConnect} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground disabled:opacity-60">
          <PlugZap className="h-3 w-3" strokeWidth={1.8} />{busy ? "Opening Monday…" : "Connect Monday"}
        </button>
      ) : null}
      {status.oauthConfigured && !status.canManage ? <p className="text-[11px] text-muted-foreground">Ask an admin to connect Monday.</p> : null}
      {authUrl ? (
        <a href={authUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-primary underline underline-offset-2">
          <ExternalLink className="h-3 w-3" strokeWidth={1.8} />Open Monday sign-in
        </a>
      ) : null}
    </div>
  );
}