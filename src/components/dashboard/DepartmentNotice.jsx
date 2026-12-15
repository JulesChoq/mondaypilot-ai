import { Lock } from "lucide-react";

export default function DepartmentNotice() {
  return (
    <section className="panel flex items-start gap-3 p-5">
      <Lock className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <div>
        <p className="text-[13px] text-foreground">No department assigned yet</p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
          You need to be assigned a department to see the data. Contact the app admin to have one
          assigned to your account.
        </p>
      </div>
    </section>
  );
}