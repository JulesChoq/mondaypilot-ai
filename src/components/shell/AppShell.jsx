import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Table2, Plug, Activity } from "lucide-react";
import AssistantProvider from "@/components/assistant/AssistantProvider";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/boards", label: "Boards", icon: Table2 },
  { to: "/integrations", label: "Integrations", icon: Plug },
];

function navClass(active) {
  return [
    "group flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] tracking-tight transition-colors duration-300",
    active
      ? "bg-primary/12 text-foreground"
      : "text-muted-foreground hover:text-foreground hover:bg-secondary/70",
  ].join(" ");
}

export default function AppShell({ children, status }) {
  return (
    <AssistantProvider>
      <div className="relative min-h-screen">
        <div className="pointer-events-none fixed inset-0 -z-10 bg-background" />
        <div className="pointer-events-none fixed left-1/2 top-[-18rem] -z-10 h-[36rem] w-[52rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[120px]" />

        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-5 px-5 lg:px-10">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="relative flex h-7 w-7 items-center justify-center rounded-[9px] bg-primary text-primary-foreground">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-primary-foreground/90" />
              </span>
              <span className="font-display text-[19px] leading-none tracking-tight">MondayPilot</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: to === "/" }}
                  className={navClass(false)}
                  activeProps={{ className: navClass(true) }}
                >
                  <Icon className="h-[15px] w-[15px] opacity-70" strokeWidth={1.7} />
                  {label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-3">
              {status ? (
                <span className="hidden items-center gap-2 rounded-full border border-border/80 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:inline-flex">
                  <Activity className="h-3 w-3 text-primary" strokeWidth={2} />
                  {status}
                </span>
              ) : null}
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === "/" }}
                className={navClass(false)}
                activeProps={{ className: navClass(true) }}
              >
                <Icon className="h-[15px] w-[15px] opacity-70" strokeWidth={1.7} />
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1400px] px-5 pb-24 pt-8 lg:px-10">{children}</main>
      </div>
    </AssistantProvider>
  );
}