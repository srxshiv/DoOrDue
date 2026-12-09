import type { LocalDateTime } from "@/features/habits/rules/clock";
import {
  addDays,
  diffDays,
  maxDate,
  minDate,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import { buildPeriods } from "@/features/habits/rules/periods";
import { resolveRule } from "@/features/habits/rules/schedule";
import type { HabitHistory } from "@/features/progress/day-summary";

export const GOAL_METRICS = ["COMPLETIONS", "AMOUNT", "CONSISTENCY", "MANUAL"] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];

export type GoalDefinition = {
  metric: GoalMetric;
  /** CONSISTENCY: a percentage, 1 to 100. Otherwise the amount to reach. */
  target: number;
  startDate: LocalDate;
  endDate: LocalDate;
  /** The day the goal was set. Pace is judged from here: nobody is behind on a goal not yet made. */
  createdOn: LocalDate;
  /** MANUAL only: what the user has recorded so far. */
  manualValue: number;
  paused: boolean;
  /** The user marked it complete themselves, whatever the numbers say. */
  markedComplete: boolean;
};

export type GoalStatus = "upcoming" | "on_track" | "at_risk" | "completed" | "missed" | "paused";

export type GoalProgress = {
  /** Completions, amount or recorded value so far; for CONSISTENCY, the percentage done. */
  value: number;
  target: number;
  /** How full the progress bar is, 0 to 1. */
  fraction: number;
  remaining: number;
  /**
   * Where a steady pace would have the value by today, starting from what was already done
   * when the goal was set. Null when pace does not apply.
   */
  expected: number | null;
  /** Days left to work on it, today included. 0 once the deadline has passed. */
  daysLeft: number;
  totalDays: number;
  status: GoalStatus;
};

function isInWindow(date: LocalDate, from: LocalDate, to: LocalDate): boolean {
  return date >= from && date <= to;
}

function countCompletions(histories: readonly HabitHistory[], from: LocalDate, to: LocalDate) {
  let count = 0;
  for (const { definition, checkIns } of histories) {
    for (const [date, { value }] of checkIns) {
      if (isInWindow(date, from, to) && value >= resolveRule(definition, date).target) count += 1;
    }
  }
  return count;
}

function sumAmounts(histories: readonly HabitHistory[], from: LocalDate, to: LocalDate) {
  let total = 0;
  for (const { checkIns } of histories) {
    for (const [date, { value }] of checkIns) {
      if (isInWindow(date, from, to) && value > 0) total += value;
    }
  }
  return total;
}

/** The share of settled periods completed, as a whole percentage. Null when nothing has settled. */
function measureConsistency(
  histories: readonly HabitHistory[],
  from: LocalDate,
  to: LocalDate,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): number | null {
  let complete = 0;
  let settled = 0;
  for (const { definition, checkIns } of histories) {
    for (const period of buildPeriods(definition, checkIns, { from, to }, now, weekStartsOn)) {
      if (period.outcome === "open") continue;
      settled += 1;
      if (period.outcome === "complete") complete += 1;
    }
  }
  return settled === 0 ? null : Math.round((100 * complete) / settled);
}

function resolveStatus(
  goal: GoalDefinition,
  value: number,
  expected: number | null,
  judged: boolean,
  now: LocalDateTime,
): GoalStatus {
  if (goal.markedComplete) return "completed";
  if (goal.paused) return "paused";
  if (now.date < goal.startDate) return "upcoming";

  const ended = now.date > goal.endDate;
  const reached = value >= goal.target;
  if (goal.metric === "CONSISTENCY") {
    if (ended) return reached ? "completed" : "missed";
    return !judged || reached ? "on_track" : "at_risk";
  }
  if (reached) return "completed";
  if (ended) return "missed";
  return expected === null || value >= Math.floor(expected) ? "on_track" : "at_risk";
}

/**
 * The value a steady pace would have reached by today. The pace runs from the day the goal
 * was set (or its start date, if later) to the deadline, and begins at whatever had already
 * been done by then. It counts whole days gone by, so its first day expects nothing more.
 */
function computeExpected(
  goal: GoalDefinition,
  histories: readonly HabitHistory[],
  now: LocalDateTime,
): number | null {
  if (goal.metric === "CONSISTENCY") return null;
  const { startDate, endDate, target } = goal;
  const paceFrom = maxDate(startDate, minDate(goal.createdOn, endDate));
  const before = addDays(paceFrom, -1);
  let baseline = 0;
  if (paceFrom > startDate && goal.metric === "COMPLETIONS") {
    baseline = countCompletions(histories, startDate, before);
  } else if (paceFrom > startDate && goal.metric === "AMOUNT") {
    baseline = sumAmounts(histories, startDate, before);
  }
  if (baseline >= target) return target;

  const paceDays = diffDays(paceFrom, endDate) + 1;
  const daysGone = Math.min(paceDays, Math.max(0, diffDays(paceFrom, now.date)));
  return baseline + ((target - baseline) * daysGone) / paceDays;
}

/**
 * Where a goal stands today. `histories` are the habits it draws on, each with every check-in
 * inside the goal's dates; they are ignored for a MANUAL goal.
 */
export function computeGoalProgress(
  goal: GoalDefinition,
  histories: readonly HabitHistory[],
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): GoalProgress {
  const { startDate, endDate, target } = goal;
  const through = minDate(endDate, now.date);
  const started = now.date >= startDate;
  const totalDays = diffDays(startDate, endDate) + 1;
  const daysLeft = now.date > endDate ? 0 : diffDays(maxDate(now.date, startDate), endDate) + 1;

  let value = 0;
  let judged = true;
  if (goal.metric === "MANUAL") {
    value = goal.manualValue;
  } else if (started && goal.metric === "COMPLETIONS") {
    value = countCompletions(histories, startDate, through);
  } else if (started && goal.metric === "AMOUNT") {
    value = sumAmounts(histories, startDate, through);
  } else if (started) {
    const percent = measureConsistency(histories, startDate, through, now, weekStartsOn);
    judged = percent !== null;
    value = percent ?? 0;
  }

  const expected = started ? computeExpected(goal, histories, now) : null;

  return {
    value,
    target,
    fraction: target <= 0 ? 0 : Math.min(1, value / target),
    remaining: Math.max(0, target - value),
    expected,
    daysLeft,
    totalDays,
    status: resolveStatus(goal, value, expected, judged, now),
  };
}
