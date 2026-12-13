import { Check, Clock, Keyboard, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hidden rounded-full lg:flex"
          >
            <Keyboard data-icon="inline-start" />
            Shortcuts
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 gap-2 rounded-2xl p-4 text-sm">
          <Shortcut keys={["Click", "Space"]}>Tick, or add one step</Shortcut>
          <Shortcut keys={["Shift+Click", "−"]}>Take a step away</Shortcut>
          <Shortcut keys={["⌫"]}>Clear</Shortcut>
          <Shortcut keys={["0–9", "Right-click"]}>Type an exact amount</Shortcut>
          <Shortcut keys={["← → ↑ ↓"]}>Move</Shortcut>
          <Shortcut keys={["PgUp", "PgDn"]}>Previous or next week</Shortcut>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Shortcut({ keys, children }: { keys: string[]; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{children}</span>
      <span className="flex gap-1">
        {keys.map((key) => (
          <Key key={key}>{key}</Key>
        ))}
      </span>
    </div>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="bg-muted text-foreground rounded-md px-1.5 py-0.5 font-sans text-[0.6875rem]">
      {children}
    </kbd>
  );
}
