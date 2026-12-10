export default function StatusBar({ segments, height = 6 }) {
  const total = segments.reduce((sum, s) => sum + s.count, 0) || 1;
  return (
    <div className="flex w-full overflow-hidden rounded-full bg-secondary" style={{ height }}>
      {segments.map((s) => (
        <span
          key={s.label}
          title={`${s.label}: ${s.count}`}
          style={{ width: `${(s.count / total) * 100}%`, background: s.color }}
          className="h-full transition-all duration-500"
        />
      ))}
    </div>
  );
}