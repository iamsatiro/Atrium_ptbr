import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border border-dashed border-[var(--border)] rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-11 h-11 rounded-full bg-[var(--muted)] flex items-center justify-center text-[var(--muted-foreground)]">
        <Icon size={20} />
      </div>
      <div className="space-y-1 max-w-sm">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-[var(--muted-foreground)]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
