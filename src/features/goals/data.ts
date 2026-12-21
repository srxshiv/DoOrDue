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

type GoalWhere = { userId: string; id?: string; archivedAt?: null | { not: null } };

function toGoalRecord(row: Goal, habitIds: string[], timeZone: string): GoalRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    unitLabel: row.unitLabel,
    allHabits: row.allHabits,
    habitIds,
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

/** Goals and the habits they follow, asked for side by side to save a round trip. */
async function loadGoals(where: GoalWhere, timeZone: string): Promise<GoalRecord[]> {
  const [goals, links] = await Promise.all([
    db().goal.findMany({ where, orderBy: [{ endDate: "asc" }, { createdAt: "asc" }] }),
    db().goalHabit.findMany({ where: { goal: where }, select: { goalId: true, habitId: true } }),
  ]);
  const habitIds = new Map<string, string[]>();
  for (const link of links) {
    const ids = habitIds.get(link.goalId);
    if (ids) ids.push(link.habitId);
    else habitIds.set(link.goalId, [link.habitId]);
  }
  return goals.map((goal) => toGoalRecord(goal, habitIds.get(goal.id) ?? [], timeZone));
}

/** A user's goals, the nearest deadline first. `timeZone` places each goal's creation on the user's calendar. */
export async function listGoals(
  userId: string,
  timeZone: string,
  options: { archived: boolean | "any" } = { archived: "any" },
): Promise<GoalRecord[]> {
  return loadGoals(
    options.archived === "any"
      ? { userId }
      : { userId, archivedAt: options.archived ? { not: null } : null },
    timeZone,
  );
}

/** `id` must already be a valid UUID. */
export async function getGoal(
  userId: string,
  id: string,
  timeZone: string,
): Promise<GoalRecord | null> {
  const [goal] = await loadGoals({ userId, id }, timeZone);
  return goal ?? null;
}
