import "server-only";
import { toHabitColor, type HabitColor } from "@/features/habits/colors";
import { isWeekday } from "@/features/habits/rules/local-date";
import type { HabitDefinition, RuleVersion, Schedule } from "@/features/habits/rules/types";
import type { Habit, HabitPause, HabitRule } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { fromDbDate } from "@/lib/db-date";

export type HabitRecord = {
  id: string;
  name: string;
  description: string | null;
  color: HabitColor;
  unitLabel: string | null;
  incrementStep: number;
  definition: HabitDefinition;
};

type HabitRow = Habit & { rules: HabitRule[]; pauses: HabitPause[] };

const withRulesAndPauses = {
  rules: { orderBy: { effectiveFrom: "asc" } },
  pauses: { orderBy: { startDate: "asc" } },
} as const;

function toSchedule(rule: HabitRule): Schedule {
  switch (rule.scheduleType) {
    case "DAILY":
      return { type: "DAILY" };
    case "WEEKDAYS":
      return { type: "WEEKDAYS", weekdays: rule.weekdays.filter(isWeekday) };
    case "TIMES_PER_WEEK":
      if (rule.timesPerWeek === null) break;
      return { type: "TIMES_PER_WEEK", timesPerWeek: rule.timesPerWeek };
    case "EVERY_N_DAYS":
      if (rule.intervalDays === null || rule.anchorDate === null) break;
      return {
        type: "EVERY_N_DAYS",
        intervalDays: rule.intervalDays,
        anchorDate: fromDbDate(rule.anchorDate),
      };
    case "MONTH_DAYS":
      return { type: "MONTH_DAYS", monthDays: rule.monthDays };
  }
  throw new Error(`Habit rule ${rule.id} is missing the fields its schedule type needs`);
}

export function toRuleVersion(rule: HabitRule): RuleVersion {
  return {
    effectiveFrom: fromDbDate(rule.effectiveFrom),
    schedule: toSchedule(rule),
    window: { startMin: rule.windowStartMin, endMin: rule.windowEndMin },
    target: rule.target,
  };
}

function toHabitRecord(row: HabitRow): HabitRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: toHabitColor(row.color),
    unitLabel: row.unitLabel,
    incrementStep: row.incrementStep,
    definition: {
      id: row.id,
      measurement: row.measurement,
      startDate: fromDbDate(row.startDate),
      endDate: row.endDate ? fromDbDate(row.endDate) : null,
      archived: row.archivedAt !== null,
      rules: row.rules.map(toRuleVersion),
      pauses: row.pauses.map((pause) => ({
        startDate: fromDbDate(pause.startDate),
        endDate: pause.endDate ? fromDbDate(pause.endDate) : null,
      })),
      allowLate: row.allowLate,
      allowBackfill: row.allowBackfill,
      backfillMaxDays: row.backfillMaxDays,
    },
  };
}

/** A user's habits in their chosen order, either the live ones or the archived ones. */
export async function listHabits(
  userId: string,
  options: { archived: boolean },
): Promise<HabitRecord[]> {
  const rows = await db().habit.findMany({
    where: { userId, archivedAt: options.archived ? { not: null } : null },
    include: withRulesAndPauses,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toHabitRecord);
}

/** `id` must already be a valid UUID. */
export async function getHabit(userId: string, id: string): Promise<HabitRecord | null> {
  const row = await db().habit.findFirst({ where: { id, userId }, include: withRulesAndPauses });
  return row ? toHabitRecord(row) : null;
}
