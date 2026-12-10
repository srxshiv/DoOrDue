import { z } from "zod";
import { HABIT_COLORS } from "@/features/habits/colors";
import { isLocalDate, type LocalDate } from "@/features/habits/rules/local-date";

export const MEASUREMENTS = ["BOOLEAN", "COUNT", "DURATION"] as const;
export const MAX_CHECK_IN_VALUE = 100_000;
export const MAX_HABITS = 100;
export const MINUTES_PER_DAY = 24 * 60;

/** The most one day can hold: a day of time, or a count kept to a sane size. */
export function getMaxCheckInValue(measurement: (typeof MEASUREMENTS)[number]): number {
  return measurement === "DURATION" ? MINUTES_PER_DAY : MAX_CHECK_IN_VALUE;
}

function toSortedUnique<T extends number>(values: T[]): T[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

export const localDateSchema = z.custom<LocalDate>(isLocalDate, { error: "Enter a valid date" });

/** A schedule as the form states it. "Every N days" gains its anchor date on the server. */
export const scheduleInputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("DAILY") }),
  z.object({
    type: z.literal("WEEKDAYS"),
    weekdays: z
      .array(z.literal([0, 1, 2, 3, 4, 5, 6]))
      .min(1, "Pick at least one day")
      .max(7)
      .transform(toSortedUnique),
  }),
  z.object({
    type: z.literal("TIMES_PER_WEEK"),
    timesPerWeek: z
      .number("Enter a number from 1 to 7")
      .int()
      .min(1, "At least once a week")
      .max(7, "At most 7 times a week"),
  }),
  z.object({
    type: z.literal("EVERY_N_DAYS"),
    intervalDays: z
      .number("Enter a number of days")
      .int()
      .min(2, "Use at least 2 days, or choose every day")
      .max(365, "At most 365 days"),
  }),
  z.object({
    type: z.literal("MONTH_DAYS"),
    monthDays: z
      .array(z.number().int().min(1).max(31))
      .min(1, "Pick at least one day")
      .max(31)
      .transform(toSortedUnique),
  }),
]);

export const windowInputSchema = z
  .object({
    startMin: z.number("Enter a time").int().min(0).max(1439).nullable(),
    endMin: z.number("Enter a time").int().min(1).max(1440).nullable(),
  })
  .refine(
    (window) =>
      window.startMin === null || window.endMin === null || window.startMin < window.endMin,
    {
      error: "The window must end after it starts",
      path: ["endMin"],
    },
  );

export const habitInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Give the habit a name")
      .max(60, "Keep the name under 60 characters"),
    description: z.string().trim().max(280, "Keep the description under 280 characters"),
    color: z.enum(HABIT_COLORS),
    /** One emoji, or empty for none. */
    icon: z
      .string()
      .trim()
      .max(16, "Pick a single emoji")
      .refine((value) => value === "" || /\p{Extended_Pictographic}/u.test(value), {
        error: "Pick an emoji",
      }),
    measurement: z.enum(MEASUREMENTS),
    target: z
      .number("Enter a target")
      .int("Use a whole number")
      .min(1, "The target must be at least 1")
      .max(MAX_CHECK_IN_VALUE, "That target is too large"),
    unitLabel: z.string().trim().max(16, "Keep the unit under 16 characters"),
    incrementStep: z
      .number("Enter a step")
      .int("Use a whole number")
      .min(1, "The step must be at least 1")
      .max(MAX_CHECK_IN_VALUE),
    schedule: scheduleInputSchema,
    window: windowInputSchema,
    startDate: localDateSchema,
    endDate: localDateSchema.nullable(),
    allowLate: z.boolean(),
    allowBackfill: z.boolean(),
    backfillMaxDays: z
      .number("Enter a number of days")
      .int()
      .min(1, "At least 1 day")
      .max(365, "At most 365 days")
      .nullable(),
    /** Only read when editing: whether a rule change starts today or replaces the history. */
    applyFrom: z.enum(["today", "beginning"]),
  })
  .superRefine((input, context) => {
    if (input.endDate !== null && input.endDate < input.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "The end date must be on or after the start date",
      });
    }
    if (input.measurement === "BOOLEAN" && input.target !== 1) {
      context.addIssue({
        code: "custom",
        path: ["target"],
        message: "A yes/no habit has no target",
      });
    }
    if (input.measurement === "DURATION" && input.target > MINUTES_PER_DAY) {
      context.addIssue({
        code: "custom",
        path: ["target"],
        message: "A day has only 24 hours",
      });
    }
    if (input.incrementStep > input.target) {
      context.addIssue({
        code: "custom",
        path: ["incrementStep"],
        message: "The step cannot be larger than the target",
      });
    }
  });

export type ScheduleInput = z.infer<typeof scheduleInputSchema>;
export type HabitInput = z.infer<typeof habitInputSchema>;

export const habitIdSchema = z.uuid();
