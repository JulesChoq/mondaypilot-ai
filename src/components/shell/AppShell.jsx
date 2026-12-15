import { useCallback, useEffect, useState } from "react";
import AssistantProvider from "@/components/assistant/AssistantProvider";
import { useAuth } from "@/lib/AuthContext";
import { PreviewDepartmentProvider } from "@/lib/previewDepartment";
import PreviewFloater from "./PreviewFloater";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

const COLLAPSE_KEY = "mondaypilot-sidebar";

export default function AppShell({ children, status }) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "collapsed");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "collapsed" : "expanded");
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <PreviewDepartmentProvider>
      <AssistantProvider>
        <div className="relative min-h-screen">
          <div className="pointer-events-none fixed inset-0 -z-10 bg-background" />
          <div className="pointer-events-none fixed left-1/2 top-[-20rem] -z-10 h-[34rem] w-[48rem] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-[130px]" />

          <Sidebar status={status} collapsed={collapsed} onToggle={toggleSidebar} />
          <MobileNav status={status} open={mobileOpen} onOpenChange={setMobileOpen} />
          <PreviewFloater />

          <div
            className={[
              "transition-[padding] duration-300 ease-out",
              collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]",
            ].join(" ")}
          >
            <main
              className={[
                "mx-auto max-w-[1360px] px-5 pb-24 pt-6 lg:px-10",
                isAdmin ? "lg:pt-16" : "lg:pt-10",
              ].join(" ")}
            >
              {children}
            </main>
          </div>
        </div>
      </AssistantProvider>
    </PreviewDepartmentProvider>
  );
}