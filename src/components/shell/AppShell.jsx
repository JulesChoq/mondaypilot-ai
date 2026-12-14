import { useState } from "react";
import AssistantProvider from "@/components/assistant/AssistantProvider";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

export default function AppShell({ children, status }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AssistantProvider>
      <div className="relative min-h-screen">
        <div className="pointer-events-none fixed inset-0 -z-10 bg-background" />
        <div className="pointer-events-none fixed left-1/2 top-[-20rem] -z-10 h-[34rem] w-[48rem] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-[130px]" />

        <Sidebar status={status} />
        <MobileNav status={status} open={mobileOpen} onOpenChange={setMobileOpen} />

        <div className="lg:pl-[248px]">
          <main className="mx-auto max-w-[1360px] px-5 pb-24 pt-6 lg:px-10 lg:pt-10">{children}</main>
        </div>
      </div>
    </AssistantProvider>
  );
}