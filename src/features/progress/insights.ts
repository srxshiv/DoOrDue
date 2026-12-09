import type { WeekdayStat } from "@/features/progress/day-summary";

const MIN_PERIODS_TO_RANK = 3;
const MIN_CHECK_INS_PER_WEEKDAY = 2;

type Ranked = { completionRate: number | null; settled: number };

/**
 * The steadiest and the shakiest of several habits. Habits with too little history to judge
 * are left out, and there is no "least" unless it really is lower than the "most".
 */
export function rankByConsistency<T extends Ranked>(
  items: readonly T[],
): { most: T | null; least: T | null } {
  const ranked = items
    .filter((item) => item.completionRate !== null && item.settled >= MIN_PERIODS_TO_RANK)
    .sort((a, b) => (b.completionRate ?? 0) - (a.completionRate ?? 0));
  const most = ranked[0] ?? null;
  const last = ranked[ranked.length - 1] ?? null;
  const least =
    most && last && last !== most && (last.completionRate ?? 0) < (most.completionRate ?? 0)
      ? last
      : null;
  return { most, least };
}

/** The weekday with the highest share done, or null when the days do not really differ. */
export function pickBestWeekday(stats: readonly WeekdayStat[]): WeekdayStat | null {
  const judged = stats.filter(
    (stat) => stat.rate !== null && stat.settled >= MIN_CHECK_INS_PER_WEEKDAY,
  );
  if (judged.length < 2) return null;
  const sorted = [...judged].sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  if (!best || !worst || (best.rate ?? 0) <= (worst.rate ?? 0)) return null;
  return best;
}

/** The change between two rates in percentage points, or null when either is missing. */
export function compareRates(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null) return null;
  return Math.round((current - previous) * 100);
}
