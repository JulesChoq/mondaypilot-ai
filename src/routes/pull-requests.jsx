import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/shell/AppShell";
import PullRequestList from "@/components/pullrequests/PullRequestList";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/pull-requests")({
  ssr: false,
  head: () => ({ meta: [{ title: "Pull requests · MondayPilot" }] }),
  component: PullRequestsPage,
});

function PullRequestsPage() {
  const { user, isLoadingAuth } = useAuth();
  const admin = user?.role === "admin";

  return (
    <AppShell status="Pull requests">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Review</p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.05] tracking-tight sm:text-[42px]">
          Pull requests
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          Approve the changes waiting on the repository. Approvals post to GitHub as the connected
          account, so a pull request that account opened has to be approved by someone else.
        </p>
      </div>

      {isLoadingAuth ? (
        <p className="mt-8 text-[12px] text-muted-foreground">Loading…</p>
      ) : admin ? (
        <PullRequestList />
      ) : (
        <section className="panel mt-8 p-6 text-[12px] leading-relaxed text-muted-foreground">
          This page is for admins only. Ask an admin if a pull request needs approving.
        </section>
      )}
    </AppShell>
  );
}