import { deriveCellStates, type CellState } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  getWeekday,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type Weekday,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { resolveRule } from "@/features/habits/rules/schedule";
import type { CheckInMap, HabitDefinition } from "@/features/habits/rules/types";
import { canStillCompleteToday } from "@/features/habits/rules/window";

/** A habit's rules together with everything logged for it. */
export type HabitHistory = { definition: HabitDefinition; checkIns: CheckInMap };

/** One day across several habits: how many check-ins were due and what became of them. */
export type DaySummary = {
  date: LocalDate;
  /** Check-ins due this day, whatever became of them. */
  expected: number;
  done: number;
  partial: number;
  missed: number;
  /** Due today and still possible: part of `expected`, but not yet a miss. */
  open: number;
};

export type DayTotals = {
  expected: number;
  done: number;
  partial: number;
  missed: number;
  open: number;
  /** Check-ins whose outcome is final: `expected` without the ones still open today. */
  settled: number;
  /** `done` as a share of `settled`, 0 to 1. Null when nothing has been settled. */
  rate: number | null;
  /** Days on which everything due was done. */
  perfectDays: number;
  /** Days with at least one check-in due. */
  dueDays: number;
};

export type Granularity = "day" | "week" | "month";

export type TrendPoint = {
  start: LocalDate;
  end: LocalDate;
  done: number;
  settled: number;
  rate: number | null;
};

export type WeekdayStat = { weekday: Weekday; done: number; settled: number; rate: number | null };

function isStillOpen(habit: HabitDefinition, cell: CellState, now: LocalDateTime): boolean {
  if (!cell.isToday) return false;
  if (cell.status === "due") return true;
  return (
    cell.status === "partial" &&
    canStillCompleteToday(habit, resolveRule(habit, cell.date).window, now)
  );
}

function addCell(day: DaySummary, habit: HabitDefinition, cell: CellState, now: LocalDateTime) {
  switch (cell.status) {
    case "done":
    case "late":
      day.expected += 1;
      day.done += 1;
      return;
    case "partial":
      day.expected += 1;
      day.partial += 1;
      break;
    case "missed":
      day.expected += 1;
      day.missed += 1;
      return;
    case "due":
      day.expected += 1;
      break;
    default:
      return;
  }
  if (isStillOpen(habit, cell, now)) day.open += 1;
}

/**
 * Every day of `range`, oldest first, counted across `histories`. A day of an N-times-a-week
 * habit counts when it was done, or when it was one of the days the week fell short by.
 */
export function summarizeDays(
  histories: readonly HabitHistory[],
  range: DateRange,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): DaySummary[] {
  let days: DaySummary[] | null = null;
  for (const { definition, checkIns } of histories) {
    const cells = deriveCellStates(definition, checkIns, range, now, weekStartsOn);
    days ??= cells.map((cell) => ({
      date: cell.date,
      expected: 0,
      done: 0,
      partial: 0,
      missed: 0,
      open: 0,
    }));
    cells.forEach((cell, index) => {
      const day = days?.[index];
      if (day) addCell(day, definition, cell, now);
    });
  }
  return days ?? [];
}

function toRate(done: number, settled: number): number | null {
  return settled === 0 ? null : done / settled;
}

export function totalDays(days: readonly DaySummary[]): DayTotals {
  const totals = { expected: 0, done: 0, partial: 0, missed: 0, open: 0 };
  let perfectDays = 0;
  let dueDays = 0;
  for (const day of days) {
    totals.expected += day.expected;
    totals.done += day.done;
    totals.partial += day.partial;
    totals.missed += day.missed;
    totals.open += day.open;
    if (day.expected > 0) dueDays += 1;
    if (day.expected > 0 && day.done === day.expected) perfectDays += 1;
  }
  const settled = totals.expected - totals.open;
  return { ...totals, settled, rate: toRate(totals.done, settled), perfectDays, dueDays };
}

/**
 * Runs of days on which everything due was done. Days with nothing due are skipped, and so
 * is today while something can still be done, so neither breaks a run.
 */
export function countPerfectDayStreaks(days: readonly DaySummary[]): {
  current: number;
  best: number;
} {
  let current = 0;
  let best = 0;
  for (const day of days) {
    if (day.expected === 0) continue;
    if (day.done === day.expected) current += 1;
    else if (day.open > 0) continue;
    else current = 0;
    best = Math.max(best, current);
  }
  return { current, best };
}

function getBucketStart(
  date: LocalDate,
  granularity: Granularity,
  weekStartsOn: WeekStart,
): LocalDate {
  if (granularity === "week") return startOfWeek(date, weekStartsOn);
  if (granularity === "month") return startOfMonth(date);
  return date;
}

/** The days grouped into days, weeks or months, oldest first. A bucket cut short by the range keeps its real first day. */
export function bucketDays(
  days: readonly DaySummary[],
  granularity: Granularity,
  weekStartsOn: WeekStart,
): TrendPoint[] {
  const points: TrendPoint[] = [];
  let key: LocalDate | null = null;
  for (const day of days) {
    const bucket = getBucketStart(day.date, granularity, weekStartsOn);
    let point = points[points.length - 1];
    if (!point || bucket !== key) {
      key = bucket;
      point = { start: day.date, end: day.date, done: 0, settled: 0, rate: null };
      points.push(point);
    }
    point.end = day.date;
    point.done += day.done;
    point.settled += day.expected - day.open;
    point.rate = toRate(point.done, point.settled);
  }
  return points;
}

/** Seven entries, indexed by weekday (0 Sunday). */
export function summarizeWeekdays(days: readonly DaySummary[]): WeekdayStat[] {
  const stats: WeekdayStat[] = Array.from({ length: 7 }, (_, weekday) => ({
    weekday: weekday as Weekday,
    done: 0,
    settled: 0,
    rate: null,
  }));
  for (const day of days) {
    const stat = stats[getWeekday(day.date)];
    if (!stat) continue;
    stat.done += day.done;
    stat.settled += day.expected - day.open;
    stat.rate = toRate(stat.done, stat.settled);
  }
  return stats;
}

/**
 * How full a day was, for a heatmap: null when nothing was due, 0 when nothing due was done,
 * then 1 to 4 as the share done rises, with 4 kept for a day on which everything was done.
 */
export function getHeatLevel(day: DaySummary): 0 | 1 | 2 | 3 | 4 | null {
  if (day.expected === 0) return null;
  const share = day.done / day.expected;
  if (share === 0) return 0;
  if (share >= 1) return 4;
  if (share > 2 / 3) return 3;
  return share > 1 / 3 ? 2 : 1;
}
