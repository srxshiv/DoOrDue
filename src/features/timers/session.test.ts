import { describe, expect, it } from "vitest";
import { getCompletedAt, getSessionMinutes } from "./session";

const start = new Date("2026-12-10T18:00:00Z");
const at = (minutes: number) => new Date(start.getTime() + minutes * 60_000);

describe("getSessionMinutes", () => {
  it("rounds to the nearest minute", () => {
    expect(getSessionMinutes(start, at(90))).toBe(90);
    expect(getSessionMinutes(start, new Date(start.getTime() + 29_000))).toBe(0);
    expect(getSessionMinutes(start, new Date(start.getTime() + 31_000))).toBe(1);
  });

  it("never goes below zero when clocks disagree", () => {
    expect(getSessionMinutes(start, at(-5))).toBe(0);
  });
});

describe("getCompletedAt", () => {
  const session = { startedAt: start, stoppedAt: at(240), previous: null };

  it("is empty while the day is short of its target", () => {
    expect(getCompletedAt({ ...session, before: 0, after: 240, target: 300 })).toBeNull();
  });

  it("is the minute the target was passed, not the minute the clock stopped", () => {
    expect(getCompletedAt({ ...session, before: 120, after: 360, target: 300 })).toEqual(at(180));
  });

  it("is the stop when the target was reached exactly then", () => {
    expect(getCompletedAt({ ...session, before: 60, after: 300, target: 300 })).toEqual(at(240));
  });

  it("is never later than the stop, even for time entered by hand", () => {
    expect(
      getCompletedAt({ ...session, stoppedAt: at(30), before: 0, after: 120, target: 60 }),
    ).toEqual(at(30));
  });

  it("keeps an earlier completion", () => {
    const previous = new Date("2026-12-10T08:00:00Z");
    expect(getCompletedAt({ ...session, previous, before: 300, after: 540, target: 300 })).toBe(
      previous,
    );
  });
});
