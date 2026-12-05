import { maxDate, type LocalDate } from "@/features/habits/rules/local-date";
import type { RuleVersion, Schedule, TimeWindow } from "@/features/habits/rules/types";
import type { ScheduleInput } from "@/features/habits/schema";

export type RuleDraft = { schedule: ScheduleInput; window: TimeWindow; target: number };

export type RuleChange =
  | { kind: "none" }
  /** Drop every version and start over from the habit's start date. */
  | { kind: "replace_all"; rule: RuleVersion }
  /** The latest version has not been lived under yet, so it is edited in place. */
  | { kind: "update_latest"; rule: RuleVersion }
  | { kind: "append"; rule: RuleVersion };

type PlanInput = {
  /** Ascending by `effectiveFrom`, never empty. */
  existing: readonly RuleVersion[];
  draft: RuleDraft;
  applyFrom: "today" | "beginning";
  today: LocalDate;
  startDate: LocalDate;
};

function toSchedule(input: ScheduleInput, anchorDate: LocalDate): Schedule {
  return input.type === "EVERY_N_DAYS" ? { ...input, anchorDate } : input;
}

function isSameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

/** Whether a draft asks for anything the rule does not already say. The anchor is not part of the draft. */
function matchesDraft(rule: RuleVersion, draft: RuleDraft): boolean {
  if (rule.target !== draft.target) return false;
  if (rule.window.startMin !== draft.window.startMin || rule.window.endMin !== draft.window.endMin)
    return false;
  const current = rule.schedule;
  const next = draft.schedule;
  switch (next.type) {
    case "DAILY":
      return current.type === "DAILY";
    case "WEEKDAYS":
      return current.type === "WEEKDAYS" && isSameList(current.weekdays, next.weekdays);
    case "TIMES_PER_WEEK":
      return current.type === "TIMES_PER_WEEK" && current.timesPerWeek === next.timesPerWeek;
    case "EVERY_N_DAYS":
      return current.type === "EVERY_N_DAYS" && current.intervalDays === next.intervalDays;
    case "MONTH_DAYS":
      return current.type === "MONTH_DAYS" && isSameList(current.monthDays, next.monthDays);
  }
}

/**
 * Decides how an edit changes a habit's rule history. Applying from today keeps the past as
 * it was; applying from the beginning rewrites it under the new rule.
 */
export function planRuleChange({
  existing,
  draft,
  applyFrom,
  today,
  startDate,
}: PlanInput): RuleChange {
  const latest = existing[existing.length - 1];
  if (!latest) throw new RangeError("A habit always has a rule");

  if (applyFrom === "beginning") {
    const [only] = existing;
    if (
      existing.length === 1 &&
      only &&
      only.effectiveFrom === startDate &&
      matchesDraft(only, draft)
    ) {
      return { kind: "none" };
    }
    const rule = {
      ...draft,
      effectiveFrom: startDate,
      schedule: toSchedule(draft.schedule, startDate),
    };
    return { kind: "replace_all", rule };
  }

  if (matchesDraft(latest, draft)) return { kind: "none" };

  const effectiveFrom = maxDate(today, startDate);
  // Keeping the gap keeps the rhythm: only a new gap restarts the count.
  const keepsRhythm =
    latest.schedule.type === "EVERY_N_DAYS" &&
    draft.schedule.type === "EVERY_N_DAYS" &&
    latest.schedule.intervalDays === draft.schedule.intervalDays;

  if (latest.effectiveFrom >= effectiveFrom) {
    const anchor =
      keepsRhythm && latest.schedule.type === "EVERY_N_DAYS"
        ? latest.schedule.anchorDate
        : latest.effectiveFrom;
    const rule = {
      ...draft,
      effectiveFrom: latest.effectiveFrom,
      schedule: toSchedule(draft.schedule, anchor),
    };
    return { kind: "update_latest", rule };
  }

  const anchor =
    keepsRhythm && latest.schedule.type === "EVERY_N_DAYS"
      ? latest.schedule.anchorDate
      : effectiveFrom;
  return {
    kind: "append",
    rule: { ...draft, effectiveFrom, schedule: toSchedule(draft.schedule, anchor) },
  };
}
