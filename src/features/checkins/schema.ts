import { z } from "zod";
import type { LocalDateTime } from "@/features/habits/rules/clock";
import type { LocalDate } from "@/features/habits/rules/local-date";
import { habitIdSchema, localDateSchema, MAX_CHECK_IN_VALUE } from "@/features/habits/schema";

/** One habit's value for one day. A value of 0 means the day has no check-in. */
export type CheckInEntry = {
  habitId: string;
  date: LocalDate;
  value: number;
  completedAt: LocalDateTime | null;
};

export const setCheckInSchema = z.object({
  habitId: habitIdSchema,
  date: localDateSchema,
  value: z.number().int().min(0).max(MAX_CHECK_IN_VALUE),
});

export type SetCheckInInput = z.infer<typeof setCheckInSchema>;
