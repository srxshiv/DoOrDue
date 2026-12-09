import { describe, expect, it } from "vitest";
import type { GoalRecord } from "@/features/goals/data";
import { d } from "@/features/habits/rules/test-helpers";
import {
  createEmptyGoalState,
  getPresetRange,
  isDurationSelection,
  toGoalFormState,
  toGoalInput,
  type GoalHabitOption,
} from "./form-state";
import { goalInputSchema } from "./schema";

const READ = "018f4e2a-0000-7000-8000-000000000001";
const WATER = "018f4e2a-0000-7000-8000-000000000002";
const RUN = "018f4e2a-0000-7000-8000-000000000003";

function option(id: string, overrides: Partial<GoalHabitOption>): GoalHabitOption {
  return {
    id,
    name: "Habit",
    icon: null,
    color: "emerald",
    measurement: "BOOLEAN",
    unitLabel: null,
    archived: false,
    ...overrides,
  };
}

const habits = [
  option(READ, { name: "Read", measurement: "DURATION" }),
  option(WATER, { name: "Water", measurement: "COUNT", unitLabel: "glasses" }),
  option(RUN, { name: "Run" }),
];
const today = d("2026-12-10");

describe("getPresetRange", () => {
  it("covers today, this week, this month and this year", () => {
    expect(getPresetRange("today", today, 1)).toEqual({ from: "2026-12-10", to: "2026-12-10" });
    expect(getPresetRange("week", today, 1)).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(getPresetRange("week", today, 0)).toEqual({ from: "2026-12-06", to: "2026-12-12" });
    expect(getPresetRange("month", today, 1)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(getPresetRange("year", today, 1)).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });
});

describe("toGoalInput", () => {
  it("starts as a valid goal once it has a name and a habit", () => {
    const state = { ...createEmptyGoalState(today, RUN), name: "20 runs" };
    const parsed = goalInputSchema.safeParse(toGoalInput(state, habits));
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({
      metric: "COMPLETIONS",
      target: 20,
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      habitIds: [RUN],
    });
  });

  it("turns hours into minutes for a duration goal, and drops the unit", () => {
    const state = {
      ...createEmptyGoalState(today, READ),
      name: "Read 100 hours",
      metric: "AMOUNT" as const,
      target: "100",
      unitLabel: "ignored",
    };
    expect(isDurationSelection(state, habits)).toBe(true);
    expect(toGoalInput(state, habits)).toMatchObject({ target: 6000, unitLabel: "" });
    expect(toGoalInput({ ...state, durationUnit: "minutes" }, habits)).toMatchObject({
      target: 100,
    });
  });

  it("borrows the habit's unit for a count goal left without one", () => {
    const state = {
      ...createEmptyGoalState(today, WATER),
      name: "500 glasses",
      metric: "AMOUNT" as const,
      target: "500",
    };
    expect(toGoalInput(state, habits)).toMatchObject({ target: 500, unitLabel: "glasses" });
  });

  it("links nothing for a manual goal or one that covers every habit", () => {
    const manual = { ...createEmptyGoalState(today, RUN), metric: "MANUAL" as const };
    expect(toGoalInput(manual, habits)).toMatchObject({ habitIds: [], allHabits: false });
    const every = { ...createEmptyGoalState(today, RUN), allHabits: true };
    expect(toGoalInput(every, habits)).toMatchObject({ habitIds: [], allHabits: true });
  });

  it("fails validation on a target that is not a whole number", () => {
    const state = { ...createEmptyGoalState(today, RUN), name: "Goal", target: "2.5" };
    const parsed = goalInputSchema.safeParse(toGoalInput(state, habits));
    expect(parsed.error?.issues.map((issue) => issue.path.join("."))).toEqual(["target"]);
  });

  it("fails validation with no habit linked, or a deadline before the start", () => {
    const state = {
      ...createEmptyGoalState(today, null),
      name: "Goal",
      endDate: "2026-11-30",
    };
    const parsed = goalInputSchema.safeParse(toGoalInput(state, habits));
    expect(parsed.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "endDate",
      "habitIds",
    ]);
  });
});

describe("toGoalFormState", () => {
  it("shows a duration goal in hours when it is a whole number of them", () => {
    const goal: GoalRecord = {
      id: "goal-1",
      name: "Read 100 hours",
      description: null,
      unitLabel: null,
      allHabits: false,
      habitIds: [READ],
      archived: false,
      definition: {
        metric: "AMOUNT",
        target: 6000,
        startDate: d("2026-01-01"),
        endDate: d("2026-12-31"),
        createdOn: d("2026-01-01"),
        manualValue: 0,
        paused: false,
        markedComplete: false,
      },
    };
    const state = toGoalFormState(goal, habits);
    expect(state).toMatchObject({ target: "100", durationUnit: "hours" });
    expect(toGoalInput(state, habits)).toMatchObject({ target: 6000 });

    const odd = { ...goal, definition: { ...goal.definition, target: 90 } };
    expect(toGoalFormState(odd, habits)).toMatchObject({ target: "90", durationUnit: "minutes" });
  });
});
