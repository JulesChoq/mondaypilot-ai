import { useState } from "react";
import { CalendarDays, FileSpreadsheet, Layers, Mail, MessageSquare, Notebook, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const SERVICES = [
  { name: "Slack", detail: "Post the digest and stuck-work alerts to a channel", icon: MessageSquare },
  { name: "Google Sheets", detail: "Read sheet rows alongside your boards", icon: FileSpreadsheet },
  { name: "Gmail", detail: "Turn mail into tasks and follow-ups", icon: Mail },
  { name: "Google Calendar", detail: "Check deadlines against real meetings", icon: CalendarDays },
  { name: "Notion", detail: "Pull notes and docs into the brief", icon: Notebook },
  { name: "Jira", detail: "Track engineering work next to boards", icon: Layers },
];

export default function AddIntegrationDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 rounded-full text-[12px]">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Add integration
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[22px] tracking-tight">Add an integration</DialogTitle>
          <DialogDescription className="text-[12.5px] leading-relaxed">
            A new service is authorised once from your Base44 dashboard's Integrations page. After
            that its data can be wired into this dashboard.
          </DialogDescription>
        </DialogHeader>

        <ul className="grid gap-1.5">
          {SERVICES.map(({ name, detail, icon: Icon }) => (
            <li
              key={name}
              className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-secondary/30 px-3 py-2"
            >
              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-foreground">{name}</p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="rounded-lg border border-border/70 bg-card/70 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
          Monday and the holiday calendar are already live. Everything else starts in the dashboard,
          so credentials never sit inside this app.
        </p>
      </DialogContent>
    </Dialog>
  );
}