"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/features/auth/session";
import { describeDenial } from "@/features/checkins/messages";
import { getHabit } from "@/features/habits/data";
import { toLocalDateTime } from "@/features/habits/rules/clock";
import { resolveRule } from "@/features/habits/rules/schedule";
import { canWriteCheckIn } from "@/features/habits/rules/write-policy";
import { MINUTES_PER_DAY, habitIdSchema } from "@/features/habits/schema";
import { stopTimerSchema, type TimerStop } from "@/features/timers/schema";
import { getCompletedAt, getSessionMinutes, MAX_SESSION_MINUTES } from "@/features/timers/session";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { toDbDate } from "@/lib/db-date";
import { resolveTimeZone } from "@/lib/user-clock";

const SIGNED_OUT = "Your session has ended. Sign in again.";
const NOT_FOUND = "That habit no longer exists.";
const NOT_RUNNING = "That clock is no longer running.";

export async function startTimer(habitId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(habitId);
  if (!parsedId.success) return fail(NOT_FOUND);

  const habit = await getHabit(user.id, parsedId.data);
  if (!habit) return fail(NOT_FOUND);
  if (habit.definition.measurement !== "DURATION") {
    return fail("Only a habit measured in time has a clock.");
  }

  const startedAt = new Date();
  const now = toLocalDateTime(startedAt, resolveTimeZone(user.timezone));
  const permission = canWriteCheckIn(habit.definition, now.date, now);
  if (!permission.allowed) return fail(describeDenial(permission.reason));

  // Starting a clock that is already running leaves it as it was.
  await db().habitTimer.upsert({
    where: { habitId: habit.id },
    create: { habitId: habit.id, userId: user.id, startedAt },
    update: {},
  });
  refresh();
  return succeed();
}

/** Stops a clock and adds its time to the day it was started. */
export async function stopTimer(input: unknown): Promise<ActionResult<TimerStop>> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsed = stopTimerSchema.safeParse(input);
  if (!parsed.success) return fail("Enter a time between 1 minute and 24 hours.");
  const { habitId, minutes: chosen } = parsed.data;

  const habit = await getHabit(user.id, habitId);
  if (!habit) return fail(NOT_FOUND);
  const timer = await db().habitTimer.findFirst({ where: { habitId, userId: user.id } });
  if (!timer) return fail(NOT_RUNNING);

  const timeZone = resolveTimeZone(user.timezone);
  const { startedAt } = timer;
  const stoppedAt = new Date();
  const start = toLocalDateTime(startedAt, timeZone);
  const { date } = start;
  // Judged as of the start: the clock was allowed to run then, and its time belongs to that day.
  const permission = canWriteCheckIn(habit.definition, date, start);
  if (!permission.allowed) return fail(describeDenial(permission.reason));

  const ran = getSessionMinutes(startedAt, stoppedAt);
  if (chosen === undefined && ran > MAX_SESSION_MINUTES) {
    return fail("This clock ran for more than a day. Enter how long you really spent.");
  }
  const minutes = chosen ?? ran;
  const target = resolveRule(habit.definition, date).target;
  const key = { habitId_localDate: { habitId, localDate: toDbDate(date) } };

  const saved = await db().$transaction(async (tx) => {
    // Removing the clock first means two stops at once cannot both add its time.
    const { count } = await tx.habitTimer.deleteMany({
      where: { habitId, userId: user.id, startedAt },
    });
    if (count === 0) return null;

    if (minutes === 0) {
      const row = await tx.checkIn.findUnique({
        where: key,
        select: { value: true, completedAt: true },
      });
      return {
        before: row?.value ?? 0,
        value: row?.value ?? 0,
        completedAt: row?.completedAt ?? null,
      };
    }

    // Added in the database, so a tap on the grid landing at the same moment is not lost.
    const row = await tx.checkIn.upsert({
      where: key,
      create: { habitId, userId: user.id, localDate: toDbDate(date), value: minutes },
      update: { value: { increment: minutes } },
      select: { value: true, completedAt: true },
    });
    const before = Math.max(0, row.value - minutes);
    const value = Math.min(MINUTES_PER_DAY, row.value);
    const completedAt = getCompletedAt({
      before,
      after: value,
      target,
      startedAt,
      stoppedAt,
      previous: row.completedAt,
    });
    if (value !== row.value || completedAt?.getTime() !== row.completedAt?.getTime()) {
      await tx.checkIn.update({ where: key, data: { value, completedAt } });
    }
    return { before, value, completedAt };
  });
  if (!saved) return fail(NOT_RUNNING);

  refresh();
  return succeed({
    date,
    isToday: date === toLocalDateTime(stoppedAt, timeZone).date,
    added: saved.value - saved.before,
    reachedTarget: saved.before < target && saved.value >= target,
    entry: {
      habitId,
      date,
      value: saved.value,
      completedAt: saved.completedAt ? toLocalDateTime(saved.completedAt, timeZone) : null,
    },
  });
}

/** Stops a clock without adding its time anywhere. */
export async function discardTimer(habitId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT);
  const parsedId = habitIdSchema.safeParse(habitId);
  if (!parsedId.success) return fail(NOT_FOUND);

  await db().habitTimer.deleteMany({ where: { habitId: parsedId.data, userId: user.id } });
  refresh();
  return succeed();
}
