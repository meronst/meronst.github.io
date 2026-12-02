// Build test for the tour template, using two made-up tours: one with "hostile" content and no optional
// fields, and one with a date and a gallery. It copies src/ to a temporary folder, adds them, and builds the copy.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const fixture = `---
title: 'סיור <script>alert(1)</script>'
location: 'מקום & <b>מודגש</b>'
hook: x
order: 99
image:
  src: /images/tours/tour-mar-saba.jpg
  alt: 'תמונה "עם" מרכאות'
hasPage: true
description: 'תיאור "><script>alert(2)</script>'
meetingPoint: '<img src=x onerror=alert(3)>'
difficulty: קל
distance: קצר
ages: לכולם
route:
  - 'תחנה <script>alert(5)</script>'
  - תחנה שנייה
bring:
  - מים
suitability: לכולם
---
## כותרת בסיפור

פסקה עם **הדגשה** ועם {{ סוגריים }}.

<script>alert(4)</script>
`;

// A tour with every optional field.
const fullFixture = `---
title: סיור מלא
location: ירושלים
hook: x
order: 100
image:
  src: /images/tours/tour-mar-saba.jpg
  alt: תמונה ראשית
ogImage: /images/tours/tour-herodion.jpg
gallery:
  - src: /images/tours/tour-palmach.jpg
    alt: תמונה ראשונה
  - src: /images/tours/tour-rock-art.jpg
    alt: תמונה שנייה
hasPage: true
description: תיאור הסיור המלא
meetingPoint: חניון
difficulty: קל
distance: 3 ק״מ
ages: 8+
route:
  - תחנה
bring:
  - מים
