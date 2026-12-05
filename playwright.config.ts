import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const origin = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: origin, trace: "retain-on-failure", timezoneId: "Asia/Kolkata" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `${origin}/api/health`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: { BETTER_AUTH_URL: origin },
  },
});
