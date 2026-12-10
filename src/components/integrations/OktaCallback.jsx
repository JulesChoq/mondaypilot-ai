import { useState } from "react";
import { Check, Copy } from "lucide-react";

const APP_ID = import.meta.env.VITE_BASE44_APP_ID;

const CALLBACK = APP_ID ? `https://app.base44.com/api/apps/${APP_ID}/auth/sso/callback` : null;

export default function OktaCallback() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CALLBACK);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-lg border border-border/70 bg-secondary/40 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.12em]">Sign-in redirect URI</span>
        {CALLBACK ? (
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-full border border-border/70 px-2 py-1 text-[10px] text-foreground/80 transition-colors duration-300 hover:border-primary/40 hover:text-primary"
          >
            {copied ? <Check className="h-3 w-3" strokeWidth={2} /> : <Copy className="h-3 w-3" strokeWidth={1.8} />}
            {copied ? "Copied" : "Copy"}
          </button>
        ) : null}
      </div>
      <p className="mt-1.5 break-all font-mono text-[10px] leading-relaxed text-foreground/80">
        {CALLBACK ?? "Shown beside SSO in the app's Authentication settings."}
      </p>
    </div>
  );
}