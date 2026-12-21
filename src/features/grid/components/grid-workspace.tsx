"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { AmountEditor } from "@/features/checkins/components/amount-editor";
import { describeDenial } from "@/features/checkins/messages";
import type { CheckInEntry } from "@/features/checkins/schema";
import { formatCellValue, STATUS_LABELS } from "@/features/grid/cell-style";
import { GridCell } from "@/features/grid/components/grid-cell";
import { GridOverview, type GoalCounts } from "@/features/grid/components/grid-overview";
import { formatLongDate, getDayHeading, type GridView } from "@/features/grid/grid-range";
import type { GridOverviewData } from "@/features/grid/overview";
import { mergeRecords } from "@/features/grid/records";
import { tallyColumn, tallyRow, type Tally } from "@/features/grid/tally";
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
import { createSegmentFinder } from "@/features/habits/rules/weeks";
import { getMaxCheckInValue } from "@/features/habits/schema";
import { formatCompactDuration, getBareUnit } from "@/lib/duration";
import { formatDuration, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type GridHabit = {
  id: string;
  name: string;
  color: HabitColor;
  icon: string | null;
  /** "Every day · before 09:00". */
  summary: string;
  /** "glasses", or empty. */
  unit: string;
  /** What today asks for: a count, or minutes. */
  target: number;
  incrementStep: number;
  definition: HabitDefinition;
};

type GridWorkspaceProps = {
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
  overview: GridOverviewData;
  goals: GoalCounts;
  monthName: string;
  /** Rendered between the overview and the grid. */
  toolbar: ReactNode;
  /** Rendered under the grid. */
  footer: ReactNode;
};

type Position = { row: number; column: number };
type Change = "advance" | "retreat" | "clear";
/** A cell whose exact amount is being typed, and the digit typed to open it, if one was. */
type Editing = Position & { typed?: string };

const NO_RECORDS: ReadonlyMap<LocalDate, CheckInRecord> = new Map();
const REFRESH_AFTER_HIDDEN_MS = 30_000;
/** How long after the last save before the numbers around the grid are fetched afresh. */
const REFRESH_AFTER_SAVE_MS = 600;
/** How long a finger rests on a cell to open its editor, as the pencil does for a mouse. */
const LONG_PRESS_MS = 450;
/** How far a finger may drift before the press counts as a scroll instead. */
const PRESS_SLOP_PX = 10;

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
  const { measurement } = habit.definition;
  if (measurement === "DURATION" && cell.status !== "inactive") {
    parts.push(`${formatDuration(cell.value)} of ${formatDuration(cell.target)}`);
  } else if (measurement === "COUNT" && cell.status !== "inactive") {
    parts.push(`${cell.value} of ${cell.target}${habit.unit ? ` ${habit.unit}` : ""}`);
  }
  return parts.join(", ");
}

/** A key that starts typing an amount into a cell, as in a spreadsheet. */
function isAmountKey(key: string): boolean {
  return /^[0-9]$/.test(key);
}

type AmountsLine = { full: string; short: string; spoken: string };

/** What a day asks for and what one click adds: "Target 30m · +5m a click". Null for yes/no. */
function describeAmounts(habit: GridHabit): AmountsLine | null {
  const { measurement } = habit.definition;
  if (measurement === "BOOLEAN") return null;
  const time = measurement === "DURATION";
  const compact = time ? formatCompactDuration : formatCellValue;
  const words = time ? formatDuration : formatNumber;
  const unit = habit.unit ? ` ${habit.unit}` : "";
  const target = compact(habit.target);
  const step = `+${compact(habit.incrementStep)}`;
  return {
    full: `Target ${target}${unit} · ${step} a click`,
    short: `${target} · ${step}`,
    spoken: `Target ${words(habit.target)}${unit}, each click adds ${words(habit.incrementStep)}`,
  };
}

function TallyMark({ tally, className }: { tally: Tally; className?: string }) {
  if (tally.expected === 0) return <span className="text-muted-foreground/60">–</span>;
  return (
    <span className={cn("flex w-full flex-col items-center gap-1", className)}>
      <span className="text-xs leading-none tabular-nums">
        <span className="text-foreground font-semibold">{tally.done}</span>
        <span className="text-muted-foreground">/{tally.expected}</span>
      </span>
      <span className="h-1 w-full max-w-10 overflow-hidden rounded-full bg-current/15">
        <span
          className="block h-full rounded-full bg-current transition-[width] duration-300"
          style={{ width: `${Math.min(1, tally.done / tally.expected) * 100}%` }}
        />
      </span>
    </span>
  );
}

