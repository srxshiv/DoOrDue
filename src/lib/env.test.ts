import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serverEnv } from "@/lib/env";

beforeEach(() => {
  vi.stubEnv("DATABASE_URL", "postgresql://localhost:5432/test");
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "EMAIL_FROM"])
    vi.stubEnv(name, "");
});
afterEach(() => vi.unstubAllEnvs());

describe("serverEnv", () => {
  it("returns the validated values and treats empty as missing", () => {
    const env = serverEnv();
    expect(env.DATABASE_URL).toBe("postgresql://localhost:5432/test");
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("names the variable that is wrong", () => {
    vi.stubEnv("DATABASE_URL", "mysql://localhost/test");
    expect(() => serverEnv()).toThrow(/DATABASE_URL must be a postgres/);
  });

  it("rejects a short secret", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "short");
    expect(() => serverEnv()).toThrow(/at least 32 characters/);
  });

  it("requires both Google values or neither", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    expect(() => serverEnv()).toThrow(/must be set together/);
  });

  it("requires every mail value or none", () => {
    vi.stubEnv("SMTP_HOST", "smtp.gmail.com");
    vi.stubEnv("SMTP_USER", "app@example.com");
    expect(() => serverEnv()).toThrow(/SMTP_HOST, SMTP_USER, SMTP_PASSWORD and EMAIL_FROM/);
    vi.stubEnv("SMTP_PASSWORD", "app-password");
    vi.stubEnv("EMAIL_FROM", "Do Or Due <app@example.com>");
    expect(serverEnv().SMTP_HOST).toBe("smtp.gmail.com");
  });
});
