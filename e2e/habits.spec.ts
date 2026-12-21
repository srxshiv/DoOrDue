import { expect, openSecondBrowser, test } from "./fixtures";
import { signUp } from "./helpers";

test("create, edit, pause, reorder, archive and delete habits", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/habits");
  await expect(page.getByText("No habits yet")).toBeVisible();

  await page.getByRole("link", { name: "Create your first habit" }).click();
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page.getByText("Give the habit a name")).toBeVisible();

  await page.getByLabel("Name").fill("Read");
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);
  const list = page.getByRole("list");
  await expect(list.getByRole("listitem").filter({ hasText: "Read" })).toContainText("Every day");

  await page.getByRole("link", { name: "New habit" }).click();
  await page.getByLabel("Name").fill("Water");
  await page.getByRole("button", { name: "Count", exact: true }).click();
  await page.getByLabel("Target").fill("8");
  await page.getByLabel("Unit").fill("glasses");
  await page.getByRole("button", { name: "Days of the week" }).click();
  await page.getByRole("button", { name: "Sat" }).click();
  await page.getByRole("button", { name: "Before" }).click();
  await page.getByLabel("Window closes at").fill("21:00");
  await page.getByRole("button", { name: "Create habit" }).click();
  const water = list.getByRole("listitem").filter({ hasText: "Water" });
  await expect(water).toContainText("Mon, Tue, Wed, Thu, Fri, Sat · before 21:00 · 8 glasses");

  await water.getByRole("link", { name: "Water" }).click();
  await expect(page.getByRole("heading", { name: "Water", level: 1 })).toBeVisible();
  await expect(page.getByText("Streak", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("button", { name: "Count", exact: true })).toBeDisabled();
  await expect(page.getByLabel("Target")).toHaveValue("8");
  await page.getByLabel("Target").fill("10");
  await page.getByRole("button", { name: "Times a week" }).click();
  await page.getByLabel("Times a week").fill("4");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(water).toContainText("4 times a week · before 21:00 · 10 glasses");

  await expect(list.getByRole("listitem").first()).toContainText("Read");
  await page.getByRole("button", { name: "Actions for Water" }).click();
  await page.getByRole("menuitem", { name: "Move up" }).click();
  await expect(list.getByRole("listitem").first()).toContainText("Water");

  await page.getByRole("button", { name: "Actions for Read" }).click();
  await page.getByRole("menuitem", { name: "Pause" }).click();
  const read = list.getByRole("listitem").filter({ hasText: "Read" });
  await expect(read).toContainText("Paused");
  await page.getByRole("button", { name: "Actions for Read" }).click();
  await page.getByRole("menuitem", { name: "Resume" }).click();
  await expect(read).not.toContainText("Paused");

  await page.getByRole("button", { name: "Actions for Read" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByRole("heading", { name: "Archived" })).toBeVisible();
  await page.getByRole("button", { name: "Actions for Read" }).click();
  await page.getByRole("menuitem", { name: "Restore" }).click();
  await expect(page.getByRole("heading", { name: "Archived" })).toBeHidden();

  await page.getByRole("button", { name: "Actions for Read" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete habit" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Read" })).toHaveCount(0);
  await expect(water).toBeVisible();
});

test("the end date stays empty until one is chosen", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByLabel("Name").fill("Run");
  const noEnd = page.getByRole("button", { name: "Ends on" });
  const endDate = page.locator("input#endDate");
  await expect(noEnd).toHaveText("No end date");
  await expect(endDate).toHaveCount(0);

  await noEnd.click();
  await expect(endDate).toBeFocused();
  await expect(endDate).toHaveValue("");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "No end", exact: true }).focus();
  await expect(endDate).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(noEnd).toHaveText("No end date");

  await noEnd.click();
  await endDate.fill("2030-06-30");
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Run" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(endDate).toHaveValue("2030-06-30");
  await page.getByRole("button", { name: "No end", exact: true }).click();
  await expect(noEnd).toBeFocused();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Run" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(noEnd).toHaveText("No end date");
});

test("one user cannot open another user's habit", async ({ page, browser }) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByLabel("Name").fill("Private");
  await page.getByRole("button", { name: "Create habit" }).click();
  await page.getByRole("link", { name: "Private" }).click();
  await expect(page).toHaveURL(/\/app\/habits\/[0-9a-f-]+$/);
  const habitUrl = page.url();

  const other = await openSecondBrowser(browser);
  await signUp(other);
  for (const url of [habitUrl, `${habitUrl}/edit`]) {
    await other.goto(url);
    await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(other.getByText("Private")).toHaveCount(0);
  }
});
