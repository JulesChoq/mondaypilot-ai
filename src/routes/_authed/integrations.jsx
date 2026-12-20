import { createFileRoute } from "@tanstack/react-router";
import { Table2 } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import ApiSourceCard from "@/components/integrations/ApiSourceCard";
import LastSynced from "@/components/dashboard/LastSynced";
import MondayLiveSync from "@/components/integrations/MondayLiveSync";
import MondayConnectorStatus from "@/components/integrations/MondayConnectorStatus";
import AddIntegrationDialog from "@/components/integrations/AddIntegrationDialog";
import GithubPipeline from "@/components/integrations/GithubPipeline";
import useAuthedData from "@/lib/useAuthedData";
import { getGithubPipeline, getHolidays, getIntegrationStatus } from "@/lib/server-fns";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/_authed/integrations")({
  ssr: false,

  head: () => ({ meta: [{ title: "Integrations · MondayPilot" }] }),
  component: Integrations,
});

function Integrations() {
  const status = useAuthedData(getIntegrationStatus);
  const holidays = useAuthedData(getHolidays);
  const pipeline = useAuthedData(getGithubPipeline);
  const monday = status.data;

  return (
    <AppShell status="1 integration">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Wiring</p>
          <h1 className="mt-2 font-display text-[36px] tracking-tight">Integrations</h1>
        </div>
        <AddIntegrationDialog />
      </div>
      <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
        Monday supplies the boards, and a public holiday API feeds the due-date checks. The
        repository is configured in Settings.
      </p>

      <div className="mt-8 grid gap-3">
        <IntegrationCard
          icon={Table2}
          title="Monday.com"
          subtitle="Boards and items · Shared connector"
          status={monday?.mondayConfigured ? "connected" : "setup"}
        >
          <p>
            {monday?.mondayConfigured
              ? monday.boardCount > 0
                ? `${monday.boardCount} ${monday.boardCount === 1 ? "board" : "boards"} mirrored · updated ${relativeTime(monday.lastSync?.created_date)}`
                : "Connected · turn on live sync below to mirror your boards"
              : "Connect the shared Monday.com connector to pull your boards."}
          </p>
          <p>
            Read through Monday's GraphQL API, then written into the app's own board and item
            records so the dashboard and the analyst read the same source.
          </p>
          <div className="pt-1">
            <MondayConnectorStatus />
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
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[22px] tracking-tight">GitHub pipeline</h2>
          <span className="text-[11px] text-muted-foreground">
            Backup · pull-request gate · webhook
          </span>
        </div>
        <div className="mt-3">
          <GithubPipeline pipeline={pipeline} />
        </div>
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