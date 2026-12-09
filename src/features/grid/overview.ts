import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  endOfWeek,
  startOfMonth,
  startOfWeek,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import {
  countPerfectDayStreaks,
  summarizeDays,
  totalDays,
  type HabitHistory,
} from "@/features/progress/day-summary";

export type OverviewDay = {
  date: LocalDate;
  /** The share of the day's check-ins that are done, or null when nothing was due. */
  share: number | null;
  isToday: boolean;
  isFuture: boolean;
};

/** The numbers above the grid. They describe now, whatever dates the grid is showing. */
export type GridOverviewData = {
  today: { done: number; expected: number };
  /** Days in a row on which everything due was done. */
  streak: { current: number; best: number };
  week: { rate: number | null; done: number; settled: number; days: OverviewDay[] };
  month: { rate: number | null; done: number; settled: number };
};

/** `histories` must hold every check-in on or after `from`, which must not be after the month's first day. */
export function buildOverview(
  histories: readonly HabitHistory[],
  now: LocalDateTime,
  weekStartsOn: WeekStart,
  from: LocalDate,
): GridOverviewData {
  const days = summarizeDays(
    histories,
    { from, to: endOfWeek(now.date, weekStartsOn) },
    now,
    weekStartsOn,
  );
  const weekStart = startOfWeek(now.date, weekStartsOn);
  const monthStart = startOfMonth(now.date);
  const upToToday = days.filter((day) => day.date <= now.date);
  const week = days.filter((day) => day.date >= weekStart);
  const today = days.find((day) => day.date === now.date);
  const weekTotals = totalDays(week);
  const monthTotals = totalDays(upToToday.filter((day) => day.date >= monthStart));

  return {
    today: { done: today?.done ?? 0, expected: today?.expected ?? 0 },
    streak: countPerfectDayStreaks(upToToday),
    week: {
      rate: weekTotals.rate,
      done: weekTotals.done,
      settled: weekTotals.settled,
      days: week.map((day) => ({
        date: day.date,
        share: day.expected === 0 ? null : day.done / day.expected,
        isToday: day.date === now.date,
        isFuture: day.date > now.date,
      })),
    },
    month: { rate: monthTotals.rate, done: monthTotals.done, settled: monthTotals.settled },
  };
}
