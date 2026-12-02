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
  await expect(page.locator(".tour-chip dt")).toHaveText(["תאריך", "שעה", "נקודת מפגש", "דרגת קושי", "אורך המסלול", "גילאים"]);
  for (const name of ["הרשמה", "מה להביא", "למי הסיור מתאים", "מדיניות ביטולים"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  // These titles are not shown (Meron, 02/12/2026), but stay in the page for screen readers.
  for (const name of ["הסיפור", "כדאי לדעת"]) {
    const heading = page.getByRole("heading", { name, exact: true });
    await expect(heading).toBeAttached();
    expect((await heading.boundingBox()).width).toBeLessThanOrEqual(1);
  }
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

// WCAG 1.4.10 (reflow): at 320 px wide, which is also a 1280 px screen zoomed to 400%, the page must not need
// sideways scrolling.
for (const path of [PATH, "/tours/featured.html"]) {
  test(`${path} has no sideways scrolling at 320 px wide`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    // Polled: while the page's fade-in animations run, a moving block can briefly stick out.
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { timeout: 3000 })
      .toBeLessThanOrEqual(0);
  });
}

test("every gallery picture loads", async ({ page }) => {
  await page.goto(PATH);
  const pictures = page.locator(".tour-gallery img");
  expect(await pictures.count()).toBeGreaterThan(0);
  // The pictures load lazily, so scroll each one into view before checking it.
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    // Pictures without alt text are marked as decoration: the attribute is there, and empty.
    expect(await picture.getAttribute("alt")).not.toBeNull();
  }
});

test("a keyboard user can skip straight to the content", async ({ page }) => {
  await page.goto(PATH);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "דילוג לתוכן" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});

test("the booking box is under the title on a phone, and in a side column on a desktop", async ({ page }) => {
  await page.goto(PATH);
  const box = (selector) => page.locator(selector).boundingBox();
  const hero = await box(".tour-hero");
  const booking = await box("#booking");
  const main = await box(".tour-main");

  if (page.viewportSize().width < 900) {
    // Directly under the hero (which holds the title), and above everything else.
    expect(booking.y - (hero.y + hero.height)).toBeGreaterThanOrEqual(0);
    expect(booking.y - (hero.y + hero.height)).toBeLessThanOrEqual(40);
    expect(booking.y + booking.height).toBeLessThanOrEqual(main.y);
  } else {
    // Side by side, level at the top. In right-to-left layout the side column is on the left.
    expect(booking.x + booking.width).toBeLessThanOrEqual(main.x);
    expect(Math.abs(booking.y - main.y)).toBeLessThanOrEqual(2);
  }
});

test("on a desktop the booking box stays in view while reading", async ({ page }) => {
  test.skip(page.viewportSize().width < 900, "the side column exists only on wide screens");
  await page.goto(PATH);
  await page.getByRole("heading", { name: "מדיניות ביטולים" }).evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));
  await expect(page.locator("#booking")).toBeInViewport();
});

test("on a phone, a button in the hero jumps to the booking box", async ({ page }) => {
  await page.goto(PATH);
  const jump = page.locator(".tour-jump");
  if (page.viewportSize().width >= 900) {
    await expect(jump).toBeHidden();
    return;
  }
  // Reachable without scrolling.
  await expect(jump).toBeInViewport({ ratio: 1 });
  await jump.click();
  // Not just on screen: the box's heading must not be hidden behind the fixed header.
  await expect
    .poll(async () => {
      const header = await page.locator(".site-header").boundingBox();
      const title = await page.locator("#booking-title").boundingBox();
      return title.y - (header.y + header.height);
    })
    .toBeGreaterThanOrEqual(0);
  await expect(page.locator("#booking")).toBeInViewport();
});

test("copying, right-clicking and selecting text work", async ({ page }) => {
  await page.goto(PATH);
  const result = await page.evaluate(() => {
    const target = document.querySelector(".tour-chip dd");
    // dispatchEvent returns false if a script cancelled the event.
    const allowed = ["copy", "contextmenu", "selectstart", "keydown"].map((type) =>
      target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })),
    );
    return { allowed, userSelect: getComputedStyle(target).userSelect };
  });
  expect(result.allowed).toEqual([true, true, true, true]);
  expect(result.userSelect).not.toBe("none");
});

test("the breadcrumb is easy to tap and leads to the trips page", async ({ page }) => {
  await page.goto(PATH);
  const crumbs = page.getByRole("navigation", { name: "מיקום באתר" });
  for (const link of await crumbs.getByRole("link").all()) {
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await crumbs.getByRole("link", { name: "טיולים" }).click();
  await expect(page).toHaveURL(/\/tours\.html$/);
});
