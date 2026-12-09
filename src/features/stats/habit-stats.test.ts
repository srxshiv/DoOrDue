import { describe, expect, it } from "vitest";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { summarizeHabit } from "./habit-stats";

const saturdayNoon = at("2026-12-05");

describe("summarizeHabit", () => {
  it("gives streaks, rates and totals over the habit's life, leaving today open", () => {
    const daily = habit({ startDate: d("2026-12-01") });
    const stats = summarizeHabit(
      daily,
      checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-04": 1 }),
      saturdayNoon,
      1,
    );
    expect(stats.streaks).toEqual({ current: 1, best: 2, unit: "day" });
    expect(stats.completionRate).toBe(0.75);
    expect(stats.daysCheckedIn).toBe(3);
    expect(stats.total).toBe(3);
    expect(stats.weeks).toEqual([{ start: "2026-11-30", complete: 3, settled: 4, rate: 0.75 }]);
  });

  it("lays the calendar out as whole weeks, marking days before the start as inactive", () => {
    const daily = habit({ startDate: d("2026-12-01") });
    const { calendar } = summarizeHabit(daily, checkIns({ "2026-12-01": 1 }), saturdayNoon, 1);
    expect(calendar).toHaveLength(1);
    expect(calendar[0]?.map((cell) => [cell.date, cell.status])).toEqual([
      ["2026-11-30", "inactive"],
      ["2026-12-01", "done"],
      ["2026-12-02", "missed"],
      ["2026-12-03", "missed"],
      ["2026-12-04", "missed"],
      ["2026-12-05", "due"],
      ["2026-12-06", "future"],
    ]);
  });

  it("shows at most the requested number of weeks for an old habit", () => {
    const old = habit({ startDate: d("2025-06-01") });
    const stats = summarizeHabit(old, checkIns({}), saturdayNoon, 0, 4);
    expect(stats.weeks.map((week) => week.start)).toEqual([
      "2026-11-08",
      "2026-11-15",
      "2026-11-22",
      "2026-11-29",
    ]);
    expect(stats.calendar).toHaveLength(4);
    expect(stats.calendar.every((week) => week.length === 7)).toBe(true);
  });

  it("leaves a week with nothing due without a rate", () => {
    const paused = habit({
      startDate: d("2026-11-16"),
      pauses: [{ startDate: d("2026-11-23"), endDate: d("2026-11-29") }],
    });
    const stats = summarizeHabit(paused, checkIns({ "2026-11-16": 1 }), saturdayNoon, 1);
    expect(stats.weeks.map((week) => [week.start, week.rate])).toEqual([
      ["2026-11-16", 1 / 7],
      ["2026-11-23", null],
      ["2026-11-30", 0],
    ]);
  });

  it("counts an N-times-a-week habit once per week, and not before the week is over", () => {
    const twiceAWeek = habit({
      startDate: d("2026-11-23"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 2 })],
    });
    const stats = summarizeHabit(
      twiceAWeek,
      checkIns({ "2026-11-24": 1, "2026-11-26": 1, "2026-12-01": 1 }),
      saturdayNoon,
      1,
    );
    expect(stats.streaks).toEqual({ current: 1, best: 1, unit: "week" });
    expect(stats.weeks).toEqual([
      { start: "2026-11-23", complete: 1, settled: 1, rate: 1 },
      { start: "2026-11-30", complete: 0, settled: 0, rate: null },
    ]);
  });

  it("adds up amounts for a count habit", () => {
    const glasses = habit({
      measurement: "COUNT",
      startDate: d("2026-12-01"),
      rules: [rule({ type: "DAILY" }, { target: 8 })],
    });
    const stats = summarizeHabit(
      glasses,
      checkIns({ "2026-12-01": 8, "2026-12-02": 5 }),
      saturdayNoon,
      1,
    );
    expect(stats.total).toBe(13);
    expect(stats.daysCheckedIn).toBe(2);
    expect(stats.consistency).toBe(Math.round((100 * (1 + 5 / 8)) / 4));
  });

  it("copes with a habit that starts in the future", () => {
    const later = habit({ startDate: d("2026-12-20") });
    const stats = summarizeHabit(later, checkIns({}), saturdayNoon, 1);
    expect(stats.completionRate).toBeNull();
    expect(stats.streaks.current).toBe(0);
    expect(stats.weeks).toEqual([{ start: "2026-11-30", complete: 0, settled: 0, rate: null }]);
    expect(stats.calendar[0]?.every((cell) => cell.status === "inactive")).toBe(true);
  });
});
