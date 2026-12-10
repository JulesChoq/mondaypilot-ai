import { MessageCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";

const AGENT = "monday_analyst";

function whatsappUrl() {
  try {
    return base44.agents.getWhatsAppConnectURL(AGENT);
  } catch {
    return null;
  }
}

export default function WhatsAppCard() {
  const url = whatsappUrl();

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-primary" strokeWidth={1.7} />
        <h3 className="text-[13px] font-medium tracking-tight">Ask from WhatsApp</h3>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        The same analyst answers on your phone. Connect your number once, then message it like a
        colleague.
      </p>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
        >
          Connect WhatsApp
        </a>
      ) : (
        <p className="mt-4 text-[11px] text-muted-foreground">
          Add the WhatsApp channel to the agent in the dashboard first.
        </p>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        The owner turns the channel on under Agents → WhatsApp.
      </p>
    </section>
  );
}