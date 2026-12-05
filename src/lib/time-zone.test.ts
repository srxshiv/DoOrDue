import { describe, expect, it } from "vitest";
import { canonicalizeTimeZone, isValidTimeZone, listTimeZones } from "@/lib/time-zone";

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

describe("listTimeZones", () => {
  it("includes UTC and the current zone, sorted and unique", () => {
    const zones = listTimeZones(canonicalizeTimeZone("Asia/Kolkata"));
    expect(zones).toContain("UTC");
    expect(zones).toContain(canonicalizeTimeZone("Asia/Kolkata"));
    expect(new Set(zones).size).toBe(zones.length);
    expect(zones).toEqual([...zones].sort((a, b) => a.localeCompare(b)));
  });
});
