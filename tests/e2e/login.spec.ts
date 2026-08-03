import { expect, test } from "@playwright/test";

test("login screen supports every authentication mode", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByRole("heading", { name: "Kash Tracker" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(
    page.locator("form").getByRole("button", { name: "Sign in", exact: true })
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  await page.getByRole("button", { name: "Magic link" }).click();
  await expect(page.getByRole("button", { name: "Send magic link" })).toBeVisible();
  await expect(page.getByLabel("Password")).toHaveCount(0);
});
