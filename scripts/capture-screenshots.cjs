// Day 29: capture real screenshots of the app for the final README.
// Runs against the dev server on port 3000 with the sample-data fallback
// (no DATABASE_URL needed). Not part of the test suite.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

(async () => {
  const outDir = path.join(__dirname, "..", "docs", "screenshots");
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  const shots = [
    { name: "home", url: "/", wait: "h1" },
    { name: "doctors", url: "/doctors", wait: "h1" },
    { name: "login", url: "/login", wait: "h1" },
    { name: "api-docs", url: "/api-docs", wait: "h1" },
  ];
  for (const s of shots) {
    await page.goto("http://localhost:3000" + s.url, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(outDir, s.name + ".png"), fullPage: false });
    console.log("captured", s.name);
  }

  // Doctor detail: follow the first doctor card link from the listing.
  await page.goto("http://localhost:3000/doctors", { waitUntil: "networkidle" });
  const link = page.locator('a[href^="/doctors/"]').first();
  const href = await link.getAttribute("href");
  console.log("first doctor link:", href);
  await page.goto("http://localhost:3000" + href, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, "doctor-detail.png"), fullPage: false });
  console.log("captured doctor-detail");

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
