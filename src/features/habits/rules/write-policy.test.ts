import { describe, expect, it } from "vitest";
import { at, d, habit, rule } from "./test-helpers";
import { canWriteCheckIn } from "./write-policy";

const morning = rule({ type: "DAILY" }, { window: { startMin: 360, endMin: 540 } });
const now = at("2026-12-05", "12:00");

describe("canWriteCheckIn", () => {
  it("refuses an archived habit before anything else", () => {
    expect(canWriteCheckIn(habit({ archived: true }), d("2026-12-05"), now)).toEqual({
      allowed: false,
      reason: "archived",
    });
  });

  it("refuses days outside the habit's dates or inside a pause", () => {
    const bounded = habit({
      startDate: d("2026-12-03"),
      pauses: [{ startDate: d("2026-12-04"), endDate: d("2026-12-04") }],
    });
    expect(canWriteCheckIn(bounded, d("2026-12-02"), now)).toEqual({
      allowed: false,
      reason: "inactive",
    });
    expect(canWriteCheckIn(bounded, d("2026-12-04"), now)).toEqual({
      allowed: false,
      reason: "inactive",
    });
  });

  it("refuses the future", () => {
    expect(canWriteCheckIn(habit(), d("2026-12-06"), now)).toEqual({
      allowed: false,
      reason: "future",
    });
  });

  it("allows today on time inside the window or with no window", () => {
    expect(canWriteCheckIn(habit(), d("2026-12-05"), now)).toEqual({
      allowed: true,
      willBeLate: false,
    });
    expect(
      canWriteCheckIn(habit({ rules: [morning] }), d("2026-12-05"), at("2026-12-05", "06:00")),
    ).toEqual({
      allowed: true,
      willBeLate: false,
    });
  });

  it("marks today late outside the window, on either side", () => {
    const late = { allowed: true, willBeLate: true };
    expect(canWriteCheckIn(habit({ rules: [morning] }), d("2026-12-05"), now)).toEqual(late);
    expect(
      canWriteCheckIn(habit({ rules: [morning] }), d("2026-12-05"), at("2026-12-05", "05:00")),
    ).toEqual(late);
  });

  it("refuses today outside the window when late check-ins are off", () => {
    const strict = habit({ rules: [morning], allowLate: false });
    expect(canWriteCheckIn(strict, d("2026-12-05"), now)).toEqual({
      allowed: false,
      reason: "window_closed",
    });
  });

  it("allows a past day as late, when backfilling is on", () => {
    expect(canWriteCheckIn(habit(), d("2026-12-01"), now)).toEqual({
      allowed: true,
      willBeLate: true,
    });
  });

  it("refuses a past day when backfilling is off", () => {
    expect(canWriteCheckIn(habit({ allowBackfill: false }), d("2026-12-04"), now)).toEqual({
      allowed: false,
      reason: "backfill_disabled",
    });
  });

  it("enforces the backfill limit to the day", () => {
    const limited = habit({ backfillMaxDays: 2 });
    expect(canWriteCheckIn(limited, d("2026-12-03"), now)).toEqual({
      allowed: true,
      willBeLate: true,
    });
    expect(canWriteCheckIn(limited, d("2026-12-02"), now)).toEqual({
      allowed: false,
      reason: "backfill_limit",
    });
  });

  it("uses the window of the rule in force that day", () => {
    const changed = habit({
      rules: [rule({ type: "DAILY" }), { ...morning, effectiveFrom: d("2026-12-05") }],
      allowLate: false,
    });
    expect(canWriteCheckIn(changed, d("2026-12-05"), now)).toEqual({
      allowed: false,
      reason: "window_closed",
    });
  });
});
