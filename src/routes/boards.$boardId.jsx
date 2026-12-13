import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import StatusBar from "@/components/dashboard/StatusBar";
import ItemsTable from "@/components/dashboard/ItemsTable";
import BoardHolidays from "@/components/boards/BoardHolidays";
import useAuthedData from "@/lib/useAuthedData";
import { getBoardDetail } from "@/lib/server-fns";
import { breakdownSegments } from "@/lib/status";
import { initials, shortDate } from "@/lib/format";

export const Route = createFileRoute("/boards/$boardId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Board · MondayPilot" }] }),
  component: BoardDetail,
});

function BoardDetail() {
  const { boardId } = Route.useParams();
  const { data, loading, error } = useAuthedData(() => getBoardDetail({ data: { boardId } }), [
    boardId,
  ]);

  const board = data?.board;
  const segments = breakdownSegments(board?.status_breakdown);
  const rows = (data?.items ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    board: item.group_title || "—",
    status: item.status_label || "No status",
    tone: undefined,
    statusLabel: item.status_label,
    owner: initials(item.owner_name),
    ownerName: item.owner_name || "Unassigned",
    due: shortDate(item.due_date),
  }));

  return (
    <AppShell status={board ? board.workspace || "Board" : undefined}>
      <Link
        to="/boards"
        className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
        All boards
      </Link>

      {loading ? <div className="panel mt-6 h-[240px] animate-pulse" /> : null}
      {error ? <p className="panel mt-6 p-5 text-[13px] text-muted-foreground">{error}</p> : null}

      {!loading && !board && !error ? (
        <p className="panel mt-6 p-5 text-[13px] text-muted-foreground">
          This board is not in the mirror yet. Run a sync from the dashboard.
        </p>
      ) : null}

      {board ? (
        <>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[34px] leading-tight tracking-tight">{board.name}</h1>
              <p className="mt-1.5 text-[12px] text-muted-foreground">
                {board.workspace || "Workspace"} · {board.item_count ?? 0} items
              </p>
            </div>
            {board.monday_url ? (
              <a
                href={board.monday_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 px-4 py-2 text-[12px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                Open in Monday
                <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
              </a>
            ) : null}
          </div>

          <div className="panel mt-6 p-5">
            <StatusBar segments={segments} height={8} />
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {segments.map((segment) => (
                <span
                  key={segment.label}
                  className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: segment.color }}
                  />
                  {segment.label}
                  <span className="text-foreground/70">{segment.count}</span>
                </span>
              ))}
            </div>
          </div>

          <BoardHolidays data={data?.holidays} />

          <div className="panel mt-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Items
              </h2>
              <span className="text-[11px] text-muted-foreground">{rows.length} shown</span>
            </div>
            <div className="mt-4">
              <ItemsTable items={rows} boardHeader="Group" />
            </div>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}