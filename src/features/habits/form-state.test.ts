import { describe, expect, it } from "vitest";
import type { HabitRecord } from "@/features/habits/data";
import {
  createEmptyFormState,
  switchMeasurement,
  toFormState,
  toHabitInput,
} from "@/features/habits/form-state";
import { d, habit, rule } from "@/features/habits/rules/test-helpers";
import { habitInputSchema } from "@/features/habits/schema";

const today = d("2026-12-05");
const valid = { ...createEmptyFormState(today), name: "  Read  " };

function parse(state: ReturnType<typeof createEmptyFormState>) {
  return habitInputSchema.safeParse(toHabitInput(state));
}

function errorPaths(state: ReturnType<typeof createEmptyFormState>): string[] {
  const result = parse(state);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("toHabitInput with habitInputSchema", () => {
  it("accepts the defaults with a name, as a daily yes/no habit", () => {
    const result = parse(valid);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      name: "Read",
      measurement: "BOOLEAN",
      target: 1,
      incrementStep: 1,
      schedule: { type: "DAILY" },
      window: { startMin: null, endMin: null },
      startDate: "2026-12-05",
      endDate: null,
      backfillMaxDays: null,
    });
  });

  it("requires a name", () => {
    expect(errorPaths({ ...valid, name: "   " })).toEqual(["name"]);
  });

  it("reads a numeric habit's target, step and unit", () => {
    const result = parse({
      ...valid,
      measurement: "COUNT",
      target: "8",
      incrementStep: "2",
      unitLabel: "glasses",
    });
    expect(result.data).toMatchObject({ target: 8, incrementStep: 2, unitLabel: "glasses" });
  });

  it("drops the unit for a duration habit", () => {
    expect(
      parse({ ...valid, measurement: "DURATION", target: "30", unitLabel: "glasses" }).data
        ?.unitLabel,
    ).toBe("");
  });

  it.each(["", "abc", "0", "2.5", "-3"])("rejects the target %s", (target) => {
    expect(errorPaths({ ...valid, measurement: "COUNT", target })).toContain("target");
  });

  it("reads a duration habit's target and step as typed time", () => {
    const result = parse({
      ...valid,
      measurement: "DURATION",
      target: "5h",
      incrementStep: "30m",
    });
    expect(result.data).toMatchObject({ target: 300, incrementStep: 30 });
    expect(parse({ ...valid, measurement: "DURATION", target: "1h 30m" }).data?.target).toBe(90);
    expect(parse({ ...valid, measurement: "DURATION", target: "1:30" }).data?.target).toBe(90);
  });

  it("refuses time it cannot read, and more than a day", () => {
    expect(errorPaths({ ...valid, measurement: "DURATION", target: "five hours" })).toContain(
      "target",
    );
    expect(errorPaths({ ...valid, measurement: "DURATION", target: "25h" })).toEqual(["target"]);
  });

  it("rejects a step larger than the target", () => {
    expect(errorPaths({ ...valid, measurement: "COUNT", target: "5", incrementStep: "6" })).toEqual(
      ["incrementStep"],
    );
  });

  it("sorts and de-duplicates chosen weekdays and month days", () => {
    expect(
      parse({ ...valid, scheduleType: "WEEKDAYS", weekdays: [5, 1, 5, 3] }).data?.schedule,
    ).toEqual({
      type: "WEEKDAYS",
      weekdays: [1, 3, 5],
    });
    expect(
      parse({ ...valid, scheduleType: "MONTH_DAYS", monthDays: [31, 1, 15, 1] }).data?.schedule,
    ).toEqual({
      type: "MONTH_DAYS",
      monthDays: [1, 15, 31],
    });
  });

  it("needs at least one weekday or month day", () => {
    expect(errorPaths({ ...valid, scheduleType: "WEEKDAYS", weekdays: [] })).toEqual([
      "schedule.weekdays",
    ]);
    expect(errorPaths({ ...valid, scheduleType: "MONTH_DAYS", monthDays: [] })).toEqual([
      "schedule.monthDays",
    ]);
  });

  it("bounds times a week and the every-N-days gap", () => {
    expect(errorPaths({ ...valid, scheduleType: "TIMES_PER_WEEK", timesPerWeek: "8" })).toEqual([
      "schedule.timesPerWeek",
    ]);
    expect(errorPaths({ ...valid, scheduleType: "EVERY_N_DAYS", intervalDays: "1" })).toEqual([
      "schedule.intervalDays",
    ]);
    expect(
      parse({ ...valid, scheduleType: "EVERY_N_DAYS", intervalDays: "3" }).data?.schedule,
    ).toEqual({
      type: "EVERY_N_DAYS",
      intervalDays: 3,
    });
  });

  it("builds each kind of window from the two time fields", () => {
    const times = { windowStart: "06:00", windowEnd: "09:00" };
    expect(parse({ ...valid, ...times, windowKind: "before" }).data?.window).toEqual({
      startMin: null,
      endMin: 540,
    });
    expect(parse({ ...valid, ...times, windowKind: "after" }).data?.window).toEqual({
      startMin: 360,
      endMin: null,
    });
    expect(parse({ ...valid, ...times, windowKind: "between" }).data?.window).toEqual({
      startMin: 360,
      endMin: 540,
    });
  });

  it("rejects a window that ends before it starts, or a missing time", () => {
    expect(
      errorPaths({ ...valid, windowKind: "between", windowStart: "10:00", windowEnd: "09:00" }),
    ).toEqual(["window.endMin"]);
    expect(errorPaths({ ...valid, windowKind: "before", windowEnd: "" })).toEqual([
      "window.endMin",
    ]);
  });

  it("rejects an end date before the start date and an impossible date", () => {
    expect(errorPaths({ ...valid, endDate: "2026-12-04" })).toEqual(["endDate"]);
    expect(errorPaths({ ...valid, startDate: "2026-02-30" })).toEqual(["startDate"]);
  });

  it("only sends a backfill limit when backfilling is on and limited", () => {
    expect(
      parse({ ...valid, limitBackfill: true, backfillMaxDays: "3" }).data?.backfillMaxDays,
    ).toBe(3);
    expect(
      parse({ ...valid, allowBackfill: false, limitBackfill: true, backfillMaxDays: "3" }).data
        ?.backfillMaxDays,
    ).toBeNull();
    expect(errorPaths({ ...valid, limitBackfill: true, backfillMaxDays: "0" })).toEqual([
      "backfillMaxDays",
    ]);
  });
});

