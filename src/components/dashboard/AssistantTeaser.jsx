import { Sparkles } from "lucide-react";
import { useAssistant } from "@/components/assistant/AssistantProvider";

const EXAMPLES = [
  "How many items are stuck right now?",
  "Which board has the most open work?",
  "What is due this week?",
];

export default function AssistantTeaser() {
  const { open } = useAssistant();

  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-primary/[0.04] p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.7} />
        <h3 className="text-[13px] font-medium tracking-tight">Ask the analyst</h3>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Your board data, answered in plain language — in the chat in the corner, or on WhatsApp.
      </p>
      <ul className="mt-4 space-y-2">
        {EXAMPLES.map((q) => (
          <li key={q} className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-[12px] text-foreground/75">
            {q}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={open}
        className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
      >
        Open the assistant
      </button>
    </section>
  );
}