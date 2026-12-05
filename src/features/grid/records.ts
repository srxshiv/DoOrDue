import type { CheckInEntry } from "@/features/checkins/schema";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { resolveRule } from "@/features/habits/rules/schedule";
import type { CheckInRecord, HabitDefinition } from "@/features/habits/rules/types";

export type PendingValue = { habitId: string; date: LocalDate; value: number };

export function makeCellKey(habitId: string, date: LocalDate): string {
  return `${habitId}|${date}`;
}

/**
 * What the grid should show right now: saved check-ins with the user's unsaved changes laid
 * over them. An unsaved completion is stamped with the current time, as the server will do.
 */
export function mergeRecords(
  saved: Iterable<CheckInEntry>,
  pending: Iterable<PendingValue>,
  definitions: ReadonlyMap<string, HabitDefinition>,
  now: LocalDateTime,
): Map<string, Map<LocalDate, CheckInRecord>> {
  const byHabit = new Map<string, Map<LocalDate, CheckInRecord>>();
  const getRow = (habitId: string) => {
    let row = byHabit.get(habitId);
    if (!row) {
      row = new Map();
      byHabit.set(habitId, row);
    }
    return row;
  };

  for (const entry of saved) {
    if (entry.value > 0)
      getRow(entry.habitId).set(entry.date, { value: entry.value, completedAt: entry.completedAt });
  }

  for (const { habitId, date, value } of pending) {
    const definition = definitions.get(habitId);
    if (!definition) continue;
    const row = getRow(habitId);
    if (value <= 0) {
      row.delete(date);
      continue;
    }
    const reachedTarget = value >= resolveRule(definition, date).target;
    row.set(date, {
      value,
      completedAt: reachedTarget ? (row.get(date)?.completedAt ?? now) : null,
    });
  }

  return byHabit;
}
