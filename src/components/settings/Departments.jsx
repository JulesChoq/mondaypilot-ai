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
        People see only the boards and items tagged with their own department; admins see everything.
        Monday carries no department data, so tag each board and each person here. Anything left
        unassigned stays visible to admins only.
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

          <h3 className="mt-6 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Boards</h3>
          <div className="mt-2 divide-y divide-border/60">
            {data.boards.map((board) => (
              <DepartmentRow
                key={board.id}
                kind="board"
                targetId={board.mondayBoardId}
                label={board.name}
                meta="Monday board"
                value={board.department}
                onSaved={reload}
              />
            ))}
            {data.boards.length === 0 ? (
              <p className="py-3 text-[12px] text-muted-foreground">No boards synced yet.</p>
            ) : null}
          </div>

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
        </>
      ) : null}
    </section>
  );
}