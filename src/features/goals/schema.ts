import { z } from "zod";
import { GOAL_METRICS } from "@/features/goals/progress";
import { habitIdSchema, localDateSchema } from "@/features/habits/schema";

export const MAX_GOALS = 100;
export const MAX_GOAL_TARGET = 10_000_000;

export const goalIdSchema = z.uuid();

export const goalInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Give the goal a name")
      .max(80, "Keep the name under 80 characters"),
    description: z.string().trim().max(280, "Keep the description under 280 characters"),
    metric: z.enum(GOAL_METRICS),
    /** For a duration goal the form converts hours to minutes before this is checked. */
    target: z
      .number("Enter a target")
      .int("Use a whole number")
      .min(1, "The target must be at least 1")
      .max(MAX_GOAL_TARGET, "That target is too large"),
    unitLabel: z.string().trim().max(16, "Keep the unit under 16 characters"),
    startDate: localDateSchema,
    endDate: localDateSchema,
    /** Every habit that is not archived, now and later, instead of a fixed list. */
    allHabits: z.boolean(),
    habitIds: z
      .array(habitIdSchema)
      .max(100)
      .transform((ids) => [...new Set(ids)]),
  })
  .superRefine((input, context) => {
    if (input.endDate < input.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "The deadline must be on or after the start date",
      });
    }
    if (input.metric === "CONSISTENCY" && input.target > 100) {
      context.addIssue({
        code: "custom",
        path: ["target"],
        message: "A percentage cannot be over 100",
      });
    }
    if (input.metric === "MANUAL") return;
    if (input.metric === "AMOUNT" && input.allHabits) {
      context.addIssue({
        code: "custom",
        path: ["habitIds"],
        message: "Pick the habits whose amounts should be added up",
      });
    } else if (!input.allHabits && input.habitIds.length === 0) {
      context.addIssue({ code: "custom", path: ["habitIds"], message: "Link at least one habit" });
    }
  });

export type GoalInput = z.infer<typeof goalInputSchema>;

export const manualValueSchema = z
  .number("Enter a number")
  .int("Use a whole number")
  .min(0, "Progress cannot be below zero")
  .max(MAX_GOAL_TARGET * 10, "That number is too large");
