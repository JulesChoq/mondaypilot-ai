import { useState } from "react";
import { Github } from "lucide-react";
import { saveGithubSettings } from "@/lib/server-fns";

const field =
  "mt-1 w-full rounded-lg border border-border/80 bg-card/70 px-2.5 py-1.5 text-[12px] text-foreground outline-none transition-colors duration-300 focus:border-primary/50";
const label = "block text-[10px] uppercase tracking-[0.12em] text-muted-foreground";

export default function GithubSettings({ github, onSaved }) {
  const [form, setForm] = useState({
    repo: github?.repo ?? "",
    branch: github?.branch ?? "main",
    approvals: github?.approvals ?? 1,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await saveGithubSettings({
        data: { ...form, approvals: Number(form.approvals) || 0 },
      });
      await onSaved?.();
      setMessage("Saved");
    } catch (error) {
      setMessage(error?.message ?? "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-secondary/60">
          <Github className="h-[15px] w-[15px] text-primary" strokeWidth={1.7} />
        </span>
        <div>
          <h2 className="text-[13px] font-medium tracking-tight">GitHub</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Repository and review gate</p>
        </div>
      </div>

      <form onSubmit={save} className="mt-4 space-y-3">
        <label className={label}>
          Repository
          <input
            value={form.repo}
            onChange={update("repo")}
            placeholder="owner/repository"
            className={field}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>
            Default branch
            <input value={form.branch} onChange={update("branch")} className={field} />
          </label>
          <label className={label}>
            Required approvals
            <input
              type="number"
              min="0"
              max="10"
              value={form.approvals}
              onChange={update("approvals")}
              className={field}
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          {message ? <span className="text-[11px] text-muted-foreground">{message}</span> : null}
        </div>
      </form>

      <p className="mt-4 border-t border-border/60 pt-3 text-[11px] leading-relaxed text-muted-foreground">
        Installing the GitHub App and granting it repository access still happens once in Workspace
        settings → Git. These values are the branch and review rules the team follows after that.
      </p>
    </section>
  );
}