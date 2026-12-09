import "server-only";
import { toLocalDateTime } from "@/features/habits/rules/clock";
import type { LocalDate } from "@/features/habits/rules/local-date";
import type { CheckInMap, CheckInRecord } from "@/features/habits/rules/types";
import { db } from "@/lib/db";
import { fromDbDate, toDbDate } from "@/lib/db-date";

/** Every check-in a user made for one habit, keyed by day. `habitId` must already be a valid UUID. */
export async function listHabitCheckIns(
  userId: string,
  habitId: string,
  timeZone: string,
): Promise<CheckInMap> {
  const rows = await db().checkIn.findMany({
    where: { userId, habitId, value: { gt: 0 } },
    select: { localDate: true, value: true, completedAt: true },
  });
  return new Map<LocalDate, CheckInRecord>(
    rows.map((row) => [
      fromDbDate(row.localDate),
      {
        value: row.value,
        completedAt: row.completedAt ? toLocalDateTime(row.completedAt, timeZone) : null,
      },
    ]),
  );
}

/**
 * Every check-in a user has made since `from` (or ever), grouped by habit and keyed by day.
 * One query, so pages that judge many habits at once do not make one round trip each.
 */
export async function listCheckInsByHabit(
  userId: string,
  timeZone: string,
  from?: LocalDate,
): Promise<Map<string, Map<LocalDate, CheckInRecord>>> {
  const rows = await db().checkIn.findMany({
    where: { userId, value: { gt: 0 }, ...(from ? { localDate: { gte: toDbDate(from) } } : {}) },
    select: { habitId: true, localDate: true, value: true, completedAt: true },
  });
  const byHabit = new Map<string, Map<LocalDate, CheckInRecord>>();
  for (const row of rows) {
    let days = byHabit.get(row.habitId);
    if (!days) {
      days = new Map();
      byHabit.set(row.habitId, days);
    }
    days.set(fromDbDate(row.localDate), {
      value: row.value,
      completedAt: row.completedAt ? toLocalDateTime(row.completedAt, timeZone) : null,
    });
  }
  return byHabit;
}
