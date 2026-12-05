import type { WriteDenyReason } from "@/features/habits/rules/write-policy";

const DENY_MESSAGES: Record<WriteDenyReason, string> = {
  archived: "This habit is archived.",
  inactive: "This habit was not active on that day.",
  future: "That day has not come yet.",
  window_closed: "The time for this habit has passed today.",
  backfill_disabled: "This habit does not allow filling in past days.",
  backfill_limit: "That day is too far back to fill in for this habit.",
};

export function describeDenial(reason: WriteDenyReason): string {
  return DENY_MESSAGES[reason];
}
