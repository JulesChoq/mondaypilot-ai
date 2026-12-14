import { createContext, useCallback, useContext, useMemo, useState } from "react";
import AssistantLauncher from "./AssistantLauncher";
import AssistantPanel from "./AssistantPanel";

const AssistantContext = createContext(null);

export function useAssistant() {
  const context = useContext(AssistantContext);
  if (!context) throw new Error("useAssistant must be used inside AssistantProvider");
  return context;
}

export default function AssistantProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const open = useCallback(() => {
    setMounted(true);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => {
    setMounted(true);
    setIsOpen((value) => !value);
  }, []);

  const value = useMemo(() => ({ isOpen, open, close, toggle }), [isOpen, open, close, toggle]);

  return (
    <AssistantContext.Provider value={value}>
      {children}
      {mounted ? <AssistantPanel open={isOpen} onClose={close} /> : null}
      <AssistantLauncher isOpen={isOpen} onToggle={toggle} />
    </AssistantContext.Provider>
  );
}