import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export default function useAuthedData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const data = await loader();
      setState({ data, loading: false, error: null });
    } catch (error) {
      if (error?.status === 401) {
        base44.auth.redirectToLogin(window.location.href);
        return;
      }
      setState({ data: null, loading: false, error: error?.message ?? "Something went wrong" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}