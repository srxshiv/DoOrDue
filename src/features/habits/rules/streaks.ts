import type { LocalDateTime } from "./clock";
import type { WeekStart } from "./local-date";
import { buildPeriods, type Period } from "./periods";
import type { CheckInMap, HabitDefinition } from "./types";

export type Streaks = {
  current: number;
  best: number;
  /** What one step of the streak is: a scheduled day, or a week for N-times-a-week habits. */
  unit: "day" | "week";
};

/** Consecutive completed periods. Days nothing was expected on are not periods, so they never break a run. */
export function countStreaks(periods: readonly Period[]): Streaks {
  let current = 0;
  let best = 0;
  for (const period of periods) {
    if (period.outcome === "open") continue;
    current = period.outcome === "complete" ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return { current, best, unit: periods[periods.length - 1]?.kind ?? "day" };
}

/** Streaks over the habit's whole life. `checkIns` must hold every check-in since its start date. */
export function computeStreaks(
  habit: HabitDefinition,
  checkIns: CheckInMap,
  now: LocalDateTime,
  weekStartsOn: WeekStart,
): Streaks {
  return countStreaks(
    buildPeriods(habit, checkIns, { from: habit.startDate, to: now.date }, now, weekStartsOn),
  );
}
