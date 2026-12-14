import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/ThemeContext";

export default function ThemeToggle({ className = "", compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={isDark ? "Night mode on" : "Light mode"}
        className={[
          "flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 text-muted-foreground transition-colors duration-300 hover:border-primary/40 hover:text-foreground",
          className,
        ].join(" ")}
      >
        {isDark ? <Moon className="h-4 w-4" strokeWidth={1.8} /> : <Sun className="h-4 w-4" strokeWidth={1.8} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className={[
        "flex items-center gap-2.5 rounded-xl border border-border/70 px-3 py-2.5 text-[12px] text-muted-foreground transition-colors duration-300 hover:border-primary/40 hover:text-foreground",
        className,
      ].join(" ")}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {isDark ? <Moon className="h-4 w-4" strokeWidth={1.8} /> : <Sun className="h-4 w-4" strokeWidth={1.8} />}
      </span>
      <span>{isDark ? "Night mode" : "Light mode"}</span>
      <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground/70">
        {isDark ? "on" : "off"}
      </span>
    </button>
  );
}