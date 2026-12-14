import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Github, KeyRound, MessageCircle, Sparkles, Table2 } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import SsoCallback from "@/components/integrations/SsoCallback";
import WhatsAppConnect from "@/components/assistant/WhatsAppConnect";
import LastSynced from "@/components/dashboard/LastSynced";
import MondayLiveSync from "@/components/integrations/MondayLiveSync";
import MondayOAuthConnect from "@/components/integrations/MondayOAuthConnect";
import useAuthedData from "@/lib/useAuthedData";
import { getHolidays, getIntegrationStatus } from "@/lib/server-fns";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/integrations")({
  ssr: false,
  head: () => ({ meta: [{ title: "Integrations · MondayPilot" }] }),
  component: Integrations,
});

function Integrations() {
  const status = useAuthedData(getIntegrationStatus);
  const holidays = useAuthedData(getHolidays);
  const monday = status.data;

  return (
    <AppShell status="5 integrations">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Wiring</p>
        <h1 className="mt-2 font-display text-[36px] tracking-tight">Integrations</h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          Five connections make this app work: Monday for the data, an AI analyst, WhatsApp for
          mobile, Auth0 for sign-in, and GitHub for the code itself.
        </p>
      </div>

      <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <IntegrationCard
          icon={Table2}
          title="Monday.com"
          subtitle="Boards and items"
          status={monday?.mondayConfigured ? "connected" : "setup"}
        >
          <p>
            {monday?.mondayConfigured
              ? `${monday.boardCount} ${monday.boardCount === 1 ? "board" : "boards"} mirrored · synced ${relativeTime(monday.lastSync?.created_date)}`
              : "Add your personal Monday API token (avatar → Developers → My access tokens) as MONDAY_API_TOKEN in the app's Secrets page."}
          </p>
          <p>
            Read through Monday's GraphQL API, then written into the app's own board and item
            records so the dashboard and the analyst read the same source.
          </p>
          <div className="pt-1">
            <MondayOAuthConnect />
          </div>
          {monday?.mondayConfigured ? (
            <>
              <div className="pt-1">
                <LastSynced lastSync={monday.lastSync} />
              </div>
              <MondayLiveSync />
            </>
          ) : null}
        </IntegrationCard>

        <IntegrationCard icon={Sparkles} title="AI analyst" subtitle="monday_analyst agent" status="connected">
          <p>
            An app agent with read access to boards, items and sync history. It answers questions
            about projects and tasks in plain language.
          </p>
          <p>
            Open the chat button in the bottom-right corner on any page — past conversations are
            kept there.
          </p>
        </IntegrationCard>

        <IntegrationCard
          icon={MessageCircle}
          title="WhatsApp"
          subtitle="Mobile channel"
          status="ready"
        >
          <p>
            The agent speaks on WhatsApp with the same instructions and the same board data, so a
            question from your phone gets the same answer as one asked here.
          </p>
          <p>
            Connect your number below — the link signs you in and opens a chat with the analyst. No
            extra credentials needed.
          </p>
          <div className="pt-1">
            <WhatsAppConnect />
          </div>
        </IntegrationCard>

        <IntegrationCard icon={KeyRound} title="Single sign-on" subtitle="Auth0 OIDC" status="setup">
          <p>
            Sign in through your own Auth0 tenant instead of a password. The app stays private either
            way: only invited people can open it.
          </p>
          <SsoCallback />
          <ol className="space-y-1">
            <li>1. In Auth0, create a Regular Web Application and add the callback URL above.</li>
            <li>
              2. From its Settings tab copy the client ID and client secret, and note your tenant
              domain (for example your-tenant.us.auth0.com).
            </li>
            <li>
              3. In this app's dashboard open Settings → Authentication, press Set Up beside SSO,
              choose Advanced / Manual Configuration, and paste the client ID, client secret, scope
              openid email profile and your discovery URL.
            </li>
            <li>
              4. The discovery URL is https://your-tenant.auth0.com/.well-known/openid-configuration,
              then enable SSO.
            </li>
          </ol>
        </IntegrationCard>

        <IntegrationCard icon={Github} title="GitHub CI/CD" subtitle="Backup and pull-request rules" status="setup">
          <p>
            The app's code is versioned to a GitHub repository through the Base44 GitHub
            integration, so every change is a reviewable commit.
          </p>
          <ol className="space-y-1">
            <li>
              1. In Workspace settings open Git, install the GitHub App on your repository and pick
              it — its default branch must be main.
            </li>
            <li>2. Protect the main branch with a ruleset that requires a pull request and one approval.</li>
            <li>3. Work on a branch, open a pull request, let a reviewer merge — that is the CI/CD gate.</li>
          </ol>
        </IntegrationCard>

        <IntegrationCard
          icon={CalendarDays}
          title="Outside data source"
          subtitle="Public holidays"
          status={holidays.data?.ok ? "connected" : "setup"}
        >
          <p>
            {holidays.loading
              ? "Calling the holiday API…"
              : holidays.data?.ok
                ? `${holidays.data.flaggedCount} ${holidays.data.flaggedCount === 1 ? "holiday clashes" : "holidays clash"} with ${holidays.data.projectCount} due ${holidays.data.projectCount === 1 ? "project" : "projects"} right now.`
                : (holidays.data?.message ?? "Holiday calendar unavailable right now.")}
          </p>
          <div className="space-y-1">
            {(holidays.data?.countries ?? []).map((country) => (
              <div key={country.code} className="flex items-baseline justify-between">
                <span>{country.name}</span>
                <span className="font-mono text-[11px] text-foreground/80">{country.code}</span>
              </div>
            ))}
          </div>
          <p>
            Public holidays from date.nager.at, matched against every item's due date on each
            dashboard load — a live third-party call, not a stored snapshot.
          </p>
        </IntegrationCard>
      </div>
    </AppShell>
  );
}