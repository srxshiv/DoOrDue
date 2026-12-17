import "dotenv/config";
import { Client } from "pg";

/** Removes the accounts the tests created: e2e_ and twelve characters, or e2e- at example.com. */
export default async function globalTeardown() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return;
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(
      `DELETE FROM "user" WHERE username ~ '^e2e_[a-z0-9]{12}$' OR email LIKE 'e2e-%@example.com'`,
    );
  } finally {
    await client.end();
  }
}
