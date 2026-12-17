import { describe, expect, it } from "vitest";
import {
  codeSchema,
  isValidUsername,
  scorePassword,
  signInSchema,
  signUpSchema,
  suggestUsername,
} from "./schema";

const paths = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("signUpSchema", () => {
  const valid = {
    username: "asha_rao",
    email: "",
    password: "correct-horse",
    confirmPassword: "correct-horse",
  };

  it("needs only a username and a password typed twice", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it("takes an email when one is given", () => {
    const result = signUpSchema.safeParse({ ...valid, email: " asha@example.com " });
    expect(result.data?.email).toBe("asha@example.com");
  });

  it("refuses an email that is not one", () => {
    expect(paths(signUpSchema.safeParse({ ...valid, email: "asha@" }))).toEqual(["email"]);
  });

  it("refuses an address at the placeholder domain", () => {
    expect(paths(signUpSchema.safeParse({ ...valid, email: "x@no-email.invalid" }))).toEqual([
      "email",
    ]);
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
    expect(paths(result)).toEqual(["password"]);
  });

  it("trims the username", () => {
    expect(signUpSchema.safeParse({ ...valid, username: "  Asha  " }).data?.username).toBe("Asha");
  });
});

describe("isValidUsername", () => {
  it.each(["asha", "Asha_Rao", "a.b.c", "x_1", "abc", "a".repeat(20)])("accepts %s", (name) => {
    expect(isValidUsername(name)).toBe(true);
  });

  it.each(["ab", "a".repeat(21), ".asha", "asha.", "a..b", "asha rao", "asha-rao", "ásha", "a@b"])(
    "refuses %s",
    (name) => {
      expect(isValidUsername(name)).toBe(false);
    },
  );
});

describe("signInSchema", () => {
  it("takes a username or an email", () => {
    expect(signInSchema.safeParse({ identifier: "asha", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ identifier: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("asks for both", () => {
    expect(paths(signInSchema.safeParse({ identifier: " ", password: "" }))).toEqual([
      "identifier",
      "password",
    ]);
  });
});

describe("codeSchema", () => {
  it.each(["123456", " 004321 "])("accepts %s", (code) => {
    expect(codeSchema.safeParse(code).success).toBe(true);
  });

  it.each(["12345", "1234567", "12a456", ""])("refuses %s", (code) => {
    expect(codeSchema.safeParse(code).success).toBe(false);
  });
});

describe("scorePassword", () => {
  it.each([
    ["", 0],
    ["short", 0],
    ["abcdefgh", 1],
    ["abcdefgh12", 2],
    ["abcdefghijkl12", 3],
    ["Abcdefghijk!12", 4],
  ] as const)("scores %s as %i", (password, score) => {
    expect(scorePassword(password)).toBe(score);
  });
});

describe("suggestUsername", () => {
  it.each([
    ["Asha Rao", "asha.rao@example.com", "asha.rao"],
    ["Shiv Kumar", "shiv_kumar99@gmail.com", "shiv_kumar99"],
    ["Zoë Ångström", null, "zoe.angstrom"],
    ["Mary-Jane", "mj+habits@example.com", "mjhabits"],
    ["Al", "a@example.com", ""],
    ["李小龙", null, ""],
  ])("makes %s <%s> into %s", (name, email, expected) => {
    expect(suggestUsername(name, email)).toBe(expected);
  });

  it("keeps within the length limit without ending on a dot", () => {
    const suggestion = suggestUsername("Bartholomew Montgomery Fitzwilliam", null);
    expect(suggestion).toBe("bartholomew.montgome");
    expect(isValidUsername(suggestion)).toBe(true);
  });
});
