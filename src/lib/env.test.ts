import { afterEach, describe, expect, it, vi } from "vitest";
import { serverEnv } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("serverEnv", () => {
  it("returns the validated values", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://localhost:5432/test");
    expect(serverEnv().DATABASE_URL).toBe("postgresql://localhost:5432/test");
  });

  it("names the variable that is wrong", () => {
    vi.stubEnv("DATABASE_URL", "mysql://localhost/test");
    expect(() => serverEnv()).toThrow(/DATABASE_URL must be a postgres/);
  });
});
