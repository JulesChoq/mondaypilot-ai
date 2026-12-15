import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { assignBoardDepartment, assignUserDepartment } from "@/lib/server-fns";

export default function DepartmentRow({ kind, targetId, label, meta, value, onSaved, readOnly }) {
  const saveBoard = useServerFn(assignBoardDepartment);
  const saveUser = useServerFn(assignUserDepartment);
  const [draft, setDraft] = useState(value ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const changed = draft.trim() !== (value ?? "");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (kind === "board") {
        await saveBoard({ data: { boardId: targetId, department: draft.trim() } });
      } else {
        await saveUser({ data: { userId: targetId, department: draft.trim() } });
      }
      await onSaved?.();
    } catch (cause) {
      setError(cause?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] text-foreground">{label}</p>
        <p className="truncate text-[11px] text-muted-foreground">{meta}</p>
      </div>

      {readOnly ? (
        <span className="text-[12px] text-muted-foreground">{value || "Unassigned"}</span>
      ) : (
        <div className="flex items-center gap-2">
          <Input
            list="department-options"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Department"
            className="h-8 w-[168px] text-[12px]"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={save}
            disabled={!changed || saving}
            className="h-8 text-[12px]"
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      )}

      {error ? <p className="w-full text-[11px] text-destructive">{error}</p> : null}
    </div>
  );
}