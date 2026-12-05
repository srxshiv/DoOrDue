import "server-only";
import { z } from "zod";

/** Treats an empty value in .env the same as a missing one. */
function optional<T extends z.ZodType>(field: T) {
  return z.preprocess((value) => (value === "" ? undefined : value), field.optional());
}

const schema = z
  .object({
    DATABASE_URL: z
      .string({ error: "DATABASE_URL is required" })
      .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
    BETTER_AUTH_SECRET: z
      .string({ error: "BETTER_AUTH_SECRET is required" })
      .min(32, "BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -hex 32)"),
    BETTER_AUTH_URL: z.url({
      error: "BETTER_AUTH_URL must be the app's origin, e.g. http://localhost:3000",
    }),
    GOOGLE_CLIENT_ID: optional(z.string()),
    GOOGLE_CLIENT_SECRET: optional(z.string()),
  })
  .refine((env) => Boolean(env.GOOGLE_CLIENT_ID) === Boolean(env.GOOGLE_CLIENT_SECRET), {
    message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together",
  });

type ServerEnv = z.infer<typeof schema>;

let cached: { source: string; env: ServerEnv } | undefined;

/**
 * Validated on first use, not at import, so a build without secrets succeeds and a
 * misconfigured deploy fails with a readable message. Re-validated when a value changes,
 * because `next dev` reloads `.env` without restarting.
 */
export function serverEnv(): ServerEnv {
  const source = Object.keys(schema.shape)
    .map((name) => process.env[name] ?? "")
    .join("\u0000");
  if (cached?.source === source) return cached.env;

  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `  - ${issue.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}\nSee .env.example.`);
  }

  cached = { source, env: parsed.data };
  return cached.env;
}
