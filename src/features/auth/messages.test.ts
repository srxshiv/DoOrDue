import { describe, expect, it } from "vitest";
import { describeAuthError, describeOAuthError, settle } from "./messages";

describe("describeAuthError", () => {
  it("puts known codes into words", () => {
    expect(describeAuthError({ code: "USERNAME_IS_ALREADY_TAKEN", status: 400 }, "x")).toBe(
      "That username is taken. Try another.",
    );
  });

  it("names rate limiting whatever the code", () => {
    expect(describeAuthError({ code: "INVALID_OTP", status: 429 }, "x")).toMatch(/Wait a minute/);
  });

  it("never passes an unknown server message through", () => {
    expect(
      describeAuthError({ message: "relation does not exist", status: 500 }, "Try again."),
    ).toBe("Try again.");
  });
});

describe("settle", () => {
  it("turns a thrown request into an offline error", async () => {
    const result = await settle(Promise.reject(new Error("fetch failed")));
    expect(result.error?.status).toBe(0);
    expect(describeAuthError(result.error!, "x")).toMatch(/connection/);
  });
});

describe("describeOAuthError", () => {
  it("explains an account that cannot be linked yet", () => {
    expect(describeOAuthError("account_not_linked")).toMatch(/verify your email/);
  });

  it("falls back for anything else", () => {
    expect(describeOAuthError("state_mismatch")).toBe(
      "Google sign-in didn't go through. Try again.",
    );
  });
});
