import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is required" })
    .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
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
