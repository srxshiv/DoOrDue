import { describe, expect, it } from "vitest";
import { ALL_DAY, at, d, habit } from "./test-helpers";
import { canStillCompleteToday, getWindowPhase, isLateCompletion } from "./window";

describe("getWindowPhase", () => {
  it.each([
    [{ startMin: 360, endMin: 540 }, 359, "before"],
    [{ startMin: 360, endMin: 540 }, 360, "open"],
    [{ startMin: 360, endMin: 540 }, 539, "open"],
    [{ startMin: 360, endMin: 540 }, 540, "after"],
    [{ startMin: null, endMin: 540 }, 0, "open"],
    [{ startMin: null, endMin: 540 }, 540, "after"],
    [{ startMin: 1080, endMin: null }, 1079, "before"],
    [{ startMin: 1080, endMin: null }, 1439, "open"],
    [ALL_DAY, 0, "all_day"],
    [ALL_DAY, 1439, "all_day"],
  ] as const)("%o at minute %i is %s", (window, minutes, phase) => {
    expect(getWindowPhase(window, minutes)).toBe(phase);
  });
});

describe("isLateCompletion", () => {
  const morning = { startMin: 360, endMin: 540 };
  const day = d("2026-12-05");

  it("is on time inside the window on the day", () => {
    expect(isLateCompletion(morning, day, at("2026-12-05", "08:00"))).toBe(false);
  });

  it("is late after the window, before it opens, or on a later day", () => {
    expect(isLateCompletion(morning, day, at("2026-12-05", "09:00"))).toBe(true);
    expect(isLateCompletion(morning, day, at("2026-12-05", "05:59"))).toBe(true);
    expect(isLateCompletion(morning, day, at("2026-12-06", "08:00"))).toBe(true);
    expect(isLateCompletion(ALL_DAY, day, at("2026-12-06", "00:01"))).toBe(true);
  });

  it("is never late without a window on the day, or without a completion time", () => {
    expect(isLateCompletion(ALL_DAY, day, at("2026-12-05", "23:59"))).toBe(false);
    expect(isLateCompletion(morning, day, null)).toBe(false);
  });
});

describe("canStillCompleteToday", () => {
  const morning = { startMin: null, endMin: 540 };

  it("is true until the window closes", () => {
    expect(
      canStillCompleteToday(habit({ allowLate: false }), morning, at("2026-12-05", "08:59")),
    ).toBe(true);
    expect(
      canStillCompleteToday(habit({ allowLate: false }), morning, at("2026-12-05", "09:00")),
    ).toBe(false);
  });

  it("stays true after the window when late check-ins are allowed", () => {
    expect(
      canStillCompleteToday(habit({ allowLate: true }), morning, at("2026-12-05", "22:00")),
    ).toBe(true);
  });

  it("is true before a window that has not opened yet", () => {
    expect(
      canStillCompleteToday(
        habit({ allowLate: false }),
        { startMin: 1080, endMin: null },
        at("2026-12-05", "07:00"),
      ),
    ).toBe(true);
  });
});
