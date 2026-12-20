import { createFileRoute } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";

// Every page of the app sits behind the sign-in gate: a visitor with no session goes to
// /login, and a signed-in Base44 user who is not a member of this app sees the
// not-registered screen instead of any board data.
export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
});