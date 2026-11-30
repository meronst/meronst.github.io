// Build test for the tour template, using a made-up tour with "hostile" content.
// It copies src/ to a temporary folder, adds the made-up tour there, and builds that copy.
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
  - תחנה
bring:
  - מים
suitability: לכולם
---
## כותרת בסיפור

פסקה עם **הדגשה** ועם {{ סוגריים }}.

<script>alert(4)</script>
`;

let workDir;
let html;

before(() => {
  // Inside the project, because Eleventy expects its input folder to be under the folder it runs in.
  workDir = mkdtempSync(join(root, ".test-src-"));
  cpSync(join(root, "src"), workDir, { recursive: true });
  writeFileSync(join(workDir, "tours", "fixture.md"), fixture);
  const outDir = mkdtempSync(join(tmpdir(), "meron-tours-tour-"));
  try {
    const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
    execFileSync(process.execPath, [eleventy, `--input=${relative(root, workDir)}`, `--output=${outDir}`, "--quiet"], {
      cwd: root,
    });
    html = readFileSync(join(outDir, "tours", "fixture.html"), "utf8");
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

test("all four detail chips are shown", () => {
  assert.equal(html.match(/class="tour-chip"/g).length, 4);
});

test("the page is Hebrew, right to left, with its own address", () => {
  assert.match(html, /<html lang="he" dir="rtl">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/meron\.tours\/tours\/fixture\.html">/);
});
