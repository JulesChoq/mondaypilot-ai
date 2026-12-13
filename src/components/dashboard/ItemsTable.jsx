import { englishStatus, statusTone } from "@/lib/status";

const TONE = {
  done: "#00c875",
  working: "#fdab3d",
  stuck: "#e2445c",
  review: "#a25ddc",
  idle: "#8b93a1",
};

export default function ItemsTable({ items, boardHeader = "Board" }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border/70">
            {["Item", boardHeader, "Status", "Owner", "Due"].map((header) => (
              <th
                key={header}
                className="pb-3 pr-4 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-6 text-[12px] text-muted-foreground">
                Nothing here yet.
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} className="group border-b border-border/40 last:border-0">
              <td className="py-3.5 pr-4 text-[13px] tracking-tight">{item.name}</td>
              <td className="py-3.5 pr-4 text-[12px] text-muted-foreground">{item.board}</td>
              <td className="py-3.5 pr-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: TONE[item.tone] ?? TONE[statusTone(item.status)] }}
                  />
                  {englishStatus(item.status)}
                </span>
              </td>
              <td className="py-3.5 pr-4">
                <span className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-[10px] font-medium text-foreground/80">
                    {item.owner}
                  </span>
                  <span className="text-[12px] text-muted-foreground">{item.ownerName}</span>
                </span>
              </td>
              <td className="py-3.5 font-mono text-[11px] text-muted-foreground">{item.due}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}