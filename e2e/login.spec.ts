import { test, expect } from "@playwright/test";

test("Login page has a visible Login button", async ({ page }) => {
  await page.goto("/login");

  const loginButton = page.getByRole("button", { name: "Login" });
  await expect(loginButton).toBeVisible();
});

test("Login page renders email and password fields", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});
