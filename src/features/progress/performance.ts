import type { LocalDateTime } from "@/features/habits/rules/clock";
import { addDays, type DateRange, type WeekStart } from "@/features/habits/rules/local-date";
import { buildPeriods, type Period } from "@/features/habits/rules/periods";
import { resolveRule } from "@/features/habits/rules/schedule";
import { computeCompletionRate } from "@/features/habits/rules/stats";
import { countStreaks, type Streaks } from "@/features/habits/rules/streaks";
import type { HabitHistory } from "@/features/progress/day-summary";

/** Why a habit is worth a look: a run of misses, or a clear drop over the last four weeks. */
export type AttentionReason =
  | { kind: "missed_run"; missed: number; unit: "day" | "week" }
  | { kind: "dropping"; from: number; to: number };

export type HabitPerformance = {
  /** Completed periods as a share of those over, within the range. */
  completionRate: number | null;
  complete: number;
  settled: number;
  /** Over the habit's whole life, not just the range. */
  streaks: Streaks;
  /** Days in the range on which the habit reached its target. */
  completions: number;
  daysCheckedIn: number;
  /** The sum of the range's check-in values: the count, or the minutes. */
  total: number;
  attention: AttentionReason | null;
};

const MISSED_RUN_MIN = 3;
const DROP_WINDOW_DAYS = 14;
const DROP_MIN_PERIODS = 3;
const DROP_MIN_FALL = 0.25;

function isSettled(period: Period): boolean {
  return period.outcome !== "open";
}

/** Null unless the habit has been slipping lately. `periods` must run up to today, oldest first. */
export function findAttention(
  periods: readonly Period[],
  now: LocalDateTime,
): AttentionReason | null {
  const settled = periods.filter(isSettled);

  let missed = 0;
  for (let index = settled.length - 1; index >= 0; index -= 1) {
    if (settled[index]?.outcome !== "incomplete") break;
    missed += 1;
  }
  const last = settled[settled.length - 1];
  if (last && missed >= MISSED_RUN_MIN) return { kind: "missed_run", missed, unit: last.kind };

  const recentFrom = addDays(now.date, -DROP_WINDOW_DAYS + 1);
  const priorFrom = addDays(recentFrom, -DROP_WINDOW_DAYS);
  const recent = settled.filter((period) => period.start >= recentFrom);
  const prior = settled.filter((period) => period.start >= priorFrom && period.start < recentFrom);
  if (recent.length < DROP_MIN_PERIODS || prior.length < DROP_MIN_PERIODS) return null;

  const from = computeCompletionRate(prior) ?? 0;
  const to = computeCompletionRate(recent) ?? 0;
  return from - to >= DROP_MIN_FALL ? { kind: "dropping", from, to } : null;
}

/** One habit's numbers for `range`. `history.checkIns` must hold every check-in since its start. */
export function summarizePerformance(
  history: HabitHistory,
  range: DateRange,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): HabitPerformance {
  const { definition, checkIns } = history;
  const lifetime = buildPeriods(
    definition,
    checkIns,
    { from: definition.startDate, to: now.date },
    now,
    weekStartsOn,
  );
  const inRange = lifetime.filter(
    (period) => period.start >= range.from && period.start <= range.to && isSettled(period),
  );

  let completions = 0;
  let daysCheckedIn = 0;
  let total = 0;
  for (const [date, { value }] of checkIns) {
    if (value <= 0 || date < range.from || date > range.to) continue;
    daysCheckedIn += 1;
    total += value;
    if (value >= resolveRule(definition, date).target) completions += 1;
  }

  return {
    completionRate: computeCompletionRate(inRange),
    complete: inRange.filter((period) => period.outcome === "complete").length,
    settled: inRange.length,
    streaks: countStreaks(lifetime),
    completions,
    daysCheckedIn,
    total,
    attention: definition.archived ? null : findAttention(lifetime, now),
  };
}
