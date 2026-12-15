import useAuthedData from "@/lib/useAuthedData";
import { getDepartmentSettings } from "@/lib/server-fns";
import DepartmentRow from "./DepartmentRow";

export default function Departments() {
  const { data, loading, error, reload } = useAuthedData(getDepartmentSettings);

  return (
    <section className="panel mt-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[22px] tracking-tight">Departments</h2>
        <span className="text-[11px] text-muted-foreground">Row-level access</span>
      </div>
      <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
        Every board takes its department from the Monday workspace it lives in, and its items follow.
        Set each person's department here: people see only their own department's boards, items and
        briefs, while admins see everything.
      </p>

      {loading ? <p className="mt-4 text-[12px] text-muted-foreground">Loading departments…</p> : null}
      {error ? <p className="mt-4 text-[12px] text-destructive">{error}</p> : null}

      {data ? (
        <>
          <datalist id="department-options">
            {(data.departments ?? []).map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>

          <h3 className="mt-6 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">People</h3>
          <div className="mt-2 divide-y divide-border/60">
            {data.users.map((person) => (
              <DepartmentRow
                key={person.id}
                kind="user"
                targetId={person.id}
                label={person.name}
                meta={`${person.email} · ${person.role}`}
                value={person.department}
                onSaved={reload}
              />
            ))}
          </div>

          <h3 className="mt-6 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Boards · from Monday workspaces
          </h3>
          <div className="mt-2 divide-y divide-border/60">
            {data.boards.map((board) => (
              <DepartmentRow
                key={board.id}
                kind="board"
                targetId={board.mondayBoardId}
                label={board.name}
                meta="Monday board"
                value={board.department}
                readOnly
              />
            ))}
            {data.boards.length === 0 ? (
              <p className="py-3 text-[12px] text-muted-foreground">No boards synced yet.</p>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}