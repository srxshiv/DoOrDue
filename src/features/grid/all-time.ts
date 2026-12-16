import { deriveCellStates } from "@/features/habits/rules/cell-state";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import { minDate, type LocalDate, type WeekStart } from "@/features/habits/rules/local-date";
import type { CheckInMap, HabitDefinition } from "@/features/habits/rules/types";

/** A day as a dot: done, partly done, or anything else. */
export type DotMark = "done" | "partial" | "empty";

export type AllTimeDay = { date: LocalDate; mark: DotMark; isToday: boolean };

export type AllTimeSummary = {
  start: LocalDate;
  /** Every day from the start to today, or to the end date if the habit has ended. */
  days: AllTimeDay[];
  done: number;
};

/** One habit's whole life, a dot a day. A day done late still counts as done. */
export function summarizeAllTime(
  definition: HabitDefinition,
  checkIns: CheckInMap,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): AllTimeSummary {
  const start = definition.startDate;
  const last = definition.endDate === null ? now.date : minDate(definition.endDate, now.date);
  if (start > last) return { start, days: [], done: 0 };

  const days = deriveCellStates(
    definition,
    checkIns,
    { from: start, to: last },
    now,
    weekStartsOn,
  ).map((cell): AllTimeDay => ({
    date: cell.date,
    mark:
      cell.status === "done" || cell.status === "late"
        ? "done"
        : cell.status === "partial"
          ? "partial"
          : "empty",
    isToday: cell.isToday,
  }));
  return { start, days, done: days.filter((day) => day.mark === "done").length };
}
