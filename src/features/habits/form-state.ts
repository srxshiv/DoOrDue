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
import { formatDurationInput, parseDuration } from "@/lib/duration";

export type WindowKind = "any" | "before" | "after" | "between";

/** What the target and step start as for each kind of habit. Time is typed as "1h" or "15m". */
const AMOUNT_DEFAULTS: Record<Measurement, { target: string; incrementStep: string }> = {
  BOOLEAN: { target: "8", incrementStep: "1" },
  COUNT: { target: "8", incrementStep: "1" },
  DURATION: { target: "1h", incrementStep: "15m" },
};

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
    ...AMOUNT_DEFAULTS.BOOLEAN,
    unitLabel: "",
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
  const { measurement } = definition;
  const writeAmount = measurement === "DURATION" ? formatDurationInput : String;
  return {
    ...empty,
    name: habit.name,
    description: habit.description ?? "",
    color: habit.color,
    icon: habit.icon ?? "",
    measurement,
    target: measurement === "BOOLEAN" ? empty.target : writeAmount(rule.target),
    unitLabel: habit.unitLabel ?? "",
    incrementStep:
      measurement === "BOOLEAN" ? empty.incrementStep : writeAmount(habit.incrementStep),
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

/** Typed time such as "1h 30m" to minutes, or NaN. A number on its own is minutes. */
function toMinutes(text: string): number {
  return parseDuration(text) ?? Number.NaN;
}

/** The amount fields as they will be saved: minutes for time, or null while they make no sense. */
export function readAmount(
  state: HabitFormState,
  field: "target" | "incrementStep",
): number | null {
  const value =
    state.measurement === "DURATION" ? toMinutes(state[field]) : toInteger(state[field]);
  return Number.isNaN(value) ? null : value;
}

/**
 * Changes what the habit measures. A target or step still at the old kind's starting value
 * moves to the new kind's, so "8" does not quietly become 8 minutes.
 */
export function switchMeasurement(state: HabitFormState, measurement: Measurement): HabitFormState {
  const before = AMOUNT_DEFAULTS[state.measurement];
  const after = AMOUNT_DEFAULTS[measurement];
  return {
    ...state,
    measurement,
    target: state.target === before.target ? after.target : state.target,
    incrementStep:
      state.incrementStep === before.incrementStep ? after.incrementStep : state.incrementStep,
  };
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
    target: numeric ? (readAmount(state, "target") ?? Number.NaN) : 1,
    unitLabel: state.measurement === "COUNT" ? state.unitLabel : "",
    incrementStep: numeric ? (readAmount(state, "incrementStep") ?? Number.NaN) : 1,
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
