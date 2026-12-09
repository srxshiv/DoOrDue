import { describe, expect, it } from "vitest";
import { at, checkIns, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { computeGoalProgress, type GoalDefinition } from "./progress";

function goal(overrides: Partial<GoalDefinition> = {}): GoalDefinition {
  return {
    metric: "COMPLETIONS",
    target: 20,
    startDate: d("2026-12-01"),
    endDate: d("2026-12-31"),
    createdOn: d("2026-12-01"),
    manualValue: 0,
    paused: false,
    markedComplete: false,
    ...overrides,
  };
}

const workouts = {
  definition: habit({ startDate: d("2026-11-01") }),
  checkIns: checkIns({
    "2026-11-30": 1,
    "2026-12-01": 1,
    "2026-12-02": 1,
    "2026-12-04": 1,
    "2026-12-10": 1,
  }),
};

describe("computeGoalProgress", () => {
  it("counts completions inside the goal's dates and up to today", () => {
    const progress = computeGoalProgress(goal(), [workouts], at("2026-12-05"), 1);
    expect(progress).toMatchObject({
      value: 3,
      target: 20,
      fraction: 0.15,
      remaining: 17,
      totalDays: 31,
      daysLeft: 27,
    });
  });

  it("is on track while the value keeps up with a steady pace, and at risk once it falls behind", () => {
    // Four whole days gone of 31: a steady pace would be at 20 × 4 / 31 ≈ 2.6.
    expect(computeGoalProgress(goal(), [workouts], at("2026-12-05"), 1).status).toBe("on_track");
    // Fifteen days gone: the pace is at 9.7, the value still 4.
    const later = computeGoalProgress(goal(), [workouts], at("2026-12-16"), 1);
    expect(later.value).toBe(4);
    expect(later.status).toBe("at_risk");
  });

  it("expects nothing yet on the first day", () => {
    const progress = computeGoalProgress(goal(), [workouts], at("2026-12-01", "07:00"), 1);
    expect(progress.expected).toBe(0);
    expect(progress.status).toBe("on_track");
  });

  it("judges pace from the day the goal was set, starting from what was already done", () => {
    // Set on the 10th with 3 done before it: 17 more over the 22 days left. That day's own
    // workout already counts, but nothing more is expected until the day is over.
    const late = goal({ createdOn: d("2026-12-10") });
    const onTheDay = computeGoalProgress(late, [workouts], at("2026-12-10", "08:00"), 1);
    expect(onTheDay).toMatchObject({ value: 4, expected: 3, status: "on_track" });

    // Six days on, a steady pace is at 3 + 17 × 6 / 22 ≈ 7.6; the value is 4.
    const later = computeGoalProgress(late, [workouts], at("2026-12-16"), 1);
    expect(later.expected).toBeCloseTo(3 + (17 * 6) / 22);
    expect(later.status).toBe("at_risk");
  });

  it("uses the start date for pace when the goal was set before it began", () => {
    const early = goal({ createdOn: d("2026-11-20") });
    expect(computeGoalProgress(early, [workouts], at("2026-12-05"), 1).expected).toBeCloseTo(
      (20 * 4) / 31,
    );
  });

  it("is completed once the target is reached, and missed if the deadline passes first", () => {
    const small = goal({ target: 3 });
    expect(computeGoalProgress(small, [workouts], at("2026-12-05"), 1).status).toBe("completed");
    const afterDeadline = computeGoalProgress(goal(), [workouts], at("2027-01-02"), 1);
    expect(afterDeadline).toMatchObject({ status: "missed", daysLeft: 0, value: 4 });
  });

  it("counts a day only when the habit's target for that day was reached", () => {
    const water = {
      definition: habit({
        measurement: "COUNT",
        startDate: d("2026-12-01"),
        rules: [rule({ type: "DAILY" }, { target: 8 })],
      }),
      checkIns: checkIns({ "2026-12-01": 8, "2026-12-02": 5, "2026-12-03": 10 }),
    };
    expect(computeGoalProgress(goal(), [water], at("2026-12-05"), 1).value).toBe(2);
  });

  it("adds up amounts across the linked habits", () => {
    const morning = {
      definition: habit({ measurement: "DURATION", startDate: d("2026-12-01") }),
      checkIns: checkIns({ "2026-12-01": 30, "2026-12-02": 45 }),
    };
    const evening = {
      definition: habit({ id: "habit-2", measurement: "DURATION", startDate: d("2026-12-01") }),
      checkIns: checkIns({ "2026-12-02": 20, "2026-11-30": 500 }),
    };
    const hours = goal({ metric: "AMOUNT", target: 600 });
    const progress = computeGoalProgress(hours, [morning, evening], at("2026-12-05"), 1);
    expect(progress).toMatchObject({ value: 95, remaining: 505 });
  });

  it("measures consistency as the share of what was due, and judges it against the target", () => {
    const steady = {
      definition: habit({ startDate: d("2026-12-01") }),
      checkIns: checkIns({ "2026-12-01": 1, "2026-12-02": 1, "2026-12-03": 1 }),
    };
    const eighty = goal({ metric: "CONSISTENCY", target: 80 });
    const now = at("2026-12-05");
    // Four days are over (the 5th is still open): 3 of 4 done.
    expect(computeGoalProgress(eighty, [steady], now, 1)).toMatchObject({
      value: 75,
      expected: null,
      status: "at_risk",
    });
    const seventy = goal({ metric: "CONSISTENCY", target: 70 });
    expect(computeGoalProgress(seventy, [steady], now, 1).status).toBe("on_track");
    expect(computeGoalProgress(seventy, [steady], at("2027-01-01"), 1).status).toBe("missed");
  });

  it("does not judge consistency before anything is over", () => {
    const fresh = { definition: habit({ startDate: d("2026-12-05") }), checkIns: checkIns({}) };
    const eighty = goal({ metric: "CONSISTENCY", target: 80, startDate: d("2026-12-05") });
    expect(computeGoalProgress(eighty, [fresh], at("2026-12-05"), 1).status).toBe("on_track");
  });

  it("uses the recorded value for a manual goal", () => {
    const savings = goal({ metric: "MANUAL", target: 1000, manualValue: 250 });
    expect(computeGoalProgress(savings, [], at("2026-12-05"), 1)).toMatchObject({
      value: 250,
      fraction: 0.25,
      status: "on_track",
    });
  });

  it("is upcoming before it starts, with every day still left", () => {
    const progress = computeGoalProgress(goal(), [workouts], at("2026-11-30"), 1);
    expect(progress).toMatchObject({ status: "upcoming", value: 0, expected: null, daysLeft: 31 });
  });

  it("lets pausing and marking complete override the numbers", () => {
    const now = at("2026-12-16");
    expect(computeGoalProgress(goal({ paused: true }), [workouts], now, 1).status).toBe("paused");
    const marked = goal({ paused: true, markedComplete: true });
    expect(computeGoalProgress(marked, [workouts], now, 1).status).toBe("completed");
  });
});
