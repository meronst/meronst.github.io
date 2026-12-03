// E2E tests for the generated featured tours page. The breadcrumb and the quote slider have their own files.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/tours/featured.html";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort(),
  );
});

test("the Mar Saba card leads to its tour page", { tag: "@smoke" }, async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator(".tour-card")).toHaveCount(8);
  await page.locator(".tour-card", { hasText: "טרק האורות" }).getByRole("link").click();
  await expect(page).toHaveURL(/\/tours\/mar-saba\.html$/);
});

test("the featured page has no automatically detectable accessibility problems", { tag: "@smoke" }, async ({ page }) => {
  // With reduced motion nothing slides or fades, so every check sees the finished page.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(PATH);
  // Cards appear as they are scrolled into view; show them all, so their colors are checked too.
  await page.addStyleTag({ content: ".reveal { opacity: 1 !important; transform: none !important; transition: none !important; }" });

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // The site name in the header is the logo, and WCAG sets no contrast minimum for logo text.
    .exclude(".brand")
    .analyze();

  const problems = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(problems).toEqual([]);
});

// The featured page blocks copying, as the hand-written page did. Tour pages don't (tour.spec.js).
test("copying, right-clicking, selecting text and the copy and print keys are blocked", async ({ page }) => {
  await page.goto(PATH);
  const result = await page.evaluate(() => {
    const target = document.querySelector(".tour-card h2");
    // dispatchEvent returns false if a script cancelled the event.
    const send = (event) => target.dispatchEvent(event);
    const key = (init) => send(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
    return {
      mouse: ["copy", "cut", "contextmenu"].map((type) => send(new Event(type, { bubbles: true, cancelable: true }))),
      shortcuts: [{ key: "c", ctrlKey: true }, { key: "p", metaKey: true }].map(key),
      // Keys that people need to move around the page must keep working.
      navigation: ["Tab", "Enter", " ", "ArrowDown"].map((name) => key({ key: name })),
      userSelect: getComputedStyle(target).userSelect,
    };
  });
  expect(result.mouse).toEqual([false, false, false]);
  expect(result.shortcuts).toEqual([false, false]);
  expect(result.navigation).toEqual([true, true, true, true]);
  expect(result.userSelect).toBe("none");
});

test("the quotes move on request, and can be paused and played", async ({ page }) => {
  await page.goto(PATH);
  const count = page.locator(".carousel-count");
  await page.locator(".carousel-next").click();
  await expect(count).toHaveText("2 מתוך 16");
  await page.getByRole("button", { name: "עצירה" }).click();
  await expect(page.getByRole("button", { name: "ניגון" })).toBeVisible();
});

test("the quotes move by themselves from the start, also with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto(PATH);
  await expect(page.getByRole("button", { name: "עצירה" })).toBeVisible();
  await page.clock.runFor(8500);
  await expect(page.locator(".carousel-count")).toHaveText("2 מתוך 16");
});

// Every page with moving content: it starts by itself, it can be stopped, and the quotes lead to the Facebook page.
for (const path of ["/tours/companies.html", "/tours/events.html", "/tours/seniors.html", PATH]) {
  test(`${path}: the quotes can be paused, and a button opens the Facebook page in a new tab`, async ({ page }) => {
    await page.clock.install();
    await page.goto(path);
    const active = () => page.locator(".testimonial-slide.active").innerText();
    const first = await active();
    await page.clock.runFor(8500);
    expect(await active()).not.toBe(first);

    await page.getByRole("button", { name: "עצירה" }).click();
    // Move the mouse away, so that only the button is holding the quotes.
    await page.mouse.move(0, 0);
    const held = await active();
    await page.clock.runFor(20000);
    expect(await active()).toBe(held);
    await expect(page.getByRole("button", { name: "ניגון" })).toBeVisible();

    const more = page.getByRole("link", { name: "להמלצות נוספות" });
    await expect(more).toHaveAttribute("href", "https://www.facebook.com/meron.tours");
    await expect(more).toHaveAttribute("target", "_blank");
  });
}

test("the client logos strip can be paused and started again", async ({ page }) => {
  await page.goto("/");
  const track = page.locator(".clients-track");
  const state = () => track.evaluate((el) => getComputedStyle(el).animationPlayState);
  const controls = page.locator(".marquee-controls");
  await controls.getByRole("button", { name: "עצירה" }).click();
  expect(await state()).toBe("paused");
  await controls.getByRole("button", { name: "ניגון" }).click();
  await page.mouse.move(0, 0);
  expect(await state()).toBe("running");
});
