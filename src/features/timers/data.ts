import "server-only";
import { toHabitColor } from "@/features/habits/colors";
import type { RunningTimer } from "@/features/timers/schema";
import { db } from "@/lib/db";

/** The user's running clocks, oldest first. */
export async function listRunningTimers(userId: string): Promise<RunningTimer[]> {
  const rows = await db().habitTimer.findMany({
    where: { userId, habit: { archivedAt: null } },
    orderBy: { startedAt: "asc" },
    select: {
      habitId: true,
      startedAt: true,
      habit: { select: { name: true, icon: true, color: true } },
    },
  });
  return rows.map((row) => ({
    habitId: row.habitId,
    name: row.habit.name,
    icon: row.habit.icon,
    color: toHabitColor(row.habit.color),
    startedAt: row.startedAt.toISOString(),
  }));
}

/** When the clock on one habit started, as an ISO instant, or null when it is not running. */
export async function getTimerStart(userId: string, habitId: string): Promise<string | null> {
  const row = await db().habitTimer.findFirst({
    where: { userId, habitId },
    select: { startedAt: true },
  });
  return row ? row.startedAt.toISOString() : null;
}
