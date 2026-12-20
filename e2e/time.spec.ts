import { expect, test } from "./fixtures";
import { signUp } from "./helpers";

test("time is added a click at a time, typed in hours and minutes, and topped up past the target", async ({
  page,
}) => {
  await signUp(page);
  await page.goto("/app/habits/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Study");
  await page.getByRole("button", { name: "Duration", exact: true }).click();
  await page.getByRole("textbox", { name: "Target", exact: true }).fill("2h");
  await expect(page.getByText("= 2 h", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "One click adds", exact: true }).fill("15m");
  await page.getByRole("button", { name: "Create habit" }).click();
  await expect(page).toHaveURL(/\/app\/habits$/);

  await page.getByRole("link", { name: "Grid", exact: true }).click();
  const row = page.getByRole("row", { name: /Study/ });
  await expect(row.getByRole("rowheader")).toContainText("Target 2h · +15m a click");
  await expect(page.getByRole("button", { name: /clock/i })).toHaveCount(0);

  const today = row.getByRole("gridcell", { name: /^Study, .*, Due today, 0 min of 2 h$/ });
  await today.click();
  const partly = row.getByRole("gridcell", { name: /^Study, .*, Partly done, 15 min of 2 h$/ });
  await expect(partly).toContainText("15m");

  // The pencil opens hours and minutes; clicking it adds nothing.
  await partly.hover();
  await partly.locator("[data-edit]").click();
  const editor = page.getByRole("dialog");
  await expect(editor.getByLabel("Hours")).toHaveValue("0");
  await expect(editor.getByLabel("Minutes")).toHaveValue("15");
  await editor.getByLabel("Hours").fill("1");
  await editor.getByLabel("Minutes").fill("30");
  await expect(editor).toContainText("= 1 h 30 min");
  await page.keyboard.press("Enter");
  await expect(editor).toBeHidden();
  const typed = row.getByRole("gridcell", { name: /^Study, .*, Partly done, 1 h 30 min of 2 h$/ });
  await expect(typed).toContainText("1h30");

  // As in a spreadsheet: type into the cell. For a target of hours, the digit is hours.
  await typed.focus();
  await page.keyboard.press("3");
  await expect(editor.getByLabel("Hours")).toHaveValue("3");
  await expect(editor.getByLabel("Minutes")).toHaveValue("");
  await expect(editor).toContainText("= 3 h");
  await page.keyboard.press("Enter");
  await expect(editor).toBeHidden();
  await expect(row.getByRole("gridcell", { name: /^Study, .*, Done, 3 h of 2 h$/ })).toContainText(
    "3h",
  );
  await expect(page.getByRole("grid")).toHaveAttribute("aria-busy", "false");

  await row.getByRole("link", { name: "Study" }).click();
  const card = page.getByRole("region", { name: "Today" });
  await expect(card).toContainText("3 h / 2 h");
  await expect(card).toContainText("1 h over the target");
  // The page arrives as HTML first; retry until its buttons respond. Opening is safe to repeat.
  const setTime = page.getByRole("dialog");
  await expect(async () => {
    if (!(await setTime.isVisible())) await card.getByRole("button", { name: "Set time" }).click();
    await expect(setTime).toBeVisible({ timeout: 1000 });
  }).toPass();
  await setTime.getByLabel("Minutes").fill("30");
  await page.keyboard.press("Enter");
  await expect(card).toContainText("3 h 30 min / 2 h");
  await card.getByRole("button", { name: "Add 15 min" }).click();
  await expect(card).toContainText("3 h 45 min / 2 h");
  await card.getByRole("button", { name: "Take away 15 min" }).click();
  await expect(card).toContainText("3 h 30 min / 2 h");
  await expect(card).toHaveAttribute("aria-busy", "false");
  await page.reload();
  await expect(card).toContainText("3 h 30 min / 2 h");
});
