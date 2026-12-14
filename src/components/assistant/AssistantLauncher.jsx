import { Sparkles, X } from "lucide-react";

export default function AssistantLauncher({ isOpen, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? "Close the assistant" : "Open the assistant"}
      className="fixed bottom-5 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_34px_-8px_rgba(199,244,100,0.55)] transition-transform duration-300 hover:scale-105 active:scale-95 sm:right-6"
    >
      {isOpen ? (
        <X className="h-5 w-5" strokeWidth={2} />
      ) : (
        <Sparkles className="h-5 w-5" strokeWidth={1.9} />
      )}
    </button>
  );
}