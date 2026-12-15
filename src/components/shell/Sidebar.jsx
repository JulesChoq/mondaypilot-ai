import { Link } from "@tanstack/react-router";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  GitPullRequest,
  LayoutDashboard,
  Table2,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import ThemeToggle from "./ThemeToggle";
import AccountMenu from "./AccountMenu";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/boards", label: "Boards", icon: Table2 },
  { to: "/pull-requests", label: "Pull requests", icon: GitPullRequest, adminOnly: true },
];

function navClass(active, collapsed) {
  return [
    "group flex items-center rounded-xl text-[13px] tracking-tight transition-colors duration-300",
    collapsed ? "h-10 w-10 justify-center" : "gap-2.5 px-3 py-2.5",
    active
      ? "bg-primary/10 font-medium text-foreground"
      : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
  ].join(" ");
}

const toggleButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 text-muted-foreground transition-colors duration-300 hover:border-primary/40 hover:text-foreground";

export function SidebarContent({ status, onNavigate, collapsed = false, onToggle, inlineAccount = false }) {
  const { user } = useAuth();
  const items = NAV.filter((item) => !item.adminOnly || user?.role === "admin");

  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavigate}
        className={collapsed ? "flex justify-center py-1" : "flex items-center gap-2.5 px-1 py-1"}
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-brand text-brand-foreground">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-foreground/90" />
        </span>
        {collapsed ? null : (
          <span className="font-display text-[20px] leading-none tracking-tight">MondayPilot</span>
        )}
      </Link>

      <nav
        className={
          collapsed ? "mt-8 flex flex-col items-center gap-1.5" : "mt-8 flex flex-col gap-1"
        }
      >
        {collapsed ? null : (
          <p className="px-3 pb-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">
            Workspace
          </p>
        )}
        {items.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            title={collapsed ? label : undefined}
            onClick={onNavigate}
            activeOptions={{ exact: to === "/" }}
            className={navClass(false, collapsed)}
            activeProps={{ className: navClass(true, collapsed) }}
          >
            <Icon className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.7} />
            {collapsed ? null : label}
          </Link>
        ))}
      </nav>

      <div className={collapsed ? "mt-auto flex flex-col items-center gap-2 pt-6" : "mt-auto space-y-3 pt-6"}>
        {status ? (
          collapsed ? (
            <span
              title={status}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80"
            >
              <Activity className="h-3 w-3 text-primary" strokeWidth={2} />
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full border border-border/80 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <Activity className="h-3 w-3 text-primary" strokeWidth={2} />
              {status}
            </span>
          )
        ) : null}

        <div className={collapsed ? "flex flex-col items-center gap-2" : "flex items-center gap-2"}>
          <ThemeToggle compact={collapsed} className={collapsed ? "" : "flex-1"} />
          {onToggle ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label={collapsed ? "Expand the sidebar" : "Collapse the sidebar"}
              title={collapsed ? "Expand" : "Collapse"}
              className={toggleButton}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>
          ) : null}
        </div>

        <AccountMenu collapsed={collapsed} onNavigate={onNavigate} inline={inlineAccount} />
      </div>
    </div>
  );
}

export default function Sidebar({ status, collapsed, onToggle }) {
  return (
    <aside
      className={[
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border/70 bg-card/50 py-5 backdrop-blur-xl transition-[width] duration-300 ease-out lg:flex",
        collapsed ? "w-[76px] px-3" : "w-[248px] px-4",
      ].join(" ")}
    >
      <SidebarContent status={status} collapsed={collapsed} onToggle={onToggle} />
    </aside>
  );
}