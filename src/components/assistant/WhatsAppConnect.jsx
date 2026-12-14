import { Smartphone } from "lucide-react";
import { base44 } from "@/api/base44Client";

const AGENT = "monday_analyst";

export default function WhatsAppConnect() {
  let url = null;
  try {
    url = base44.agents.getWhatsAppConnectURL(AGENT);
  } catch {
    url = null;
  }

  if (!url) {
    return (
      <p>
        The WhatsApp channel is not available for this agent yet. Turn it on under Agents →
        WhatsApp, then reload this page.
      </p>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
    >
      <Smartphone className="h-3.5 w-3.5" strokeWidth={1.9} />
      Connect WhatsApp
    </a>
  );
}