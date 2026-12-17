import "dotenv/config";
import { Client } from "pg";
import { expect, test } from "./fixtures";
import { signUp } from "./helpers";

/** Moves the user's running clock back, as if it had been started `minutes` earlier. */
async function rewindClock(username: string, minutes: number) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    // Shifted from the stored value rather than set from now(): Prisma's adapter stores times
    // as if the session ran in UTC, which a local server in another zone does not.
    await client.query(
      `UPDATE habit_timer SET started_at = started_at - ($2 || ' minutes')::interval
       WHERE user_id = (SELECT id FROM "user" WHERE username = lower($1))`,
      [username, String(minutes)],
    );
  } finally {
    await client.end();
  }
}

test("time is clocked from the grid, typed into a cell and topped up past the target", async ({
  page,
}) => {
  const username = await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Study");
  await page.getByRole("button", { name: "Duration", exact: true }).click();
  await page.getByRole("textbox", { name: "Target", exact: true }).fill("2h");
  await expect(page.getByText("= 2 h", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Grid", exact: true }).click();
  const clocks = page.getByRole("list", { name: "Running clocks" });
  await page.getByRole("button", { name: "Start a clock on Study" }).click();
  await expect(clocks).toBeVisible();
  await clocks.getByRole("button", { name: "Stop the clock on Study" }).click();
  await expect(page.getByText("That was under a minute, so no time was added.")).toBeVisible();
  await expect(clocks).toBeHidden();

  await page.getByRole("button", { name: "Start a clock on Study" }).click();
  await expect(clocks).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop the clock on Study" })).toHaveCount(2);
  await rewindClock(username, 50);
  await page.reload();
  await expect(clocks).toContainText("0:50:");
  await page
    .getByRole("rowheader")
    .getByRole("button", { name: "Stop the clock on Study" })
    .click();
  await expect(page.getByText("Added 50 min to Study.")).toBeVisible();
  await expect(clocks).toBeHidden();
  const today = page.getByRole("gridcell", { name: /^Study, .*, Partly done, 50 min of 2 h$/ });
  await expect(today).toContainText("50m");

  // As in a spreadsheet: type into the cell. A bare number means hours for a target of hours.
  await today.focus();
  await page.keyboard.press("3");
  const editor = page.getByRole("dialog");
  await expect(editor).toContainText("= 3 h");
  await page.keyboard.press("Enter");
  await expect(editor).toBeHidden();
  await expect(page.getByRole("gridcell", { name: /^Study, .*, Done, 3 h of 2 h$/ })).toContainText(
    "3h",
  );
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");

  await page.getByRole("link", { name: "Study" }).first().click();
  const card = page.getByRole("region", { name: "Today" });
  await expect(card).toContainText("3 h / 2 h");
  await expect(card).toContainText("1 h over the target");
  // The page arrives as HTML first; retry until its buttons respond. Opening is safe to repeat.
  const setTime = page.getByRole("dialog");
  await expect(async () => {
    if (!(await setTime.isVisible())) await card.getByRole("button", { name: "Set time" }).click();
    await expect(setTime).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.keyboard.type("3h 30m");
  await page.keyboard.press("Enter");
  await expect(card).toContainText("3 h 30 min / 2 h");
  await card.getByRole("button", { name: "Add 30 min" }).click();
  await expect(card).toContainText("4 h / 2 h");
  await expect(card).toHaveAttribute("aria-busy", "false");
  await page.reload();
  await expect(card).toContainText("4 h / 2 h");
});
