import { describe, expect, it } from "vitest";
import { at, d, habit, rule } from "@/features/habits/rules/test-helpers";
import { mergeRecords } from "@/features/grid/records";

const now = at("2026-12-05", "10:00");
const eight = habit({ id: "water", rules: [rule({ type: "DAILY" }, { target: 8 })] });
const definitions = new Map([[eight.id, eight]]);
const day = d("2026-12-05");

describe("mergeRecords", () => {
  it("groups saved check-ins by habit and drops empty ones", () => {
    const saved = [
      { habitId: "water", date: day, value: 5, completedAt: null },
      { habitId: "water", date: d("2026-12-04"), value: 0, completedAt: null },
    ];
    const records = mergeRecords(saved, [], definitions, now);
    expect([...(records.get("water") ?? [])]).toEqual([[day, { value: 5, completedAt: null }]]);
  });

  it("lays an unsaved value over the saved one", () => {
    const saved = [{ habitId: "water", date: day, value: 5, completedAt: null }];
    const records = mergeRecords(
      saved,
      [{ habitId: "water", date: day, value: 6 }],
      definitions,
      now,
    );
    expect(records.get("water")?.get(day)).toEqual({ value: 6, completedAt: null });
  });

  it("stamps an unsaved completion with the current time", () => {
    const records = mergeRecords([], [{ habitId: "water", date: day, value: 8 }], definitions, now);
    expect(records.get("water")?.get(day)).toEqual({ value: 8, completedAt: now });
  });

  it("keeps the original completion time when an already complete day changes", () => {
    const completedAt = at("2026-12-05", "07:00");
    const saved = [{ habitId: "water", date: day, value: 8, completedAt }];
    const records = mergeRecords(
      saved,
      [{ habitId: "water", date: day, value: 9 }],
      definitions,
      now,
    );
    expect(records.get("water")?.get(day)).toEqual({ value: 9, completedAt });
  });

  it("clears the completion time when the value drops below the target", () => {
    const saved = [
      { habitId: "water", date: day, value: 8, completedAt: at("2026-12-05", "07:00") },
    ];
    const records = mergeRecords(
      saved,
      [{ habitId: "water", date: day, value: 7 }],
      definitions,
      now,
    );
    expect(records.get("water")?.get(day)).toEqual({ value: 7, completedAt: null });
  });

  it("removes a day whose unsaved value is zero, and ignores unknown habits", () => {
    const saved = [{ habitId: "water", date: day, value: 8, completedAt: now }];
    const pending = [
      { habitId: "water", date: day, value: 0 },
      { habitId: "gone", date: day, value: 1 },
    ];
    const records = mergeRecords(saved, pending, definitions, now);
    expect(records.get("water")?.size).toBe(0);
    expect(records.has("gone")).toBe(false);
  });
});
