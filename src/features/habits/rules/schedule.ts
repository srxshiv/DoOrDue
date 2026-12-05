import { diffDays, getDateParts, getWeekday, type LocalDate } from "./local-date";
import type { Expectation, HabitDefinition, RuleVersion, Schedule } from "./types";

/** The rule in force on `date`: the latest version that started on or before it. */
export function resolveRule(habit: HabitDefinition, date: LocalDate): RuleVersion {
  const [first, ...rest] = habit.rules;
  if (!first) throw new RangeError(`Habit ${habit.id} has no rule`);
  let resolved = first;
  for (const rule of rest) {
    if (rule.effectiveFrom > date) break;
    resolved = rule;
  }
  return resolved;
}

export function isPausedOn(habit: HabitDefinition, date: LocalDate): boolean {
  return habit.pauses.some(
    (pause) => pause.startDate <= date && (pause.endDate === null || date <= pause.endDate),
  );
}

/** Inside the habit's start and end dates and not paused. */
export function isActiveOn(habit: HabitDefinition, date: LocalDate): boolean {
  if (date < habit.startDate) return false;
  if (habit.endDate !== null && date > habit.endDate) return false;
  return !isPausedOn(habit, date);
}

export function matchesSchedule(schedule: Schedule, date: LocalDate): boolean {
  switch (schedule.type) {
    case "DAILY":
    case "TIMES_PER_WEEK":
      return true;
    case "WEEKDAYS":
      return schedule.weekdays.includes(getWeekday(date));
    case "EVERY_N_DAYS":
      return (
        date >= schedule.anchorDate &&
        diffDays(schedule.anchorDate, date) % schedule.intervalDays === 0
      );
    case "MONTH_DAYS":
      return schedule.monthDays.includes(getDateParts(date).day);
  }
}

export function getExpectation(habit: HabitDefinition, date: LocalDate): Expectation {
  if (!isActiveOn(habit, date)) return "none";
  const { schedule } = resolveRule(habit, date);
  if (schedule.type === "TIMES_PER_WEEK") return "flexible";
  return matchesSchedule(schedule, date) ? "required" : "none";
}

export function isScheduledOn(habit: HabitDefinition, date: LocalDate): boolean {
  return getExpectation(habit, date) !== "none";
}
