import { expect, openSecondBrowser, test } from "./fixtures";
import { PASSWORD, uniqueUsername } from "./helpers";

test("signed-out visitors are sent to sign in and return to where they were going", async ({
  page,
}) => {
  await page.goto("/app/settings");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fapp%2Fsettings$/);
});

test("the site's root opens sign in for visitors", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("sign up with a username, adopt the device time zone, change settings, sign out and back in", async ({
  page,
}) => {
  const username = uniqueUsername();

  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("At least 3 characters")).toBeVisible();

  await page.getByLabel("Username", { exact: true }).fill(username);
  await expect(page.getByText(`@${username} is available`)).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(`${PASSWORD}x`);
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/app\/grid$/);
  await expect(page.getByText("Your grid is empty")).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL(/\/app\/grid$/);

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByText(`@${username}`, { exact: true })).toBeVisible();
  await expect(page.getByText("No email yet")).toBeVisible();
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
  await expect(page.getByRole("status").filter({ hasText: "Your device is on" })).toBeHidden();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByLabel("Username or email", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Username or password is incorrect.")).toBeVisible();

  // Usernames are matched without regard to case.
  await page.getByLabel("Username or email", { exact: true }).fill(username.toUpperCase());
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/app\/grid$/);
});

test("a username can only be taken once, whatever its case", async ({ page, browser }) => {
  const username = uniqueUsername();
  await page.goto("/sign-up");
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app\/grid$/);

  const other = await openSecondBrowser(browser);
  await other.goto("/sign-up");
  await other.getByLabel("Username", { exact: true }).fill(username.toUpperCase());
  await expect(other.getByText("That username is taken")).toBeVisible();
  await other.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await other.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await other.getByRole("button", { name: "Create account" }).click();
  await expect(other).toHaveURL(/\/sign-up$/);
});

test("an email given at sign-up joins the account only once it is verified", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByRole("button", { name: "optional" }).hover();
  await expect(page.getByRole("tooltip")).toContainText(
    "Add your email if you want your account to be recoverable",
  );

  await page.getByLabel("Username", { exact: true }).fill(uniqueUsername());
  await page.getByLabel("Email", { exact: true }).fill("someone@example.com");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(page.getByLabel("Verification code")).toBeFocused();
  await page.getByRole("button", { name: "Skip for now" }).click();

  await expect(page).toHaveURL(/\/app\/grid$/);
  await page.goto("/app/settings");
  await expect(page.getByText("No email yet")).toBeVisible();
});

test("forgot password asks for an email, then a code and a new password", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText("Enter a valid email")).toBeVisible();
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});
