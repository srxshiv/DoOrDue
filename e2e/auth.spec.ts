import { expect, openSecondBrowser, test } from "./fixtures";
import { PASSWORD, uniqueEmail } from "./helpers";

test("signed-out visitors are sent to sign in and return to where they were going", async ({
  page,
}) => {
  await page.goto("/app/settings");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fapp%2Fsettings$/);
});

test("sign up, adopt the device time zone, change settings, sign out and back in", async ({
  page,
}) => {
  const email = uniqueEmail();

  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email")).toBeVisible();

  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(`${PASSWORD}x`);
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/app\/grid$/);
  await expect(page.getByText("Your grid is empty")).toBeVisible();

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByLabel("Time zone")).toHaveValue(/^Asia\/(Kolkata|Calcutta)$/);

  await page.getByLabel("Week starts on").selectOption("0");
  await page.getByLabel("Time zone").selectOption("Europe/London");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Your device is on" })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Week starts on")).toHaveValue("0");
  await expect(page.getByLabel("Time zone")).toHaveValue("Europe/London");

  await page.getByRole("button", { name: "Switch", exact: true }).click();
  await expect(page.getByLabel("Time zone")).toHaveValue(/^Asia\/(Kolkata|Calcutta)$/);

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app\/grid$/);
});

test("an email can only be registered once", async ({ page, browser }) => {
  const email = uniqueEmail();
  await page.goto("/sign-up");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app\/grid$/);

  const other = await openSecondBrowser(browser);
  await other.goto("/sign-up");
  await other.getByLabel("Email", { exact: true }).fill(email);
  await other.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await other.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await other.getByRole("button", { name: "Create account" }).click();
  await expect(other.getByText(/already exists/)).toBeVisible();
});
