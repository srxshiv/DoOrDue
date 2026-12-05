import { Check, Clock, X } from "lucide-react";
import { memo, type CSSProperties } from "react";
import { formatCellValue, MARK_CLASSES } from "@/features/grid/cell-style";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import { cn } from "@/lib/utils";

type GridCellProps = {
  row: number;
  column: number;
  status: CellStatus;
  value: number;
  target: number;
  numeric: boolean;
  isToday: boolean;
  startsWeek: boolean;
  writable: boolean;
  focused: boolean;
  label: string;
};

function getFillStyle(
  status: CellStatus,
  value: number,
  target: number,
): CSSProperties | undefined {
  if (status !== "partial" || target <= 0) return undefined;
  const percent = Math.round(Math.min(1, value / target) * 100);
  return {
    backgroundImage: `linear-gradient(to top, color-mix(in oklab, var(--habit) 30%, transparent) ${percent}%, transparent ${percent}%)`,
  };
}

function CellMark({ status, value, numeric }: Pick<GridCellProps, "status" | "value" | "numeric">) {
  if (status === "missed") return <X className="size-3.5" strokeWidth={2.5} />;
  if (status === "not_scheduled") return <span className="bg-border size-1 rounded-full" />;
  if (status === "done" || status === "late" || status === "partial") {
    if (numeric)
      return (
        <span className="text-[0.7rem] leading-none font-medium tabular-nums">
          {formatCellValue(value)}
        </span>
      );
    return status === "late" ? (
      <Clock className="size-3.5" strokeWidth={2.5} />
    ) : (
      <Check className="size-3.5" strokeWidth={3} />
    );
  }
  return null;
}

export const GridCell = memo(function GridCell(props: GridCellProps) {
  const {
    row,
    column,
    status,
    value,
    target,
    numeric,
    isToday,
    startsWeek,
    writable,
    focused,
    label,
  } = props;
  return (
    <div
      role="gridcell"
      tabIndex={focused ? 0 : -1}
      data-row={row}
      data-column={column}
      data-status={status}
      aria-label={label}
      aria-disabled={writable ? undefined : true}
      className={cn(
        "focus-visible:ring-ring flex h-9 cursor-pointer items-center justify-center border-l outline-none select-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset aria-disabled:cursor-default",
        startsWeek && "border-l-foreground/25",
        isToday && "bg-muted/60",
      )}
    >
      <span
        aria-hidden
        style={getFillStyle(status, value, target)}
        className={cn("flex size-6.5 items-center justify-center rounded-md", MARK_CLASSES[status])}
      >
        <CellMark status={status} value={value} numeric={numeric} />
      </span>
    </div>
  );
});
