'use client';

export function MonthlyTrendChart({
  data,
}: {
  data: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.count));

  if (data.length === 0 || data.every((d) => d.count === 0)) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-ivory/15 text-xs text-sage">
        No enquiries recorded yet for monthly trend.
      </div>
    );
  }

  return (
    <div className="flex h-48 items-end gap-2 pt-4">
      {data.map((point) => {
        const pct = Math.max(6, Math.round((point.count / max) * 100));
        return (
          <div
            key={point.label}
            className="flex flex-1 flex-col items-center gap-2"
            title={`${point.label}: ${point.count}`}
          >
            <span className="font-mono text-[10px] text-gold">
              {point.count > 0 ? point.count : ''}
            </span>
            <div className="flex h-32 w-full items-end rounded-t-lg bg-obsidian/50 px-0.5">
              <div
                style={{ height: `${point.count > 0 ? pct : 2}%` }}
                className="w-full rounded-t-md bg-gradient-to-t from-gold-600 to-gold transition-all duration-500"
              />
            </div>
            <span className="text-[10px] uppercase tracking-wider text-sage">
              {point.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function HorizontalBarList({
  items,
  emptyLabel,
}: {
  items: { label: string; count: number }[];
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-sage">{emptyLabel}</p>
    );
  }
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="truncate text-ivory/90">{item.label}</span>
            <span className="font-mono font-semibold text-gold">{item.count}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian/70">
            <div
              style={{ width: `${Math.max(4, Math.round((item.count / max) * 100))}%` }}
              className="h-full rounded-full bg-gold transition-all duration-500"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
