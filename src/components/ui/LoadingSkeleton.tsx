interface SkeletonLineProps {
  width?: string;
  height?: string;
}

export function SkeletonLine({
  width = "100%",
  height = "h-4",
}: SkeletonLineProps) {
  return (
    <div
      className={`animate-pulse rounded bg-slate-200 ${height}`}
      style={{ width }}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="animate-pulse h-10 w-10 rounded-lg bg-slate-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <SkeletonLine width="40%" height="h-4" />
          <SkeletonLine width="60%" height="h-3" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <SkeletonLine height="h-3" />
        <SkeletonLine width="90%" height="h-3" />
        <SkeletonLine width="75%" height="h-3" />
      </div>
    </div>
  );
}

interface SkeletonTableProps {
  rows?: number;
  cols?: number;
}

export function SkeletonTable({ rows = 5, cols = 4 }: SkeletonTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E0D7] bg-white shadow-sm">
      {/* Header */}
      <div
        className="grid gap-4 border-b border-[#E4E0D7] bg-[#F4F0E7] px-4 py-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="animate-pulse h-3.5 rounded bg-slate-200" />
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className={`grid gap-4 px-4 py-3 ${rowIdx % 2 === 1 ? "bg-[#F4F0E7]/50" : "bg-white"}`}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="animate-pulse h-3 rounded bg-slate-200"
              style={{ width: `${65 + ((rowIdx + colIdx) % 3) * 15}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonKpi() {
  return (
    <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <div className="animate-pulse h-3.5 w-24 rounded bg-slate-200" />
          <div className="animate-pulse h-7 w-32 rounded bg-slate-200" />
          <div className="animate-pulse h-3 w-20 rounded bg-slate-200" />
        </div>
        <div className="animate-pulse h-10 w-10 rounded-lg bg-slate-200" />
      </div>
      <div className="mt-4 animate-pulse h-3 w-28 rounded bg-slate-200" />
    </div>
  );
}
