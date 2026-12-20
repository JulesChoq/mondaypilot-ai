import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadSignInOptions, signInWithProvider } from "@/lib/authMfaFlow";

// The team's own identity provider (Auth0), shown only when the app has SSO turned on in
// its sign-in settings, so the button never appears on an app without it.
export default function SsoButton({ returnTo, onError }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let live = true;
    loadSignInOptions()
      .then((options) => {
        if (live) setEnabled(Boolean(options?.enable_sso_login || options?.use_workspace_sso));
      })
      .catch(() => {
        /* an unreachable sign-in config simply hides the button */
      });
    return () => {
      live = false;
    };
  }, []);

  if (!enabled) return null;

  return (
    <Button
      type="button"
      variant="outline"
      className="mb-3 h-12 w-full text-sm font-medium"
      onClick={() =>
        signInWithProvider("sso", returnTo).catch((err) =>
          onError?.(err.message || "Unable to sign in with SSO"),
        )
      }
    >
      <ShieldCheck className="mr-2 h-5 w-5" aria-hidden="true" />
      Continue with SSO
    </Button>
  );
}