import { describe, expect, it } from "vitest";
import { buildPeriods } from "./periods";
import { computeCompletionRate, computeConsistencyScore } from "./stats";
import { computeStreaks } from "./streaks";
import { at, checkIns, d, habit, rule } from "./test-helpers";

const saturdayNoon = at("2026-12-05");

describe("buildPeriods", () => {
  it("makes one period per scheduled day up to today, and none before the start or after the end", () => {
    const daily = habit({ startDate: d("2026-12-01"), endDate: d("2026-12-03") });
    const periods = buildPeriods(
      daily,
      checkIns({ "2026-12-01": 1 }),
      { from: d("2026-11-01"), to: d("2026-12-31") },
      saturdayNoon,
      1,
    );
    expect(periods.map((period) => [period.start, period.outcome])).toEqual([
      ["2026-12-01", "complete"],
      ["2026-12-02", "incomplete"],
      ["2026-12-03", "incomplete"],
    ]);
  });

  it("leaves today open until it can no longer be done", () => {
    const strict = habit({
      startDate: d("2026-12-05"),
      allowLate: false,
      rules: [rule({ type: "DAILY" }, { window: { startMin: null, endMin: 540 } })],
    });
    const range = { from: d("2026-12-05"), to: d("2026-12-05") };
    expect(
      buildPeriods(strict, checkIns({}), range, at("2026-12-05", "08:00"), 1)[0]?.outcome,
    ).toBe("open");
    expect(
      buildPeriods(strict, checkIns({}), range, at("2026-12-05", "09:00"), 1)[0]?.outcome,
    ).toBe("incomplete");
  });

  it("gives part credit for a partly done day", () => {
    const eight = habit({
      startDate: d("2026-12-04"),
      rules: [rule({ type: "DAILY" }, { target: 8 })],
    });
    const periods = buildPeriods(
      eight,
      checkIns({ "2026-12-04": 6 }),
      { from: d("2026-12-04"), to: d("2026-12-04") },
      saturdayNoon,
      1,
    );
    expect(periods[0]).toMatchObject({ outcome: "incomplete", credit: 0.75 });
  });

  it("makes one period per week for an N-times-a-week rule", () => {
    const threeAWeek = habit({
      startDate: d("2026-11-23"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })],
    });
    const records = checkIns({
      "2026-11-23": 1,
      "2026-11-24": 1,
      "2026-11-25": 1,
      "2026-11-30": 1,
    });
    const periods = buildPeriods(
      threeAWeek,
      records,
      { from: d("2026-11-23"), to: d("2026-12-05") },
      at("2026-12-02"),
      1,
    );
    expect(periods).toEqual([
      { kind: "week", start: "2026-11-23", end: "2026-11-29", outcome: "complete", credit: 1 },
      { kind: "week", start: "2026-11-30", end: "2026-12-06", outcome: "open", credit: 1 / 3 },
    ]);
  });
});

