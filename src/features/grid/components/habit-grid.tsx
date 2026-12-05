"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { toast } from "sonner";
import { describeDenial } from "@/features/checkins/messages";
import type { CheckInEntry } from "@/features/checkins/schema";
import { STATUS_LABELS } from "@/features/grid/cell-style";
import { GridCell } from "@/features/grid/components/grid-cell";
import { formatLongDate, getDayHeading, type GridView } from "@/features/grid/grid-range";
import { mergeRecords } from "@/features/grid/records";
import { useCheckInStore } from "@/features/grid/use-check-in-store";
import { useTickingNow } from "@/features/grid/use-ticking-now";
import type { HabitColor } from "@/features/habits/colors";
import { deriveCellStates, type CellState } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  eachDay,
  getWeekday,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import type { CheckInRecord, HabitDefinition } from "@/features/habits/rules/types";
import { MAX_CHECK_IN_VALUE } from "@/features/habits/schema";
import { cn } from "@/lib/utils";

export type GridHabit = {
  id: string;
  name: string;
  color: HabitColor;
  /** "Every day · before 09:00". */
  summary: string;
  /** "glasses", "min", or empty for a yes/no habit. */
  unit: string;
  incrementStep: number;
  definition: HabitDefinition;
};

type HabitGridProps = {
  habits: readonly GridHabit[];
  /** Check-ins for the shown range widened to whole weeks. */
  entries: readonly CheckInEntry[];
  range: DateRange;
  view: GridView;
  initialNow: LocalDateTime;
  timeZone: string;
  weekStartsOn: WeekStart;
  previousHref: string;
  nextHref: string;
};

type Position = { row: number; column: number };

const NO_RECORDS: ReadonlyMap<LocalDate, CheckInRecord> = new Map();
const REFRESH_AFTER_HIDDEN_MS = 30_000;

function readPosition(target: EventTarget): Position | null {
  if (!(target instanceof Element)) return null;
  const cell = target.closest<HTMLElement>("[data-row][data-column]");
  if (!cell) return null;
  const row = Number(cell.dataset.row);
  const column = Number(cell.dataset.column);
  return Number.isInteger(row) && Number.isInteger(column) ? { row, column } : null;
}

function describeCell(habit: GridHabit, cell: CellState): string {
  const parts = [habit.name, formatLongDate(cell.date), STATUS_LABELS[cell.status]];
  if (habit.definition.measurement !== "BOOLEAN" && cell.status !== "inactive") {
    parts.push(`${cell.value} of ${cell.target}${habit.unit ? ` ${habit.unit}` : ""}`);
  }
  return parts.join(", ");
}

