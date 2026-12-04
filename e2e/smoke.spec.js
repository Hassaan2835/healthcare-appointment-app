// Day 26: E2E smoke tests for the public pages — no login and no
// database needed. They guard the flows a visitor hits first: the
// home page loads, the doctors listing renders, and the login page
// is reachable from the navigation.
import { expect, test } from "@playwright/test";

test("home page loads with its hero and doctor search", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Book a Doctor Appointment in/ })
  ).toBeVisible();
  await expect(
    page.getByRole("searchbox", { name: /search doctors/i })
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /find a doctor/i })).toBeVisible();
});

test("doctors listing renders from the navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Doctors$/ }).first().click();
  await expect(page).toHaveURL(/\/doctors/);
  await expect(
    page.getByRole("heading", { name: "Find a Doctor" })
  ).toBeVisible();
  // Without a database the API falls back to the sample doctors,
  // so the listing still shows real cards.
  await expect(page.locator("article, [data-testid='doctor-card']").first()).toBeVisible();
});

test("login page renders its form", async ({ page }) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" })
  ).toBeVisible();
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
});
