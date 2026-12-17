import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, username } from "better-auth/plugins";
import { CODE_LIFETIME_MINUTES, sendCodeEmail } from "@/features/auth/code-email";
import { createPlaceholderEmail } from "@/features/auth/placeholder-email";
import {
  CODE_LENGTH,
  isValidUsername,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from "@/features/auth/schema";
import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Sign-up takes a username and a password only. Any address sent along is dropped, so
 * `user.email` only ever holds one that was proven with a code (or a placeholder until then).
 * The body is changed in place so the username plugin's own checks, which run next, see it.
 */
const signUpWithUsernameOnly = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/sign-in/email-otp") {
    throw new APIError("NOT_FOUND", { message: "Not found" });
  }
  if (ctx.path !== "/sign-up/email") return;

  const body: unknown = ctx.body;
  const chosen = isRecord(body) && typeof body.username === "string" ? body.username.trim() : "";
  if (!isRecord(body) || !chosen) {
    throw new APIError("BAD_REQUEST", { message: "Choose a username", code: "USERNAME_REQUIRED" });
  }
  body.username = chosen;
  body.displayUsername = chosen;
  body.name = chosen;
  body.email = createPlaceholderEmail();
});

function createAuth() {
  const env = serverEnv();
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {},
    user: {
      additionalFields: {
        timezone: { type: "string", required: false, input: false },
        weekStartsOn: { type: "number", required: false, defaultValue: 1, input: false },
      },
    },
    hooks: { before: signUpWithUsernameOnly },
    plugins: [
      username({
        minUsernameLength: USERNAME_MIN_LENGTH,
        maxUsernameLength: USERNAME_MAX_LENGTH,
        usernameValidator: isValidUsername,
      }),
      emailOTP({
        otpLength: CODE_LENGTH,
        expiresIn: CODE_LIFETIME_MINUTES * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        // Codes only verify, recover or change an address; they never create an account.
        disableSignUp: true,
        changeEmail: { enabled: true },
        sendVerificationOTP: sendCodeEmail,
      }),
      // Must stay last: it writes the cookies the plugins above set.
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;

let cached: { secret: string; auth: Auth } | undefined;

/** Built on first use so a build without secrets succeeds; rebuilt if the secret changes in dev. */
export function getAuth(): Auth {
  const { BETTER_AUTH_SECRET } = serverEnv();
  if (cached?.secret !== BETTER_AUTH_SECRET)
    cached = { secret: BETTER_AUTH_SECRET, auth: createAuth() };
  return cached.auth;
}

export function isGoogleSignInEnabled(): boolean {
  const env = serverEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
