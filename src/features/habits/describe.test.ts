import { describe, expect, it } from "vitest";
import {
  describeAmount,
  describeSchedule,
  describeWindow,
  formatMinutes,
  parseTimeOfDay,
} from "@/features/habits/describe";

describe("time of day", () => {
  it("formats and parses", () => {
    expect(formatMinutes(0)).toBe("00:00");
    expect(formatMinutes(570)).toBe("09:30");
    expect(formatMinutes(1439)).toBe("23:59");
    expect(parseTimeOfDay("09:30")).toBe(570);
    expect(parseTimeOfDay("00:00")).toBe(0);
  });

  it.each(["", "9:30", "24:00", "12:60", "noon"])("rejects %s", (text) => {
    expect(parseTimeOfDay(text)).toBeNull();
  });
});

describe("describeSchedule", () => {
  it.each([
    [{ type: "DAILY" }, "Every day"],
    [{ type: "WEEKDAYS", weekdays: [1, 2, 3, 4, 5] }, "Weekdays"],
    [{ type: "WEEKDAYS", weekdays: [0, 6] }, "Weekends"],
    [{ type: "WEEKDAYS", weekdays: [0, 1, 3] }, "Mon, Wed, Sun"],
    [{ type: "WEEKDAYS", weekdays: [0, 1, 2, 3, 4, 5, 6] }, "Every day"],
    [{ type: "TIMES_PER_WEEK", timesPerWeek: 1 }, "Once a week"],
    [{ type: "TIMES_PER_WEEK", timesPerWeek: 2 }, "Twice a week"],
    [{ type: "TIMES_PER_WEEK", timesPerWeek: 3 }, "3 times a week"],
    [{ type: "EVERY_N_DAYS", intervalDays: 2 }, "Every other day"],
    [{ type: "EVERY_N_DAYS", intervalDays: 10 }, "Every 10 days"],
    [
      { type: "MONTH_DAYS", monthDays: [1, 2, 3, 11, 12, 13, 21, 22, 23, 31] },
      "Monthly on the 1st, 2nd, 3rd, 11th, 12th, 13th, 21st, 22nd, 23rd, 31st",
    ],
  ] as const)("%o reads %s", (schedule, text) => {
    expect(describeSchedule(schedule)).toBe(text);
  });

  it("orders days from the user's week start", () => {
    expect(describeSchedule({ type: "WEEKDAYS", weekdays: [0, 1, 3] }, 0)).toBe("Sun, Mon, Wed");
  });
});

describe("describeWindow", () => {
  it("reads each kind of window", () => {
    expect(describeWindow({ startMin: null, endMin: null })).toBe("");
    expect(describeWindow({ startMin: null, endMin: 540 })).toBe("before 09:00");
    expect(describeWindow({ startMin: 1080, endMin: null })).toBe("after 18:00");
    expect(describeWindow({ startMin: 360, endMin: 540 })).toBe("06:00 to 09:00");
  });
});

describe("describeAmount", () => {
  it("reads each measurement", () => {
    expect(describeAmount("BOOLEAN", 1, null)).toBe("");
    expect(describeAmount("COUNT", 8, "glasses")).toBe("8 glasses");
    expect(describeAmount("COUNT", 8, null)).toBe("8");
    expect(describeAmount("DURATION", 30, null)).toBe("30 min");
    expect(describeAmount("DURATION", 300, null)).toBe("5 h");
    expect(describeAmount("DURATION", 150, null)).toBe("2 h 30 min");
  });
});
