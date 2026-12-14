import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import MonthGrid from "@/components/calendar/MonthGrid";
import useAuthedData from "@/lib/useAuthedData";
import { getCalendarData } from "@/lib/server-fns";

export const Route = createFileRoute("/calendar")({
  ssr: false,
  head: () => ({ meta: [{ title: "Calendar · MondayPilot" }] }),
  component: CalendarPage,
});

const monthOf = (date) => date.toISOString().slice(0, 7);

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const navButton =
  "inline-flex items-center justify-center rounded-full border border-border/80 bg-card/60 p-2 text-muted-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary";

function CalendarPage() {
  const { data, loading, error } = useAuthedData(getCalendarData);
  const [selected, setSelected] = useState(null);
  const month = selected ?? monthOf(new Date());

  const items = data?.items ?? [];
  const holidays = data?.holidays ?? {};
  const inMonth = items.filter((item) => item.due.startsWith(month));
  const clashes = inMonth.filter((item) => holidays[item.due]);

  return (
    <AppShell status={items.length > 0 ? "Live data" : "Setup needed"}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Schedule</p>
          <h1 className="mt-2 font-display text-[36px] tracking-tight">Calendar</h1>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            Every task due date next to public holidays, so conflicts show up at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSelected(shiftMonth(month, -1))} className={navButton} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <span className="min-w-[148px] text-center text-[13px] tracking-tight">{monthLabel(month)}</span>
          <button type="button" onClick={() => setSelected(shiftMonth(month, 1))} className={navButton} aria-label="Next month">
            <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="rounded-full border border-border/80 px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            Today
          </button>
        </div>
      </div>

      {error ? <p className="panel mt-8 p-5 text-[13px] text-muted-foreground">{error}</p> : null}

      {loading ? <div className="panel mt-8 h-[420px] animate-pulse" /> : null}

      {!loading && !error ? (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-primary/60" />
              Public holiday
            </span>
            <span>
              {inMonth.length} {inMonth.length === 1 ? "task" : "tasks"} due this month
            </span>
            <span className={clashes.length > 0 ? "text-primary" : undefined}>
              {clashes.length} on a holiday
            </span>
            {!data?.holidayOk ? <span>Holiday calendar unavailable</span> : null}
          </div>

          <div className="mt-4">
            <MonthGrid month={month} items={items} holidays={holidays} today={data?.today ?? ""} />
          </div>
        </>
      ) : null}
    </AppShell>
  );
}