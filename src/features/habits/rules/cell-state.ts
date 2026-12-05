import type { LocalDateTime } from "./clock";
import { eachDay, type DateRange, type LocalDate, type WeekStart } from "./local-date";
import { getExpectation, isActiveOn, resolveRule } from "./schedule";
import type { CheckInMap, Expectation, HabitDefinition } from "./types";
import { createSegmentFinder, type FlexSegment } from "./weeks";
import { canStillCompleteToday, isLateCompletion } from "./window";
import { canWriteCheckIn, type WritePermission } from "./write-policy";

export type CellStatus =
  "inactive" | "not_scheduled" | "future" | "due" | "partial" | "done" | "late" | "missed";

export type CellState = {
  date: LocalDate;
  status: CellStatus;
  expectation: Expectation;
  value: number;
  target: number;
  isToday: boolean;
  write: WritePermission;
};

function getEmptyStatus(
  habit: HabitDefinition,
  date: LocalDate,
  expectation: Expectation,
  now: LocalDateTime,
  findSegment: (date: LocalDate) => FlexSegment | undefined,
): CellStatus {
  if (expectation === "none") return "not_scheduled";

  if (expectation === "flexible") {
    const segment = findSegment(date);
    if (!segment || segment.outcome === "complete") return "not_scheduled";
    if (segment.missedDays.has(date)) return "missed";
    if (date > now.date) return "future";
    return date === now.date && canStillCompleteToday(habit, segment.rule.window, now)
      ? "due"
      : "not_scheduled";
  }

  if (date > now.date) return "future";
  if (date < now.date) return "missed";
  return canStillCompleteToday(habit, resolveRule(habit, date).window, now) ? "due" : "missed";
}

/** What each cell of one habit's row shows and whether it can be changed, for every day in `range`. */
export function deriveCellStates(
  habit: HabitDefinition,
  checkIns: CheckInMap,
  range: DateRange,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): CellState[] {
  const findSegment = createSegmentFinder(habit, checkIns, now, weekStartsOn);

  return eachDay(range).map((date) => {
    const rule = resolveRule(habit, date);
    const record = checkIns.get(date);
    const value = record?.value ?? 0;
    const expectation = getExpectation(habit, date);
    const base = {
      date,
      expectation,
      value,
      target: rule.target,
      isToday: date === now.date,
      write: canWriteCheckIn(habit, date, now),
    };

    if (!isActiveOn(habit, date)) return { ...base, status: "inactive" };
    if (value >= rule.target) {
      const late = isLateCompletion(rule.window, date, record?.completedAt ?? null);
      return { ...base, status: late ? "late" : "done" };
    }
    if (value > 0) return { ...base, status: "partial" };
    return { ...base, status: getEmptyStatus(habit, date, expectation, now, findSegment) };
  });
}
