// E2E tests for the published pages.
import { expect, test } from "@playwright/test";

const pages = [
  "/index.html",
  "/about.html",
  "/lectures.html",
  "/tours.html",
  "/tours/companies.html",
  "/tours/events.html",
  "/tours/featured.html",
  "/tours/seniors.html",
  "/tours/youth.html",
];

// Visits to other sites (fonts, analytics...) are blocked, so a test never depends on someone else's server.
test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
});

for (const path of pages) {
  test(`${path} loads in Hebrew, right to left, without errors`, { tag: "@smoke" }, async ({ page, baseURL }) => {
    const problems = [];
    page.on("pageerror", (error) => problems.push(`script error: ${error.message}`));
    page.on("response", (response) => {
      if (response.url().startsWith(baseURL) && response.status() >= 400) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });

    const response = await page.goto(path);

    expect(response.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "he");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle(/מירון/);
    await page.waitForLoadState("load");
    expect(problems).toEqual([]);
  });
}

// Part of the full run only.
for (const path of pages) {
  test(`${path} shows every image after scrolling through it`, async ({ page }) => {
    await page.goto(path);
    const broken = await page.evaluate(async () => {
      const local = [...document.images].filter((img) => img.src.startsWith(location.origin));
      // Lazy images only load when needed; ask for all of them now and wait for each.
      await Promise.all(
        local.map((img) => {
          img.loading = "eager";
          return img.decode().catch(() => {});
        }),
      );
      return local.filter((img) => !img.naturalWidth).map((img) => img.src);
    });
    expect(broken).toEqual([]);
  });
}
