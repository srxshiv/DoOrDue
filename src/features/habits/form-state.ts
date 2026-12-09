import type { HabitColor } from "@/features/habits/colors";
import { DEFAULT_HABIT_COLOR } from "@/features/habits/colors";
import type { HabitRecord } from "@/features/habits/data";
import { formatMinutes, parseTimeOfDay } from "@/features/habits/describe";
import type { LocalDate, Weekday } from "@/features/habits/rules/local-date";
import type {
  HabitDefinition,
  Measurement,
  RuleVersion,
  Schedule,
} from "@/features/habits/rules/types";
import { habitInputSchema } from "@/features/habits/schema";

export type WindowKind = "any" | "before" | "after" | "between";

/** What the habit form holds while it is being edited: numbers and dates still as typed text. */
export type HabitFormState = {
  name: string;
  description: string;
  color: HabitColor;
  icon: string;
  measurement: Measurement;
  target: string;
  unitLabel: string;
  incrementStep: string;
  scheduleType: Schedule["type"];
  weekdays: Weekday[];
  timesPerWeek: string;
  intervalDays: string;
  monthDays: number[];
  windowKind: WindowKind;
  windowStart: string;
  windowEnd: string;
  startDate: string;
  endDate: string;
  allowLate: boolean;
  allowBackfill: boolean;
  limitBackfill: boolean;
  backfillMaxDays: string;
  applyFrom: "today" | "beginning";
};

export function createEmptyFormState(today: LocalDate): HabitFormState {
  return {
    name: "",
    description: "",
    color: DEFAULT_HABIT_COLOR,
    icon: "",
    measurement: "BOOLEAN",
    target: "8",
    unitLabel: "",
    incrementStep: "1",
    scheduleType: "DAILY",
    weekdays: [1, 2, 3, 4, 5],
    timesPerWeek: "3",
    intervalDays: "2",
    monthDays: [1],
    windowKind: "any",
    windowStart: "06:00",
    windowEnd: "09:00",
    startDate: today,
    endDate: "",
    allowLate: true,
    allowBackfill: true,
    limitBackfill: false,
    backfillMaxDays: "7",
    applyFrom: "today",
  };
}

/** Fills the form from a saved habit, showing the rule currently in force. */
export function toFormState(
  habit: HabitRecord,
  rule: RuleVersion,
  today: LocalDate,
): HabitFormState {
  const empty = createEmptyFormState(today);
  const { definition } = habit;
  const { schedule, window } = rule;
  const numeric = definition.measurement !== "BOOLEAN";
  return {
    ...empty,
    name: habit.name,
    description: habit.description ?? "",
    color: habit.color,
    icon: habit.icon ?? "",
    measurement: definition.measurement,
    target: numeric ? String(rule.target) : empty.target,
    unitLabel: habit.unitLabel ?? "",
    incrementStep: numeric ? String(habit.incrementStep) : empty.incrementStep,
    scheduleType: schedule.type,
    weekdays: schedule.type === "WEEKDAYS" ? [...schedule.weekdays] : empty.weekdays,
    timesPerWeek:
      schedule.type === "TIMES_PER_WEEK" ? String(schedule.timesPerWeek) : empty.timesPerWeek,
    intervalDays:
      schedule.type === "EVERY_N_DAYS" ? String(schedule.intervalDays) : empty.intervalDays,
    monthDays: schedule.type === "MONTH_DAYS" ? [...schedule.monthDays] : empty.monthDays,
    windowKind:
      window.startMin !== null && window.endMin !== null
        ? "between"
        : window.endMin !== null
          ? "before"
          : window.startMin !== null
            ? "after"
            : "any",
    windowStart: window.startMin !== null ? formatMinutes(window.startMin) : empty.windowStart,
    windowEnd: window.endMin !== null ? formatMinutes(window.endMin) : empty.windowEnd,
    startDate: definition.startDate,
    endDate: definition.endDate ?? "",
    allowLate: definition.allowLate,
    allowBackfill: definition.allowBackfill,
    limitBackfill: definition.backfillMaxDays !== null,
    backfillMaxDays:
      definition.backfillMaxDays !== null
        ? String(definition.backfillMaxDays)
        : empty.backfillMaxDays,
  };
}

/** Text to a whole number, or NaN so validation reports the field instead of guessing. */
function toInteger(text: string): number {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN;
}

function toScheduleInput(state: HabitFormState): unknown {
  switch (state.scheduleType) {
    case "DAILY":
      return { type: "DAILY" };
    case "WEEKDAYS":
      return { type: "WEEKDAYS", weekdays: state.weekdays };
    case "TIMES_PER_WEEK":
      return { type: "TIMES_PER_WEEK", timesPerWeek: toInteger(state.timesPerWeek) };
    case "EVERY_N_DAYS":
      return { type: "EVERY_N_DAYS", intervalDays: toInteger(state.intervalDays) };
    case "MONTH_DAYS":
      return { type: "MONTH_DAYS", monthDays: state.monthDays };
  }
}

/** The form's contents in the shape `habitInputSchema` validates. Bad numbers become NaN and fail there. */
export function toHabitInput(state: HabitFormState): unknown {
  const numeric = state.measurement !== "BOOLEAN";
  const usesStart = state.windowKind === "after" || state.windowKind === "between";
  const usesEnd = state.windowKind === "before" || state.windowKind === "between";
  return {
    name: state.name,
    description: state.description,
    color: state.color,
    icon: state.icon,
    measurement: state.measurement,
    target: numeric ? toInteger(state.target) : 1,
    unitLabel: state.measurement === "COUNT" ? state.unitLabel : "",
    incrementStep: numeric ? toInteger(state.incrementStep) : 1,
    schedule: toScheduleInput(state),
    window: {
      startMin: usesStart ? (parseTimeOfDay(state.windowStart) ?? Number.NaN) : null,
      endMin: usesEnd ? (parseTimeOfDay(state.windowEnd) ?? Number.NaN) : null,
    },
    startDate: state.startDate,
    endDate: state.endDate === "" ? null : state.endDate,
    allowLate: state.allowLate,
    allowBackfill: state.allowBackfill,
    backfillMaxDays:
      state.allowBackfill && state.limitBackfill ? toInteger(state.backfillMaxDays) : null,
    applyFrom: state.applyFrom,
  };
}

/**
 * The habit the form describes right now, for previewing it before it is saved. Null while
 * the form has a mistake in it.
 */
export function toDraftDefinition(
  state: HabitFormState,
): { definition: HabitDefinition; rule: RuleVersion } | null {
  // A habit can be previewed before it has a name.
  const parsed = habitInputSchema.safeParse({
    ...(toHabitInput(state) as object),
    name: state.name.trim() || "Untitled",
  });
  if (!parsed.success) return null;
  const input = parsed.data;
  const schedule: Schedule =
    input.schedule.type === "EVERY_N_DAYS"
      ? { ...input.schedule, anchorDate: input.startDate }
      : input.schedule;
  const rule: RuleVersion = {
    effectiveFrom: input.startDate,
    schedule,
    window: input.window,
    target: input.target,
  };
  return {
    rule,
    definition: {
      id: "draft",
      measurement: input.measurement,
      startDate: input.startDate,
      endDate: input.endDate,
      archived: false,
      rules: [rule],
      pauses: [],
      allowLate: input.allowLate,
      allowBackfill: input.allowBackfill,
      backfillMaxDays: input.backfillMaxDays,
    },
  };
}
