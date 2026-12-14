import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import useAuthedData from "@/lib/useAuthedData";
import { getMondayConnection, syncMondayNow } from "@/lib/server-fns";

export default function useMondayToken(onSynced) {
  const connection = useAuthedData(getMondayConnection);
  const sync = useServerFn(syncMondayNow);
  const [feedback, setFeedback] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      setFeedback("");
      const result = await sync();
      if (result?.status === "error") throw new Error(result.message || "Could not sync Monday boards.");
      return result;
    },
    onSuccess: async (result) => {
      await onSynced?.();
      setFeedback(`${result.boards} boards and ${result.items} items synced using your personal token.`);
    },
  });
  return { ...connection, busy: mutation.isPending, sync: mutation.mutate, feedback, syncError: mutation.error?.message };
}