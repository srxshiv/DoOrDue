import { z } from "zod";
import { canonicalizeTimeZone, isValidTimeZone } from "@/lib/time-zone";

export const timeZoneSchema = z
  .string()
  .refine(isValidTimeZone, "Choose a time zone from the list")
  .transform(canonicalizeTimeZone);

export const settingsSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80, "Name is too long"),
  timezone: timeZoneSchema,
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
