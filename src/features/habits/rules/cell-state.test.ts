import { describe, expect, it } from "vitest";
import { deriveCellStates } from "./cell-state";
import type { LocalDateTime } from "./clock";
import { at, checkIns, d, habit, rule } from "./test-helpers";
import type { CheckInMap, HabitDefinition } from "./types";

const WEEK = { from: d("2026-11-30"), to: d("2026-12-06") };
const saturdayNoon = at("2026-12-05");

function statuses(
  definition: HabitDefinition,
  records: CheckInMap,
  now: LocalDateTime = saturdayNoon,
) {
  return deriveCellStates(definition, records, WEEK, now, 1).map((cell) => cell.status);
}

describe("deriveCellStates", () => {
  it("walks a daily habit through every state", () => {
    const daily = habit({ startDate: d("2026-12-01") });
    const records = checkIns({
      "2026-12-01": 1,
      "2026-12-03": { value: 1, completedAt: at("2026-12-04", "08:00") },
    });
    expect(statuses(daily, records)).toEqual([
      "inactive",
      "done",
      "missed",
      "late",
      "missed",
      "due",
      "future",
    ]);
  });

  it("flags today and carries the value, target and write permission", () => {
    const cells = deriveCellStates(
      habit({ rules: [rule({ type: "DAILY" }, { target: 8 })] }),
      checkIns({ "2026-12-05": 5 }),
      WEEK,
      saturdayNoon,
      1,
    );
    expect(cells.filter((cell) => cell.isToday).map((cell) => cell.date)).toEqual(["2026-12-05"]);
    expect(cells[5]).toMatchObject({
      status: "partial",
      value: 5,
      target: 8,
      write: { allowed: true, willBeLate: false },
    });
    expect(cells[6]).toMatchObject({
      status: "future",
      write: { allowed: false, reason: "future" },
    });
  });

  it("is partial below the target and done at or above it", () => {
    const eight = habit({ rules: [rule({ type: "DAILY" }, { target: 8 })] });
    const records = checkIns({ "2026-12-01": 7, "2026-12-02": 8, "2026-12-03": 12 });
    expect(statuses(eight, records).slice(1, 4)).toEqual(["partial", "done", "done"]);
  });

  it("marks a completion outside the window late, on the day itself", () => {
    const morning = habit({
      rules: [rule({ type: "DAILY" }, { window: { startMin: 360, endMin: 540 } })],
    });
    const records = checkIns({
      "2026-12-01": { value: 1, completedAt: at("2026-12-01", "08:00") },
      "2026-12-02": { value: 1, completedAt: at("2026-12-02", "10:00") },
    });
    expect(statuses(morning, records).slice(1, 3)).toEqual(["done", "late"]);
  });

  it("keeps today due after the window when late check-ins are allowed, and missed when they are not", () => {
    const window = { startMin: null, endMin: 540 };
    const lenient = habit({ rules: [rule({ type: "DAILY" }, { window })], allowLate: true });
    const strict = habit({ rules: [rule({ type: "DAILY" }, { window })], allowLate: false });
    expect(statuses(lenient, checkIns({}))[5]).toBe("due");
    expect(statuses(strict, checkIns({}))[5]).toBe("missed");
    expect(statuses(strict, checkIns({}), at("2026-12-05", "08:00"))[5]).toBe("due");
  });

  it("leaves unscheduled days blank but still shows a bonus check-in on one", () => {
    const weekdays = habit({ rules: [rule({ type: "WEEKDAYS", weekdays: [1, 3] })] });
    expect(statuses(weekdays, checkIns({ "2026-12-01": 1 }))).toEqual([
      "missed",
      "done",
      "missed",
      "not_scheduled",
      "not_scheduled",
      "not_scheduled",
      "not_scheduled",
    ]);
  });

  it("shows paused and ended days as inactive, even with a value", () => {
    const paused = habit({
      endDate: d("2026-12-04"),
      pauses: [{ startDate: d("2026-12-01"), endDate: d("2026-12-02") }],
    });
    expect(statuses(paused, checkIns({ "2026-12-01": 1 }))).toEqual([
      "missed",
      "inactive",
      "inactive",
      "missed",
      "missed",
      "inactive",
      "inactive",
    ]);
  });

  describe("N times a week", () => {
    const threeAWeek = habit({ rules: [rule({ type: "TIMES_PER_WEEK", timesPerWeek: 3 })] });

    it("shows only today as due while the week is still winnable", () => {
      expect(statuses(threeAWeek, checkIns({ "2026-11-30": 1, "2026-12-02": 1 }))).toEqual([
        "done",
        "not_scheduled",
        "done",
        "not_scheduled",
        "not_scheduled",
        "due",
        "future",
      ]);
    });

    it("blanks the rest of the week once the quota is met", () => {
      const records = checkIns({ "2026-11-30": 1, "2026-12-01": 1, "2026-12-02": 1 });
      expect(statuses(threeAWeek, records)).toEqual([
        "done",
        "done",
        "done",
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
      ]);
    });

    it("paints only the shortfall red once the week cannot be won", () => {
      expect(statuses(threeAWeek, checkIns({}))).toEqual([
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
        "missed",
        "due",
        "future",
      ]);
    });

    it("paints one red cell for a finished two-of-three week", () => {
      const records = checkIns({ "2026-11-30": 1, "2026-12-01": 1 });
      expect(statuses(threeAWeek, records, at("2026-12-08"))).toEqual([
        "done",
        "done",
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
        "not_scheduled",
        "missed",
      ]);
    });
  });

  it("applies each day's own rule after an edit", () => {
    const changed = habit({
      rules: [
        rule({ type: "DAILY" }, { target: 5 }),
        rule({ type: "DAILY" }, { target: 10, effectiveFrom: d("2026-12-03") }),
      ],
    });
    const records = checkIns({ "2026-12-02": 5, "2026-12-03": 5 });
    const cells = deriveCellStates(changed, records, WEEK, saturdayNoon, 1);
    expect(cells[2]).toMatchObject({ status: "done", target: 5 });
    expect(cells[3]).toMatchObject({ status: "partial", target: 10 });
  });
});
