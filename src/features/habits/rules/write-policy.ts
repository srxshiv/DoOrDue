import type { LocalDateTime } from "./clock";
import { diffDays, type LocalDate } from "./local-date";
import { isActiveOn, resolveRule } from "./schedule";
import type { HabitDefinition } from "./types";
import { getWindowPhase } from "./window";

export type WriteDenyReason =
  "archived" | "inactive" | "future" | "window_closed" | "backfill_disabled" | "backfill_limit";

export type WritePermission =
  { allowed: true; willBeLate: boolean } | { allowed: false; reason: WriteDenyReason };

/** Whether the cell for `date` may be changed right now. Applies to clearing a value as well. */
export function canWriteCheckIn(
  habit: HabitDefinition,
  date: LocalDate,
  now: LocalDateTime,
): WritePermission {
  if (habit.archived) return { allowed: false, reason: "archived" };
  if (!isActiveOn(habit, date)) return { allowed: false, reason: "inactive" };
  if (date > now.date) return { allowed: false, reason: "future" };

  if (date === now.date) {
    const phase = getWindowPhase(resolveRule(habit, date).window, now.minutes);
    if (phase === "open" || phase === "all_day") return { allowed: true, willBeLate: false };
    return habit.allowLate
      ? { allowed: true, willBeLate: true }
      : { allowed: false, reason: "window_closed" };
  }

  if (!habit.allowBackfill) return { allowed: false, reason: "backfill_disabled" };
  if (habit.backfillMaxDays !== null && diffDays(date, now.date) > habit.backfillMaxDays) {
    return { allowed: false, reason: "backfill_limit" };
  }
  return { allowed: true, willBeLate: true };
}
