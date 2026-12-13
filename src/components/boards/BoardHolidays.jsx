import { CalendarDays } from "lucide-react";
import HolidayRow from "@/components/dashboard/HolidayRow";

export default function BoardHolidays({ data }) {
  if (!data) return null;

  const holidays = [...(data.holidays ?? [])]
    .sort((a, b) => Number(b.dueCount > 0) - Number(a.dueCount > 0) || a.date.localeCompare(b.date))
    .slice(0, 5);
  const projectCount = data.projectCount ?? 0;

  return (
    <section className="panel mt-4 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" strokeWidth={1.7} />
          <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Holiday watch
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {data.source ?? "date.nager.at"}
        </span>
      </div>

      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
        {!data.ok
          ? (data.message ?? "Holiday calendar unavailable")
          : projectCount > 0
            ? `${projectCount} ${projectCount === 1 ? "item on this board is" : "items on this board are"} due on a public holiday.`
            : "No item on this board is due on a public holiday."}
      </p>

      {holidays.length > 0 ? (
        <div className="mt-4 space-y-2.5">
          {holidays.map((holiday) => (
            <HolidayRow key={holiday.date} holiday={holiday} />
          ))}
        </div>
      ) : null}
    </section>
  );
}