import { cn } from "@/lib/utils";

export function QMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-primary font-display text-lg font-extrabold text-primary-foreground shadow-[var(--shadow-glow)]",
        className,
      )}
      aria-hidden
    >
      Q
    </span>
  );
}

export function BrandLockup({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <QMark />
      <span className="font-display text-xl font-extrabold tracking-tight">Q</span>
      <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
        find · compare · book
      </span>
    </span>
  );
}
