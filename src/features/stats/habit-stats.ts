import { deriveCellStates, type CellState } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  addDays,
  endOfWeek,
  maxDate,
  minDate,
  startOfWeek,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { buildPeriods, type Period } from "@/features/habits/rules/periods";
import { computeCompletionRate, computeConsistencyScore } from "@/features/habits/rules/stats";
import { countStreaks, type Streaks } from "@/features/habits/rules/streaks";
import type { CheckInMap, HabitDefinition } from "@/features/habits/rules/types";

export const HISTORY_WEEKS = 26;

export type WeekSummary = {
  start: LocalDate;
  /** Periods completed, out of the `settled` ones that are over. */
  complete: number;
  settled: number;
  /** 0 to 1. Null when nothing that week was due and over. */
  rate: number | null;
};

export type HabitStats = {
  streaks: Streaks;
  completionRate: number | null;
  consistency: number | null;
  daysCheckedIn: number;
  /** The sum of every check-in's value: days for a yes/no habit, the amount otherwise. */
  total: number;
  /** Oldest first, ending with the current week. */
  weeks: WeekSummary[];
  /** One column per week of `weeks`, each holding that week's seven days in order. */
  calendar: CellState[][];
};

function summarizeWeeks(
  periods: readonly Period[],
  firstWeek: LocalDate,
  lastWeek: LocalDate,
  weekStartsOn: WeekStart,
): WeekSummary[] {
  const counts = new Map<LocalDate, { complete: number; settled: number }>();
  for (const period of periods) {
    if (period.outcome === "open") continue;
    const week = startOfWeek(period.start, weekStartsOn);
    const count = counts.get(week) ?? { complete: 0, settled: 0 };
    count.settled += 1;
    if (period.outcome === "complete") count.complete += 1;
    counts.set(week, count);
  }

  const weeks: WeekSummary[] = [];
  for (let start = firstWeek; start <= lastWeek; start = addDays(start, 7)) {
    const { complete, settled } = counts.get(start) ?? { complete: 0, settled: 0 };
    weeks.push({ start, complete, settled, rate: settled === 0 ? null : complete / settled });
  }
  return weeks;
}

function chunkWeeks(cells: readonly CellState[]): CellState[][] {
  const columns: CellState[][] = [];
  for (let index = 0; index < cells.length; index += 7) columns.push(cells.slice(index, index + 7));
  return columns;
}

/**
 * Everything the habit page shows. Streaks and rates cover the habit's whole life, so
 * `checkIns` must hold every check-in since its start date; the weekly history covers the
 * last `historyWeeks` weeks, or fewer for a newer habit.
 */
export function summarizeHabit(
  habit: HabitDefinition,
  checkIns: CheckInMap,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
  historyWeeks: number = HISTORY_WEEKS,
): HabitStats {
  const periods = buildPeriods(
    habit,
    checkIns,
    { from: habit.startDate, to: now.date },
    now,
    weekStartsOn,
  );
  const thisWeek = startOfWeek(now.date, weekStartsOn);
  const firstWeek = minDate(
    thisWeek,
    maxDate(addDays(thisWeek, -7 * (historyWeeks - 1)), startOfWeek(habit.startDate, weekStartsOn)),
  );
  const cells = deriveCellStates(
    habit,
    checkIns,
    { from: firstWeek, to: endOfWeek(now.date, weekStartsOn) },
    now,
    weekStartsOn,
  );

  let daysCheckedIn = 0;
  let total = 0;
  for (const { value } of checkIns.values()) {
    if (value <= 0) continue;
    daysCheckedIn += 1;
    total += value;
  }

  return {
    streaks: countStreaks(periods),
    completionRate: computeCompletionRate(periods),
    consistency: computeConsistencyScore(periods),
    daysCheckedIn,
    total,
    weeks: summarizeWeeks(periods, firstWeek, thisWeek, weekStartsOn),
    calendar: chunkWeeks(cells),
  };
}
