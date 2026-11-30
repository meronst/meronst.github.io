// E2E regression tests for the customer quote sliders.
// The bug: quotes could end up printed on top of each other (see the Jira bug in the test names below).
import { expect, test } from "@playwright/test";

const pages = ["/tours/companies.html", "/tours/events.html", "/tours/featured.html", "/tours/seniors.html"];

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
  // Keeps a list of the repeating timers that are running, so a test can count them.
  await page.addInitScript(() => {
    const running = new Set();
    const { setInterval: set, clearInterval: clear } = window;
    window.setInterval = (...args) => {
      const id = set(...args);
      running.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      running.delete(id);
      clear(id);
    };
    window.runningTimers = () => running.size;
  });
});

/** How many quotes can actually be seen right now. */
const visibleQuotes = (page) =>
  page
    .locator(".testimonial-slide")
    .evaluateAll((slides) => slides.filter((slide) => Number(getComputedStyle(slide).opacity) > 0.01).length);

for (const path of pages) {
  test(`${path}: pressing the arrow again during a slide leaves one quote showing`, { tag: "@smoke" }, async ({ page }) => {
    await page.goto(path);
    const next = page.locator(".testimonial-carousel .carousel-next");
    await next.click();
    // Shorter than the 0.75 second slide-in, so the second press lands while the first is still moving.
    await page.waitForTimeout(150);
    await next.click();

    // Polls until the slide-in and fade-out have had time to finish.
    await expect.poll(() => visibleQuotes(page), { timeout: 3000 }).toBe(1);
  });

  test(`${path}: clicking and moving the mouse away leaves one timer running`, async ({ page }) => {
    await page.goto(path);
    // The click puts the mouse over the slider; moving to the corner takes it off again.
    await page.locator(".testimonial-carousel .carousel-next").click();
    await page.mouse.move(0, 0);

    expect(await page.evaluate(() => window.runningTimers())).toBe(1);
  });
}
