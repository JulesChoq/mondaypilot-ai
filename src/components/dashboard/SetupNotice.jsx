import { Link } from "@tanstack/react-router";
import { Plug } from "lucide-react";

export default function SetupNotice() {
  return (
    <section className="panel grain relative overflow-hidden p-8">
      <div className="flex items-start gap-4">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
          <Plug className="h-4 w-4 text-primary" strokeWidth={1.7} />
        </span>
        <div className="max-w-2xl">
          <h2 className="font-display text-[26px] leading-tight tracking-tight">
            Your boards appear as soon as Monday changes
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            MondayPilot reads everything through the shared{" "}
            <span className="text-foreground/90">Monday.com connector</span> and listens for
            Monday's webhook. Turn live sync on once in Integrations, and every item created,
            renamed, moved or deleted refreshes this dashboard within a minute — nothing to press
            afterwards.
          </p>
          <Link
            to="/integrations"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
          >
            Open Integrations
          </Link>
        </div>
      </div>
    </section>
  );
}