import type { LocalDate } from "@/features/habits/rules/local-date";
import { isPausedOn } from "@/features/habits/rules/schedule";
import type {
  HabitDefinition,
  Measurement,
  Schedule,
  TimeWindow,
} from "@/features/habits/rules/types";
import type { ScheduleInput } from "@/features/habits/schema";
import { formatDuration } from "@/lib/format";

export const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  return `${String(hours).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** "09:30" to 570. Null for anything that is not a time of day. */
export function parseTimeOfDay(text: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

function formatOrdinal(day: number): string {
  const lastTwo = day % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${day}th`;
  const suffix = ["th", "st", "nd", "rd"][day % 10] ?? "th";
  return `${day}${suffix}`;
}

function isSameSet(values: readonly number[], expected: readonly number[]): boolean {
  return values.length === expected.length && expected.every((value) => values.includes(value));
}

export function describeSchedule(
  schedule: Schedule | ScheduleInput,
  weekStartsOn: 0 | 1 = 1,
): string {
  switch (schedule.type) {
    case "DAILY":
      return "Every day";
    case "WEEKDAYS": {
      if (schedule.weekdays.length === 7) return "Every day";
      if (isSameSet(schedule.weekdays, [1, 2, 3, 4, 5])) return "Weekdays";
      if (isSameSet(schedule.weekdays, [0, 6])) return "Weekends";
      const ordered = [...schedule.weekdays].sort(
        (a, b) => ((a - weekStartsOn + 7) % 7) - ((b - weekStartsOn + 7) % 7),
      );
      return ordered.map((weekday) => WEEKDAY_NAMES[weekday]).join(", ");
    }
    case "TIMES_PER_WEEK":
      if (schedule.timesPerWeek === 1) return "Once a week";
      if (schedule.timesPerWeek === 2) return "Twice a week";
      return `${schedule.timesPerWeek} times a week`;
    case "EVERY_N_DAYS":
      return schedule.intervalDays === 2
        ? "Every other day"
        : `Every ${schedule.intervalDays} days`;
    case "MONTH_DAYS":
      return `Monthly on the ${schedule.monthDays.map(formatOrdinal).join(", ")}`;
  }
}

/** Empty when the habit can be done at any time of day. */
export function describeWindow(window: TimeWindow): string {
  if (window.startMin !== null && window.endMin !== null) {
    return `${formatMinutes(window.startMin)} to ${formatMinutes(window.endMin)}`;
  }
  if (window.endMin !== null) return `before ${formatMinutes(window.endMin)}`;
  if (window.startMin !== null) return `after ${formatMinutes(window.startMin)}`;
  return "";
}

/** "8 glasses", "30 min", "2 h 30 min", or empty for a yes/no habit. */
export function describeAmount(
  measurement: Measurement,
  amount: number,
  unitLabel: string | null,
): string {
  if (measurement === "BOOLEAN") return "";
  if (measurement === "DURATION") return formatDuration(amount);
  return unitLabel ? `${amount} ${unitLabel}` : String(amount);
}

/** The badge a habit wears when it is not simply running today, or null. */
export function describeStatus(habit: HabitDefinition, today: LocalDate): string | null {
  if (habit.archived) return "Archived";
  if (habit.endDate !== null && habit.endDate < today) return "Ended";
  if (habit.startDate > today) return "Not started";
  return isPausedOn(habit, today) ? "Paused" : null;
}
