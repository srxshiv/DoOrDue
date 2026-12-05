import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  diffDays,
  eachDay,
  endOfMonth,
  endOfWeek,
  fromEpochDay,
  getWeekday,
  isLocalDate,
  parseLocalDate,
  startOfMonth,
  startOfWeek,
  toEpochDay,
} from "./local-date";
import { d } from "./test-helpers";

describe("isLocalDate", () => {
  it.each(["2026-12-05", "2024-02-29", "2000-02-29", "1999-12-31"])("accepts %s", (value) => {
    expect(isLocalDate(value)).toBe(true);
  });

  it.each([
    "2026-02-29",
    "1900-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-04-31",
    "2026-1-01",
    "20261201",
    "",
    20261201,
    null,
  ])("rejects %s", (value) => {
    expect(isLocalDate(value)).toBe(false);
  });

  it("parseLocalDate throws on a bad value", () => {
    expect(() => parseLocalDate("2026-02-30")).toThrow(RangeError);
  });
});

describe("epoch days", () => {
  it("anchors on 1970-01-01", () => {
    expect(toEpochDay(d("1970-01-01"))).toBe(0);
    expect(toEpochDay(d("1969-12-31"))).toBe(-1);
    expect(toEpochDay(d("2000-03-01"))).toBe(11017);
  });

  it("agrees with the platform calendar for every day from 1900 to 2100", () => {
    const first = toEpochDay(d("1900-01-01"));
    const last = toEpochDay(d("2100-12-31"));
    for (let day = first; day <= last; day += 1) {
      const expected = new Date(day * 86_400_000).toISOString().slice(0, 10);
      const actual = fromEpochDay(day);
      if (actual !== expected || toEpochDay(actual) !== day) {
        throw new Error(`Day ${day}: expected ${expected}, got ${actual}`);
      }
    }
  });
});

describe("day arithmetic", () => {
  it("crosses months, years and leap days", () => {
    expect(addDays(d("2026-12-31"), 1)).toBe("2027-01-01");
    expect(addDays(d("2024-02-28"), 1)).toBe("2024-02-29");
    expect(addDays(d("2026-03-01"), -1)).toBe("2026-02-28");
  });

  it("counts whole days across a daylight-saving change", () => {
    expect(diffDays(d("2026-03-07"), d("2026-03-09"))).toBe(2);
    expect(diffDays(d("2026-12-05"), d("2026-12-01"))).toBe(-4);
  });

  it("lists a range inclusively and returns nothing for a reversed one", () => {
    expect(eachDay({ from: d("2026-11-30"), to: d("2026-12-02") })).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
    ]);
    expect(eachDay({ from: d("2026-12-02"), to: d("2026-12-01") })).toEqual([]);
  });
});

describe("weeks", () => {
  it("knows the weekday", () => {
    expect(getWeekday(d("1970-01-01"))).toBe(4);
    expect(getWeekday(d("1969-12-31"))).toBe(3);
    expect(getWeekday(d("2026-12-05"))).toBe(6);
    expect(getWeekday(d("2026-12-06"))).toBe(0);
  });

  it.each([
    ["2026-12-05", 1, "2026-11-30", "2026-12-06"],
    ["2026-12-05", 0, "2026-11-29", "2026-12-05"],
    ["2026-11-30", 1, "2026-11-30", "2026-12-06"],
    ["2026-12-06", 1, "2026-11-30", "2026-12-06"],
    ["2026-12-06", 0, "2026-12-06", "2026-12-12"],
  ] as const)("week of %s starting on %i runs %s to %s", (date, weekStartsOn, start, end) => {
    expect(startOfWeek(d(date), weekStartsOn)).toBe(start);
    expect(endOfWeek(d(date), weekStartsOn)).toBe(end);
  });
});

describe("months", () => {
  it("finds the first and last day", () => {
    expect(startOfMonth(d("2026-12-05"))).toBe("2026-12-01");
    expect(endOfMonth(d("2026-02-10"))).toBe("2026-02-28");
    expect(endOfMonth(d("2024-02-10"))).toBe("2024-02-29");
  });

  it.each([
    ["2026-01-31", 1, "2026-02-28"],
    ["2024-01-31", 1, "2024-02-29"],
    ["2026-12-15", 1, "2027-01-15"],
    ["2026-01-15", -1, "2025-12-15"],
    ["2026-03-31", -1, "2026-02-28"],
    ["2026-05-20", 12, "2027-05-20"],
  ] as const)("%s plus %i months is %s", (date, months, expected) => {
    expect(addMonths(d(date), months)).toBe(expected);
  });
});