describe("computeStreaks", () => {
  it("counts consecutive completed days and remembers the best run", () => {
    const daily = habit({ startDate: d("2026-12-01") });
    const records = checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1 });
    expect(computeStreaks(daily, records, saturdayNoon, 1)).toEqual({
      current: 0,
      best: 3,
      unit: "day",
    });
  });

  it("does not break on a today that is still open, and counts it once done", () => {
    const daily = habit({ startDate: d("2026-12-01") });
    const upToFriday = { "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1, "2026-12-04": 1 };
    expect(computeStreaks(daily, checkIns(upToFriday), saturdayNoon, 1).current).toBe(4);
    expect(
      computeStreaks(daily, checkIns({ ...upToFriday, "2026-12-05": 1 }), saturdayNoon, 1).current,
    ).toBe(5);
  });

  it("ignores days nothing was expected on", () => {
    const weekdays = habit({
      startDate: d("2026-11-23"),
      rules: [rule({ type: "WEEKDAYS", weekdays: [1, 3, 5] })],
    });
    const records = checkIns({
      "2026-11-23": 1,
      "2026-11-25": 1,
      "2026-11-27": 1,
      "2026-11-30": 1,
      "2026-12-02": 1,
      "2026-12-04": 1,
    });
    expect(computeStreaks(weekdays, records, saturdayNoon, 1)).toEqual({
      current: 6,
      best: 6,
      unit: "day",
    });
  });

  it("does not count a bonus check-in on an unscheduled day", () => {
    const mondays = habit({
      startDate: d("2026-11-30"),
      rules: [rule({ type: "WEEKDAYS", weekdays: [1] })],
    });
    expect(
      computeStreaks(mondays, checkIns({ "2026-11-30": 1, "2026-12-01": 1 }), saturdayNoon, 1)
        .current,
    ).toBe(1);
  });

  it("carries a streak across a pause", () => {
    const paused = habit({
      startDate: d("2026-12-01"),
      pauses: [{ startDate: d("2026-12-02"), endDate: d("2026-12-03") }],
    });
    expect(
      computeStreaks(paused, checkIns({ "2026-12-01": 1, "2026-12-04": 1 }), saturdayNoon, 1)
        .current,
    ).toBe(2);
  });

  it("counts a late completion and not a partial one", () => {
    const eight = habit({
      startDate: d("2026-12-01"),
      rules: [rule({ type: "DAILY" }, { target: 8 })],
    });
    const records = checkIns({
      "2026-12-01": 8,
      "2026-12-02": { value: 8, completedAt: at("2026-12-03", "09:00") },
      "2026-12-03": 7,
      "2026-12-04": 8,
    });
    expect(computeStreaks(eight, records, saturdayNoon, 1)).toEqual({
      current: 1,
      best: 2,
      unit: "day",
    });
  });

  it("counts weeks for an N-times-a-week habit and skips the open one", () => {
    const threeAWeek = habit({
      startDate: d("2026-11-16"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })],
    });
    const records = checkIns({
      "2026-11-16": 1,
      "2026-11-17": 1,
      "2026-11-18": 1,
      "2026-11-23": 1,
      "2026-11-25": 1,
      "2026-11-29": 1,
      "2026-11-30": 1,
    });
    expect(computeStreaks(threeAWeek, records, at("2026-12-02"), 1)).toEqual({
      current: 2,
      best: 2,
      unit: "week",
    });
  });

  it("resets as soon as the current week cannot be won", () => {
    const threeAWeek = habit({
      startDate: d("2026-11-23"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })],
    });
    const records = checkIns({ "2026-11-23": 1, "2026-11-24": 1, "2026-11-25": 1 });
    expect(computeStreaks(threeAWeek, records, saturdayNoon, 1)).toEqual({
      current: 0,
      best: 1,
      unit: "week",
    });
  });

  it("keeps old streaks when the rule changes later", () => {
    const changed = habit({
      startDate: d("2026-12-01"),
      rules: [
        rule({ type: "DAILY" }),
        rule({ type: "WEEKDAYS", weekdays: [5] }, { effectiveFrom: d("2026-12-03") }),
      ],
    });
    const records = checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-04": 1 });
    expect(computeStreaks(changed, records, saturdayNoon, 1).current).toBe(3);
  });

  it("is zero for a habit that has not started", () => {
    expect(
      computeStreaks(habit({ startDate: d("2027-01-01") }), checkIns({}), saturdayNoon, 1),
    ).toEqual({
      current: 0,
      best: 0,
      unit: "day",
    });
  });
});

describe("stats", () => {
  const eight = habit({
    startDate: d("2026-12-02"),
    rules: [rule({ type: "DAILY" }, { target: 8 })],
  });
  const records = checkIns({ "2026-12-02": 8, "2026-12-03": 8, "2026-12-04": 4 });
  const periods = buildPeriods(
    eight,
    records,
    { from: d("2026-12-02"), to: d("2026-12-05") },
    saturdayNoon,
    1,
  );

  it("rates completed periods against those that are over, leaving out the open one", () => {
    expect(computeCompletionRate(periods)).toBeCloseTo(2 / 3);
  });

  it("scores consistency with part credit", () => {
    expect(computeConsistencyScore(periods)).toBe(83);
  });

  it("has no rate or score before anything was due", () => {
    expect(computeCompletionRate([])).toBeNull();
    expect(computeConsistencyScore([])).toBeNull();
  });
});
