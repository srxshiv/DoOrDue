import { expect, test } from "./fixtures";
import { signUp } from "./helpers";

test("progress reflects check-ins across its tabs and periods", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByLabel("Name").fill("Read");
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Progress", level: 1 })).toBeVisible();
  await expect(page.getByTitle("Nothing has been due yet")).toContainText("–");

  await page.getByRole("link", { name: "Grid", exact: true }).click();
  await page.getByRole("gridcell", { name: /^Read, .*, Due today/ }).click();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByRole("region", { name: "Overview" })).toContainText("All done");

  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await expect(page.getByTitle("1 of 1 check-ins done")).toContainText("100%");

  const sections = page.getByRole("navigation", { name: "Section" });
  await sections.getByRole("link", { name: "Activity" }).click();
  await expect(page).toHaveURL(/tab=activity/);
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await expect(page.getByRole("button", { name: /: 1 of 1 done$/, pressed: true })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Read" })).toContainText("Done");

  await sections.getByRole("link", { name: "Habits" }).click();
  await expect(page).toHaveURL(/tab=habits/);
  const row = page.getByRole("row").filter({ hasText: "Read" });
  await expect(row).toContainText("100%");
  await expect(row).toContainText("1 day");

  const periods = page.getByRole("navigation", { name: "Period" });
  await periods.getByRole("link", { name: "Year" }).click();
  await expect(page).toHaveURL(/period=year/);
  await expect(row).toContainText("100%");

  await periods.getByRole("link", { name: "Custom" }).click();
  await expect(page.getByRole("textbox", { name: "From" })).toBeVisible();
});

test("a habit's page lets today be checked in and shows it in the numbers", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByLabel("Name").fill("Water");
  await page.getByRole("button", { name: "Count", exact: true }).click();
  await page.getByLabel("Target").fill("2");
  await page.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("link", { name: "Water" }).click();
  await expect(page.getByRole("heading", { name: "Water", level: 1 })).toBeVisible();

  const today = page.getByRole("region", { name: "Today" });
  await today.getByRole("button", { name: "Add 1" }).click();
  await expect(today).toContainText("1 / 2");
  await today.getByRole("button", { name: "Add 1" }).click();
  await expect(today).toContainText("2 / 2");
  await expect(page.getByTitle("Your best yet")).toContainText("1 day");

  await today.getByRole("button", { name: "Take away 1" }).click();
  await expect(today).toContainText("1 / 2");
});
