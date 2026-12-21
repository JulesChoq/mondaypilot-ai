import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/shell/AppShell";
import StatCard from "@/components/dashboard/StatCard";
import BoardCard from "@/components/dashboard/BoardCard";
import DailyBriefCard from "@/components/dashboard/DailyBriefCard";
import LastSynced from "@/components/dashboard/LastSynced";
import SyncNowButton from "@/components/integrations/SyncNowButton";
import SetupNotice from "@/components/dashboard/SetupNotice";
import DepartmentNotice from "@/components/dashboard/DepartmentNotice";
import PreviewFloater from "@/components/shell/PreviewFloater";
import { usePreviewDepartment } from "@/lib/previewDepartment";
import useAuthedData from "@/lib/useAuthedData";
import { getDashboard } from "@/lib/server-fns";
import { SCORE_COLORS, breakdownSegments } from "@/lib/status";

export const Route = createFileRoute("/_authed/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "MondayPilot · Project Hub" },
      {
        name: "description",
        content: "Live metrics across every Monday.com board, with a daily AI brief on top of the data.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { preview, setPreview } = usePreviewDepartment();
  const { data, loading, error, reload } = useAuthedData(
    () => getDashboard({ data: { department: preview } }),
    [preview],
  );

  // The daily sync writes a sync log entry: reload the dashboard when one lands.
  useEffect(() => {
    const unsubscribe = base44.entities.SyncLog.subscribe((event) => {
      if (event?.type === "create") reload();
    });
    return unsubscribe;
  }, [reload]);
  const boards = (data?.boards ?? []).map((board) => ({
    id: board.monday_board_id,
    name: board.name,
    itemCount: board.item_count ?? 0,
    score: board.health?.score ?? 0,
    healthLabel: board.health?.label ?? "",
    statuses: breakdownSegments(board.status_breakdown),
    conflicts: board.conflicts ?? [],
  }));
  const kpis = data?.kpis;
  const viewer = data?.viewer;
  const pageTitle = !viewer
    ? "Dashboard"
    : viewer.isAdmin
      ? "Company Portfolio"
      : "Department Project Hub";
  const noDepartment = Boolean(viewer && !viewer.isAdmin && !viewer.department);
  const needsSetup = !loading && !error && boards.length === 0 && !noDepartment && !preview;

  return (
    <AppShell
      status={boards.length > 0 ? "Live data" : noDepartment ? "No department" : "Setup needed"}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Overview</p>
          <h1 className="mt-2 font-display text-[32px] leading-[1.05] tracking-tight sm:text-[42px]">
            {pageTitle}
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            Every ongoing project in one place, so you always know what's moving and what needs attention.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PreviewFloater />
          {data?.viewer?.isAdmin ? <SyncNowButton /> : null}
          <LastSynced lastSync={data?.lastSync} />
        </div>
      </div>

      {preview ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/[0.06] px-4 py-2">
          <p className="text-[12px] text-foreground">
            Previewing the {preview} view — exactly what a {preview} team member sees.
          </p>
          <button
            type="button"
            onClick={() => setPreview("")}
            className="text-[12px] font-medium text-primary underline-offset-4 hover:underline"
          >
            Exit preview
          </button>
        </div>
      ) : null}

      {error ? (
        <p className="panel mt-8 p-5 text-[13px] text-muted-foreground">{error}</p>
      ) : null}

      {loading ? (
        <>
          <div className="panel mt-8 h-[260px] animate-pulse" />
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="panel h-[136px] animate-pulse" />
            ))}
          </div>
        </>
      ) : null}

      {needsSetup ? (
        <div className="mt-8">
          <SetupNotice />
        </div>
      ) : null}

      {!loading && noDepartment ? (
        <div className="mt-8">
          <DepartmentNotice />
        </div>
      ) : null}

      {!loading && boards.length > 0 ? (
        <>
          <div className="mt-8">
            <DailyBriefCard brief={data?.brief} />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              label="Project score"
              value={kpis?.score ?? 0}
              trend={kpis?.scoreLabel}
              hint={`${kpis?.items ?? 0} items across ${boards.length} connected boards`}
              accent={SCORE_COLORS[kpis?.scoreLabel] ?? "#2563eb"}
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

          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Boards
              </h2>
              <span className="text-[11px] text-muted-foreground">{boards.length} connected</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {boards.map((board) => (
                <BoardCard key={board.id} board={board} />
              ))}
            </div>
          </section>
        </>
      ) : null}
    </AppShell>
  );
}