export function HabitGrid(props: HabitGridProps) {
  const {
    habits,
    entries,
    range,
    view,
    initialNow,
    timeZone,
    weekStartsOn,
    previousHref,
    nextHref,
  } = props;
  const router = useRouter();
  const gridRef = useRef<HTMLDivElement>(null);
  const now = useTickingNow(initialNow, timeZone);
  const { saved, pending, saving, setValue } = useCheckInStore(entries);

  const { from, to } = range;
  const days = useMemo(() => eachDay({ from, to }), [from, to]);
  const rows = useMemo(() => {
    const definitions = new Map(habits.map((habit) => [habit.id, habit.definition]));
    const records = mergeRecords(saved.values(), pending.values(), definitions, now);
    return habits.map((habit) =>
      deriveCellStates(
        habit.definition,
        records.get(habit.id) ?? NO_RECORDS,
        { from, to },
        now,
        weekStartsOn,
      ),
    );
  }, [habits, saved, pending, now, from, to, weekStartsOn]);

  const todayColumn = days.indexOf(now.date);
  const [focus, setFocus] = useState<Position>({
    row: 0,
    column: Math.max(0, days.indexOf(initialNow.date)),
  });

  useEffect(() => {
    gridRef.current
      ?.querySelector("[data-today-heading]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);

  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else if (hiddenAt !== null && Date.now() - hiddenAt > REFRESH_AFTER_HIDDEN_MS) {
        // Another tab or device may have changed things while this one was in the background.
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [router]);

  function changeCell({ row, column }: Position, change: "advance" | "clear") {
    const habit = habits[row];
    const cell = rows[row]?.[column];
    if (!habit || !cell) return;
    if (!cell.write.allowed) {
      toast.error(describeDenial(cell.write.reason), { id: "check-in-denied" });
      return;
    }
    const next =
      change === "clear"
        ? 0
        : habit.definition.measurement === "BOOLEAN"
          ? cell.value > 0
            ? 0
            : 1
          : Math.min(MAX_CHECK_IN_VALUE, cell.value + habit.incrementStep);
    if (next !== cell.value) setValue(habit.id, cell.date, next);
  }

  function moveFocus(row: number, column: number) {
    const next = {
      row: Math.min(Math.max(row, 0), habits.length - 1),
      column: Math.min(Math.max(column, 0), days.length - 1),
    };
    setFocus(next);
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-row="${next.row}"][data-column="${next.column}"]`)
      ?.focus();
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const position = readPosition(event.target);
    if (!position) return;
    setFocus(position);
    changeCell(position, "advance");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const position = readPosition(event.target);
    if (!position || event.altKey || event.ctrlKey || event.metaKey) return;
    const { row, column } = position;

    switch (event.key) {
      case "ArrowLeft":
        moveFocus(row, column - 1);
        break;
      case "ArrowRight":
        moveFocus(row, column + 1);
        break;
      case "ArrowUp":
        moveFocus(row - 1, column);
        break;
      case "ArrowDown":
        moveFocus(row + 1, column);
        break;
      case "Home":
        moveFocus(row, 0);
        break;
      case "End":
        moveFocus(row, days.length - 1);
        break;
      case "PageUp":
        router.push(previousHref);
        break;
      case "PageDown":
        router.push(nextHref);
        break;
      case " ":
      case "Enter":
        changeCell(position, "advance");
        break;
      case "Backspace":
      case "Delete":
        changeCell(position, "clear");
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  const columns = `var(--name-column) repeat(${days.length}, minmax(var(--cell), 1fr))`;

  return (
    <div
      className={cn(
        "max-h-[calc(100dvh-14rem)] overflow-auto rounded-lg border [--name-column:8.5rem] sm:[--name-column:14rem]",
        view === "month" ? "[--cell:1.75rem]" : "[--cell:2.5rem]",
      )}
    >
      <div
        ref={gridRef}
        role="grid"
        aria-label="Habit check-ins"
        aria-rowcount={habits.length + 1}
        aria-colcount={days.length + 1}
        aria-busy={saving}
        className="w-max min-w-full text-sm"
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <div
          role="row"
          className="bg-background sticky top-0 z-20 grid border-b"
          style={{ gridTemplateColumns: columns }}
        >
          <div
            role="columnheader"
            className="bg-background text-muted-foreground sticky left-0 z-10 flex items-end px-3 pb-1.5 text-xs font-medium"
          >
            Habit
          </div>
          {days.map((day, column) => {
            const heading = getDayHeading(day);
            const isToday = column === todayColumn;
            return (
              <div
                key={day}
                role="columnheader"
                aria-label={formatLongDate(day)}
                data-today-heading={isToday ? "" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 border-l py-1.5",
                  column > 0 && getWeekday(day) === weekStartsOn && "border-l-foreground/25",
                  isToday && "bg-muted/60",
                )}
              >
                <span className="text-muted-foreground text-[0.65rem] leading-none">
                  {heading.weekday}
                </span>
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full text-xs leading-none tabular-nums",
                    isToday && "bg-foreground text-background font-medium",
                  )}
                >
                  {heading.day}
                </span>
              </div>
            );
          })}
        </div>

        {habits.map((habit, row) => (
          <div
            key={habit.id}
            role="row"
            data-habit-color={habit.color}
            className="grid border-b last:border-b-0"
            style={{ gridTemplateColumns: columns }}
          >
            <div
              role="rowheader"
              className="bg-background sticky left-0 z-10 flex min-w-0 items-center gap-2 px-3"
            >
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--habit)" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate leading-tight font-medium">{habit.name}</span>
                <span className="text-muted-foreground hidden truncate text-xs leading-tight sm:block">
                  {habit.summary}
                </span>
              </span>
            </div>
            {rows[row]?.map((cell, column) => (
              <GridCell
                key={cell.date}
                row={row}
                column={column}
                status={cell.status}
                value={cell.value}
                target={cell.target}
                numeric={habit.definition.measurement !== "BOOLEAN"}
                isToday={cell.isToday}
                startsWeek={column > 0 && getWeekday(cell.date) === weekStartsOn}
                writable={cell.write.allowed}
                focused={focus.row === row && focus.column === column}
                label={describeCell(habit, cell)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
