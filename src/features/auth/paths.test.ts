import { describe, expect, it } from "vitest";
import { resolveNextPath, withNextPath } from "@/features/auth/paths";

describe("resolveNextPath", () => {
  it.each(["/app", "/app/grid", "/app/grid?view=month", "/app?x=1"])("keeps %s", (path) => {
    expect(resolveNextPath(path)).toBe(path);
  });

  it.each([
    null,
    undefined,
    "",
    "/",
    "//evil.com",
    "https://evil.com",
    "/application",
    "/app\\evil",
    "/sign-in",
  ])("falls back for %s", (path) => {
    expect(resolveNextPath(path)).toBe("/app/grid");
  });
});

describe("withNextPath", () => {
  it("leaves the default destination out", () => {
    expect(withNextPath("/sign-up", "/app/grid")).toBe("/sign-up");
  });

  it("carries any other destination", () => {
    expect(withNextPath("/sign-up", "/app/goals?tab=1")).toBe(
      "/sign-up?next=%2Fapp%2Fgoals%3Ftab%3D1",
    );
  });
});
