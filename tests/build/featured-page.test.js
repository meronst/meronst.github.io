// Build tests for the featured tours page and the sitemap, which are generated from the tour data files.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
const temporary = [];

// Builds a copy of src/ with some extra tour files, and returns the output folder.
function build(extraTours = {}) {
  // Inside the project, because Eleventy expects its input folder to be under the folder it runs in.
  const input = mkdtempSync(join(root, ".test-src-"));
  const output = mkdtempSync(join(tmpdir(), "meron-tours-featured-"));
  temporary.push(input, output);
  cpSync(join(root, "src"), input, { recursive: true });
  for (const [name, text] of Object.entries(extraTours)) writeFileSync(join(input, "tours", name), text);
  execFileSync(process.execPath, [eleventy, `--input=${relative(root, input)}`, `--output=${output}`, "--quiet"], {
    cwd: root,
  });
  return output;
}

const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const cards = (html) => html.match(/<article class="tour-card[\s\S]*?<\/article>/g);
const meta = (html, name) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))[1];

let site;
let page;

before(() => {
  site = build();
  page = read(site, "tours/featured.html");
});

after(() => temporary.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// The order and pictures of the hand-written page that this one replaced.
const expected = [
  ["הכל צפוי והרשות נתונה: אש התקווה או אש החורבן", "tour-emek-haela.jpg"],
  ["טרק האורות של מר-סבא", "tour-mar-saba.jpg"],
  ["מסתורין ומערות קבורה עתיקות בעיר המתים היהודית", "tour-beit-shearim.jpg"],
  ["בעקבות המלך שהזיז הרים", "tour-herodion.jpg"],
  ["ציורי סלע — בעקבות תרבות המדבר הנעלמה", "tour-rock-art.jpg"],
  ["הסיפור המטורף של מגילות מדבר יהודה", "tour-shrine-of-book.jpg"],
  ["והאדם עמד — המעשים והמילים ששינו את ההיסטוריה", "tour-haadam-amad.jpg"],
  ["לא בניסים נצחנו — בעקבות סיפורי הפלמ&quot;ח בדרך לירושלים", "tour-palmach.jpg"],
];

test("the cards come from the tour files, in order, with their titles and pictures", () => {
  const found = cards(page).map((card) => [card.match(/<h2>(.*?)<\/h2>/)[1], card.match(/\/images\/tours\/([^"]+)/)[1]]);
  assert.deepEqual(found, expected);
});

test("a tour with a page links to it, and the others link to the contact form", () => {
  const links = cards(page).map((card) => card.match(/<a href="([^"]*)" class="tour-cta">/)[1]);
  assert.deepEqual(
    links,
    expected.map(([, image]) => (image === "tour-mar-saba.jpg" ? "/tours/mar-saba.html" : "/tours.html#contact")),
  );
});

test("a tour without a page is only a card: no page is written for it", () => {
  assert.ok(!existsSync(join(site, "tours", "herodion.html")));
});

test("bold text in a card is bold", () => {
  assert.match(page, /<strong>האם נמצא קברו האגדי של המלך הורדוס\?<\/strong>/);
});

test("all the customer quotes are there, with the first one showing", () => {
  assert.equal(page.match(/<figure class="testimonial-slide/g).length, 16);
  assert.equal(page.match(/testimonial-slide active/g).length, 1);
  assert.match(page, /<span class="carousel-count">1 מתוך 16<\/span>/);
  assert.match(page, /<script src="\/assets\/carousel\.js"><\/script>/);
});

test("the featured page blocks copying, and no tour page does", () => {
  const blocker = '<script src="/assets/featured-copy-block.js"></script>';
  assert.ok(page.includes(blocker));
  assert.ok(existsSync(join(site, "assets", "featured-copy-block.js")));
  assert.ok(!read(site, "tours/mar-saba.html").includes("featured-copy-block"));
});

// Regression test for MT-18: both descriptions said "7 tours" when there were 8 cards.
test("MT-18: the number of tours in both descriptions is counted from the tour files", () => {
  assert.match(meta(page, "description"), /^8 סיורים נבחרים /);
  assert.match(meta(page, "og:description"), /^8 סיורים נבחרים /);

  const extra = `---
title: 'כרטיס <script>alert(1)</script>'
location: x
hook: '**מודגש** <img src=x onerror=alert(2)>'
order: 99
image:
  src: /images/tours/tour-mar-saba.jpg
  alt: x
---
`;
  const bigger = read(build({ "extra.md": extra }), "tours/featured.html");
  assert.equal(cards(bigger).length, 9);
  assert.match(meta(bigger, "description"), /^9 סיורים נבחרים /);
  assert.match(meta(bigger, "og:description"), /^9 סיורים נבחרים /);
  // The same extra card also shows that a card's text can't add HTML to the page.
  assert.doesNotMatch(bigger, /<script>alert|<img src=x/);
  assert.match(bigger, /<strong>מודגש<\/strong> &lt;img src=x/);
});

test("the sitemap keeps the earlier addresses and adds every tour page", () => {
  const addresses = [...read(site, "sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(addresses, [
    ...["", "lectures.html", "tours.html", "about.html"].map((p) => `https://meron.tours/${p}`),
    ...["featured", "events", "companies", "seniors", "youth", "mar-saba"].map((p) => `https://meron.tours/tours/${p}.html`),
  ]);
  assert.ok(read(site, "sitemap.xml").startsWith("<?xml"));
});
