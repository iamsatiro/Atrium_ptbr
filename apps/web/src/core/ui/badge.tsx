import { cn } from "../utils/cn";

type BadgeVariant = "default" | "success" | "warning" | "danger" | "info" | "muted";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[var(--primary)]/10 text-[var(--primary)] border-[var(--primary)]/20",
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  danger: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  info: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  muted: "bg-[var(--muted)] text-[var(--muted-foreground)] border-[var(--border)]",
};

export function Badge({
  children,
  variant = "muted",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
