import type { CellStatus } from "@/features/habits/rules/cell-state";
import { cn } from "@/lib/utils";

/** How each state is said aloud and in the legend. */
export const STATUS_LABELS: Record<CellStatus, string> = {
  done: "Done",
  late: "Done late",
  partial: "Partly done",
  due: "Due today",
  missed: "Missed",
  future: "Upcoming",
  not_scheduled: "Not expected",
  inactive: "Not active",
};

/** What each state means, for the legend's tooltips. */
export const STATUS_HINTS: Record<CellStatus, string> = {
  done: "Finished on the day, inside its time of day.",
  late: "Finished, but after the day or outside its time of day.",
  partial: "Started, but short of the target.",
  due: "Expected today and still open.",
  missed: "Was expected and not done.",
  future: "Has not come yet.",
  not_scheduled: "Nothing was expected on this day.",
  inactive: "Before the habit started, after it ended, or while it was paused.",
};

/** The look of the mark inside a cell. Every state also has its own glyph, so colour is never the only cue. */
export const MARK_CLASSES: Record<CellStatus, string> = {
  done: "bg-(--habit) text-white",
  late: "bg-(--habit)/25 text-foreground ring-1 ring-(--habit)/50 ring-inset",
  partial: "border border-(--habit)/70 text-foreground",
  due: "border-2 border-(--habit)",
  missed: "bg-destructive/10 text-destructive",
  future: "",
  not_scheduled: "",
  inactive:
    "bg-[repeating-linear-gradient(135deg,transparent,transparent_3px,var(--border)_3px,var(--border)_4px)]",
};

/** 1250 as "1.2k", so a large count still fits a small cell. */
export function formatCellValue(value: number): string {
  if (value < 1000) return String(value);
  const thousands = Math.floor(value / 100) / 10;
  return `${thousands}k`;
}

/**
 * A day as a small square, for history strips and calendars. Grid cells leave empty days to
 * the cell's own background; here each day is its own shape, so empty ones get a fill too.
 */
export function getSquareClass(status: CellStatus): string {
  return cn(
    "rounded-[3px]",
    status === "not_scheduled" && "bg-muted",
    status === "future" && "bg-muted/40",
    MARK_CLASSES[status],
  );
}
