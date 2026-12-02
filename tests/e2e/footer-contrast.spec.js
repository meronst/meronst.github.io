// Regression test for MT-21: the copyright line in the footer was too faint on the dark background (WCAG AA needs 4.5:1).
// It uses a style from site.css, which every page shares, so every page is checked, hand-written ones too.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/index.html",
  "/about.html",
  "/lectures.html",
  "/tours.html",
  "/tours/companies.html",
  "/tours/events.html",
  "/tours/seniors.html",
  "/tours/youth.html",
  "/tours/featured.html",
  "/tours/mar-saba.html",
];

test.beforeEach(async ({ page, baseURL }) => {
  // No third-party requests (fonts on the hand-written pages): the test needs no network.
  await page.route((url) => url.origin !== new URL(baseURL).origin, (route) => route.abort());
});

for (const path of PAGES) {
  test(`${path}: the copyright line in the footer has enough contrast`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).include(".footer-copy").withRules(["color-contrast"]).analyze();
    const problems = results.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} ${n.any[0]?.message ?? ""}`));
    expect(problems).toEqual([]);
  });
}
