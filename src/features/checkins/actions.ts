"use server";

import { getCurrentUser } from "@/features/auth/session";
import { describeDenial } from "@/features/checkins/messages";
import { setCheckInSchema, type CheckInEntry } from "@/features/checkins/schema";
import { getHabit } from "@/features/habits/data";
import { toLocalDateTime } from "@/features/habits/rules/clock";
import { resolveRule } from "@/features/habits/rules/schedule";
import { canWriteCheckIn } from "@/features/habits/rules/write-policy";
import { getMaxCheckInValue } from "@/features/habits/schema";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { toDbDate } from "@/lib/db-date";
import { resolveTimeZone } from "@/lib/user-clock";

/**
 * Sets a day's value outright, so repeating or reordering requests cannot double-count.
 * Returns what was saved; the caller holds the grid's state, so nothing is re-rendered here.
 */
export async function setCheckIn(input: unknown): Promise<ActionResult<CheckInEntry>> {
  const user = await getCurrentUser();
  if (!user) return fail("Your session has ended. Sign in again.");

  const parsed = setCheckInSchema.safeParse(input);
  if (!parsed.success) return fail("That check-in could not be saved.");
  const { habitId, date, value } = parsed.data;

  const habit = await getHabit(user.id, habitId);
  if (!habit) return fail("That habit no longer exists.");
  const { measurement } = habit.definition;
  if (measurement === "BOOLEAN" && value > 1) return fail("That check-in could not be saved.");
  if (value > getMaxCheckInValue(measurement)) {
    return fail(
      measurement === "DURATION" ? "A day has only 24 hours." : "That number is too large.",
    );
  }

  const timeZone = resolveTimeZone(user.timezone);
  const instant = new Date();
  const permission = canWriteCheckIn(habit.definition, date, toLocalDateTime(instant, timeZone));
  if (!permission.allowed) return fail(describeDenial(permission.reason));

  const key = { habitId_localDate: { habitId, localDate: toDbDate(date) } };
  if (value === 0) {
    await db().checkIn.deleteMany({
      where: { habitId, userId: user.id, localDate: toDbDate(date) },
    });
    return succeed({ habitId, date, value: 0, completedAt: null });
  }

  const existing = await db().checkIn.findUnique({ where: key, select: { completedAt: true } });
  const reachedTarget = value >= resolveRule(habit.definition, date).target;
  const completedAt = reachedTarget ? (existing?.completedAt ?? instant) : null;

  await db().checkIn.upsert({
    where: key,
    create: { habitId, userId: user.id, localDate: toDbDate(date), value, completedAt },
    update: { value, completedAt },
  });

  return succeed({
    habitId,
    date,
    value,
    completedAt: completedAt ? toLocalDateTime(completedAt, timeZone) : null,
  });
}
