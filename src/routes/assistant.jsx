import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/shell/AppShell";
import AssistantChat from "@/components/assistant/AssistantChat";
import WhatsAppCard from "@/components/assistant/WhatsAppCard";

export const Route = createFileRoute("/assistant")({
  ssr: false,
  head: () => ({ meta: [{ title: "Assistant · MondayPilot" }] }),
  component: Assistant,
});

function Assistant() {
  return (
    <AppShell status="AI analyst">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Ask anything</p>
        <h1 className="mt-2 font-display text-[36px] tracking-tight">Assistant</h1>
        <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
          Plain-language answers from your synced Monday boards.
        </p>
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AssistantChat />
        </div>
        <div className="space-y-3 lg:col-span-4">
          <WhatsAppCard />
          <section className="panel p-5">
            <h3 className="text-[13px] font-medium tracking-tight">What it can see</h3>
            <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted-foreground">
              <li>Every synced board and its status breakdown</li>
              <li>Items, groups, owners and due dates</li>
              <li>When each board was last synced</li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Run a sync on the dashboard to refresh what it knows.
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}