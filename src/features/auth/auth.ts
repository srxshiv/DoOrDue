import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/features/auth/schema";
import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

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
    plugins: [nextCookies()],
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
