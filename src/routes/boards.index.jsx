import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/shell/AppShell";
import BoardCard from "@/components/dashboard/BoardCard";
import LastSynced from "@/components/dashboard/LastSynced";
import useAuthedData from "@/lib/useAuthedData";
import { getDashboard } from "@/lib/server-fns";
import { breakdownSegments } from "@/lib/status";

export const Route = createFileRoute("/boards/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Boards · MondayPilot" }] }),
  component: Boards,
});

function Boards() {
  const { data, loading, error } = useAuthedData(getDashboard);
  const boards = (data?.boards ?? []).map((board) => ({
    id: board.monday_board_id,
    name: board.name,
    itemCount: board.item_count ?? 0,
    score: board.health?.score ?? 0,
    healthLabel: board.health?.label ?? "",
    statuses: breakdownSegments(board.status_breakdown),
    conflicts: board.conflicts ?? [],
  }));

  return (
    <AppShell status={boards.length > 0 ? "Live data" : "Setup needed"}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Connected</p>
          <h1 className="mt-2 font-display text-[36px] tracking-tight">Boards</h1>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            Every board mirrored from Monday, with its status mix at a glance.
          </p>
        </div>
        {data?.configured ? (
          <LastSynced lastSync={data?.lastSync} live={data?.liveSync?.liveBoards > 0} />
        ) : null}
      </div>

      {error ? <p className="panel mt-8 p-5 text-[13px] text-muted-foreground">{error}</p> : null}

      {loading ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="panel h-[220px] animate-pulse" />
          ))}
        </div>
      ) : null}

      {!loading && boards.length === 0 ? (
        <p className="panel mt-8 p-5 text-[13px] text-muted-foreground">
          No boards yet — they appear after the next sync, or once live sync is turned on in Integrations.
        </p>
      ) : null}

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {boards.map((board) => (
          <BoardCard key={board.id} board={board} />
        ))}
      </div>
    </AppShell>
  );
}