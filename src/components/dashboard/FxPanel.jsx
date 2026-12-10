import { getFxRates } from "@/lib/server-fns";
import useAuthedData from "@/lib/useAuthedData";
import MarketPanel from "./MarketPanel";

export default function FxPanel() {
  const { data, loading } = useAuthedData(getFxRates);

  if (loading) {
    return (
      <div className="panel animate-pulse p-5">
        <div className="h-3 w-32 rounded bg-secondary" />
        <div className="mt-4 space-y-3">
          <div className="h-3 w-full rounded bg-secondary" />
          <div className="h-3 w-5/6 rounded bg-secondary" />
          <div className="h-3 w-4/6 rounded bg-secondary" />
        </div>
      </div>
    );
  }

  return (
    <MarketPanel
      source={data?.source ?? "frankfurter.app"}
      base={data?.base ?? "USD"}
      rates={data?.rates ?? []}
      note={data?.ok ? `Reference rates for ${data.date}` : (data?.message ?? "Rates unavailable")}
    />
  );
}