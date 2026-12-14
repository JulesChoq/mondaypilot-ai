import { KeyRound } from "lucide-react";
import SsoCallback from "@/components/integrations/SsoCallback";

export default function SsoSettings({ sso }) {
  return (
    <section className="panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
            <KeyRound className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="text-[13px] font-medium tracking-tight">Single sign-on</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Auth0 via OIDC</p>
          </div>
        </div>
        <span
          className={[
            "shrink-0 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.12em]",
            sso?.configured
              ? "bg-primary/12 text-primary"
              : "border border-border/70 text-muted-foreground",
          ].join(" ")}
        >
          {sso?.configured ? "Configured" : "Not configured"}
        </span>
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
        Sign-in belongs to the platform, so the app cannot switch SSO on by itself. Everything on
        the app's side of the setup sits here; the last toggle lives in the dashboard's
        Authentication settings.
      </p>

      <div className="mt-3">
        <SsoCallback />
      </div>

      {sso?.discoveryUrl ? (
        <div className="mt-2 rounded-lg border border-border/70 bg-secondary/40 p-2.5">
          <span className="text-[10px] uppercase tracking-[0.12em]">Discovery URL</span>
          <p className="mt-1.5 break-all font-mono text-[10px] leading-relaxed text-foreground/80">
            {sso.discoveryUrl}
          </p>
        </div>
      ) : null}

      <ol className="mt-3 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <li>1. In Auth0, create a Regular Web Application and add the callback URL above.</li>
        <li>
          2. Copy its client ID and secret, and your tenant's discovery URL
          (https://your-tenant.auth0.com/.well-known/openid-configuration).
        </li>
        <li>
          3. In the dashboard open Settings → Authentication, press Set Up beside SSO, choose
          Advanced / Manual Configuration and paste them.
        </li>
        <li>4. Enable SSO — invited people can then sign in through Auth0.</li>
      </ol>
    </section>
  );
}