import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/shell/AppShell";
import StatCard from "@/components/dashboard/StatCard";
import BoardCard from "@/components/dashboard/BoardCard";
import RecentItems from "@/components/dashboard/RecentItems";
import HolidayTasks from "@/components/dashboard/HolidayTasks";
import AssistantTeaser from "@/components/dashboard/AssistantTeaser";
import SyncButton from "@/components/dashboard/SyncButton";
import SetupNotice from "@/components/dashboard/SetupNotice";
import useAuthedData from "@/lib/useAuthedData";
import { getDashboard } from "@/lib/server-fns";
import { SCORE_COLORS, breakdownSegments } from "@/lib/status";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "MondayPilot · Board intelligence" },
      {
        name: "description",
        content: "Live metrics across every Monday.com board, with an AI analyst on top of the data.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data, loading, error, reload } = useAuthedData(getDashboard);
  const boards = (data?.boards ?? []).map((board) => ({
    id: board.monday_board_id,
    name: board.name,
    itemCount: board.item_count ?? 0,
    score: board.health?.score ?? 0,
    healthLabel: board.health?.label ?? "",
    statuses: breakdownSegments(board.status_breakdown),
    holidays: board.holidays ?? [],
  }));
  const kpis = data?.kpis;
  const needsSetup = !loading && !error && boards.length === 0;

  return (
    <AppShell status={boards.length > 0 ? "Live data" : "Setup needed"}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Overview</p>
          <h1 className="mt-2 font-display text-[38px] leading-[1.05] tracking-tight sm:text-[46px]">
            Board intelligence
          </h1>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            Every Monday board, its projects and tasks — in one calm place.
          </p>
        </div>
        {data?.configured ? <SyncButton onSynced={reload} lastSync={data?.lastSync} /> : null}
      </div>

      {error ? (
        <p className="panel mt-8 p-5 text-[13px] text-muted-foreground">{error}</p>
      ) : null}

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="panel h-[136px] animate-pulse" />
          ))}
        </div>
      ) : null}

      {needsSetup ? (
        <div className="mt-8">
          <SetupNotice onSynced={reload} />
        </div>
      ) : null}

      {!loading && boards.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              label="Project score"
              value={kpis?.score ?? 0}
              trend={kpis?.scoreLabel}
              hint={`${kpis?.items ?? 0} items across ${boards.length} connected boards`}
              accent={SCORE_COLORS[kpis?.scoreLabel] ?? "#c7f464"}
            />
            <StatCard
              label="In progress"
              value={kpis?.working ?? 0}
              hint="Active work right now"
              accent="#fdab3d"
            />
            <StatCard
              label="Stuck"
              value={kpis?.stuck ?? 0}
              hint="Blocked, waiting or on hold"
              accent="#e2445c"
            />
            <StatCard
              label="Done"
              value={kpis?.done ?? 0}
              trend={`${kpis?.completion ?? 0}%`}
              hint="Completion across all boards"
              accent="#00c875"
            />
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-12">
            <section className="lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Boards
                </h2>
                <span className="text-[11px] text-muted-foreground">{boards.length} connected</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {boards.map((board) => (
                  <BoardCard key={board.id} board={board} />
                ))}
              </div>
            </section>

            <aside className="space-y-3 lg:col-span-4">
              <AssistantTeaser />
            </aside>
          </div>

          {data?.holidayItems?.length ? (
            <div className="mt-4">
              <HolidayTasks items={data.holidayItems} />
            </div>
          ) : null}

          <div className="mt-4">
            <RecentItems items={data?.recentItems ?? []} />
          </div>
        </>
      ) : null}
    </AppShell>
  );
}