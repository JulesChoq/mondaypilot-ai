import { TONE_COLORS, englishStatus, statusTone } from "@/lib/status";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MonthGrid({ month, items = [], holidays = {}, today = "" }) {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  const cells = Array(firstDay.getUTCDay()).fill(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const tasksByDay = new Map();
  for (const item of items) {
    const list = tasksByDay.get(item.due) ?? [];
    list.push(item);
    tasksByDay.set(item.due, list);
  }

  return (
    <div className="panel overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border/60">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="px-2 py-2 text-center text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((date, index) => {
          if (!date) {
            return (
              <div
                key={`empty-${index}`}
                className="min-h-[104px] border-b border-r border-border/40 bg-secondary/20"
              />
            );
          }

          const tasks = tasksByDay.get(date) ?? [];
          const holiday = holidays[date];
          const isToday = date === today;

          return (
            <div
              key={date}
              className={`min-h-[104px] border-b border-r border-border/40 p-1.5 ${
                isToday ? "bg-primary/6" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={
                    isToday
                      ? "rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground"
                      : "text-[11px] text-muted-foreground"
                  }
                >
                  {Number(date.slice(8))}
                </span>
                {tasks.length > 0 ? (
                  <span className="font-mono text-[9px] text-muted-foreground">{tasks.length}</span>
                ) : null}
              </div>

              {holiday ? (
                <p
                  className="mt-1 truncate rounded bg-primary/12 px-1 py-0.5 text-[9.5px] text-primary"
                  title={holiday.countries?.length ? `${holiday.name} · ${holiday.countries.join(" · ")}` : holiday.name}
                >
                  {holiday.name}
                </p>
              ) : null}

              <ul className="mt-1 space-y-0.5">
                {tasks.slice(0, 2).map((task) => (
                  <li key={task.id} className="flex items-center gap-1">
                    <span
                      className="h-1 w-1 shrink-0 rounded-full"
                      style={{ background: TONE_COLORS[statusTone(task.status)] }}
                    />
                    <span
                      className={`truncate text-[10px] ${
                        holiday ? "text-foreground" : "text-foreground/75"
                      }`}
                      title={`${task.name} · ${task.board} · ${englishStatus(task.status) || "No status"}`}
                    >
                      {task.name}
                    </span>
                  </li>
                ))}
                {tasks.length > 2 ? (
                  <li className="pl-2 text-[9.5px] text-muted-foreground">
                    +{tasks.length - 2} more
                  </li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}