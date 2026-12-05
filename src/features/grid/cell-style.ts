import type { CellStatus } from "@/features/habits/rules/cell-state";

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

/** The look of the mark inside a cell. Every state also has its own glyph, so colour is never the only cue. */
export const MARK_CLASSES: Record<CellStatus, string> = {
  done: "bg-(--habit) text-white",
  late: "bg-(--habit)/40 text-foreground",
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
