import { describe, expect, it } from "vitest";
import { d } from "@/features/habits/rules/test-helpers";
import {
  buildGridHref,
  expandToWeeks,
  formatLongDate,
  formatRangeTitle,
  getDayHeading,
  parseGridView,
  resolveGridRange,
  shiftAnchor,
} from "@/features/grid/grid-range";

describe("parseGridView", () => {
  it("falls back to week for anything unknown", () => {
    expect(parseGridView("month")).toBe("month");
    expect(parseGridView("week")).toBe("week");
    expect(parseGridView(undefined)).toBe("week");
    expect(parseGridView(["month"])).toBe("week");
    expect(parseGridView("year")).toBe("week");
  });
});

describe("resolveGridRange", () => {
  it("is the week containing the anchor, from the user's week start", () => {
    expect(resolveGridRange("week", d("2026-12-05"), 1)).toEqual({
      from: "2026-11-30",
      to: "2026-12-06",
    });
    expect(resolveGridRange("week", d("2026-12-05"), 0)).toEqual({
      from: "2026-11-29",
      to: "2026-12-05",
    });
  });

  it("is the whole month containing the anchor", () => {
    expect(resolveGridRange("month", d("2026-12-05"), 1)).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(resolveGridRange("month", d("2024-02-10"), 1)).toEqual({
      from: "2024-02-01",
      to: "2024-02-29",
    });
  });
});

describe("shiftAnchor", () => {
  it("moves by a week or a month", () => {
    expect(shiftAnchor("week", d("2026-12-05"), 1)).toBe("2026-12-12");
    expect(shiftAnchor("week", d("2026-12-05"), -1)).toBe("2026-11-28");
    expect(shiftAnchor("month", d("2026-12-31"), 1)).toBe("2027-01-01");
    expect(shiftAnchor("month", d("2026-03-31"), -1)).toBe("2026-02-01");
  });
});

describe("expandToWeeks", () => {
  it("widens a month to whole weeks", () => {
    expect(expandToWeeks({ from: d("2026-12-01"), to: d("2026-12-31") }, 1)).toEqual({
      from: "2026-11-30",
      to: "2027-01-03",
    });
    expect(expandToWeeks({ from: d("2026-11-30"), to: d("2026-12-06") }, 1)).toEqual({
      from: "2026-11-30",
      to: "2026-12-06",
    });
  });
});

describe("buildGridHref", () => {
  it("leaves out defaults", () => {
    expect(buildGridHref("week", null)).toBe("/app/grid");
    expect(buildGridHref("month", null)).toBe("/app/grid?view=month");
    expect(buildGridHref("week", d("2026-12-05"))).toBe("/app/grid?date=2026-12-05");
    expect(buildGridHref("month", d("2026-12-05"))).toBe("/app/grid?view=month&date=2026-12-05");
  });
});

describe("formatting", () => {
  it("titles a month and a week", () => {
    expect(formatRangeTitle("month", { from: d("2026-12-01"), to: d("2026-12-31") })).toBe(
      "December 2026",
    );
    expect(formatRangeTitle("week", { from: d("2026-12-07"), to: d("2026-12-13") })).toBe(
      "7 – 13 Dec 2026",
    );
    expect(formatRangeTitle("week", { from: d("2026-11-30"), to: d("2026-12-06") })).toBe(
      "30 Nov – 6 Dec 2026",
    );
    expect(formatRangeTitle("week", { from: d("2026-12-28"), to: d("2027-01-03") })).toBe(
      "28 Dec 2026 – 3 Jan 2027",
    );
  });

  it("names a day in full and in a column heading", () => {
    expect(formatLongDate(d("2026-12-05"))).toBe("Saturday 5 December 2026");
    expect(getDayHeading(d("2026-12-05"))).toEqual({ weekday: "Sa", day: 5 });
  });
});
