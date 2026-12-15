import { Lock } from "lucide-react";

export default function DepartmentNotice() {
  return (
    <section className="panel flex items-start gap-3 p-5">
      <Lock className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <div>
        <p className="text-[13px] text-foreground">No department assigned yet</p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
          Your account is not tied to a department, so there are no boards to show. Ask an admin to set
          your department in Settings.
        </p>
      </div>
    </section>
  );
}