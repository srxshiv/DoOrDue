import { describe, expect, it } from "vitest";
import { nameFromEmail, signUpSchema } from "./schema";

describe("signUpSchema", () => {
  const valid = {
    email: "asha@example.com",
    password: "correct-horse",
    confirmPassword: "correct-horse",
  };

  it("accepts an email and a password typed twice", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it("refuses an email that is not one", () => {
    const result = signUpSchema.safeParse({ ...valid, email: "asha@" });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["email"]);
  });

  it("refuses passwords that do not match", () => {
    const result = signUpSchema.safeParse({ ...valid, confirmPassword: "correct-horsf" });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["confirmPassword"], message: "Passwords do not match" }),
    ]);
  });

  it("refuses a short password", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      password: "short",
      confirmPassword: "short",
    });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["password"]);
  });
});

describe("nameFromEmail", () => {
  it.each([
    ["asha.rao@example.com", "Asha Rao"],
    ["shiv_kumar99@gmail.com", "Shiv Kumar"],
    ["JOHN@x.io", "John"],
    ["mary-jane+habits@example.com", "Mary Jane Habits"],
    ["1234@example.com", "1234"],
  ])("makes %s into %s", (email, name) => {
    expect(nameFromEmail(email)).toBe(name);
  });
});
