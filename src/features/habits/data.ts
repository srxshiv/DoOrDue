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
  /** An emoji, or null. */
  icon: string | null;
  unitLabel: string | null;
  incrementStep: number;
  definition: HabitDefinition;
};

type HabitRow = Habit & { rules: HabitRule[]; pauses: HabitPause[] };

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
    icon: row.icon,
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

function groupByHabit<T extends { habitId: string }>(rows: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.habitId);
    if (group) group.push(row);
    else groups.set(row.habitId, [row]);
  }
  return groups;
}

/**
 * Habits with their rules and pauses. The three are asked for side by side: an `include` waits
 * for the habits before asking for the rest, which costs a second round trip to the database.
 */
async function loadHabitRows(where: { userId: string; id?: string }): Promise<HabitRow[]> {
  const [habits, rules, pauses] = await Promise.all([
    db().habit.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    db().habitRule.findMany({ where: { habit: where }, orderBy: { effectiveFrom: "asc" } }),
    db().habitPause.findMany({ where: { habit: where }, orderBy: { startDate: "asc" } }),
  ]);
  const rulesByHabit = groupByHabit(rules);
  const pausesByHabit = groupByHabit(pauses);
  return habits.map((habit) => ({
    ...habit,
    rules: rulesByHabit.get(habit.id) ?? [],
    pauses: pausesByHabit.get(habit.id) ?? [],
  }));
}

/** Every habit a user has, archived or not, in their chosen order. */
export async function listAllHabits(userId: string): Promise<HabitRecord[]> {
  const rows = await loadHabitRows({ userId });
  return rows.map(toHabitRecord);
}

/** `id` must already be a valid UUID. */
export async function getHabit(userId: string, id: string): Promise<HabitRecord | null> {
  const [row] = await loadHabitRows({ userId, id });
  return row ? toHabitRecord(row) : null;
}
