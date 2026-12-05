import "dotenv/config";
import { Client } from "pg";

/** Removes the accounts the tests created. They all use the e2e- prefix at example.com. */
export default async function globalTeardown() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return;
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(`DELETE FROM "user" WHERE email LIKE 'e2e-%@example.com'`);
  } finally {
    await client.end();
  }
}
