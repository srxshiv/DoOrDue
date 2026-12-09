import { expect, openSecondBrowser, test } from "./fixtures";
import { signUp } from "./helpers";

// A page left behind by a navigation stays in the document, hidden. Role-based locators skip
// hidden elements; label-based ones do not, so the forms here are found by role.

test("a goal linked to a habit fills in from check-ins", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Run");
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Goals", exact: true }).click();
  await expect(page.getByText("No goals yet")).toBeVisible();
  await page.getByRole("link", { name: "Set your first goal" }).click();

  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("Give the goal a name")).toBeVisible();

  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Ten runs");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("Link at least one habit")).toBeVisible();

  await page.getByRole("group", { name: "Habits" }).getByRole("button", { name: "Run" }).click();
  await page.getByRole("textbox", { name: "Target", exact: true }).fill("10");
  await page.getByRole("textbox", { name: "Unit", exact: true }).fill("runs");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page).toHaveURL(/\/app\/goals$/);

  const goal = page.getByRole("article", { name: "Ten runs" });
  await expect(goal).toContainText("0 of 10 runs");
  await expect(goal).toContainText("On track");

  await page.getByRole("link", { name: "Grid", exact: true }).click();
  await page.getByRole("gridcell", { name: /^Run, .*, Due today/ }).click();
  await expect(page.getByRole("gridcell", { name: /^Run, .*, Done/ })).toHaveCount(1);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");
  // The overview's goal count comes from the server once the check-in is saved.
  await expect(page.getByRole("region", { name: "Overview" })).toContainText("1 of 1 on track");

  await page.getByRole("link", { name: "Goals", exact: true }).click();
  await expect(goal).toContainText("1 of 10 runs");
  await expect(goal).toContainText("9 runs to go");
});

test("a goal tracked by hand: log progress, complete, archive and delete", async ({ page }) => {
  await signUp(page);
  await page.goto("/app/goals/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Save up");
  await page.getByRole("button", { name: "By hand" }).click();
  await page.getByRole("textbox", { name: "Target", exact: true }).fill("500");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page).toHaveURL(/\/app\/goals$/);

  const goal = page.getByRole("article", { name: "Save up" });
  await expect(goal).toContainText("0 of 500");

  await goal.getByRole("button", { name: "Log progress on Save up" }).click();
  await page.getByRole("textbox", { name: "Amount", exact: true }).fill("120");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(goal).toContainText("120 of 500");

  await goal.getByRole("button", { name: "Log progress on Save up" }).click();
  await page.getByRole("textbox", { name: "Amount", exact: true }).fill("300");
  await page.getByRole("button", { name: "Set as total" }).click();
  await expect(goal).toContainText("300 of 500");

  await page.getByRole("button", { name: "Actions for Save up" }).click();
  await page.getByRole("menuitem", { name: "Mark as complete" }).click();
  await expect(goal).toContainText("Completed");
  await expect(page.getByRole("heading", { name: "Finished" })).toBeVisible();

  await page.getByRole("button", { name: "Actions for Save up" }).click();
  await page.getByRole("menuitem", { name: "Reopen" }).click();
  await expect(goal).toContainText("On track");

  await page.getByRole("button", { name: "Actions for Save up" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByRole("heading", { name: "Archived" })).toBeVisible();

  await page.getByRole("button", { name: "Actions for Save up" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete goal" }).click();
  await expect(page.getByText("No goals yet")).toBeVisible();
});

test("one user cannot open another user's goal", async ({ page, browser }) => {
  await signUp(page);
  await page.goto("/app/goals/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Private goal");
  await page.getByRole("button", { name: "By hand" }).click();
  await page.getByRole("button", { name: "Create goal" }).click();
  await page.getByRole("button", { name: "Actions for Private goal" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/app\/goals\/[0-9a-f-]+\/edit$/);
  const editUrl = page.url();

  const other = await openSecondBrowser(browser);
  await signUp(other, "Other User");
  await other.goto(editUrl);
  await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(other.getByText("Private goal")).toHaveCount(0);
});
