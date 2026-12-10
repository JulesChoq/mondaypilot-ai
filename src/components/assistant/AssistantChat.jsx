import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import MessageBubble from "./MessageBubble";

const AGENT = "monday_analyst";

const SUGGESTIONS = [
  "How many items are stuck right now?",
  "Which board has the most open work?",
  "Who has the most items in progress?",
  "What is due next?",
];

export default function AssistantChat() {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [state, setState] = useState("loading");
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe;

    (async () => {
      try {
        const list = await base44.agents.listConversations({ agent_name: AGENT });
        const existing = Array.isArray(list) ? list[0] : list?.items?.[0];
        const active =
          existing ??
          (await base44.agents.createConversation({
            agent_name: AGENT,
            metadata: { name: "Board questions", description: "Questions about Monday boards" },
          }));
        if (cancelled) return;

        setConversation(active);
        const full = await base44.agents.getConversation(active.id);
        if (cancelled) return;
        setMessages(full?.messages ?? []);
        setState("ready");

        unsubscribe = base44.agents.subscribeToConversation(active.id, (payload) => {
          setMessages(payload?.messages ?? []);
        });
      } catch {
        if (!cancelled) setState("error");
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const send = async (text) => {
    const content = String(text ?? input).trim();
    if (!content || !conversation) return;
    setInput("");
    try {
      await base44.agents.addMessage(conversation, { role: "user", content });
    } catch {
      setState("error");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <section className="panel flex min-h-[62vh] flex-col lg:col-span-8">
        <div className="flex items-center gap-2 border-b border-border/60 px-5 py-4">
          <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.7} />
          <h2 className="text-[13px] font-medium tracking-tight">Board analyst</h2>
          <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {state === "loading" ? "waking up" : state === "error" ? "offline" : "live"}
          </span>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
          {messages.length === 0 && state === "ready" ? (
            <div className="space-y-3">
              <p className="text-[13px] text-muted-foreground">
                Ask about your projects and tasks — counts, blockers, owners, due dates.
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-border/70 px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((message, index) => (
            <MessageBubble key={message.id ?? index} message={message} />
          ))}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="flex items-center gap-2 border-t border-border/60 px-4 py-3"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about your boards…"
            className="h-10 flex-1 rounded-full border border-border/70 bg-background/60 px-4 text-[13px] outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40"
          />
          <button
            type="submit"
            disabled={!input.trim() || !conversation}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" strokeWidth={1.9} />
          </button>
        </form>
      </section>
    </div>
  );
}