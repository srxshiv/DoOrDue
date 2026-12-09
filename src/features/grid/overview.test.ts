import { describe, expect, it } from "vitest";
import type { CellState } from "@/features/habits/rules/cell-state";
import { deriveCellStates } from "@/features/habits/rules/cell-state";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { createSegmentFinder } from "@/features/habits/rules/weeks";
import { buildOverview } from "./overview";
import { tallyColumn, tallyRow } from "./tally";

const saturdayNoon = at("2026-12-05");
const thisWeek = { from: d("2026-11-30"), to: d("2026-12-06") };

describe("buildOverview", () => {
  const reading = {
    definition: habit({ id: "read", startDate: d("2026-11-25") }),
    checkIns: checkIns({
      "2026-11-28": 1,
      "2026-11-29": 1,
      "2026-11-30": 1,
      "2026-12-01": 1,
      "2026-12-03": 1,
      "2026-12-04": 1,
      "2026-12-05": 1,
    }),
  };
  const running = {
    definition: habit({ id: "run", startDate: d("2026-12-03") }),
    checkIns: checkIns({ "2026-12-03": 1, "2026-12-04": 1 }),
  };

  it("describes today, the streak, this week and this month", () => {
    const overview = buildOverview([reading, running], saturdayNoon, 1, d("2026-11-01"));
    expect(overview.today).toEqual({ done: 1, expected: 2 });
    // 3 and 4 December were perfect; today still has one open, which does not break the run.
    expect(overview.streak).toEqual({ current: 2, best: 4 });
    expect(overview.week).toMatchObject({ done: 7, settled: 8, rate: 7 / 8 });
    expect(overview.month).toMatchObject({ done: 6, settled: 7 });
  });

  it("lists every day of the week, marking today and the days to come", () => {
    const { week } = buildOverview([reading, running], saturdayNoon, 1, d("2026-11-01"));
    expect(week.days.map((day) => day.share)).toEqual([1, 1, 0, 1, 1, 0.5, null]);
    expect(week.days[5]).toMatchObject({ isToday: true, isFuture: false });
    expect(week.days[6]).toMatchObject({ isToday: false, isFuture: true });
  });

  it("is all zeros without habits", () => {
    const overview = buildOverview([], saturdayNoon, 1, d("2026-11-01"));
    expect(overview.today).toEqual({ done: 0, expected: 0 });
    expect(overview.week.rate).toBeNull();
    expect(overview.week.days).toEqual([]);
  });
});

describe("tallyRow", () => {
  function cellsFor(definition: ReturnType<typeof habit>, done: Record<string, number>) {
    const records = checkIns(done);
    const cells: CellState[] = deriveCellStates(definition, records, thisWeek, saturdayNoon, 1);
    return tallyRow(cells, createSegmentFinder(definition, records, saturdayNoon, 1));
  }

  it("counts the whole week for a daily habit, days to come included", () => {
    const daily = habit({ startDate: d("2026-11-01") });
    expect(cellsFor(daily, { "2026-11-30": 1, "2026-12-02": 1 })).toEqual({
      done: 2,
      expected: 7,
    });
  });

  it("leaves out days the habit was not active or not scheduled", () => {
    const weekdays = habit({
      startDate: d("2026-12-02"),
      rules: [rule({ type: "WEEKDAYS", weekdays: [1, 3, 5] })],
    });
    expect(cellsFor(weekdays, { "2026-12-02": 1, "2026-12-03": 1 })).toEqual({
      done: 1,
      expected: 2,
    });
  });

  it("owes an N-times-a-week habit its weekly count, capped once reached", () => {
    const gym = habit({
      startDate: d("2026-11-01"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })],
    });
    expect(cellsFor(gym, { "2026-11-30": 1 })).toEqual({ done: 1, expected: 3 });
    expect(
      cellsFor(gym, { "2026-11-30": 1, "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1 }),
    ).toEqual({ done: 3, expected: 3 });
  });
});

describe("tallyColumn", () => {
  it("counts what was due by now and what is done", () => {
    expect(tallyColumn(["done", "late", "partial", "missed", "due", "not_scheduled"])).toEqual({
      done: 2,
      expected: 5,
    });
    expect(tallyColumn(["future", "inactive"])).toEqual({ done: 0, expected: 0 });
  });
});
