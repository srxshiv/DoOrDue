import { describe, expect, it } from "vitest";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import {
  bucketDays,
  countPerfectDayStreaks,
  getHeatLevel,
  summarizeDays,
  summarizeWeekdays,
  totalDays,
  type DaySummary,
  type HabitHistory,
} from "./day-summary";

const saturdayNoon = at("2026-12-05");
const firstWeekOfDecember = { from: d("2026-12-01"), to: d("2026-12-05") };

const reading: HabitHistory = {
  definition: habit({ id: "read", startDate: d("2026-12-01") }),
  checkIns: checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1, "2026-12-04": 1 }),
};
const running: HabitHistory = {
  definition: habit({ id: "run", startDate: d("2026-12-01") }),
  checkIns: checkIns({ "2026-12-01": 1, "2026-12-02": 1 }),
};

function day(date: string, counts: Partial<Omit<DaySummary, "date">>): DaySummary {
  return { date: d(date), expected: 0, done: 0, partial: 0, missed: 0, open: 0, ...counts };
}

describe("summarizeDays", () => {
  it("counts what was due and what became of it, across habits", () => {
    const days = summarizeDays([reading, running], firstWeekOfDecember, saturdayNoon, 1);
    expect(days).toEqual([
      day("2026-12-01", { expected: 2, done: 2 }),
      day("2026-12-02", { expected: 2, done: 2 }),
      day("2026-12-03", { expected: 2, done: 1, missed: 1 }),
      day("2026-12-04", { expected: 2, done: 1, missed: 1 }),
      day("2026-12-05", { expected: 2, open: 2 }),
    ]);
  });

  it("leaves out days a habit was not scheduled, not started or paused", () => {
    const weekdaysOnly: HabitHistory = {
      definition: habit({
        startDate: d("2026-12-02"),
        rules: [rule({ type: "WEEKDAYS", weekdays: [1, 3, 5] })],
        pauses: [{ startDate: d("2026-12-04"), endDate: d("2026-12-04") }],
      }),
      checkIns: checkIns({ "2026-12-02": 1 }),
    };
    const days = summarizeDays([weekdaysOnly], firstWeekOfDecember, saturdayNoon, 1);
    expect(days.map((entry) => entry.expected)).toEqual([0, 1, 0, 0, 0]);
  });

  it("keeps a partly done today open while it can still be finished", () => {
    const water: HabitHistory = {
      definition: habit({
        measurement: "COUNT",
        startDate: d("2026-12-04"),
        rules: [rule({ type: "DAILY" }, { target: 8 })],
      }),
      checkIns: checkIns({
        "2026-12-04": { value: 3, completedAt: null },
        "2026-12-05": { value: 3, completedAt: null },
      }),
    };
    const range = { from: d("2026-12-04"), to: d("2026-12-05") };
    expect(summarizeDays([water], range, saturdayNoon, 1)).toEqual([
      day("2026-12-04", { expected: 1, partial: 1 }),
      day("2026-12-05", { expected: 1, partial: 1, open: 1 }),
    ]);
  });

  it("counts an N-times-a-week habit on the days done and the days it fell short by", () => {
    const gym: HabitHistory = {
      definition: habit({
        startDate: d("2026-11-23"),
        rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })],
      }),
      checkIns: checkIns({ "2026-11-23": 1, "2026-11-25": 1 }),
    };
    const lastWeek = { from: d("2026-11-23"), to: d("2026-11-29") };
    const totals = totalDays(summarizeDays([gym], lastWeek, saturdayNoon, 1));
    expect(totals).toMatchObject({ expected: 3, done: 2, missed: 1, rate: 2 / 3 });
  });

  it("returns nothing when there are no habits", () => {
    expect(summarizeDays([], firstWeekOfDecember, saturdayNoon, 1)).toEqual([]);
  });
});

