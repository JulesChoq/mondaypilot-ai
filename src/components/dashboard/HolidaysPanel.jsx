import { CalendarDays } from "lucide-react";
import { getHolidays } from "@/lib/server-fns";
import useAuthedData from "@/lib/useAuthedData";
import HolidayRow from "./HolidayRow";

export default function HolidaysPanel() {
  const { data, loading } = useAuthedData(getHolidays);

  if (loading) {
    return (
      <div className="panel animate-pulse p-5">
        <div className="h-3 w-32 rounded bg-secondary" />
        <div className="mt-4 space-y-3">
          <div className="h-3 w-full rounded bg-secondary" />
          <div className="h-3 w-5/6 rounded bg-secondary" />
          <div className="h-3 w-4/6 rounded bg-secondary" />
        </div>
      </div>
    );
  }

  const holidays = [...(data?.holidays ?? [])]
    .sort((a, b) => Number(b.dueCount > 0) - Number(a.dueCount > 0) || a.date.localeCompare(b.date))
    .slice(0, 8);
  const flaggedCount = data?.flaggedCount ?? 0;
  const projectCount = data?.projectCount ?? 0;
  const countries = data?.countries ?? [];

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" strokeWidth={1.7} />
          <h3 className="text-[13px] font-medium tracking-tight">Holiday watch</h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {data?.source ?? "date.nager.at"}
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {!data?.ok
          ? (data?.message ?? "Holiday calendar unavailable")
          : flaggedCount > 0
            ? `${projectCount} ${projectCount === 1 ? "project falls" : "projects fall"} on a public holiday in ${countries.length} tracked countries.`
            : `Public holidays in ${countries.map((country) => country.code).join(", ")} — nothing due on a holiday yet.`}
      </p>

      {data?.ok && holidays.length === 0 ? (
        <p className="mt-4 text-[12px] text-muted-foreground">No public holidays ahead.</p>
      ) : null}

      <div className="mt-4 space-y-2.5">
        {holidays.map((holiday) => (
          <HolidayRow key={holiday.date} holiday={holiday} />
        ))}
      </div>
    </section>
  );
}