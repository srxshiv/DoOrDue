import type { LocalDateTime } from "./clock";
import { addDays, startOfWeek, type LocalDate, type WeekStart } from "./local-date";
import { isActiveOn, resolveRule } from "./schedule";
import type { CheckInMap, HabitDefinition, RuleVersion } from "./types";
import { canStillCompleteToday } from "./window";

/**
 * The days of one calendar week that one N-times-a-week rule covers. Usually the whole week;
 * shorter when the habit starts, ends, is paused or changes rule part-way through.
 */
export type FlexSegment = {
  rule: RuleVersion;
  /** Ascending. */
  days: readonly LocalDate[];
  /** Completions owed: the weekly count, pro-rated for a shorter segment. */
  quota: number;
  doneCount: number;
  /** Unfinished days that can still be completed without backfilling. */
  daysLeft: number;
  outcome: "complete" | "failed" | "open";
  /** In a failed segment, the latest empty days that account for the shortfall. */
  missedDays: ReadonlySet<LocalDate>;
};

function buildSegment(
  habit: HabitDefinition,
  rule: RuleVersion,
  timesPerWeek: number,
  days: readonly LocalDate[],
  checkIns: CheckInMap,
  now: LocalDateTime,
): FlexSegment {
  const quota = Math.min(days.length, Math.ceil((timesPerWeek * days.length) / 7));
  const todayOpen = canStillCompleteToday(habit, rule.window, now);

  let doneCount = 0;
  let daysLeft = 0;
  const emptyAndGone: LocalDate[] = [];
  for (const day of days) {
    const value = checkIns.get(day)?.value ?? 0;
    if (value >= rule.target) {
      doneCount += 1;
    } else if (day > now.date || (day === now.date && todayOpen)) {
      daysLeft += 1;
    } else if (value === 0) {
      emptyAndGone.push(day);
    }
  }

  const remaining = Math.max(0, quota - doneCount);
  const outcome = remaining === 0 ? "complete" : remaining > daysLeft ? "failed" : "open";
  const shortfall = outcome === "failed" ? remaining - daysLeft : 0;
  const missedDays = new Set(shortfall > 0 ? emptyAndGone.slice(-shortfall) : []);

  return { rule, days, quota, doneCount, daysLeft, outcome, missedDays };
}

/** The N-times-a-week segments of the week that starts on `weekStart`, in date order. */
export function getFlexSegments(
  habit: HabitDefinition,
  weekStart: LocalDate,
  checkIns: CheckInMap,
  now: LocalDateTime,
): FlexSegment[] {
  const daysByRule = new Map<RuleVersion, LocalDate[]>();
  for (let offset = 0; offset < 7; offset += 1) {
    const day = addDays(weekStart, offset);
    if (!isActiveOn(habit, day)) continue;
    const rule = resolveRule(habit, day);
    if (rule.schedule.type !== "TIMES_PER_WEEK") continue;
    const days = daysByRule.get(rule);
    if (days) days.push(day);
    else daysByRule.set(rule, [day]);
  }

  const segments: FlexSegment[] = [];
  for (const [rule, days] of daysByRule) {
    if (rule.schedule.type !== "TIMES_PER_WEEK") continue;
    segments.push(buildSegment(habit, rule, rule.schedule.timesPerWeek, days, checkIns, now));
  }
  return segments;
}

/** Looks up the segment a day belongs to, computing each week once. */
export function createSegmentFinder(
  habit: HabitDefinition,
  checkIns: CheckInMap,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): (date: LocalDate) => FlexSegment | undefined {
  const byWeek = new Map<LocalDate, FlexSegment[]>();
  return (date) => {
    const weekStart = startOfWeek(date, weekStartsOn);
    let segments = byWeek.get(weekStart);
    if (!segments) {
      segments = getFlexSegments(habit, weekStart, checkIns, now);
      byWeek.set(weekStart, segments);
    }
    return segments.find((segment) => segment.days.includes(date));
  };
}
