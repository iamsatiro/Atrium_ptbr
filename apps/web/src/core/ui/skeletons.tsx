export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="border border-[var(--border)] rounded-xl overflow-hidden divide-y divide-[var(--border)]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
          <div className="h-4 w-1/3 bg-[var(--muted)] rounded" />
          <div className="h-4 w-1/4 bg-[var(--muted)] rounded" />
          <div className="h-4 w-1/6 bg-[var(--muted)] rounded ml-auto" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="border border-[var(--border)] rounded-xl p-5 space-y-3 animate-pulse"
        >
          <div className="h-5 w-2/3 bg-[var(--muted)] rounded" />
          <div className="h-4 w-1/2 bg-[var(--muted)] rounded" />
          <div className="h-2 w-full bg-[var(--muted)] rounded mt-4" />
        </div>
      ))}
    </div>
  );
}
