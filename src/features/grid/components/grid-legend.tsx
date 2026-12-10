import { Check, Clock, X } from "lucide-react";
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MARK_CLASSES, STATUS_HINTS, STATUS_LABELS } from "@/features/grid/cell-style";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import { cn } from "@/lib/utils";

const ITEMS: { status: CellStatus; mark?: ReactNode }[] = [
  { status: "done", mark: <Check className="size-3" strokeWidth={3} /> },
  { status: "late", mark: <Clock className="size-3" strokeWidth={2.5} /> },
  { status: "partial", mark: <span className="text-[0.6rem] leading-none font-semibold">5</span> },
  { status: "due" },
  { status: "missed", mark: <X className="size-3" strokeWidth={2.5} /> },
  { status: "not_scheduled", mark: <span className="bg-border size-1 rounded-full" /> },
  { status: "inactive" },
];

const partialFill = {
  backgroundImage:
    "linear-gradient(to right, color-mix(in oklab, var(--habit) 32%, transparent) 60%, color-mix(in oklab, var(--habit) 8%, transparent) 60%)",
};

/** What each mark in the grid means. Hover or focus one for the fine print. */
export function GridLegend() {
  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-xs">
      <ul data-habit-color="emerald" className="flex flex-wrap gap-x-4 gap-y-2">
        {ITEMS.map(({ status, mark }) => (
          <li key={status}>
            <Tooltip>
              <TooltipTrigger className="flex cursor-help items-center gap-1.5 rounded-sm">
                <span
                  aria-hidden
                  style={status === "partial" ? partialFill : undefined}
                  className={cn(
                    "flex size-5 items-center justify-center rounded-md",
                    MARK_CLASSES[status],
                  )}
                >
                  {mark}
                </span>
                {STATUS_LABELS[status]}
              </TooltipTrigger>
              <TooltipContent>{STATUS_HINTS[status]}</TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ul>
      <p className="hidden lg:block">
        <Key>Click</Key> or <Key>Space</Key> to tick or add · <Key>Shift</Key>+<Key>Click</Key> or{" "}
        <Key>−</Key> to take away · <Key>⌫</Key> to clear · type a number or right-click for an
        exact amount · arrow keys to move
      </p>
    </div>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="bg-muted text-foreground rounded border px-1 py-0.5 font-sans text-[0.6875rem]">
      {children}
    </kbd>
  );
}
