import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/shell/AppShell";
import GithubSettings from "@/components/settings/GithubSettings";
import GithubActivity from "@/components/settings/GithubActivity";
import Departments from "@/components/settings/Departments";
import { useAuth } from "@/lib/AuthContext";
import useAuthedData from "@/lib/useAuthedData";
import { getSettings } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/settings")({
  ssr: false,
  head: () => ({ meta: [{ title: "Settings · MondayPilot" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, isLoadingAuth } = useAuth();
  const admin = user?.role === "admin";

  return (
    <AppShell status="Settings">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Configure</p>
        <h1 className="mt-2 font-display text-[36px] tracking-tight">Settings</h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          The repository and the rules around it are kept here, next to the data they govern.
        </p>
      </div>

      {isLoadingAuth ? (
        <p className="mt-8 text-[12px] text-muted-foreground">Loading…</p>
      ) : admin ? (
        <SettingsPanels />
      ) : (
        <section className="panel mt-8 p-6 text-[12px] leading-relaxed text-muted-foreground">
          Only admins can change these settings. Ask an admin if something needs updating.
        </section>
      )}
    </AppShell>
  );
}

function SettingsPanels() {
  const settings = useAuthedData(getSettings);

  if (settings.loading) {
    return <p className="mt-8 text-[12px] text-muted-foreground">Loading settings…</p>;
  }
  if (settings.error) {
    return <p className="mt-8 text-[12px] text-muted-foreground">{settings.error}</p>;
  }

  return (
    <div className="mt-8 max-w-2xl">
      <GithubSettings github={settings.data?.github} onSaved={settings.reload} />
      <GithubActivity />
      <Departments />
    </div>
  );
}