describe("toFormState", () => {
  it("round-trips a saved habit through the form unchanged", () => {
    const saved = rule(
      { type: "WEEKDAYS", weekdays: [1, 3, 5] },
      { window: { startMin: 360, endMin: 540 }, target: 8 },
    );
    const record: HabitRecord = {
      id: "habit-1",
      name: "Water",
      description: "Stay hydrated",
      color: "sky",
      icon: "💧",
      unitLabel: "glasses",
      incrementStep: 2,
      definition: habit({
        measurement: "COUNT",
        rules: [saved],
        endDate: d("2027-01-01"),
        allowLate: false,
        backfillMaxDays: 3,
      }),
    };
    expect(parse(toFormState(record, saved, today)).data).toEqual({
      name: "Water",
      description: "Stay hydrated",
      color: "sky",
      icon: "💧",
      measurement: "COUNT",
      target: 8,
      unitLabel: "glasses",
      incrementStep: 2,
      schedule: { type: "WEEKDAYS", weekdays: [1, 3, 5] },
      window: { startMin: 360, endMin: 540 },
      startDate: "2026-01-01",
      endDate: "2027-01-01",
      allowLate: false,
      allowBackfill: true,
      backfillMaxDays: 3,
      applyFrom: "today",
    });
  });

  it("writes a duration habit's minutes back as typed time", () => {
    const saved = rule({ type: "DAILY" }, { target: 300 });
    const record: HabitRecord = {
      id: "habit-2",
      name: "Study",
      description: null,
      color: "indigo",
      icon: null,
      unitLabel: null,
      incrementStep: 90,
      definition: habit({ measurement: "DURATION", rules: [saved] }),
    };
    const state = toFormState(record, saved, today);
    expect(state).toMatchObject({ target: "5h", incrementStep: "1h 30m" });
    expect(parse(state).data).toMatchObject({ target: 300, incrementStep: 90 });
  });
});

describe("switchMeasurement", () => {
  it("moves untouched amounts to the new kind's starting values", () => {
    const time = switchMeasurement({ ...valid, measurement: "COUNT" }, "DURATION");
    expect(time).toMatchObject({ measurement: "DURATION", target: "1h", incrementStep: "15m" });
    expect(switchMeasurement(time, "COUNT")).toMatchObject({ target: "8", incrementStep: "1" });
  });

  it("keeps amounts that were typed", () => {
    const typed = { ...valid, measurement: "COUNT" as const, target: "30", incrementStep: "5" };
    expect(switchMeasurement(typed, "DURATION")).toMatchObject({
      target: "30",
      incrementStep: "5",
    });
  });
});
