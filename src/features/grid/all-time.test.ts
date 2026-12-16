import { describe, expect, it } from "vitest";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { summarizeAllTime } from "./all-time";

const now = at("2026-12-05", "18:00");

describe("summarizeAllTime", () => {
  it("has a dot for every day from the start to today", () => {
    const summary = summarizeAllTime(
      habit({ startDate: d("2026-12-01") }),
      checkIns({ "2026-12-01": 1, "2026-12-03": 1 }),
      now,
      1,
    );
    expect(summary.start).toBe("2026-12-01");
    expect(summary.days.map((day) => day.mark)).toEqual([
      "done",
      "empty",
      "done",
      "empty",
      "empty",
    ]);
    expect(summary.days.at(-1)?.isToday).toBe(true);
    expect(summary.done).toBe(2);
  });

  it("marks a day short of its target as partly done", () => {
    const summary = summarizeAllTime(
      habit({
        measurement: "COUNT",
        startDate: d("2026-12-04"),
        rules: [rule({ type: "DAILY" }, { target: 8 })],
      }),
      checkIns({ "2026-12-04": 3, "2026-12-05": 8 }),
      now,
      1,
    );
    expect(summary.days.map((day) => day.mark)).toEqual(["partial", "done"]);
  });

  it("counts a day filled in late as done", () => {
    const summary = summarizeAllTime(
      habit({ startDate: d("2026-12-04") }),
      checkIns({ "2026-12-04": { value: 1, completedAt: at("2026-12-05", "09:00") } }),
      now,
      1,
    );
    expect(summary.days[0]?.mark).toBe("done");
  });

  it("stops at the end date of a habit that has ended", () => {
    const summary = summarizeAllTime(
      habit({ startDate: d("2026-11-28"), endDate: d("2026-11-30") }),
      checkIns({}),
      now,
      1,
    );
    expect(summary.days.map((day) => day.date)).toEqual(["2026-11-28", "2026-11-29", "2026-11-30"]);
  });

  it("has no dots for a habit that starts later", () => {
    expect(
      summarizeAllTime(habit({ startDate: d("2027-01-01") }), checkIns({}), now, 1).days,
    ).toEqual([]);
  });
});
