// E2E tests for the check that runs in the visitor's browser: a page built before the tour must switch
// to "past" once the date is over. The browser's clock is set by the test.
// playwright.config.js builds the site with a very early "today", so every dated tour is upcoming in the build.
import { expect, test } from "@playwright/test";

const PATH = "/tours/mar-saba.html";

// A device far from Israel: the page must still go by the date in Israel.
test.use({ timezoneId: "America/New_York" });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
});

// Midnight in Israel is some time between 21:00 and 22:00 UTC, depending on summer time.
// So 20:59 UTC is still the same day there, and 22:00 UTC is already the next one.
async function openAt(page, path, date, utcTime) {
  await page.clock.setFixedTime(new Date(`${date}T${utcTime}:00Z`));
  await page.goto(path);
}

async function tourDate(page) {
  await page.goto(PATH);
  const date = await page.locator("#booking").getAttribute("data-tour-date");
  expect(date, "Mar Saba needs a date for this test").toMatch(/^\d{4}-\d{2}-\d{2}$/);
  return date;
}

test("on the day of the tour the page still shows the upcoming state", async ({ page }) => {
  const date = await tourDate(page);
  await openAt(page, PATH, date, "20:59");
  // Whether registration is open or about to open depends on site.json: either way it is not "past" yet.
  const box = page.locator("#booking");
  await expect(box).toHaveAttribute("data-state", /^(open|coming-soon)$/);
  await expect(box).not.toContainText("הסיור התקיים");
  await expect(page.locator(".tour-jump")).toHaveText("להרשמה");
});

test("the day after, an already-built page switches to past", { tag: "@smoke" }, async ({ page }) => {
  const date = await tourDate(page);
  await openAt(page, PATH, date, "22:00");
  const box = page.locator("#booking");
  await expect(box).toContainText("הסיור התקיים — רוצים לשמוע על המועד הבא?");
  await expect(box).not.toContainText("ההרשמה תיפתח בקרוב");
  await expect(box.locator(".booking-whatsapp")).toBeVisible();
  await expect(page.locator(".tour-jump")).toHaveText("לפרטים על המועד הבא");
});

test("the featured card shows the date until it passes", async ({ page }) => {
  const date = await tourDate(page);
  const dateLine = page.locator('.tour-card:has(a[href="/tours/mar-saba.html"]) .tour-date');

  await openAt(page, "/tours/featured.html", date, "20:59");
  await expect(dateLine).toBeVisible();

  await openAt(page, "/tours/featured.html", date, "22:00");
  await expect(dateLine).toHaveCount(0);
});
