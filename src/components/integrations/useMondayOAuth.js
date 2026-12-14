import { useEffect, useState } from "react";
import { disconnectMonday, getMondayConnection, startMondayOAuth } from "@/lib/server-fns";
import { mondayOAuthMessage } from "@/lib/monday-oauth-errors";

export default function useMondayOAuth({ outcome, reason, onConnectionChange }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [authUrl, setAuthUrl] = useState("");

  useEffect(() => {
    let active = true;
    const load = async (refreshParent = false) => {
      try {
        const next = await getMondayConnection();
        if (!active) return;
        setStatus(next);
        setError("");
        if (next.connected) setAuthUrl("");
        if (refreshParent) await onConnectionChange?.();
      } catch (failure) {
        if (active) setError(failure?.message || "Could not load the Monday connection. Reload this page to try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const onFocus = () => load(true);
    window.addEventListener("focus", onFocus);
    return () => { active = false; window.removeEventListener("focus", onFocus); };
  }, [onConnectionChange]);

  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    setAuthUrl("");
    // Reserve the tab during the click, before waiting for the server response.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await startMondayOAuth();
      setStatus((current) => current ? { ...current, attempt: { status: "pending" } } : current);
      setAuthUrl(url);
      if (tab && !tab.closed) {
        tab.location.replace(url);
        setMessage("Finish signing in to Monday in the new tab, then return here.");
      } else {
        setMessage("Use Open Monday sign-in below to continue in a new tab.");
      }
    } catch (failure) {
      if (tab && !tab.closed) tab.close();
      setError(failure?.message || "Could not start the Monday sign-in.");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await disconnectMonday();
      setStatus(await getMondayConnection());
      setAuthUrl("");
      setMessage("Disconnected. Any configured personal token will be used instead.");
      await onConnectionChange?.();
    } catch (failure) {
      setError(failure?.message || "Could not disconnect Monday.");
    } finally {
      setBusy(false);
    }
  };

  const attemptError = status?.attempt?.status === "error"
    ? mondayOAuthMessage(status.attempt.failureCode) : "";
  const outcomeError = outcome === "error" && !status?.attempt
    ? mondayOAuthMessage(reason) : "";
  const connectionError = !status?.connected ? attemptError || outcomeError : "";
  const feedback = error || connectionError || (status?.connected ? "Monday is connected." : message);
  return { status, loading, busy, authUrl, feedback, hasError: Boolean(error || connectionError), connect, disconnect, setError };
}