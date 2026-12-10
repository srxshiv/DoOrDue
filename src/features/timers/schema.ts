import { z } from "zod";
import type { CheckInEntry } from "@/features/checkins/schema";
import type { HabitColor } from "@/features/habits/colors";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { habitIdSchema } from "@/features/habits/schema";
import { MAX_SESSION_MINUTES } from "@/features/timers/session";

export const stopTimerSchema = z.object({
  habitId: habitIdSchema,
  /** How long was really spent, for a clock that was left running. Otherwise the time it ran. */
  minutes: z.number().int().min(1).max(MAX_SESSION_MINUTES).optional(),
});

/** A clock that is running, as the header and the habit's controls show it. */
export type RunningTimer = {
  habitId: string;
  name: string;
  icon: string | null;
  color: HabitColor;
  /** An ISO instant. */
  startedAt: string;
};

/** What stopping a clock did. */
export type TimerStop = {
  /** The day the time went to: the day the clock was started. */
  date: LocalDate;
  isToday: boolean;
  added: number;
  /** Whether this session took the day to its target. */
  reachedTarget: boolean;
  entry: CheckInEntry;
};
