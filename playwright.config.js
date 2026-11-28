// Playwright runs end-to-end (E2E) tests: a real browser opens the built site, like a visitor would.
//
// E2E_SCOPE=smoke runs only tests tagged @smoke (PRs into a version branch); anything else runs all (PRs into main).
// E2E_CHANNEL=msedge uses the Edge browser already on Windows instead of downloading Playwright's Chromium.
import { defineConfig, devices } from "@playwright/test";

const PORT = 3410;
const channel = process.env.E2E_CHANNEL || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.js",
  grep: process.env.E2E_SCOPE === "smoke" ? /@smoke/ : undefined,
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // a leftover test.only must not silently skip the other tests in CI
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "he-IL",
    timezoneId: "Asia/Jerusalem",
    trace: "retain-on-failure",
  },
  // Every test runs twice: on a phone-sized screen and on a desktop one.
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
  ],
  // Playwright builds and serves the site before the tests, and stops the server afterwards.
  webServer: {
    command: `node node_modules/@11ty/eleventy/cmd.cjs --serve --port=${PORT}`,
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
