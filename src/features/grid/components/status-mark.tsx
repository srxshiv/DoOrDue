import { Check, Clock, X } from "lucide-react";
import { MARK_CLASSES } from "@/features/grid/cell-style";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import { cn } from "@/lib/utils";

type StatusMarkProps = {
  status: CellStatus;
  /** For a partly done day: how far along it is, 0 to 1. */
  fraction?: number;
  className?: string;
};

/** A grid cell's mark on its own, for lists that describe a day in words. Expects `--habit` to be set. */
export function StatusMark({ status, fraction = 0.5, className }: StatusMarkProps) {
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <span
      aria-hidden
      style={
        status === "partial"
          ? {
              backgroundImage: `linear-gradient(to right, color-mix(in oklab, var(--habit) 32%, transparent) ${percent}%, color-mix(in oklab, var(--habit) 8%, transparent) ${percent}%)`,
            }
          : undefined
      }
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md",
        MARK_CLASSES[status],
        className,
      )}
    >
      {status === "done" && <Check className="size-3.5" strokeWidth={3} />}
      {status === "late" && <Clock className="size-3.5" strokeWidth={2.5} />}
      {status === "missed" && <X className="size-3.5" strokeWidth={2.5} />}
      {status === "not_scheduled" && <span className="bg-border size-1 rounded-full" />}
    </span>
  );
}
