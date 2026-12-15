import { useEffect, useState } from "react";
import { X } from "lucide-react";
import DepartmentPreview from "@/components/dashboard/DepartmentPreview";
import { useAuth } from "@/lib/AuthContext";
import { usePreviewDepartment } from "@/lib/previewDepartment";
import { getPreviewDepartments } from "@/lib/server-fns";

export default function PreviewFloater() {
  const { user } = useAuth();
  const { preview, setPreview } = usePreviewDepartment();
  const [departments, setDepartments] = useState([]);
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return undefined;
    let active = true;
    getPreviewDepartments()
      .then((list) => {
        if (active) setDepartments(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) return null;
  if (departments.length === 0 && !preview) return null;

  const options =
    preview && !departments.includes(preview) ? [...departments, preview].sort() : departments;

  return (
    <div className="fixed right-5 top-4 z-40 hidden items-center gap-1.5 rounded-full border border-border/80 bg-card/90 py-1 pl-3 pr-1.5 shadow-sm backdrop-blur lg:flex">
      <DepartmentPreview departments={options} value={preview} onChange={setPreview} />
      {preview ? (
        <button
          type="button"
          onClick={() => setPreview("")}
          aria-label="Exit preview"
          className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}