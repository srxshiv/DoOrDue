import type { LocalDateTime } from "./clock";
import type { LocalDate } from "./local-date";
import type { HabitDefinition, TimeWindow } from "./types";

export type WindowPhase = "all_day" | "before" | "open" | "after";

export function getWindowPhase(window: TimeWindow, minutes: number): WindowPhase {
  if (window.startMin === null && window.endMin === null) return "all_day";
  if (window.startMin !== null && minutes < window.startMin) return "before";
  if (window.endMin !== null && minutes >= window.endMin) return "after";
  return "open";
}

/** Completed on a later day, or on the day itself but outside the window. */
export function isLateCompletion(
  window: TimeWindow,
  date: LocalDate,
  completedAt: LocalDateTime | null,
): boolean {
  if (completedAt === null || completedAt.date < date) return false;
  if (completedAt.date > date) return true;
  const phase = getWindowPhase(window, completedAt.minutes);
  return phase === "before" || phase === "after";
}

/** Whether a check-in for today can still be made without backfilling it tomorrow. */
export function canStillCompleteToday(
  habit: HabitDefinition,
  window: TimeWindow,
  now: LocalDateTime,
): boolean {
  return habit.allowLate || getWindowPhase(window, now.minutes) !== "after";
}
