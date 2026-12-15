const ALL = "all";

export default function DepartmentPreview({ departments = [], value, onChange }) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Preview as</span>
      <select
        value={value || ALL}
        onChange={(event) => onChange(event.target.value === ALL ? "" : event.target.value)}
        className="h-8 w-[196px] cursor-pointer rounded-md border border-input bg-card px-2 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      >
        <option value={ALL}>All departments</option>
        {departments.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}