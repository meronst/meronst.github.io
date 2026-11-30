// E2E tests for the breadcrumb: the way back from a tours category page to the trips page (MT-23).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The names match the cards on tours.html.
const categories = [
  ["/tours/featured.html", "מיוחדים"],
  ["/tours/companies.html", "חברות וארגונים"],
  ["/tours/events.html", "אירועים"],
  ["/tours/seniors.html", "גמלאים"],
  ["/tours/youth.html", "תנועות נוער"],
];

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
});

for (const [path, name] of categories) {
  test(`${path}: the breadcrumb leads back to the trips page`, { tag: "@smoke" }, async ({ page }) => {
    await page.goto(path);
    const crumb = page.getByRole("navigation", { name: "מיקום באתר" });
    await expect(crumb.locator('[aria-current="page"]')).toHaveText(name);
    await expect(crumb.getByRole("link")).toHaveCount(1);

    const link = crumb.getByRole("link", { name: "טיולים" });
    // Big enough to tap with a finger.
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL(/\/tours\.html$/);
  });

  test(`${path}: the breadcrumb has no automatically detectable accessibility problems`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).include(".breadcrumb").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
}