export function GridWorkspace(props: GridWorkspaceProps) {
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
    overview,
    goals,
    monthName,
    toolbar,
    footer,
  } = props;
  const router = useRouter();
  const gridRef = useRef<HTMLDivElement>(null);
  const now = useTickingNow(initialNow, timeZone);
  const { saved, pending, saving, setValue, noteRefresh } = useCheckInStore(entries, () =>
    router.refresh(),
  );

  const { from, to } = range;
  const days = useMemo(() => eachDay({ from, to }), [from, to]);
  const rows = useMemo(() => {
    const definitions = new Map(habits.map((habit) => [habit.id, habit.definition]));
    const records = mergeRecords(saved.values(), pending.values(), definitions, now);
    return habits.map((habit) => {
      const checkIns = records.get(habit.id) ?? NO_RECORDS;
      const cells = deriveCellStates(habit.definition, checkIns, { from, to }, now, weekStartsOn);
      const findSegment = createSegmentFinder(habit.definition, checkIns, now, weekStartsOn);
      return { cells, tally: tallyRow(cells, findSegment) };
    });
  }, [habits, saved, pending, now, from, to, weekStartsOn]);
  const columnTallies = useMemo(
    () =>
      days.map((_, column) => tallyColumn(rows.flatMap((row) => row.cells[column]?.status ?? []))),
    [days, rows],
  );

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
        noteRefresh();
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [router, noteRefresh]);

  // The streak, week, month and goal figures come from the server, so they are fetched again
  // once a burst of changes has been saved. The cells and today's count never wait for this.
  const [savedSomething, setSavedSomething] = useState(false);
  if (saving && !savedSomething) setSavedSomething(true);
  useEffect(() => {
    if (saving || !savedSomething) return;
    const timer = setTimeout(() => {
      setSavedSomething(false);
      noteRefresh();
      router.refresh();
    }, REFRESH_AFTER_SAVE_MS);
    return () => clearTimeout(timer);
  }, [saving, savedSomething, router, noteRefresh]);

  function changeCell({ row, column }: Position, change: Change) {
    const habit = habits[row];
    const cell = rows[row]?.cells[column];
    if (!habit || !cell) return;
    if (!cell.write.allowed) {
      toast.error(describeDenial(cell.write.reason), { id: "check-in-denied" });
      return;
    }
    const { measurement } = habit.definition;
    let next: number;
    if (change === "clear") next = 0;
    else if (measurement === "BOOLEAN") next = change === "retreat" || cell.value > 0 ? 0 : 1;
    else if (change === "retreat") next = Math.max(0, cell.value - habit.incrementStep);
    else next = Math.min(getMaxCheckInValue(measurement), cell.value + habit.incrementStep);
    if (next !== cell.value) setValue(habit.id, cell.date, next);
  }

  const [editing, setEditing] = useState<Editing | null>(null);
  const editedCell = useRef<HTMLElement | null>(null);

  /** Opens the exact-amount editor on a count or time cell. False for a yes/no habit. */
  function openEditor(position: Position, typed?: string): boolean {
    const habit = habits[position.row];
    const cell = rows[position.row]?.cells[position.column];
    if (!habit || !cell || habit.definition.measurement === "BOOLEAN") return false;
    if (!cell.write.allowed) {
      toast.error(describeDenial(cell.write.reason), { id: "check-in-denied" });
      return true;
    }
    editedCell.current =
      gridRef.current?.querySelector<HTMLElement>(
        `[data-row="${position.row}"][data-column="${position.column}"]`,
      ) ?? null;
    setFocus(position);
    setEditing({ ...position, typed });
    return true;
  }

  function closeEditor() {
    if (!editing) return;
    setEditing(null);
    moveFocus(editing.row, editing.column);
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

  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  // The click a browser sends when a long press ends must not also add a step.
  const swallowClick = useRef(false);

  function cancelPress() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    swallowClick.current = false;
    cancelPress();
    if (event.pointerType === "mouse") return;
    const position = readPosition(event.target);
    if (!position) return;
    press.current = {
      x: event.clientX,
      y: event.clientY,
      timer: window.setTimeout(() => {
        press.current = null;
        swallowClick.current = openEditor(position);
      }, LONG_PRESS_MS),
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = press.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > PRESS_SLOP_PX) {
      cancelPress();
    }
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    const position = readPosition(event.target);
    if (!position) return;
    if (event.target instanceof Element && event.target.closest("[data-edit]")) {
      openEditor(position);
      return;
    }
    setFocus(position);
    changeCell(position, event.shiftKey ? "retreat" : "advance");
  }

  function onContextMenu(event: MouseEvent<HTMLDivElement>) {
    const position = readPosition(event.target);
    // Some phones turn a long press into this too; the editor should only open once.
    cancelPress();
    // A yes/no cell has no amount, so it keeps the browser's own menu.
    if (position && openEditor(position)) event.preventDefault();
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
      case "+":
      case "=":
        changeCell(position, "advance");
        break;
      case "-":
      case "_":
        changeCell(position, "retreat");
        break;
      case "Backspace":
      case "Delete":
        changeCell(position, "clear");
        break;
      case "F2":
        if (!openEditor(position)) return;
        break;
      default:
        if (!isAmountKey(event.key) || !openEditor(position, event.key)) return;
    }
    event.preventDefault();
  }

  const columns = `var(--name-column) repeat(${days.length}, minmax(var(--cell), 1fr)) var(--total)`;
  const rangeWord = view === "week" ? "this week" : "this month";

  return (
    <>
      <GridOverview
        data={overview}
        liveToday={todayColumn >= 0 ? (columnTallies[todayColumn] ?? null) : null}
        goals={goals}
        monthName={monthName}
      />
      {toolbar}
      <div
        data-view={view}
        data-dims-while-loading
        className={cn(
          "group/grid surface max-h-[calc(100dvh-9rem)] overflow-auto [--total:0px] sm:[--name-column:15rem] lg:[--name-column:18rem] lg:[--total:5.5rem]",
          // A phone shows the whole week without sideways scrolling, so its cells are smaller.
          view === "month"
            ? "[--cell:2.375rem] [--mark:1.75rem] [--name-column:8rem] [--row:3rem] lg:[--name-column:15rem] lg:[--total:4.5rem]"
            : "[--cell:2.125rem] [--mark:1.75rem] [--name-column:6.75rem] [--row:3rem] sm:[--cell:3rem] sm:[--mark:2.25rem] sm:[--row:3.5rem]",
        )}
      >
        <div
          ref={gridRef}
          role="grid"
          aria-label="Habit check-ins"
          aria-rowcount={habits.length + 2}
          aria-colcount={days.length + 2}
          aria-busy={saving}
          className="w-max min-w-full text-sm [-webkit-touch-callout:none]"
          onClick={onClick}
          onContextMenu={onContextMenu}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={cancelPress}
          onPointerCancel={cancelPress}
        >
          <div
            role="row"
            className="bg-card border-line sticky top-0 z-20 grid border-b"
            style={{ gridTemplateColumns: columns }}
          >
            <div role="columnheader" className="bg-card sticky left-0 z-10">
              <span className="sr-only">Habit</span>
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
                    "border-line flex min-w-0 flex-col items-center gap-1 border-l py-3",
                    column > 0 &&
                      getWeekday(day) === weekStartsOn &&
                      "border-l-foreground/25 dark:border-l-foreground/15",
                    isToday && "bg-accent/60",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs leading-none",
                      isToday ? "text-foreground font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {heading.weekday}
                  </span>
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-sm leading-none font-medium tabular-nums group-data-[view=month]/grid:size-6 group-data-[view=month]/grid:text-xs",
                      isToday && "bg-foreground text-background",
                    )}
                  >
                    {heading.day}
                  </span>
                </div>
              );
            })}
            <div
              role="columnheader"
              className="text-muted-foreground hidden items-end justify-center pb-3 text-xs lg:flex"
            >
              Done
            </div>
          </div>

          {habits.map((habit, row) => (
            <div
              key={habit.id}
              role="row"
              data-habit-color={habit.color}
              className="group/row border-line grid border-b last-of-type:border-b-0"
              style={{ gridTemplateColumns: columns }}
            >
              <div
                role="rowheader"
                className="bg-card group-hover/row:bg-muted sticky left-0 z-10 flex min-w-0 items-center gap-2 px-3 transition-colors sm:gap-3 sm:px-5"
              >
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--habit)/12 text-base leading-none max-sm:hidden"
                >
                  {habit.icon ?? <span className="size-2.5 rounded-full bg-(--habit)" />}
                </span>
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--habit) sm:hidden" />
                <HabitName habit={habit} />
              </div>
              {rows[row]?.cells.map((cell, column) => (
                <GridCell
                  key={cell.date}
                  row={row}
                  column={column}
                  status={cell.status}
                  value={cell.value}
                  target={cell.target}
                  numeric={habit.definition.measurement !== "BOOLEAN"}
                  time={habit.definition.measurement === "DURATION"}
                  isToday={cell.isToday}
                  startsWeek={column > 0 && getWeekday(cell.date) === weekStartsOn}
                  writable={cell.write.allowed}
                  editable={cell.write.allowed && habit.definition.measurement !== "BOOLEAN"}
                  focused={focus.row === row && focus.column === column}
                  label={describeCell(habit, cell)}
                />
              ))}
              <div
                role="gridcell"
                aria-readonly
                aria-label={`${habit.name}: ${rows[row]?.tally.done ?? 0} of ${rows[row]?.tally.expected ?? 0} done ${rangeWord}`}
                className="hidden items-center justify-center px-3 text-(--habit) lg:flex"
              >
                <TallyMark tally={rows[row]?.tally ?? { done: 0, expected: 0 }} />
              </div>
            </div>
          ))}

          <div
            role="row"
            className="bg-card border-line sticky bottom-0 z-20 grid border-t"
            style={{ gridTemplateColumns: columns, marginTop: -1 }}
          >
            <div
              role="rowheader"
              className="bg-card text-muted-foreground sticky left-0 z-10 flex items-center px-3 text-xs sm:px-5"
            >
              Done
            </div>
            {days.map((day, column) => {
              const tally = columnTallies[column] ?? { done: 0, expected: 0 };
              return (
                <div
                  key={day}
                  role="gridcell"
                  aria-readonly
                  aria-label={`${formatLongDate(day)}: ${tally.done} of ${tally.expected} done`}
                  className={cn(
                    "text-brand border-line flex h-11 items-center justify-center border-l px-1.5",
                    column > 0 &&
                      getWeekday(day) === weekStartsOn &&
                      "border-l-foreground/25 dark:border-l-foreground/15",
                    column === todayColumn && "bg-accent/60",
                  )}
                >
                  <TallyMark tally={tally} />
                </div>
              );
            })}
            <div role="gridcell" aria-readonly className="hidden lg:block" />
          </div>
        </div>
      </div>
      <CellEditor
        editing={editing}
        habit={editing ? habits[editing.row] : undefined}
        cell={editing ? rows[editing.row]?.cells[editing.column] : undefined}
        anchor={editedCell}
        onSave={(habit, cell, value) => {
          if (value !== cell.value) setValue(habit.id, cell.date, value);
          closeEditor();
        }}
        onClose={closeEditor}
      />
      {footer}
    </>
  );
}

