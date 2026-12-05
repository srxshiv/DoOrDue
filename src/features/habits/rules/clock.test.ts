import { describe, expect, it } from "vitest";
import { toLocalDateTime } from "./clock";

describe("toLocalDateTime", () => {
  it.each([
    ["2026-12-05T18:45:00Z", "Asia/Kolkata", "2026-12-06", 15],
    ["2026-06-01T00:00:00Z", "UTC", "2026-06-01", 0],
    ["2026-06-01T23:59:59Z", "UTC", "2026-06-01", 1439],
    ["2026-01-01T00:00:00Z", "Asia/Kathmandu", "2026-01-01", 345],
    ["2026-01-01T00:00:00Z", "Pacific/Chatham", "2026-01-01", 825],
    ["2026-01-01T11:00:00Z", "Pacific/Kiritimati", "2026-01-02", 60],
    ["2026-01-01T05:00:00Z", "Pacific/Pago_Pago", "2025-12-31", 1080],
  ])("%s in %s is %s at minute %i", (instant, zone, date, minutes) => {
    expect(toLocalDateTime(new Date(instant), zone)).toEqual({ date, minutes });
  });

  it("follows the wall clock across spring forward in New York", () => {
    expect(toLocalDateTime(new Date("2026-03-08T06:59:00Z"), "America/New_York")).toEqual({
      date: "2026-03-08",
      minutes: 119,
    });
    expect(toLocalDateTime(new Date("2026-03-08T07:00:00Z"), "America/New_York")).toEqual({
      date: "2026-03-08",
      minutes: 180,
    });
  });

  it("reads the repeated hour the same both times on fall back in New York", () => {
    expect(toLocalDateTime(new Date("2026-11-01T05:30:00Z"), "America/New_York").minutes).toBe(90);
    expect(toLocalDateTime(new Date("2026-11-01T06:30:00Z"), "America/New_York").minutes).toBe(90);
  });

  it("handles southern-hemisphere daylight saving in Sydney", () => {
    expect(toLocalDateTime(new Date("2026-01-15T13:30:00Z"), "Australia/Sydney")).toEqual({
      date: "2026-01-16",
      minutes: 30,
    });
    expect(toLocalDateTime(new Date("2026-07-15T13:30:00Z"), "Australia/Sydney")).toEqual({
      date: "2026-07-15",
      minutes: 1410,
    });
  });
});
