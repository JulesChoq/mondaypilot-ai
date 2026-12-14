import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

const AGENT = "monday_analyst";

function newChatName() {
  const stamp = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `Board chat · ${stamp}`;
}

export default function useAgentChat() {
  const [conversations, setConversations] = useState([]);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState("loading");
  const [sending, setSending] = useState(false);
  const unsubRef = useRef(null);

  const refresh = useCallback(async () => {
    const list = await base44.agents.listConversations({ agent_name: AGENT });
    const items = Array.isArray(list) ? list : (list?.items ?? []);
    setConversations(items);
    return items;
  }, []);

  const select = useCallback(async (target) => {
    unsubRef.current?.();
    unsubRef.current = null;
    setConversation(target);
    setState("loading");
    try {
      const full = await base44.agents.getConversation(target.id);
      setConversation(full ?? target);
      setMessages(full?.messages ?? []);
      setState("ready");
      unsubRef.current = base44.agents.subscribeToConversation(target.id, (payload) => {
        setMessages(payload?.messages ?? []);
      });
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const items = await refresh();
        if (cancelled) return;
        if (items.length > 0) await select(items[0]);
        else setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
      unsubRef.current?.();
      unsubRef.current = null;
    };
  }, [refresh, select]);

  const startNew = useCallback(async () => {
    const created = await base44.agents.createConversation({
      agent_name: AGENT,
      metadata: { name: newChatName(), description: "Questions about Monday boards" },
    });
    await refresh();
    await select(created);
    return created;
  }, [refresh, select]);

  const send = useCallback(
    async (text) => {
      const content = String(text ?? "").trim();
      if (!content || sending) return;
      setSending(true);
      try {
        let active = conversation;
        if (!active) {
          active = await base44.agents.createConversation({
            agent_name: AGENT,
            metadata: { name: newChatName(), description: "Questions about Monday boards" },
          });
          await refresh();
          await select(active);
        }
        await base44.agents.addMessage(active, { role: "user", content });
      } catch {
        setState("error");
      } finally {
        setSending(false);
      }
    },
    [conversation, refresh, select, sending],
  );

  return { conversations, conversation, messages, state, sending, send, startNew, select };
}