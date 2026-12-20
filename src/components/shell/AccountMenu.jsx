import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronUp, LogOut, Plug, Settings, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

// Initials for the avatar: the person's name when there is one, otherwise their email.
function initialsFor(user) {
  const name = String(user?.full_name ?? "").trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return `${parts[0][0]}${last}`.toUpperCase();
  }
  const email = String(user?.email ?? "").trim();
  return email ? email[0].toUpperCase() : "";
}

const itemClass =
  "gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] tracking-tight text-muted-foreground focus:bg-secondary focus:text-foreground";

// The two account pages, shown only to admins.
const ADMIN_LINKS = [
  { to: "/integrations", label: "Integrations", icon: Plug },
  { to: "/settings", label: "Settings", icon: Settings },
];

function AccountButton({ label, mark, role, collapsed, open, isLoadingAuth }) {
  return (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-semibold uppercase tracking-tight text-brand-foreground">
        {mark || <UserRound className="h-4 w-4" strokeWidth={1.8} />}
      </span>
      {collapsed ? null : (
        <>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium text-foreground">
              {label || (isLoadingAuth ? "Loading…" : "Account")}
            </span>
            <span className="block truncate text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {role}
            </span>
          </span>
          <ChevronUp
            className={`h-3.5 w-3.5 shrink-0 text-muted-foreground/70 transition-transform duration-300 group-data-[state=open]:rotate-180 ${
              open ? "rotate-180" : ""
            }`}
            strokeWidth={1.8}
          />
        </>
      )}
    </>
  );
}

function AccountLinks({ onNavigate, className = "" }) {
  return (
    <>
      {ADMIN_LINKS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] tracking-tight text-muted-foreground transition-colors duration-300 hover:bg-secondary hover:text-foreground ${className}`}
        >
          <Icon className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.7} />
          {label}
        </Link>
      ))}
    </>
  );
}

export default function AccountMenu({ collapsed = false, onNavigate, inline = false }) {
  const { user, isLoadingAuth } = useAuth();
  const [open, setOpen] = useState(false);
  // Sign out and land on the sign-in page rather than the dashboard the gate would bounce from.
  const signOut = () => base44.auth.logout(`${window.location.origin}/login`);
  const isAdmin = user?.role === "admin";
  const name = String(user?.full_name ?? "").trim();
  const email = String(user?.email ?? "").trim();
  const label = name || email;
  const mark = initialsFor(user);

  const buttonClass = [
    "group flex items-center rounded-xl border border-transparent text-left transition-colors duration-300 hover:border-border/80 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=open]:border-border/80 data-[state=open]:bg-secondary/60",
    collapsed ? "h-10 w-10 justify-center" : "w-full gap-2.5 px-2 py-2",
  ].join(" ");

  // Inside the mobile sheet the menu opens in place: a portal would sit outside the sheet's
  // layer and be blocked by it, so the entries expand under the button instead.
  if (inline) {
    return (
      <div className="space-y-1">
        {open && isAdmin ? (
          <div className="rounded-xl border border-border/70 bg-card p-1">
            <AccountLinks onNavigate={onNavigate} />
          </div>
        ) : null}
        <button
          type="button"
          aria-label="Account menu"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className={buttonClass}
          data-state={open ? "open" : "closed"}
        >
          <AccountButton
            label={label}
            mark={mark}
            role={user?.role}
            collapsed={false}
            open={open}
            isLoadingAuth={isLoadingAuth}
          />
        </button>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] tracking-tight text-muted-foreground transition-colors duration-300 hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.7} />
          Log out
        </button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          title={collapsed ? label || "Account" : undefined}
          className={buttonClass}
        >
          <AccountButton
            label={label}
            mark={mark}
            role={user?.role}
            collapsed={collapsed}
            open={false}
            isLoadingAuth={isLoadingAuth}
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={collapsed ? "right" : "top"}
        align="start"
        sideOffset={8}
        className="w-[220px] rounded-xl border-border/80 bg-popover p-1.5 shadow-xl"
      >
        {label ? (
          <>
            <DropdownMenuLabel className="truncate px-2.5 pb-1 pt-1.5 text-[11px] font-normal uppercase tracking-[0.12em] text-muted-foreground">
              {label}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border/70" />
          </>
        ) : null}

        {isAdmin
          ? ADMIN_LINKS.map(({ to, label: entry, icon: Icon }) => (
              <DropdownMenuItem key={to} asChild className={itemClass}>
                <Link to={to} onClick={onNavigate}>
                  <Icon className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.7} />
                  {entry}
                </Link>
              </DropdownMenuItem>
            ))
          : null}

        <DropdownMenuSeparator className="bg-border/70" />
        <DropdownMenuItem className={itemClass} onSelect={signOut}>
          <LogOut className="h-4 w-4 shrink-0 opacity-70" strokeWidth={1.7} />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}