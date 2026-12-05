import { describe, expect, it } from "vitest";
import {
  getExpectation,
  isActiveOn,
  isScheduledOn,
  matchesSchedule,
  resolveRule,
} from "./schedule";
import { d, habit, rule } from "./test-helpers";

describe("resolveRule", () => {
  const first = rule({ type: "DAILY" }, { effectiveFrom: d("2026-01-01") });
  const second = rule({ type: "WEEKDAYS", weekdays: [1] }, { effectiveFrom: d("2026-06-01") });
  const versioned = habit({ rules: [first, second] });

  it.each([
    ["2025-12-01", first],
    ["2026-05-31", first],
    ["2026-06-01", second],
    ["2027-01-01", second],
  ])("on %s", (date, expected) => {
    expect(resolveRule(versioned, d(date))).toBe(expected);
  });

  it("refuses a habit with no rule", () => {
    expect(() => resolveRule(habit({ rules: [] }), d("2026-01-01"))).toThrow(RangeError);
  });
});

describe("isActiveOn", () => {
  const bounded = habit({
    startDate: d("2026-12-01"),
    endDate: d("2026-12-20"),
    pauses: [
      { startDate: d("2026-12-05"), endDate: d("2026-12-07") },
      { startDate: d("2026-12-15"), endDate: null },
    ],
  });

  it.each([
    ["2026-11-30", false],
    ["2026-12-01", true],
    ["2026-12-04", true],
    ["2026-12-05", false],
    ["2026-12-07", false],
    ["2026-12-08", true],
    ["2026-12-15", false],
    ["2026-12-20", false],
    ["2026-12-21", false],
  ])("%s is %s", (date, expected) => {
    expect(isActiveOn(bounded, d(date))).toBe(expected);
  });
});

describe("matchesSchedule", () => {
  it("weekdays match only the listed days", () => {
    const schedule = { type: "WEEKDAYS", weekdays: [1, 3, 5] } as const;
    expect(matchesSchedule(schedule, d("2026-11-30"))).toBe(true);
    expect(matchesSchedule(schedule, d("2026-12-01"))).toBe(false);
    expect(matchesSchedule(schedule, d("2026-12-04"))).toBe(true);
    expect(matchesSchedule(schedule, d("2026-12-06"))).toBe(false);
  });

  it("every N days counts from the anchor and never before it", () => {
    const schedule = {
      type: "EVERY_N_DAYS",
      intervalDays: 3,
      anchorDate: d("2026-12-01"),
    } as const;
    expect(matchesSchedule(schedule, d("2026-11-28"))).toBe(false);
    expect(matchesSchedule(schedule, d("2026-12-01"))).toBe(true);
    expect(matchesSchedule(schedule, d("2026-12-02"))).toBe(false);
    expect(matchesSchedule(schedule, d("2026-12-04"))).toBe(true);
    expect(matchesSchedule(schedule, d("2027-01-03"))).toBe(true);
  });

  it("a month day that the month lacks is simply not scheduled", () => {
    expect(matchesSchedule({ type: "MONTH_DAYS", monthDays: [31] }, d("2026-04-30"))).toBe(false);
    expect(matchesSchedule({ type: "MONTH_DAYS", monthDays: [31] }, d("2026-05-31"))).toBe(true);
    expect(matchesSchedule({ type: "MONTH_DAYS", monthDays: [29] }, d("2026-02-28"))).toBe(false);
    expect(matchesSchedule({ type: "MONTH_DAYS", monthDays: [29] }, d("2024-02-29"))).toBe(true);
    expect(matchesSchedule({ type: "MONTH_DAYS", monthDays: [1, 15] }, d("2026-12-15"))).toBe(true);
  });
});

describe("getExpectation", () => {
  it("is required on scheduled days and none otherwise", () => {
    const weekdays = habit({ rules: [rule({ type: "WEEKDAYS", weekdays: [1] })] });
    expect(getExpectation(weekdays, d("2026-11-30"))).toBe("required");
    expect(getExpectation(weekdays, d("2026-12-01"))).toBe("none");
    expect(isScheduledOn(weekdays, d("2026-12-01"))).toBe(false);
  });

  it("is flexible on every active day of an N-times-a-week rule", () => {
    const flexible = habit({ rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })] });
    expect(getExpectation(flexible, d("2026-12-01"))).toBe("flexible");
  });

  it("is none while paused or outside the habit's dates", () => {
    const paused = habit({
      startDate: d("2026-12-01"),
      pauses: [{ startDate: d("2026-12-03"), endDate: null }],
    });
    expect(getExpectation(paused, d("2026-11-30"))).toBe("none");
    expect(getExpectation(paused, d("2026-12-02"))).toBe("required");
    expect(getExpectation(paused, d("2026-12-03"))).toBe("none");
  });

  it("uses the rule in force on that day", () => {
    const changed = habit({
      rules: [
        rule({ type: "DAILY" }),
        rule({ type: "WEEKDAYS", weekdays: [6] }, { effectiveFrom: d("2026-12-03") }),
      ],
    });
    expect(getExpectation(changed, d("2026-12-02"))).toBe("required");
    expect(getExpectation(changed, d("2026-12-04"))).toBe("none");
    expect(getExpectation(changed, d("2026-12-05"))).toBe("required");
  });
});