describe("totalDays", () => {
  it("rates only what has been settled", () => {
    const totals = totalDays(
      summarizeDays([reading, running], firstWeekOfDecember, saturdayNoon, 1),
    );
    expect(totals).toEqual({
      expected: 10,
      done: 6,
      partial: 0,
      missed: 2,
      open: 2,
      settled: 8,
      rate: 0.75,
      perfectDays: 2,
      dueDays: 5,
    });
  });

  it("has no rate when nothing was due", () => {
    expect(totalDays([day("2026-12-01", {})]).rate).toBeNull();
  });
});

describe("countPerfectDayStreaks", () => {
  it("counts runs of days with everything done, and a miss ends the run", () => {
    const days = summarizeDays([reading, running], firstWeekOfDecember, saturdayNoon, 1);
    expect(countPerfectDayStreaks(days)).toEqual({ current: 0, best: 2 });
  });

  it("skips days with nothing due and an unfinished today", () => {
    const days = [
      day("2026-12-01", { expected: 2, done: 2 }),
      day("2026-12-02", {}),
      day("2026-12-03", { expected: 1, done: 1 }),
      day("2026-12-04", { expected: 2, done: 1, open: 1 }),
    ];
    expect(countPerfectDayStreaks(days)).toEqual({ current: 2, best: 2 });
  });

  it("counts today once everything is done", () => {
    const days = [
      day("2026-12-03", { expected: 1, done: 1 }),
      day("2026-12-04", { expected: 2, done: 2 }),
    ];
    expect(countPerfectDayStreaks(days).current).toBe(2);
  });
});

describe("bucketDays", () => {
  const days = [
    day("2026-11-28", { expected: 2, done: 1, missed: 1 }),
    day("2026-11-29", { expected: 2, done: 2 }),
    day("2026-11-30", { expected: 2, done: 0, missed: 2 }),
    day("2026-12-01", { expected: 2, done: 2 }),
    day("2026-12-02", { expected: 2, done: 1, open: 1 }),
  ];

  it("groups by week, keeping the real first day of a week cut short", () => {
    expect(bucketDays(days, "week", 1)).toEqual([
      { start: "2026-11-28", end: "2026-11-29", done: 3, settled: 4, rate: 0.75 },
      { start: "2026-11-30", end: "2026-12-02", done: 3, settled: 5, rate: 0.6 },
    ]);
  });

  it("groups by month and by day", () => {
    expect(bucketDays(days, "month", 1).map((point) => [point.start, point.done])).toEqual([
      ["2026-11-28", 3],
      ["2026-12-01", 3],
    ]);
    expect(bucketDays(days, "day", 1)).toHaveLength(5);
  });
});

describe("summarizeWeekdays", () => {
  it("adds up each weekday", () => {
    const stats = summarizeWeekdays([
      day("2026-11-30", { expected: 2, done: 1, missed: 1 }),
      day("2026-12-07", { expected: 2, done: 2 }),
      day("2026-12-01", { expected: 1, done: 0, missed: 1 }),
    ]);
    expect(stats[1]).toEqual({ weekday: 1, done: 3, settled: 4, rate: 0.75 });
    expect(stats[2]).toEqual({ weekday: 2, done: 0, settled: 1, rate: 0 });
    expect(stats[0]?.rate).toBeNull();
  });
});

describe("getHeatLevel", () => {
  it("is null with nothing due, 0 with nothing done and 4 only when everything was", () => {
    expect(getHeatLevel(day("2026-12-01", {}))).toBeNull();
    expect(getHeatLevel(day("2026-12-01", { expected: 3 }))).toBe(0);
    expect(getHeatLevel(day("2026-12-01", { expected: 3, done: 1 }))).toBe(1);
    expect(getHeatLevel(day("2026-12-01", { expected: 2, done: 1 }))).toBe(2);
    expect(getHeatLevel(day("2026-12-01", { expected: 4, done: 3 }))).toBe(3);
    expect(getHeatLevel(day("2026-12-01", { expected: 4, done: 4 }))).toBe(4);
  });
});
