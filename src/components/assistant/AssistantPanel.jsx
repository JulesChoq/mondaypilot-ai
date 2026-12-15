import { useEffect, useRef, useState } from "react";
import { History, Plus, Send, Sparkles, X } from "lucide-react";
import MessageBubble from "./MessageBubble";
import useAgentChat from "./useAgentChat";
import DepartmentNotice from "@/components/dashboard/DepartmentNotice";
import { useAuth } from "@/lib/AuthContext";
import { relativeTime } from "@/lib/format";

const SUGGESTIONS = [
  "How many items are stuck right now?",
  "Which board has the most open work?",
  "Who has the most items in progress?",
  "What is due next?",
];

const iconButton =
  "flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

export default function AssistantPanel({ open, onClose }) {
  const { conversations, conversation, messages, state, sending, send, startNew, select } =
    useAgentChat();
  const { user } = useAuth();
  // The analyst only reads what the signed-in user's department rules allow, so without a
  // department there is nothing to answer from: say why instead of showing an empty chat.
  const noDepartment = Boolean(
    user && user.role !== "admin" && !String(user.department ?? user.data?.department ?? "").trim(),
  );
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, showHistory, open]);

  const submit = (event) => {
    event.preventDefault();
    const value = input.trim();
    if (!value) return;
    setInput("");
    send(value);
  };

  const newChat = async () => {
    setShowHistory(false);
    await startNew();
  };

  return (
    <div
      className={[
        "fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100dvh-8rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_30px_80px_-24px_rgba(10,12,16,0.35)] transition-all duration-300 sm:right-6",
        open
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0",
      ].join(" ")}
      aria-hidden={!open}
    >
      <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
        <Sparkles className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.7} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium tracking-tight">Board analyst</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {state === "loading" ? "waking up" : state === "error" ? "offline" : "live"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <button type="button" className={iconButton} onClick={newChat} aria-label="New chat">
            <Plus className="h-4 w-4" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            className={[iconButton, showHistory ? "bg-secondary text-foreground" : ""].join(" ")}
            onClick={() => setShowHistory((value) => !value)}
            aria-label="Chat history"
          >
            <History className="h-4 w-4" strokeWidth={1.9} />
          </button>
          <button type="button" className={iconButton} onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" strokeWidth={1.9} />
          </button>
        </div>
      </div>

      {noDepartment ? (
        <div className="flex-1 overflow-y-auto p-4">
          <DepartmentNotice />
        </div>
      ) : showHistory ? (
        <div ref={listRef} className="flex-1 overflow-y-auto p-2">
          <p className="px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Your chats
          </p>
          {conversations.length === 0 ? (
            <p className="px-3 pb-3 text-[12px] text-muted-foreground">
              No chats yet. Ask a question to start one.
            </p>
          ) : null}
          {conversations.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                select(item);
                setShowHistory(false);
              }}
              className={[
                "mb-1 flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                item.id === conversation?.id
                  ? "bg-primary/10 text-foreground"
                  : "text-foreground/75 hover:bg-secondary/70",
              ].join(" ")}
            >
              <span className="truncate text-[12px]">
                {item.metadata?.name || item.name || `Chat ${index + 1}`}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                {relativeTime(item.created_date)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && state === "ready" ? (
            <div className="space-y-3">
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Ask me anything about your projects and work — counts, blockers, owners, due dates.
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-border/70 px-3 py-1.5 text-left text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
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

          {state === "error" ? (
            <p className="text-[12px] text-muted-foreground">
              The analyst is unreachable right now. Try again in a moment.
            </p>
          ) : null}
        </div>
      )}

      {noDepartment ? null : (
        <form
          onSubmit={submit}
          className="flex items-center gap-2 border-t border-border/60 px-3 py-3"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask me anything about your work…"
            className="h-10 flex-1 rounded-full border border-border/70 bg-background/60 px-4 text-[13px] outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" strokeWidth={1.9} />
          </button>
        </form>
      )}
    </div>
  );
}