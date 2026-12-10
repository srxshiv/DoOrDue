import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatCompactDuration,
  formatDurationInput,
  formatShortClock,
  parseDuration,
} from "./duration";

describe("parseDuration", () => {
  it.each([
    ["4h", 240],
    ["4 h", 240],
    ["4 hours", 240],
    ["1 hour", 60],
    ["2 hrs", 120],
    ["2.5h", 150],
    [".5h", 30],
    ["90m", 90],
    ["90 min", 90],
    ["45 minutes", 45],
    ["3h 30m", 210],
    ["3h30m", 210],
    ["3h30", 210],
    ["3h 30", 210],
    ["1 hr 15 mins", 75],
    ["1:30", 90],
    ["0:05", 5],
    ["12:00", 720],
    ["  2H  ", 120],
    ["0", 0],
    ["0m", 0],
  ])("reads %j as %i minutes", (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes);
  });

  it("reads a bare number in the unit it is given", () => {
    expect(parseDuration("4")).toBe(4);
    expect(parseDuration("4", "hours")).toBe(240);
    expect(parseDuration("1.25", "hours")).toBe(75);
    expect(parseDuration("90", "minutes")).toBe(90);
  });

  it("rounds to whole minutes", () => {
    expect(parseDuration("1.5m")).toBe(2);
    expect(parseDuration("0.01h")).toBe(1);
  });

  it.each([
    "",
    "   ",
    "abc",
    "-30",
    "4x",
    "30m 1h",
    "1h 2h",
    "30 30",
    "1:75",
    "1:5",
    "h",
    "4h-",
    "1,5h",
  ])("refuses %j", (text) => {
    expect(parseDuration(text)).toBeNull();
  });
});

describe("formatDurationInput", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [60, "1h"],
    [240, "4h"],
    [90, "1h 30m"],
    [605, "10h 5m"],
  ])("writes %i minutes as %j, which reads back the same", (minutes, text) => {
    expect(formatDurationInput(minutes)).toBe(text);
    expect(parseDuration(text)).toBe(minutes);
  });
});

describe("formatCompactDuration", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [60, "1h"],
    [150, "2h30"],
    [125, "2h05"],
    [300, "5h"],
    [6005, "100h"],
  ])("writes %i minutes as %j", (minutes, text) => {
    expect(formatCompactDuration(minutes)).toBe(text);
  });
});

describe("clocks", () => {
  it("shows hours, minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00:00");
    expect(formatClock(2527)).toBe("0:42:07");
    expect(formatClock(43439)).toBe("12:03:59");
    expect(formatClock(-5)).toBe("0:00:00");
  });

  it("shows the largest units where there is little room", () => {
    expect(formatShortClock(45)).toBe("45s");
    expect(formatShortClock(2527)).toBe("42m");
    expect(formatShortClock(3900)).toBe("1h 05m");
  });
});
