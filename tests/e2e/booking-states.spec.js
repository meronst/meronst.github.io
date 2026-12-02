// Accessibility of every booking state (MT-11).
//
// The real site is built with sales closed, so the tour page only ever shows "registration opens soon".
// The other states (open, sold out, past, no date) and the registration button are what visitors will
// use once sales open, so this test builds a copy of the site with sales open and one made-up tour per
// state, serves it from a small local server, and checks each page with axe and the keyboard.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
// A made-up address: the test never follows it, and the other tests check that it stays off the real pages.
const REGISTRATION = "https://forms.gle/a11yTest";
const TODAY = "2027-03-10";

const tour = (name, order, extra) => `---
title: סיור ${name}
location: ירושלים
hook: x
order: ${order}
image:
  src: /images/tours/tour-mar-saba.jpg
  alt: תמונה
hasPage: true
description: תיאור ${name}
meetingPoint: חניון
difficulty: קל
distance: קצר
ages: לכולם
bring:
  - מים
suitability: לכולם
${extra}---
סיפור.
`;
const dated = (date) => `date: ${date}\ntime: "09:00"\nregistrationUrl: ${REGISTRATION}\n`;
const fixtures = {
  "no-date": tour("בלי תאריך", 201, ""),
  "coming-soon": tour("בקרוב", 202, `date: 2027-04-01\ntime: "09:00"\n`),
  open: tour("פתוח", 203, dated("2027-04-01")),
  "sold-out": tour("מלא", 204, `${dated("2027-04-02")}soldOut: true\n`),
  past: tour("עבר", 205, dated("2027-03-09")),
};

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon" };
let input, output, server, base;

test.beforeAll(async () => {
  // The input folder must be inside the project: Eleventy expects it under the folder it runs in.
  input = mkdtempSync(join(root, ".test-src-"));
  output = mkdtempSync(join(tmpdir(), "meron-tours-a11y-"));
  cpSync(join(root, "src"), input, { recursive: true });
  for (const [state, text] of Object.entries(fixtures)) writeFileSync(join(input, "tours", `a11y-${state}.md`), text);
  const siteFile = join(input, "_data", "site.json");
  const site = JSON.parse(readFileSync(siteFile, "utf8"));
  writeFileSync(siteFile, JSON.stringify({ ...site, salesOpen: true, cancellationPolicyFinal: true }));
  execFileSync(process.execPath, [eleventy, `--input=${relative(root, input)}`, `--output=${output}`, "--quiet"], {
    cwd: root,
    env: { ...process.env, PREVIEW_BOOKING: "", BOOKING_TODAY: TODAY },
  });
  server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)).replace(/^([/\\])+/, "");
    const file = join(output, path);
    // Only files inside the built folder are served.
    if (!file.startsWith(output) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(input, { recursive: true, force: true });
  rmSync(output, { recursive: true, force: true });
});

test.beforeEach(async ({ page }) => {
  // No third-party requests (Google Fonts): the test needs no network.
  await page.route((url) => url.origin !== base, (route) => route.abort());
});

for (const state of Object.keys(fixtures)) {
  test(`${state}: no automatically detectable accessibility problems`, async ({ page }) => {
    await page.goto(`${base}/tours/a11y-${state}.html`);
    await expect(page.locator("#booking")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude(".brand")
      .analyze();
    const problems = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(problems).toEqual([]);
  });
}

test("open: the registration button is a link with a visible focus ring, reachable with the Tab key", async ({ page }) => {
  await page.goto(`${base}/tours/a11y-open.html`);
  const button = page.getByRole("link", { name: "להרשמה ותשלום" }).first();
  await expect(button).toHaveAttribute("href", REGISTRATION);
  // Tab through the page until the button is focused (it must be reachable, and in a sensible number of steps).
  let steps = 0;
  while (!(await button.evaluate((el) => el === document.activeElement)) && steps < 30) {
    await page.keyboard.press("Tab");
    steps += 1;
  }
  expect(steps, "the registration button must be reachable with the Tab key").toBeLessThan(30);
  const ring = await button.evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), shadow: style.boxShadow };
  });
  const visible = (ring.style !== "none" && ring.width > 0) || ring.shadow !== "none";
  expect(visible, `no focus ring on the registration button: ${JSON.stringify(ring)}`).toBe(true);
});

test("sold out: the waiting-list button is a link, and says why the details are collected", async ({ page }) => {
  await page.goto(`${base}/tours/a11y-sold-out.html`);
  const box = page.locator("#booking");
  await expect(box.getByRole("link", { name: "לרשימת ההמתנה" })).toBeVisible();
  await expect(box).toContainText("הפרטים ישמשו רק כדי להציע מקומות שמתפנים");
});
