import "server-only";
import type { CheckInEntry } from "@/features/checkins/schema";
import { toLocalDateTime } from "@/features/habits/rules/clock";
import type { DateRange } from "@/features/habits/rules/local-date";
import { db } from "@/lib/db";
import { fromDbDate, toDbDate } from "@/lib/db-date";

/** Every check-in a user made for days in the range, with completion times on their wall clock. */
export async function listCheckIns(
  userId: string,
  range: DateRange,
  timeZone: string,
): Promise<CheckInEntry[]> {
  const rows = await db().checkIn.findMany({
    where: { userId, localDate: { gte: toDbDate(range.from), lte: toDbDate(range.to) } },
    select: { habitId: true, localDate: true, value: true, completedAt: true },
  });
  return rows.map((row) => ({
    habitId: row.habitId,
    date: fromDbDate(row.localDate),
    value: row.value,
    completedAt: row.completedAt ? toLocalDateTime(row.completedAt, timeZone) : null,
  }));
}