/** The habit's name, with what a day asks for and what a click adds under it. */
function HabitName({ habit }: { habit: GridHabit }) {
  const amounts = describeAmounts(habit);
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <Link
        href={`/app/habits/${habit.id}`}
        title={habit.summary}
        className="max-w-full self-start truncate text-[0.9375rem] leading-tight font-medium underline-offset-4 outline-none hover:underline focus-visible:underline"
      >
        {habit.name}
      </Link>
      {amounts && (
        <span
          title={amounts.spoken}
          className="text-muted-foreground truncate text-xs leading-tight tabular-nums"
        >
          <span aria-hidden className="sm:hidden">
            {amounts.short}
          </span>
          <span aria-hidden className="max-sm:hidden">
            {amounts.full}
          </span>
          <span className="sr-only">{amounts.spoken}</span>
        </span>
      )}
    </span>
  );
}

type CellEditorProps = {
  editing: Editing | null;
  habit: GridHabit | undefined;
  cell: CellState | undefined;
  anchor: RefObject<HTMLElement | null>;
  onSave: (habit: GridHabit, cell: CellState, value: number) => void;
  onClose: () => void;
};

/** A cell's exact amount, typed rather than tapped out step by step. */
function CellEditor({ editing, habit, cell, anchor, onSave, onClose }: CellEditorProps) {
  const open = editing !== null && habit !== undefined && cell !== undefined;
  const time = habit?.definition.measurement === "DURATION";
  return (
    <Popover open={open} onOpenChange={(next) => !next && onClose()}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        className="w-72 p-4"
        // Focus goes back to the cell, which the grid does itself.
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {open && (
          <AmountEditor
            key={`${editing.row}:${editing.column}`}
            kind={time ? "time" : "count"}
            bareUnit={getBareUnit(cell.target)}
            initialValue={cell.value}
            typed={editing.typed}
            label={`${habit.name}, ${formatLongDate(cell.date)}`}
            unit={habit.unit}
            submitLabel="Save"
            max={getMaxCheckInValue(habit.definition.measurement)}
            onSubmit={(value) => onSave(habit, cell, value)}
          >
            {cell.value > 0 && (
              <Button type="button" variant="outline" onClick={() => onSave(habit, cell, 0)}>
                Clear
              </Button>
            )}
          </AmountEditor>
        )}
      </PopoverContent>
    </Popover>
  );
}