suitability: לכולם
date: 2026-12-10
time: 18:30
registrationUrl: https://forms.gle/abc123
---
סיפור.
`;

let workDir;
let html;
let fullHtml;
let plainHtml;

// The position of a piece of text in a page, failing if it isn't there.
function position(page, text) {
  const index = page.indexOf(text);
  assert.notEqual(index, -1, `not found: ${text}`);
  return index;
}

// The first capture group of a pattern, failing if the page doesn't match.
function valueOf(page, pattern) {
  assert.match(page, pattern);
  return page.match(pattern)[1];
}

before(() => {
  // Inside the project, because Eleventy expects its input folder to be under the folder it runs in.
  workDir = mkdtempSync(join(root, ".test-src-"));
  cpSync(join(root, "src"), workDir, { recursive: true });
  // These tests are about the page, not about whether sales are open (tests/build/booking.test.js covers that), so the
  // sales settings are fixed here: closed, whatever site.json says today.
  const siteFile = join(workDir, "_data", "site.json");
  writeFileSync(siteFile, JSON.stringify({ ...JSON.parse(readFileSync(siteFile, "utf8")), salesOpen: false, cancellationPolicyFinal: true }));
  writeFileSync(join(workDir, "tours", "fixture.md"), fixture);
  writeFileSync(join(workDir, "tours", "full.md"), fullFixture);
  // The same tour with a date but no route and no registration address.
  const plainFixture = fullFixture
    .replace("order: 100", "order: 101")
    .replace("route:\n  - תחנה\n", "")
    .replace("bring:\n  - מים\n", "")
    .replace("registrationUrl: https://forms.gle/abc123\n", "");
  writeFileSync(join(workDir, "tours", "plain.md"), plainFixture);
  const outDir = mkdtempSync(join(tmpdir(), "meron-tours-tour-"));
  try {
    const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
    execFileSync(process.execPath, [eleventy, `--input=${relative(root, workDir)}`, `--output=${outDir}`, "--quiet"], {
      cwd: root,
      // A fixed "today" before the fixtures' date, so the result doesn't change when that date arrives.
      env: { ...process.env, BOOKING_TODAY: "2026-12-01", PREVIEW_BOOKING: "" },
    });
    html = readFileSync(join(outDir, "tours", "fixture.html"), "utf8");
    fullHtml = readFileSync(join(outDir, "tours", "full.html"), "utf8");
    plainHtml = readFileSync(join(outDir, "tours", "plain.html"), "utf8");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

after(() => rmSync(workDir, { recursive: true, force: true }));

test("HTML typed into data fields is shown as text, never run", () => {
  assert.doesNotMatch(html, /<script>alert|<img src=x|<b>מודגש/);
  assert.match(html, /<h1>סיור &lt;script&gt;alert\(1\)&lt;\/script&gt;<\/h1>/);
  assert.match(html, /מקום &amp; &lt;b&gt;/);
  assert.match(html, /alt="תמונה &quot;עם&quot; מרכאות"/);
  assert.match(html, /content="תיאור &quot;&gt;&lt;script&gt;/);
});

test("the story is rendered from Markdown, with raw HTML kept as text", () => {
  assert.match(html, /<h2>כותרת בסיפור<\/h2>/);
  assert.match(html, /<strong>הדגשה<\/strong>/);
  assert.match(html, /\{\{ סוגריים \}\}/);
  assert.match(html, /&lt;script&gt;alert\(4\)/);
});

test("an undated tour shows four detail chips, without date or time", () => {
  assert.equal(html.match(/class="tour-chip"/g).length, 4);
  assert.doesNotMatch(html, /<dt>(תאריך|שעה)<\/dt>/);
});

test("a dated tour also shows its date as dd/MM/yyyy, and its time", () => {
  assert.equal(fullHtml.match(/class="tour-chip"/g).length, 6);
  assert.match(fullHtml, /<dt>תאריך<\/dt>\s*<dd><bdi>10\/12\/2026<\/bdi><\/dd>/);
  assert.match(fullHtml, /<dt>שעה<\/dt>\s*<dd><bdi>18:30<\/bdi><\/dd>/);
});

test("all the sections appear, with the booking box first (right under the title on a phone)", () => {
  const order = [
    "<h1>",
    'id="booking"',
    'id="details-title"',
    'id="story-title"',
    'id="route-title"',
    'id="gallery-title"',
    'id="know-title"',
    "מה להביא",
    "למי הסיור מתאים",
    "מדיניות ביטולים",
    "קבוצה פרטית? לבקשת הצעת מחיר",
  ].map((text) => position(fullHtml, text));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test("the story, gallery and what-to-know titles are hidden from the screen but kept for screen readers", () => {
  for (const id of ["story-title", "gallery-title", "know-title"]) {
    assert.match(fullHtml, new RegExp(`<h2 id="${id}" class="visually-hidden">`));
  }
  assert.doesNotMatch(fullHtml, /<h2 id="route-title" class=/);
});

test("the route and the packing list are lists, with hostile text kept as text", () => {
  assert.match(html, /<ol class="tour-route">\s*<li>תחנה &lt;script&gt;alert\(5\)&lt;\/script&gt;<\/li>\s*<li>תחנה שנייה<\/li>\s*<\/ol>/);
  assert.match(html, /<ul>\s*<li>מים<\/li>\s*<\/ul>/);
});

test("a tour without a route has no route section, and a date works without a registration address", () => {
  assert.doesNotMatch(plainHtml, /route-title|tour-route|מסלול היום/);
  assert.match(plainHtml, /<bdi>10\/12\/2026<\/bdi>/);
  assert.match(plainHtml, /ההרשמה תיפתח בקרוב/);
});

test("without a packing list, the page says it is sent after registration", () => {
  assert.match(plainHtml, /<h3>מה להביא<\/h3>\s*<p>רשימת הציוד תישלח למשתתפים לאחר ההרשמה\.<\/p>/);
  assert.doesNotMatch(fullHtml, /רשימת הציוד תישלח/);
});

test("the gallery loads lazily, and is left out completely when a tour has none", () => {
  assert.equal(fullHtml.match(/<img [^>]*loading="lazy"/g).length, 2);
  assert.match(fullHtml, /<img src="\/images\/tours\/tour-palmach\.jpg" alt="תמונה ראשונה" loading="lazy" decoding="async">/);
  // The hero is what the visitor sees first: it must never be lazy, and loads before the rest.
  assert.match(fullHtml, /<div class="tour-hero">\s*<img [^>]*fetchpriority="high"/);
  assert.doesNotMatch(fullHtml.match(/<div class="tour-hero">\s*<img [^>]*>/)[0], /loading="lazy"/);
  assert.doesNotMatch(html, /gallery/);
});

test("the cancellation policy is Meron's text, as a list under its heading", () => {
  const policy = valueOf(html, /<h3>מדיניות ביטולים<\/h3>\s*<ul>([\s\S]*?)<\/ul>/);
  assert.equal(policy.match(/<li>/g).length, 3);
  assert.match(policy, /עד 7 ימים לפני היציאה, החזר מלא; מעבר לכך יגבה מלוא התשלום\./);
  assert.match(policy, /ע&quot;י המפיק/);
  assert.match(policy, /עמלת ביטול של מערכת הסליקה/);
  assert.doesNotMatch(html + fullHtml, /\[להשלמה\]|תפורסם לפני פתיחת ההרשמה/);
});

test("the quote link for private groups leads to the contact form", () => {
  assert.match(html, /<a [^>]*href="\/tours\.html#contact"[^>]*>קבוצה פרטית\? לבקשת הצעת מחיר<\/a>/);
});

test("without a date, the booking box offers to get in touch about the next one", () => {
  assert.match(html, /המועד הבא טרם נקבע/);
  assert.doesNotMatch(html, /ההרשמה תיפתח בקרוב/);
  assert.match(html, /<a class="tour-jump[^"]*" href="#booking"[^>]*>לפרטים על המועד הבא<\/a>/);
});

test("with a date, the booking box says registration will open soon, and has no registration link while sales are closed", () => {
  assert.match(fullHtml, /ההרשמה תיפתח בקרוב/);
  assert.match(fullHtml, /<a class="tour-jump[^"]*" href="#booking"[^>]*>להרשמה<\/a>/);
  assert.doesNotMatch(fullHtml, /forms\.gle|abc123/i);
});

test("the WhatsApp link in the booking box names the tour", () => {
  const href = valueOf(fullHtml, /class="[^"]*booking-whatsapp[^"]*" href="([^"]+)"/);
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, "https://wa.me/972546488789");
  assert.match(url.searchParams.get("text"), /סיור מלא/);
});

test("a breadcrumb leads back to the trips page and the featured tours", () => {
  const crumbs = valueOf(fullHtml, /<nav class="breadcrumb[^"]*" aria-label="מיקום באתר">([\s\S]*?)<\/nav>/);
  assert.match(crumbs, /href="\/tours\.html"[\s\S]*href="\/tours\/featured\.html"[\s\S]*aria-current="page">סיור מלא</);
});

test("each page has its own title, description, address and sharing picture", () => {
  for (const pattern of [
    /<title>([^<]+)<\/title>/,
    /<meta name="description" content="([^"]+)">/,
    /<link rel="canonical" href="([^"]+)">/,
  ]) {
    assert.notEqual(valueOf(html, pattern), valueOf(fullHtml, pattern));
  }
  const ogImage = /<meta property="og:image" content="([^"]+)">/;
  assert.equal(valueOf(fullHtml, ogImage), "https://meron.tours/images/tours/tour-herodion.jpg");
  // Without ogImage, the main picture is used.
  assert.equal(valueOf(html, ogImage), "https://meron.tours/images/tours/tour-mar-saba.jpg");
});

// Buyers need to copy the meeting point and print the page, and blocking keys hurts accessibility.
test("nothing blocks copying, right-clicking or the keyboard", () => {
  const assets = ["site.js", "site.css", "tour.css", "booking-date.js"].map((name) => readFileSync(join(root, "assets", name), "utf8"));
  assert.doesNotMatch([fullHtml, ...assets].join("\n"), /contextmenu|oncopy|onselectstart|'copy'|"copy"|keydown|user-select/i);
});

test("the page is Hebrew, right to left, with its own address", () => {
  assert.match(html, /<html lang="he" dir="rtl">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/meron\.tours\/tours\/fixture\.html">/);
});
