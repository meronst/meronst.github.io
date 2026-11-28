// E2E tests for the generated tour pages.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/tours/mar-saba.html";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
});

test("the Mar Saba page shows its title, hero, details and story", { tag: "@smoke" }, async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto(PATH);

  expect(response.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("טרק האורות של מר-סבא");
  // The hero image really loaded (a broken image has no natural size).
  await expect.poll(() => page.locator(".tour-hero img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator(".tour-chip dt")).toHaveText(["נקודת מפגש", "דרגת קושי", "אורך המסלול", "גילאים"]);
  await expect(page.getByRole("heading", { name: "הסיפור" })).toBeVisible();
  // Nothing sticks out sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("the Mar Saba page has no automatically detectable accessibility problems", { tag: "@smoke" }, async ({ page }) => {
  await page.goto(PATH);

  // axe covers only part of WCAG 2.1 AA; a manual check is still needed before release (MT-11).
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // The site name in the header is the logo, and WCAG sets no contrast minimum for logo text.
    .exclude(".brand")
    .analyze();

  const problems = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(problems).toEqual([]);
});

test("a keyboard user can skip straight to the content", async ({ page }) => {
  await page.goto(PATH);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "דילוג לתוכן" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});
