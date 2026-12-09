import { describe, expect, it } from "vitest";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { compareRates, pickBestWeekday, rankByConsistency } from "./insights";
import { summarizePerformance } from "./performance";

const saturdayNoon = at("2026-12-05");

describe("summarizePerformance", () => {
  it("rates the range but counts streaks over the habit's whole life", () => {
    const reading = {
      definition: habit({ startDate: d("2026-11-20") }),
      checkIns: checkIns({
        "2026-11-27": 1,
        "2026-11-28": 1,
        "2026-11-29": 1,
        "2026-11-30": 1,
        "2026-12-01": 1,
        "2026-12-03": 1,
      }),
    };
    const december = { from: d("2026-12-01"), to: d("2026-12-31") };
    const performance = summarizePerformance(reading, december, saturdayNoon, 1);
    expect(performance).toMatchObject({
      completionRate: 0.5,
      complete: 2,
      settled: 4,
      streaks: { current: 0, best: 5, unit: "day" },
      completions: 2,
      daysCheckedIn: 2,
      total: 2,
    });
  });

  it("adds up amounts and only counts days that reached the target", () => {
    const water = {
      definition: habit({
        measurement: "COUNT",
        startDate: d("2026-12-01"),
        rules: [rule({ type: "DAILY" }, { target: 8 })],
      }),
      checkIns: checkIns({ "2026-12-01": 8, "2026-12-02": 5, "2026-12-03": 9 }),
    };
    const range = { from: d("2026-12-01"), to: d("2026-12-05") };
    expect(summarizePerformance(water, range, saturdayNoon, 1)).toMatchObject({
      completions: 2,
      daysCheckedIn: 3,
      total: 22,
    });
  });

  it("flags a run of misses", () => {
    const lapsed = {
      definition: habit({ startDate: d("2026-11-28") }),
      checkIns: checkIns({ "2026-11-28": 1, "2026-11-29": 1 }),
    };
    const range = { from: d("2026-11-28"), to: d("2026-12-05") };
    expect(summarizePerformance(lapsed, range, saturdayNoon, 1).attention).toEqual({
      kind: "missed_run",
      missed: 5,
      unit: "day",
    });
  });

  it("flags a clear drop over the last four weeks, even when yesterday was done", () => {
    const done: Record<string, number> = {};
    for (let day = 8; day <= 21; day += 1) done[`2026-11-${String(day).padStart(2, "0")}`] = 1;
    done["2026-11-25"] = 1;
    done["2026-12-04"] = 1;
    const fading = { definition: habit({ startDate: d("2026-11-08") }), checkIns: checkIns(done) };
    const range = { from: d("2026-11-08"), to: d("2026-12-05") };
    const { attention } = summarizePerformance(fading, range, saturdayNoon, 1);
    expect(attention?.kind).toBe("dropping");
  });

  it("flags nothing for a steady habit or an archived one", () => {
    const steady = {
      definition: habit({ startDate: d("2026-12-01") }),
      checkIns: checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1, "2026-12-04": 1 }),
    };
    const range = { from: d("2026-12-01"), to: d("2026-12-05") };
    expect(summarizePerformance(steady, range, saturdayNoon, 1).attention).toBeNull();

    const archived = {
      definition: habit({ startDate: d("2026-11-20"), archived: true }),
      checkIns: checkIns({}),
    };
    expect(summarizePerformance(archived, range, saturdayNoon, 1).attention).toBeNull();
  });
});

describe("rankByConsistency", () => {
  it("names the steadiest and shakiest habit, ignoring ones with too little history", () => {
    const strong = { name: "strong", completionRate: 0.9, settled: 10 };
    const weak = { name: "weak", completionRate: 0.4, settled: 10 };
    const fresh = { name: "fresh", completionRate: 0, settled: 1 };
    expect(rankByConsistency([weak, fresh, strong])).toEqual({ most: strong, least: weak });
  });

  it("names no shakiest habit when there is only one, or they are level", () => {
    const one = { completionRate: 0.8, settled: 5 };
    const other = { completionRate: 0.8, settled: 5 };
    expect(rankByConsistency([one])).toEqual({ most: one, least: null });
    expect(rankByConsistency([one, other]).least).toBeNull();
    expect(rankByConsistency([])).toEqual({ most: null, least: null });
  });
});

describe("pickBestWeekday", () => {
  it("picks the weekday with the highest share done", () => {
    const stats = [
      { weekday: 1 as const, done: 4, settled: 4, rate: 1 },
      { weekday: 2 as const, done: 1, settled: 4, rate: 0.25 },
      { weekday: 3 as const, done: 1, settled: 1, rate: 1 },
    ];
    expect(pickBestWeekday(stats)?.weekday).toBe(1);
  });

  it("picks none when the days do not differ", () => {
    const level = [
      { weekday: 1 as const, done: 2, settled: 4, rate: 0.5 },
      { weekday: 2 as const, done: 2, settled: 4, rate: 0.5 },
    ];
    expect(pickBestWeekday(level)).toBeNull();
  });
});

describe("compareRates", () => {
  it("gives the change in percentage points", () => {
    expect(compareRates(0.75, 0.5)).toBe(25);
    expect(compareRates(0.4, 0.5)).toBe(-10);
    expect(compareRates(null, 0.5)).toBeNull();
  });
});
