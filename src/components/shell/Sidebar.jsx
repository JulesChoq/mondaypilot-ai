import { Link } from "@tanstack/react-router";
import { Activity, LayoutDashboard, Plug, Table2 } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/boards", label: "Boards", icon: Table2 },
  { to: "/integrations", label: "Integrations", icon: Plug },
];

function navClass(active) {
  return [
    "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] tracking-tight transition-colors duration-300",
    active
      ? "bg-primary/10 text-foreground font-medium"
      : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
  ].join(" ");
}

export function SidebarContent({ status, onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 px-1 py-1">
        <span className="relative flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand text-brand-foreground">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-foreground/90" />
        </span>
        <span className="font-display text-[20px] leading-none tracking-tight">MondayPilot</span>
      </Link>

      <nav className="mt-8 flex flex-col gap-1">
        <p className="px-3 pb-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">Workspace</p>
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            activeOptions={{ exact: to === "/" }}
            className={navClass(false)}
            activeProps={{ className: navClass(true) }}
          >
            <Icon className="h-4 w-4 opacity-70" strokeWidth={1.7} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto space-y-3 pt-6">
        {status ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-border/80 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            <Activity className="h-3 w-3 text-primary" strokeWidth={2} />
            {status}
          </span>
        ) : null}
        <ThemeToggle />
      </div>
    </div>
  );
}

export default function Sidebar({ status }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border/70 bg-card/50 px-4 py-5 backdrop-blur-xl lg:flex">
      <SidebarContent status={status} />
    </aside>
  );
}