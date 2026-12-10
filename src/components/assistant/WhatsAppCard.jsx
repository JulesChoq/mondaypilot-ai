import { MessageCircle, Smartphone } from "lucide-react";
import { base44 } from "@/api/base44Client";

const AGENT = "monday_analyst";

function connectUrl() {
  try {
    return base44.agents.getWhatsAppConnectURL(AGENT);
  } catch {
    return null;
  }
}

const STEPS = [
  "Open the connect link on the phone you want to use.",
  "WhatsApp opens with your analyst — send it a first message.",
  "Ask about any board: what's stuck, who owns what, what's due next.",
];

export default function WhatsAppCard() {
  const url = connectUrl();

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-primary" strokeWidth={1.7} />
        <h3 className="text-[13px] font-medium tracking-tight">Ask from WhatsApp</h3>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        The same analyst, the same board data, on your phone. Connect your number once and it stays
        linked.
      </p>

      {url ? (
        <>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
          >
            <Smartphone className="h-3.5 w-3.5" strokeWidth={1.9} />
            Connect WhatsApp
          </a>
          <ol className="mt-4 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
            {STEPS.map((step, index) => (
              <li key={step}>
                {index + 1}. {step}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          The WhatsApp channel is not available for this agent yet. Turn it on under Agents →
          WhatsApp, then reload this page.
        </p>
      )}
    </section>
  );
}