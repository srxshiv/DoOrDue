import "server-only";
import { listCheckInsByHabit } from "@/features/checkins/data";
import { listAllHabits, type HabitRecord } from "@/features/habits/data";
import type { LocalDate } from "@/features/habits/rules/local-date";
import type { CheckInMap } from "@/features/habits/rules/types";
import type { HabitHistory } from "@/features/progress/day-summary";

/** A habit as the user set it up, with everything logged for it. */
export type HabitHistoryRecord = HabitHistory & { habit: HabitRecord };

const NO_CHECK_INS: CheckInMap = new Map();

/**
 * Every habit a user has, archived ones included, each with its check-ins. Pass `from` when
 * only recent history matters; streaks and all-time figures need the lot.
 */
export async function loadHistories(
  userId: string,
  timeZone: string,
  from?: LocalDate,
): Promise<HabitHistoryRecord[]> {
  const [habits, checkIns] = await Promise.all([
    listAllHabits(userId),
    listCheckInsByHabit(userId, timeZone, from),
  ]);
  return habits.map((habit) => ({
    habit,
    definition: habit.definition,
    checkIns: checkIns.get(habit.id) ?? NO_CHECK_INS,
  }));
}
