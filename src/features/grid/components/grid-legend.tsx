import { Check, Clock, X } from "lucide-react";
import type { ReactNode } from "react";
import { MARK_CLASSES, STATUS_LABELS } from "@/features/grid/cell-style";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import { cn } from "@/lib/utils";

const ITEMS: { status: CellStatus; mark?: ReactNode }[] = [
  { status: "done", mark: <Check className="size-3" strokeWidth={3} /> },
  { status: "late", mark: <Clock className="size-3" strokeWidth={2.5} /> },
  { status: "partial", mark: <span className="text-[0.6rem] leading-none font-medium">5</span> },
  { status: "due" },
  { status: "missed", mark: <X className="size-3" strokeWidth={2.5} /> },
  { status: "not_scheduled", mark: <span className="bg-border size-1 rounded-full" /> },
  { status: "inactive" },
];

export function GridLegend() {
  return (
    <ul
      data-habit-color="emerald"
      className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5 text-xs"
    >
      {ITEMS.map(({ status, mark }) => (
        <li key={status} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "flex size-5 items-center justify-center rounded-md",
              MARK_CLASSES[status],
            )}
          >
            {mark}
          </span>
          {STATUS_LABELS[status]}
        </li>
      ))}
    </ul>
  );
}
