import { Check, Clock, Pencil, Plus, X } from "lucide-react";
import { memo, type CSSProperties } from "react";
import { formatCellValue, MARK_CLASSES } from "@/features/grid/cell-style";
import type { CellStatus } from "@/features/habits/rules/cell-state";
import { formatCompactDuration } from "@/lib/duration";
import { cn } from "@/lib/utils";

type GridCellProps = {
  row: number;
  column: number;
  status: CellStatus;
  value: number;
  target: number;
  numeric: boolean;
  /** Values are minutes, shown as "2h30". */
  time: boolean;
  isToday: boolean;
  startsWeek: boolean;
  writable: boolean;
  /** Has an amount that can be typed in exactly, behind a pencil shown on hover. */
  editable: boolean;
  focused: boolean;
  label: string;
};

/** A partly done cell is its own small progress bar, filling from the left. */
function getFillStyle(
  status: CellStatus,
  value: number,
  target: number,
): CSSProperties | undefined {
  if (status !== "partial" || target <= 0) return undefined;
  const percent = Math.round(Math.min(1, value / target) * 100);
  return {
    backgroundImage: `linear-gradient(to right, color-mix(in oklab, var(--habit) 32%, transparent) ${percent}%, color-mix(in oklab, var(--habit) 8%, transparent) ${percent}%)`,
  };
}

function NumericMark({
  status,
  value,
  target,
  time,
}: Pick<GridCellProps, "status" | "value" | "target" | "time">) {
  const format = time ? formatCompactDuration : formatCellValue;
  return (
    <>
      <span className="leading-none font-semibold tabular-nums">
        {format(value)}
        {/* The week view has room to show the target beside the value. */}
        <span className="hidden font-normal opacity-70 lg:group-data-[view=week]/grid:inline">
          {" / "}
          {format(target)}
        </span>
      </span>
      {status === "late" && (
        <Clock
          className="bg-card text-foreground absolute -top-1.5 -right-1.5 size-3.5 rounded-full"
          strokeWidth={2.5}
        />
      )}
    </>
  );
}

function CellMark(props: Pick<GridCellProps, "status" | "value" | "target" | "numeric" | "time">) {
  const { status, numeric } = props;
  if (status === "missed") return <X className="size-4" strokeWidth={2.5} />;
  if (status === "done" || status === "late" || status === "partial") {
    if (numeric) return <NumericMark {...props} />;
    return status === "late" ? (
      <Clock className="size-4" strokeWidth={2.5} />
    ) : (
      <Check className="size-4" strokeWidth={3} />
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
    time,
    isToday,
    startsWeek,
    writable,
    editable,
    focused,
    label,
  } = props;
  const empty = status === "due" || status === "not_scheduled";
  const filled = status === "done" || status === "late" || status === "partial";
  const Hint = numeric ? Plus : Check;
  return (
    <div
      role="gridcell"
      tabIndex={focused ? 0 : -1}
      data-row={row}
      data-column={column}
      data-status={status}
      aria-label={label}
      title={label}
      aria-disabled={writable ? undefined : true}
      className={cn(
        "group/cell focus-visible:ring-ring border-line relative flex h-(--row) cursor-pointer items-center justify-center border-l outline-none select-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset aria-disabled:cursor-default",
        writable && "hover:bg-muted/70",
        startsWeek && "border-l-foreground/25 dark:border-l-foreground/15",
        isToday && "bg-accent/60",
      )}
    >
      <span
        aria-hidden
        style={getFillStyle(status, value, target)}
        className={cn(
          "relative flex size-(--mark) items-center justify-center rounded-lg text-xs transition-transform group-active/cell:scale-90 group-data-[view=month]/grid:text-[0.6875rem]",
          numeric &&
            filled &&
            "lg:group-data-[view=week]/grid:w-auto lg:group-data-[view=week]/grid:min-w-20 lg:group-data-[view=week]/grid:px-3",
          MARK_CLASSES[status],
        )}
      >
        <CellMark status={status} value={value} target={target} numeric={numeric} time={time} />
        {status === "not_scheduled" && (
          <span
            className={cn("bg-border size-1.5 rounded-full", writable && "group-hover/cell:hidden")}
          />
        )}
        {writable && empty && (
          <Hint
            className="text-muted-foreground hidden size-4 opacity-60 group-hover/cell:block"
            strokeWidth={2.5}
          />
        )}
      </span>
      {editable && (
        // Only a pointer needs it: the keyboard has F2 and digits, a touch screen a long press.
        <span
          data-edit
          aria-hidden
          title="Type an exact amount"
          className="bg-card text-muted-foreground ring-border hover:text-foreground absolute top-1 right-1 z-10 hidden size-5 items-center justify-center rounded-full shadow-xs ring-1 group-hover/cell:flex group-data-[view=month]/grid:top-0.5 group-data-[view=month]/grid:right-0.5 group-data-[view=month]/grid:size-4"
        >
          <Pencil className="size-3 group-data-[view=month]/grid:size-2.5" strokeWidth={2.5} />
        </span>
      )}
    </div>
  );
});
