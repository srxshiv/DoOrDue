import "server-only";
import type { GoalDefinition } from "@/features/goals/progress";
import { toLocalDateTime } from "@/features/habits/rules/clock";
import type { Goal } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { fromDbDate } from "@/lib/db-date";

export type GoalRecord = {
  id: string;
  name: string;
  description: string | null;
  unitLabel: string | null;
  allHabits: boolean;
  habitIds: string[];
  archived: boolean;
  definition: GoalDefinition;
};

type GoalRow = Goal & { habits: { habitId: string }[] };

const withHabitIds = { habits: { select: { habitId: true } } } as const;

function toGoalRecord(row: GoalRow, timeZone: string): GoalRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    unitLabel: row.unitLabel,
    allHabits: row.allHabits,
    habitIds: row.habits.map((link) => link.habitId),
    archived: row.archivedAt !== null,
    definition: {
      metric: row.metric,
      target: row.target,
      startDate: fromDbDate(row.startDate),
      endDate: fromDbDate(row.endDate),
      createdOn: toLocalDateTime(row.createdAt, timeZone).date,
      manualValue: row.manualValue,
      paused: row.pausedAt !== null,
      markedComplete: row.completedAt !== null,
    },
  };
}

/** A user's goals, the nearest deadline first. `timeZone` places each goal's creation on the user's calendar. */
export async function listGoals(
  userId: string,
  timeZone: string,
  options: { archived: boolean | "any" } = { archived: "any" },
): Promise<GoalRecord[]> {
  const rows = await db().goal.findMany({
    where: {
      userId,
      ...(options.archived === "any"
        ? {}
        : { archivedAt: options.archived ? { not: null } : null }),
    },
    include: withHabitIds,
    orderBy: [{ endDate: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => toGoalRecord(row, timeZone));
}

/** `id` must already be a valid UUID. */
export async function getGoal(
  userId: string,
  id: string,
  timeZone: string,
): Promise<GoalRecord | null> {
  const row = await db().goal.findFirst({ where: { id, userId }, include: withHabitIds });
  return row ? toGoalRecord(row, timeZone) : null;
}
