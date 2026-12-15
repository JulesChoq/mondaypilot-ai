import { RefreshCw } from "lucide-react";
import PullRequestRow from "./PullRequestRow";
import useAuthedData from "@/lib/useAuthedData";
import { getPullRequests } from "@/lib/server-fns";

export default function PullRequestList() {
  const { data, loading, error, reload } = useAuthedData(getPullRequests);

  if (loading) return <div className="panel mt-6 h-40 animate-pulse" />;
  if (error) return <p className="panel mt-6 p-5 text-[13px] text-muted-foreground">{error}</p>;

  if (!data?.configured) {
    return (
      <section className="panel mt-6 p-6 text-[12px] leading-relaxed text-muted-foreground">
        No repository is recorded yet. Add it in Settings, then come back here.
      </section>
    );
  }

  return (
    <section className="panel mt-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] text-muted-foreground">
            {data.repo} · {data.branch}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {data.pulls.length} open · {data.required} approval
            {data.required === 1 ? "" : "s"} needed
            {data.viewer ? ` · approving as ${data.viewer}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <RefreshCw className="h-3 w-3" strokeWidth={1.8} />
          Refresh
        </button>
      </div>

      <div className="mt-3">
        {data.pulls.length ? (
          data.pulls.map((pull) => (
            <PullRequestRow
              key={pull.number}
              pull={pull}
              required={data.required}
              onApproved={reload}
            />
          ))
        ) : (
          <p className="text-[12px] text-muted-foreground">No open pull requests.</p>
        )}
      </div>
    </section>
  );
}