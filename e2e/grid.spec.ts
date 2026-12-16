import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { signUp } from "./helpers";

/** A day relative to today on the test browser's clock (Asia/Kolkata), as YYYY-MM-DD. */
function localDay(offsetDays: number): string {
  const instant = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(instant);
}

async function createHabit(page: Page, name: string, fill?: (page: Page) => Promise<void>) {
  await page.goto("/app/habits/new");
  await page.getByLabel("Name").fill(name);
  await fill?.(page);
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);
}

/** Reloads once every change has reached the server, as a user who waits a moment would. */
async function reloadWhenSaved(page: Page) {
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");
  await page.reload();
}

/** A day as the grid names it in a cell's label, "Wednesday 2 December 2026". */
function longDay(offsetDays: number): string {
  const instant = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")} ${part("year")}`;
}

function cell(page: Page, habit: string, status: string) {
  return page.getByRole("gridcell", { name: new RegExp(`^${habit}, .*, ${status}`) });
}

test("tick and untick today, by mouse and by keyboard, and keep it after a reload", async ({
  page,
}) => {
  await signUp(page);
  await createHabit(page, "Read");
  await page.getByRole("link", { name: "Grid", exact: true }).click();

  await expect(page.getByRole("rowheader", { name: /Read/ })).toBeVisible();
  await cell(page, "Read", "Due today").click();
  await expect(cell(page, "Read", "Done")).toHaveCount(1);

  await reloadWhenSaved(page);
  await expect(cell(page, "Read", "Done")).toHaveCount(1);

  await cell(page, "Read", "Done").focus();
  await page.keyboard.press("Space");
  await expect(cell(page, "Read", "Due today")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(cell(page, "Read", "Done")).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(cell(page, "Read", "Due today")).toHaveCount(1);

  await reloadWhenSaved(page);
  await expect(cell(page, "Read", "Due today")).toHaveCount(1);
});

test("refuses future days and days before the habit started", async ({ page }) => {
  await signUp(page);
  await createHabit(page, "Read");
  await page.goto("/app/grid");

  await page.getByRole("link", { name: "Next week" }).click();
  await expect(page).toHaveURL(/date=/);
  // Refused cells are aria-disabled, so the click has to be forced past the actionability check.
  await cell(page, "Read", "Upcoming").first().click({ force: true });
  await expect(page.getByText("That day has not come yet.")).toBeVisible();

  await page.getByRole("link", { name: "Today" }).click();
  await expect(page).toHaveURL(/\/app\/grid$/);
  await page.getByRole("link", { name: "Previous week" }).click();
  await expect(cell(page, "Read", "Not active")).toHaveCount(7);
  await cell(page, "Read", "Not active").first().click({ force: true });
  await expect(page.getByText("This habit was not active on that day.")).toBeVisible();
});

test("a past day filled in later is late, and shows in both views", async ({ page }) => {
  await signUp(page);
  await createHabit(page, "Run", async (form) => {
    await form.getByLabel("Starts on").fill(localDay(-40));
  });
  await page.goto("/app/grid");

  await page.getByRole("link", { name: "Previous week" }).click();
  await expect(cell(page, "Run", "Missed")).toHaveCount(7);
  // A week ago is the day the Month link opens on, so it is in that month whatever today is.
  await page.getByRole("gridcell", { name: `Run, ${longDay(-7)}, Missed` }).click();
  await expect(cell(page, "Run", "Done late")).toHaveCount(1);
  await expect(cell(page, "Run", "Missed")).toHaveCount(6);

  await page.getByRole("link", { name: "Month" }).click();
  await expect(page).toHaveURL(/view=month/);
  await expect(cell(page, "Run", "Done late")).toHaveCount(1);

  await page.getByRole("link", { name: "Week", exact: true }).click();
  await expect(cell(page, "Run", "Done late")).toHaveCount(1);
});

test("a count habit fills up click by click and keeps every tap of a burst", async ({ page }) => {
  await signUp(page);
  await createHabit(page, "Water", async (form) => {
    await form.getByRole("button", { name: "Count", exact: true }).click();
    await form.getByLabel("Target").fill("3");
    await form.getByLabel("Unit").fill("glasses");
  });
  await page.goto("/app/grid");

  const today = cell(page, "Water", "Due today");
  await today.click();
  await expect(cell(page, "Water", "Partly done, 1 of 3 glasses")).toHaveCount(1);

  const partial = cell(page, "Water", "Partly done");
  await partial.click();
  await partial.click();
  await expect(cell(page, "Water", "Done, 3 of 3 glasses")).toHaveCount(1);

  await reloadWhenSaved(page);
  await expect(cell(page, "Water", "Done, 3 of 3 glasses")).toHaveCount(1);

  const done = cell(page, "Water", "Done");
  for (let tap = 0; tap < 6; tap += 1) await done.click({ delay: 0 });
  await expect(cell(page, "Water", "Done, 9 of 3 glasses")).toHaveCount(1);

  await reloadWhenSaved(page);
  await expect(cell(page, "Water", "Done, 9 of 3 glasses")).toHaveCount(1);
});

test("an N-times-a-week habit is done for the week once the count is reached", async ({ page }) => {
  await signUp(page);
  await createHabit(page, "Gym", async (form) => {
    await form.getByRole("button", { name: "Times a week" }).click();
    await form.getByLabel("Times a week").fill("1");
  });
  await page.goto("/app/grid");

  await cell(page, "Gym", "Due today").click();
  await expect(cell(page, "Gym", "Done")).toHaveCount(1);
  await expect(cell(page, "Gym", "Upcoming")).toHaveCount(0);
});

test("all time shows each habit since it began, a dot a day", async ({ page }) => {
  await signUp(page);
  await createHabit(page, "Read");
  await page.goto("/app/grid");
  await cell(page, "Read", "Due today").click();
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");

  await page
    .getByRole("navigation", { name: "View" })
    .getByRole("link", { name: "All time" })
    .click();
  await expect(page).toHaveURL(/view=all/);
  await expect(page.getByRole("heading", { name: "All time", level: 1 })).toBeVisible();
  const card = page.getByRole("listitem").filter({ hasText: "Read" });
  await expect(card).toContainText("Since");
  await expect(card.getByRole("img", { name: /^Read: done on 1 day of 1 since / })).toBeVisible();
});
