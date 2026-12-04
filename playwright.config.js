// Day 26: Playwright E2E smoke tests.
//
// Runs against the real dev server (`npm run dev`) on port 3000, with
// no database required — the public pages and the doctors API fall
// back to the sample data when no DATABASE_URL is configured, so the
// smoke flow works in a fresh checkout. Chromium only: one browser
// keeps the suite fast and is all a smoke test needs.
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
