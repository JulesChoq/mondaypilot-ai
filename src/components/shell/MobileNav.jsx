import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SidebarContent } from "./Sidebar";

export default function MobileNav({ status, open, onOpenChange }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl lg:hidden">
      <div className="flex h-14 items-center gap-3 px-4">
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open navigation"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 text-muted-foreground transition-colors hover:text-foreground"
        >
          <Menu className="h-4 w-4" strokeWidth={1.8} />
        </button>
        <span className="font-display text-[18px] leading-none tracking-tight">MondayPilot</span>
        {status ? (
          <span className="ml-auto text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{status}</span>
        ) : null}
      </div>

      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-[268px] border-r border-border/70 bg-card px-4 py-5">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent status={status} onNavigate={() => onOpenChange(false)} inlineAccount />
        </SheetContent>
      </Sheet>
    </header>
  );
}