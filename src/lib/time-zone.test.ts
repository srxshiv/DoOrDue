import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canonicalizeTimeZone,
  isSameTimeZone,
  isValidTimeZone,
  listTimeZones,
} from "@/lib/time-zone";

describe("isValidTimeZone", () => {
  it.each(["UTC", "Asia/Kolkata", "America/New_York", "Pacific/Chatham"])("accepts %s", (zone) => {
    expect(isValidTimeZone(zone)).toBe(true);
  });

  it.each(["", "Mars/Olympus", "x".repeat(65), "Asia/Kolkata; DROP"])("rejects %s", (zone) => {
    expect(isValidTimeZone(zone)).toBe(false);
  });
});

describe("canonicalizeTimeZone", () => {
  it("gives aliases of one zone the same spelling", () => {
    expect(canonicalizeTimeZone("Asia/Calcutta")).toBe(canonicalizeTimeZone("Asia/Kolkata"));
  });
});

describe("isSameTimeZone", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["Asia/Calcutta", "Asia/Kolkata"],
    ["Europe/Kiev", "Europe/Kyiv"],
    ["UTC", "Etc/UTC"],
  ])("treats %s and %s as one zone", (a, b) => {
    expect(isSameTimeZone(a, b)).toBe(true);
  });

  it("treats aliases as one zone where the runtime keeps each spelling, as Safari does", () => {
    const options = new Intl.DateTimeFormat("en-US").resolvedOptions();
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
      .mockReturnValueOnce({ ...options, timeZone: "Asia/Calcutta" })
      .mockReturnValueOnce({ ...options, timeZone: "Asia/Kolkata" });
    expect(isSameTimeZone("Asia/Calcutta", "Asia/Kolkata")).toBe(true);
  });

  it.each([
    ["Asia/Kolkata", "UTC"],
    ["America/New_York", "America/Chicago"],
    // Same winter offset, but only one of them observes daylight saving time.
    ["Europe/London", "Africa/Abidjan"],
    ["Australia/Sydney", "Australia/Brisbane"],
    ["Mars/Olympus", "UTC"],
  ])("tells %s and %s apart", (a, b) => {
    expect(isSameTimeZone(a, b)).toBe(false);
  });
});

describe("listTimeZones", () => {
  it("includes UTC and the current zone, sorted and unique", () => {
    const zones = listTimeZones(canonicalizeTimeZone("Asia/Kolkata"));
    expect(zones).toContain("UTC");
    expect(zones).toContain(canonicalizeTimeZone("Asia/Kolkata"));
    expect(new Set(zones).size).toBe(zones.length);
    expect(zones).toEqual([...zones].sort((a, b) => a.localeCompare(b)));
  });
});
