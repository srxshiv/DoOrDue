import { describe, expect, it } from "vitest";
import { addDays } from "./local-date";
import { at, checkIns, d, habit, rule } from "./test-helpers";
import { createSegmentFinder, getFlexSegments } from "./weeks";

const MONDAY = d("2026-11-30");
const threeAWeek = habit({ rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })] });
const saturdayNoon = at("2026-12-05");

function only<T>(items: readonly T[]): T {
  expect(items).toHaveLength(1);
  return items[0] as T;
}

describe("getFlexSegments", () => {
  it("covers the whole week with the full quota", () => {
    const segment = only(getFlexSegments(threeAWeek, MONDAY, checkIns({}), at("2026-11-30")));
    expect(segment.days).toHaveLength(7);
    expect(segment.quota).toBe(3);
    expect(segment.outcome).toBe("open");
    expect(segment.daysLeft).toBe(7);
  });

  it("is open while the remaining days can still cover what is owed", () => {
    const segment = only(
      getFlexSegments(
        threeAWeek,
        MONDAY,
        checkIns({ "2026-11-30": 1, "2026-12-01": 1 }),
        saturdayNoon,
      ),
    );
    expect(segment).toMatchObject({ doneCount: 2, daysLeft: 2, outcome: "open" });
    expect(segment.missedDays.size).toBe(0);
  });

  it("is complete once the quota is met, however early", () => {
    const done = checkIns({ "2026-11-30": 1, "2026-12-01": 1, "2026-12-02": 1 });
    expect(only(getFlexSegments(threeAWeek, MONDAY, done, at("2026-12-02"))).outcome).toBe(
      "complete",
    );
  });

  it("fails mid-week as soon as the quota is out of reach, and blames the latest empty day", () => {
    const segment = only(getFlexSegments(threeAWeek, MONDAY, checkIns({}), saturdayNoon));
    expect(segment).toMatchObject({ doneCount: 0, daysLeft: 2, outcome: "failed" });
    expect([...segment.missedDays]).toEqual(["2026-12-04"]);
  });

  it("marks one missed day for a finished two-of-three week", () => {
    const segment = only(
      getFlexSegments(
        threeAWeek,
        MONDAY,
        checkIns({ "2026-11-30": 1, "2026-12-01": 1 }),
        at("2026-12-07"),
      ),
    );
    expect(segment.outcome).toBe("failed");
    expect([...segment.missedDays]).toEqual(["2026-12-06"]);
  });

  it("does not count a partly done day, and does not paint it missed", () => {
    const eight = habit({
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 7 }, { target: 8 })],
    });
    const segment = only(
      getFlexSegments(eight, MONDAY, checkIns({ "2026-12-06": 5 }), at("2026-12-07")),
    );
    expect(segment.doneCount).toBe(0);
    expect(segment.missedDays.has(d("2026-12-06"))).toBe(false);
    expect(segment.missedDays.size).toBe(6);
  });

  it("stops counting today once its window has closed and late check-ins are off", () => {
    const strict = habit({
      allowLate: false,
      rules: [
        rule(
          { type: "TIMES_PER_WEEK", timesPerWeek: 3 },
          { window: { startMin: null, endMin: 540 } },
        ),
      ],
    });
    expect(
      only(getFlexSegments(strict, MONDAY, checkIns({}), at("2026-12-05", "08:00"))).daysLeft,
    ).toBe(2);
    expect(
      only(getFlexSegments(strict, MONDAY, checkIns({}), at("2026-12-05", "10:00"))).daysLeft,
    ).toBe(1);
  });

  it.each([
    [0, 7, 3],
    [1, 6, 3],
    [2, 5, 3],
    [3, 4, 2],
    [4, 3, 2],
    [5, 2, 1],
    [6, 1, 1],
  ])("pro-rates a first week that starts %i days in: %i days, quota %i", (offset, days, quota) => {
    const started = habit({ ...threeAWeek, startDate: addDays(MONDAY, offset) });
    const segment = only(getFlexSegments(started, MONDAY, checkIns({}), at("2026-11-30")));
    expect(segment.days).toHaveLength(days);
    expect(segment.quota).toBe(quota);
  });

  it("never asks for more completions than there are days", () => {
    const daily = habit({
      startDate: d("2026-12-05"),
      rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 7 })],
    });
    expect(only(getFlexSegments(daily, MONDAY, checkIns({}), saturdayNoon)).quota).toBe(2);
  });

  it("shortens the week for a pause and an end date", () => {
    const paused = habit({
      ...threeAWeek,
      pauses: [{ startDate: d("2026-12-01"), endDate: d("2026-12-02") }],
    });
    expect(only(getFlexSegments(paused, MONDAY, checkIns({}), saturdayNoon))).toMatchObject({
      quota: 3,
    });
    expect(only(getFlexSegments(paused, MONDAY, checkIns({}), saturdayNoon)).days).toHaveLength(5);

    const ended = habit({ ...threeAWeek, endDate: d("2026-12-01") });
    expect(only(getFlexSegments(ended, MONDAY, checkIns({}), saturdayNoon))).toMatchObject({
      quota: 1,
      outcome: "failed",
    });
  });

  it("splits the week when the rule changes part-way through", () => {
    const changed = habit({
      rules: [
        rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 }),
        rule({ type: "TIMES_PER_WEEK", timesPerWeek: 5 }, { effectiveFrom: d("2026-12-03") }),
      ],
    });
    const segments = getFlexSegments(changed, MONDAY, checkIns({}), at("2026-11-30"));
    expect(segments.map((segment) => [segment.days.length, segment.quota])).toEqual([
      [3, 2],
      [4, 3],
    ]);
  });

  it("returns nothing for a week no N-times-a-week rule covers", () => {
    expect(getFlexSegments(habit(), MONDAY, checkIns({}), saturdayNoon)).toEqual([]);
    expect(
      getFlexSegments(
        habit({ ...threeAWeek, startDate: d("2027-01-01") }),
        MONDAY,
        checkIns({}),
        saturdayNoon,
      ),
    ).toEqual([]);
  });
});

describe("createSegmentFinder", () => {
  it("groups days by the user's week start", () => {
    const fromMonday = createSegmentFinder(threeAWeek, checkIns({}), saturdayNoon, 1);
    const fromSunday = createSegmentFinder(threeAWeek, checkIns({}), saturdayNoon, 0);
    expect(fromMonday(d("2026-12-05"))?.days[0]).toBe("2026-11-30");
    expect(fromSunday(d("2026-12-05"))?.days[0]).toBe("2026-11-29");
    expect(fromSunday(d("2026-12-06"))?.days[0]).toBe("2026-12-06");
  });

  it("finds nothing for a day no segment covers", () => {
    const finder = createSegmentFinder(
      habit({ ...threeAWeek, startDate: d("2026-12-03") }),
      checkIns({}),
      saturdayNoon,
      1,
    );
    expect(finder(d("2026-12-01"))).toBeUndefined();
  });
});
