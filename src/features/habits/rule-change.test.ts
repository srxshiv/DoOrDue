import { describe, expect, it } from "vitest";
import { planRuleChange, type RuleDraft } from "@/features/habits/rule-change";
import { ALL_DAY, d, rule } from "@/features/habits/rules/test-helpers";

const today = d("2026-12-05");
const startDate = d("2026-01-01");
const daily: RuleDraft = { schedule: { type: "DAILY" }, window: ALL_DAY, target: 1 };

describe("planRuleChange from today", () => {
  it("does nothing when the rule is unchanged", () => {
    const existing = [rule({ type: "DAILY" })];
    expect(
      planRuleChange({ existing, draft: daily, applyFrom: "today", today, startDate }),
    ).toEqual({ kind: "none" });
  });

  it("appends a version dated today when the schedule, window or target changes", () => {
    const existing = [rule({ type: "DAILY" })];
    for (const draft of [
      { ...daily, schedule: { type: "WEEKDAYS", weekdays: [1, 3] } },
      { ...daily, window: { startMin: null, endMin: 540 } },
      { ...daily, target: 5 },
    ] satisfies RuleDraft[]) {
      const change = planRuleChange({ existing, draft, applyFrom: "today", today, startDate });
      expect(change).toMatchObject({
        kind: "append",
        rule: { effectiveFrom: today, target: draft.target },
      });
    }
  });

  it("edits the latest version in place when it started today", () => {
    const existing = [
      rule({ type: "DAILY" }),
      rule({ type: "DAILY" }, { effectiveFrom: today, target: 3 }),
    ];
    const change = planRuleChange({
      existing,
      draft: { ...daily, target: 5 },
      applyFrom: "today",
      today,
      startDate,
    });
    expect(change).toMatchObject({
      kind: "update_latest",
      rule: { effectiveFrom: today, target: 5 },
    });
  });

  it("edits in place for a habit that has not started yet", () => {
    const future = d("2027-01-01");
    const existing = [rule({ type: "DAILY" }, { effectiveFrom: future })];
    const change = planRuleChange({
      existing,
      draft: { ...daily, target: 2 },
      applyFrom: "today",
      today,
      startDate: future,
    });
    expect(change).toMatchObject({ kind: "update_latest", rule: { effectiveFrom: future } });
  });

  it("anchors a new every-N-days rule on the day it takes effect", () => {
    const existing = [rule({ type: "DAILY" })];
    const draft: RuleDraft = { ...daily, schedule: { type: "EVERY_N_DAYS", intervalDays: 3 } };
    const change = planRuleChange({ existing, draft, applyFrom: "today", today, startDate });
    expect(change).toMatchObject({
      kind: "append",
      rule: { schedule: { type: "EVERY_N_DAYS", intervalDays: 3, anchorDate: today } },
    });
  });

  it("keeps the rhythm of an every-N-days rule when only the window or target changes", () => {
    const anchorDate = d("2026-12-01");
    const existing = [rule({ type: "EVERY_N_DAYS", intervalDays: 3, anchorDate })];
    const draft: RuleDraft = {
      schedule: { type: "EVERY_N_DAYS", intervalDays: 3 },
      window: { startMin: 600, endMin: null },
      target: 1,
    };
    const change = planRuleChange({ existing, draft, applyFrom: "today", today, startDate });
    expect(change).toMatchObject({ kind: "append", rule: { schedule: { anchorDate } } });
  });

  it("restarts the count when the gap changes", () => {
    const existing = [rule({ type: "EVERY_N_DAYS", intervalDays: 3, anchorDate: d("2026-12-01") })];
    const draft: RuleDraft = { ...daily, schedule: { type: "EVERY_N_DAYS", intervalDays: 4 } };
    const change = planRuleChange({ existing, draft, applyFrom: "today", today, startDate });
    expect(change).toMatchObject({ kind: "append", rule: { schedule: { anchorDate: today } } });
  });

  it("treats the same every-N-days gap as unchanged", () => {
    const existing = [rule({ type: "EVERY_N_DAYS", intervalDays: 3, anchorDate: d("2026-12-01") })];
    const draft: RuleDraft = { ...daily, schedule: { type: "EVERY_N_DAYS", intervalDays: 3 } };
    expect(planRuleChange({ existing, draft, applyFrom: "today", today, startDate })).toEqual({
      kind: "none",
    });
  });
});

describe("planRuleChange from the beginning", () => {
  it("replaces the whole history with one version from the start date", () => {
    const existing = [
      rule({ type: "DAILY" }),
      rule({ type: "DAILY" }, { effectiveFrom: d("2026-06-01"), target: 3 }),
    ];
    const draft: RuleDraft = { ...daily, schedule: { type: "EVERY_N_DAYS", intervalDays: 2 } };
    const change = planRuleChange({ existing, draft, applyFrom: "beginning", today, startDate });
    expect(change).toEqual({
      kind: "replace_all",
      rule: {
        effectiveFrom: startDate,
        schedule: { type: "EVERY_N_DAYS", intervalDays: 2, anchorDate: startDate },
        window: ALL_DAY,
        target: 1,
      },
    });
  });

  it("collapses several versions even when the latest already matches", () => {
    const existing = [
      rule({ type: "DAILY" }, { target: 3 }),
      rule({ type: "DAILY" }, { effectiveFrom: d("2026-06-01") }),
    ];
    expect(
      planRuleChange({ existing, draft: daily, applyFrom: "beginning", today, startDate }).kind,
    ).toBe("replace_all");
  });

  it("does nothing when one matching version already starts on the start date", () => {
    const existing = [rule({ type: "DAILY" })];
    expect(
      planRuleChange({ existing, draft: daily, applyFrom: "beginning", today, startDate }),
    ).toEqual({ kind: "none" });
  });
});
