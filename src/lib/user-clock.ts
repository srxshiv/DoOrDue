import { toLocalDateTime, type LocalDateTime } from "@/features/habits/rules/clock";
import { FALLBACK_TIME_ZONE, isValidTimeZone } from "@/lib/time-zone";

export function resolveTimeZone(timezone: string | null): string {
  return timezone !== null && isValidTimeZone(timezone) ? timezone : FALLBACK_TIME_ZONE;
}

/** The wall clock where the user lives, right now. */
export function getUserNow(timezone: string | null, instant: Date = new Date()): LocalDateTime {
  return toLocalDateTime(instant, resolveTimeZone(timezone));
}
