import { describe, expect, it } from "vitest";
import { resolveNextPath } from "@/features/auth/paths";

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
