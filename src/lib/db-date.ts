import { parseLocalDate, type LocalDate } from "@/features/habits/rules/local-date";

/**
 * Postgres DATE columns reach Prisma as a Date at UTC midnight. These two functions are the
 * only place that representation is touched; everywhere else a day is a LocalDate string.
 */
export function toDbDate(date: LocalDate): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromDbDate(date: Date): LocalDate {
  return parseLocalDate(date.toISOString().slice(0, 10));
}
