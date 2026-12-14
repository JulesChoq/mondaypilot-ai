import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Table2 } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import ApiSourceCard from "@/components/integrations/ApiSourceCard";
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
    <AppShell status="2 integrations">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Wiring</p>
        <h1 className="mt-2 font-display text-[36px] tracking-tight">Integrations</h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          Monday supplies the boards, WhatsApp carries the analyst to your phone, and a public
          holiday API feeds the due-date checks. Sign-in and the repository are configured in
          Settings.
        </p>
      </div>

      <div className="mt-8 grid gap-3 md:grid-cols-2">
        <IntegrationCard
          icon={Table2}
          title="Monday.com"
          subtitle="Boards and items"
          status={monday?.mondayConfigured ? "connected" : "setup"}
        >
          <p>
            {monday?.mondayConfigured
              ? `${monday.boardCount} ${monday.boardCount === 1 ? "board" : "boards"} mirrored · synced ${relativeTime(monday.lastSync?.created_date)}`
              : "Connect your Monday account below, or save a personal API token as MONDAY_API_TOKEN in Secrets."}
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
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[22px] tracking-tight">API data sources</h2>
          <span className="text-[11px] text-muted-foreground">
            Read-only · no credentials to manage
          </span>
        </div>
        <div className="mt-3">
          <ApiSourceCard source={holidays} />
        </div>
      </div>
    </AppShell>
  );
}