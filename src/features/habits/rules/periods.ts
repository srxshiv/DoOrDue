import type { LocalDateTime } from "./clock";
import {
  eachDay,
  maxDate,
  minDate,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "./local-date";
import { getExpectation, resolveRule } from "./schedule";
import type { CheckInMap, HabitDefinition } from "./types";
import { createSegmentFinder, type FlexSegment } from "./weeks";
import { canStillCompleteToday } from "./window";

/**
 * One unit a habit is judged by: a scheduled day, or one week's worth of an N-times-a-week
 * rule. `open` means it can still be completed, so it neither counts nor breaks anything.
 */
export type Period = {
  kind: "day" | "week";
  start: LocalDate;
  end: LocalDate;
  outcome: "complete" | "incomplete" | "open";
  /** 0 to 1: the share of the period that was done. */
  credit: number;
};

function toWeekPeriod(segment: FlexSegment): Period {
  const start = segment.days[0];
  const end = segment.days[segment.days.length - 1];
  if (start === undefined || end === undefined) throw new RangeError("A segment always has a day");
  return {
    kind: "week",
    start,
    end,
    outcome: segment.outcome === "failed" ? "incomplete" : segment.outcome,
    credit: segment.quota === 0 ? 1 : Math.min(1, segment.doneCount / segment.quota),
  };
}

/** Every period that has begun within `range`, oldest first. Days after today are left out. */
export function buildPeriods(
  habit: HabitDefinition,
  checkIns: CheckInMap,
  range: DateRange,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): Period[] {
  const from = maxDate(range.from, habit.startDate);
  const to = minDate(minDate(range.to, now.date), habit.endDate ?? now.date);
  const findSegment = createSegmentFinder(habit, checkIns, now, weekStartsOn);
  const seen = new Set<FlexSegment>();
  const periods: Period[] = [];

  for (const date of eachDay({ from, to })) {
    const expectation = getExpectation(habit, date);
    if (expectation === "none") continue;

    if (expectation === "flexible") {
      const segment = findSegment(date);
      if (segment && !seen.has(segment)) {
        seen.add(segment);
        periods.push(toWeekPeriod(segment));
      }
      continue;
    }

    const rule = resolveRule(habit, date);
    const value = checkIns.get(date)?.value ?? 0;
    const complete = value >= rule.target;
    const open = !complete && date === now.date && canStillCompleteToday(habit, rule.window, now);
    periods.push({
      kind: "day",
      start: date,
      end: date,
      outcome: complete ? "complete" : open ? "open" : "incomplete",
      credit: complete ? 1 : Math.min(1, value / rule.target),
    });
  }
  return periods;
}
