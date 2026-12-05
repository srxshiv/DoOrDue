import { describe, expect, it } from "vitest";
import { parseLocalDate } from "@/features/habits/rules/local-date";
import { fromDbDate, toDbDate } from "@/lib/db-date";

describe("db dates", () => {
  it.each(["2026-12-05", "2024-02-29", "1999-12-31"])("round-trips %s", (text) => {
    const date = parseLocalDate(text);
    expect(toDbDate(date).toISOString()).toBe(`${text}T00:00:00.000Z`);
    expect(fromDbDate(toDbDate(date))).toBe(date);
  });
});
