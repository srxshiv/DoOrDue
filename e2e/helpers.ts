import { expect, type Page } from "@playwright/test";

export const PASSWORD = "correct-horse-battery";

/** Always e2e_ and twelve letters or digits, which is what the teardown removes. */
export function uniqueUsername(): string {
  const stamp = Date.now().toString(36).slice(-8).padStart(8, "0");
  const random = Math.random().toString(36).slice(2, 6).padEnd(4, "0");
  return `e2e_${stamp}${random}`;
}

/** Creates a fresh account and leaves the page signed in. */
export async function signUp(page: Page): Promise<string> {
  const username = uniqueUsername();
  await page.goto("/sign-up");
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app/);
  return username;
}
