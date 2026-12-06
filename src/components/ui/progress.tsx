export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-1 rounded-full bg-track"
    >
      <span className="block h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}
