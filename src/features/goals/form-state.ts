import type { GoalRecord } from "@/features/goals/data";
import type { GoalMetric } from "@/features/goals/progress";
import type { HabitColor } from "@/features/habits/colors";
import {
  endOfMonth,
  endOfWeek,
  getDateParts,
  makeLocalDate,
  startOfMonth,
  startOfWeek,
  type DateRange,
  type LocalDate,
  type WeekStart,
} from "@/features/habits/rules/local-date";
import type { Measurement } from "@/features/habits/rules/types";

/** A habit as the goal form offers it. */
export type GoalHabitOption = {
  id: string;
  name: string;
  icon: string | null;
  color: HabitColor;
  measurement: Measurement;
  unitLabel: string | null;
  archived: boolean;
};

export type GoalPreset = "today" | "week" | "month" | "year";

/** What the goal form holds while it is being edited: numbers and dates still as typed text. */
export type GoalFormState = {
  name: string;
  description: string;
  metric: GoalMetric;
  target: string;
  /** How a duration target is typed. It is stored in minutes either way. */
  durationUnit: "minutes" | "hours";
  unitLabel: string;
  startDate: string;
  endDate: string;
  allHabits: boolean;
  habitIds: string[];
};

export function getPresetRange(
  preset: GoalPreset,
  today: LocalDate,
  weekStartsOn: WeekStart,
): DateRange {
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "week":
      return { from: startOfWeek(today, weekStartsOn), to: endOfWeek(today, weekStartsOn) };
    case "month":
      return { from: startOfMonth(today), to: endOfMonth(today) };
    case "year": {
      const { year } = getDateParts(today);
      return { from: makeLocalDate(year, 1, 1), to: makeLocalDate(year, 12, 31) };
    }
  }
}

export function createEmptyGoalState(today: LocalDate, habitId: string | null): GoalFormState {
  const month = getPresetRange("month", today, 1);
  return {
    name: "",
    description: "",
    metric: "COMPLETIONS",
    target: "20",
    durationUnit: "hours",
    unitLabel: "",
    startDate: month.from,
    endDate: month.to,
    allHabits: false,
    habitIds: habitId ? [habitId] : [],
  };
}

function getSelected(
  state: Pick<GoalFormState, "habitIds">,
  habits: readonly GoalHabitOption[],
): GoalHabitOption[] {
  return habits.filter((habit) => state.habitIds.includes(habit.id));
}

/** Whether the goal adds up minutes, so its target can be typed in hours. */
export function isDurationSelection(
  state: Pick<GoalFormState, "metric" | "habitIds">,
  habits: readonly GoalHabitOption[],
): boolean {
  const selected = getSelected(state, habits);
  return (
    state.metric === "AMOUNT" &&
    selected.length > 0 &&
    selected.every((habit) => habit.measurement === "DURATION")
  );
}

/** Fills the form from a saved goal. A duration target in whole hours is shown as hours. */
export function toGoalFormState(
  goal: GoalRecord,
  habits: readonly GoalHabitOption[],
): GoalFormState {
  const { definition } = goal;
  const duration = isDurationSelection(
    { metric: definition.metric, habitIds: goal.habitIds },
    habits,
  );
  const inHours = duration && definition.target % 60 === 0;
  return {
    name: goal.name,
    description: goal.description ?? "",
    metric: definition.metric,
    target: String(inHours ? definition.target / 60 : definition.target),
    durationUnit: inHours ? "hours" : "minutes",
    unitLabel: goal.unitLabel ?? "",
    startDate: definition.startDate,
    endDate: definition.endDate,
    allHabits: goal.allHabits,
    habitIds: [...goal.habitIds],
  };
}

/** Text to a whole number, or NaN so validation reports the field instead of guessing. */
function toInteger(text: string): number {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN;
}

/** The form's contents in the shape `goalInputSchema` validates. */
export function toGoalInput(state: GoalFormState, habits: readonly GoalHabitOption[]): unknown {
  const manual = state.metric === "MANUAL";
  const duration = isDurationSelection(state, habits);
  const typed = toInteger(state.target);
  const unitLabel =
    state.metric === "CONSISTENCY" || duration
      ? ""
      : state.unitLabel.trim() ||
        (state.metric === "AMOUNT" ? (getSelected(state, habits)[0]?.unitLabel ?? "") : "");
  return {
    name: state.name,
    description: state.description,
    metric: state.metric,
    target: duration && state.durationUnit === "hours" ? typed * 60 : typed,
    unitLabel,
    startDate: state.startDate,
    endDate: state.endDate,
    allHabits: !manual && state.metric !== "AMOUNT" && state.allHabits,
    habitIds: manual || state.allHabits ? [] : state.habitIds,
  };
}
