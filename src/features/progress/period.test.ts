import { describe, expect, it } from "vitest";
import { d } from "@/features/habits/rules/test-helpers";
import {
  buildProgressHref,
  formatPeriodTitle,
  getPreviousRange,
  parseProgressQuery,
  pickGranularity,
  resolvePeriodRange,
  shiftPeriod,
  type ProgressQuery,
} from "./period";

const today = d("2026-12-10");
const earliest = d("2026-05-14");
const base: ProgressQuery = {
  tab: "overview",
  period: "month",
  anchor: null,
  from: null,
  to: null,
  by: null,
  day: null,
};

describe("parseProgressQuery", () => {
  it("defaults to this month's overview and ignores nonsense", () => {
    expect(parseProgressQuery({})).toEqual(base);
    expect(
      parseProgressQuery({ tab: "nope", period: "decade", date: "tomorrow", by: "hour" }),
    ).toEqual(base);
  });

  it("round-trips through a URL", () => {
    const query: ProgressQuery = {
      tab: "activity",
      period: "week",
      anchor: d("2026-11-02"),
      from: null,
      to: null,
      by: "day",
      day: d("2026-11-03"),
    };
    const href = buildProgressHref(query);
    expect(href).toBe(
      "/app/progress?tab=activity&period=week&date=2026-11-02&by=day&day=2026-11-03",
    );
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(parseProgressQuery(params)).toEqual(query);
  });

  it("keeps the URL bare at the defaults, and drops dates a period does not use", () => {
    expect(buildProgressHref(base)).toBe("/app/progress");
    expect(buildProgressHref({ ...base, period: "all", anchor: today })).toBe(
      "/app/progress?period=all",
    );
    expect(
      buildProgressHref({ ...base, period: "custom", from: d("2026-11-01"), to: d("2026-11-30") }),
    ).toBe("/app/progress?period=custom&from=2026-11-01&to=2026-11-30");
  });
});

describe("resolvePeriodRange", () => {
  const range = (query: Partial<ProgressQuery>, weekStartsOn: 0 | 1 = 1) =>
    resolvePeriodRange({ ...base, ...query }, today, weekStartsOn, earliest);

  it("covers the week, month or year around the anchor, or around today", () => {
    expect(range({ period: "week" })).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(range({ period: "week" }, 0)).toEqual({ from: "2026-12-06", to: "2026-12-12" });
    expect(range({ period: "month", anchor: d("2026-02-10") })).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(range({ period: "year" })).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });

  it("runs all time from the first habit to today", () => {
    expect(range({ period: "all" })).toEqual({ from: "2026-05-14", to: "2026-12-10" });
  });

  it("uses custom dates, and the last 30 days when they are missing or backwards", () => {
    expect(range({ period: "custom", from: d("2026-10-01"), to: d("2026-10-15") })).toEqual({
      from: "2026-10-01",
      to: "2026-10-15",
    });
    const fallback = { from: "2026-11-11", to: "2026-12-10" };
    expect(range({ period: "custom" })).toEqual(fallback);
    expect(range({ period: "custom", from: d("2026-10-15"), to: d("2026-10-01") })).toEqual(
      fallback,
    );
  });
});

describe("shiftPeriod and getPreviousRange", () => {
  it("steps a week, a month or a year at a time", () => {
    expect(shiftPeriod("week", today, -1)).toBe("2026-12-03");
    expect(shiftPeriod("month", d("2026-01-31"), 1)).toBe("2026-02-01");
    expect(shiftPeriod("year", today, -1)).toBe("2025-12-01");
    expect(shiftPeriod("all", today, 1)).toBeNull();
  });

  it("finds the stretch to compare against", () => {
    expect(getPreviousRange("month", { from: d("2026-03-01"), to: d("2026-03-31") })).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(getPreviousRange("week", { from: d("2026-12-07"), to: d("2026-12-13") })).toEqual({
      from: "2026-11-30",
      to: "2026-12-06",
    });
    expect(getPreviousRange("custom", { from: d("2026-10-01"), to: d("2026-10-10") })).toEqual({
      from: "2026-09-21",
      to: "2026-09-30",
    });
    expect(getPreviousRange("year", { from: d("2026-01-01"), to: d("2026-12-31") })).toEqual({
      from: "2025-01-01",
      to: "2025-12-31",
    });
    expect(getPreviousRange("all", { from: earliest, to: today })).toBeNull();
  });
});

describe("formatPeriodTitle and pickGranularity", () => {
  it("names each kind of period", () => {
    expect(formatPeriodTitle("week", { from: d("2026-12-07"), to: d("2026-12-13") })).toBe(
      "7 – 13 Dec 2026",
    );
    expect(formatPeriodTitle("week", { from: d("2026-11-30"), to: d("2026-12-06") })).toBe(
      "30 Nov – 6 Dec 2026",
    );
    expect(formatPeriodTitle("month", { from: d("2026-12-01"), to: d("2026-12-31") })).toBe(
      "December 2026",
    );
    expect(formatPeriodTitle("year", { from: d("2026-01-01"), to: d("2026-12-31") })).toBe("2026");
    expect(formatPeriodTitle("all", { from: earliest, to: today })).toBe("All time");
  });

  it("groups short periods by day, longer ones by week, then by month", () => {
    expect(pickGranularity({ from: d("2026-12-01"), to: d("2026-12-31") })).toBe("day");
    expect(pickGranularity({ from: d("2026-07-01"), to: d("2026-12-10") })).toBe("week");
    expect(pickGranularity({ from: d("2026-01-01"), to: d("2026-12-31") })).toBe("month");
  });
});
