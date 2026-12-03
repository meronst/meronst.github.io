// Build test: the generated pages load nothing from another website (requirements, performance; MT-29), and no page
// at all loads Google Fonts (MT-37).
// Fonts, styles, scripts and pictures all come from meron.tours. Links people click (the registration form,
// WhatsApp) are not loads, so they are not checked here.
// The full "nothing from another site" check covers the generated pages (the ones that use tour.css).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const SITE = "https://meron.tours";
let outDir;

before(() => {
  outDir = mkdtempSync(join(tmpdir(), "meron-tours-third-party-"));
  const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });
});

after(() => rmSync(outDir, { recursive: true, force: true }));

const isOtherSite = (address) => /^(https?:)?\/\//.test(address) && !address.startsWith(`${SITE}/`) && address !== SITE;

function generatedPages() {
  return readdirSync(outDir, { recursive: true })
    .filter((name) => name.endsWith(".html"))
    .map((name) => ({ name, html: readFileSync(join(outDir, name), "utf8") }))
    .filter(({ html }) => html.includes('href="/assets/tour.css"'));
}

test("generated pages load no stylesheet, font, script, picture or frame from another site", () => {
  const pages = generatedPages();
  assert.ok(pages.length >= 2, "expected the tour page and the featured page");
  const found = [];
  for (const { name, html } of pages) {
    const withoutComments = html.replace(/<!--[\s\S]*?-->/g, "");
    // <link> tags (stylesheets, preload, preconnect), and src= on scripts, pictures, frames and sources.
    for (const [tag] of withoutComments.matchAll(/<link\b[^>]*>/gi)) {
      const href = tag.match(/\shref\s*=\s*"([^"]*)"/i)?.[1];
      if (href && isOtherSite(href)) found.push(`${name}: ${tag}`);
    }
    for (const [tag] of withoutComments.matchAll(/<(script|img|iframe|source|video|audio)\b[^>]*>/gi)) {
      const src = tag.match(/\ssrc\s*=\s*"([^"]*)"/i)?.[1];
      if (src && isOtherSite(src)) found.push(`${name}: ${tag}`);
    }
  }
  assert.deepEqual(found, []);
});

test("no page or stylesheet asks Google for fonts, and every page links our own fonts.css", () => {
  const files = readdirSync(outDir, { recursive: true }).filter((name) => /\.(html|css)$/.test(name));
  for (const name of files) {
    const text = readFileSync(join(outDir, name), "utf8");
    assert.doesNotMatch(text, /fonts\.(googleapis|gstatic)\.com/, name);
    // Pages that use a site stylesheet need the fonts: small redirect or verification files have none.
    if (name.endsWith(".html") && /href="[^"]*(site|tour)\.css"/.test(text)) assert.match(text, /href="\/assets\/fonts\.css"/, name);
  }
});

test("the stylesheets of the generated pages load no font or file from another site", () => {
  const found = [];
  for (const file of ["assets/tour.css", "assets/fonts.css"]) {
    const css = readFileSync(join(outDir, file), "utf8");
    if (/@import/i.test(css)) found.push(`${file}: @import`);
    for (const [, address] of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      if (isOtherSite(address)) found.push(`${file}: ${address}`);
    }
  }
  assert.deepEqual(found, []);
});

test("every font file that fonts.css names is published, and is a woff2 file", () => {
  const css = readFileSync(join(outDir, "assets/fonts.css"), "utf8");
  const files = [...css.matchAll(/url\(\/(fonts\/[^)]+)\)/g)].map((match) => match[1]);
  assert.equal(files.length, 4, "Assistant and Frank Ruhl Libre, each in Hebrew and Latin");
  for (const file of files) {
    assert.equal(readFileSync(join(outDir, file)).subarray(0, 4).toString("latin1"), "wOF2", file);
  }
});

test("the font licences travel with the fonts", () => {
  for (const file of ["fonts/OFL-assistant.txt", "fonts/OFL-frank-ruhl-libre.txt"]) {
    assert.match(readFileSync(join(outDir, file), "utf8"), /SIL OPEN FONT LICENSE/i, file);
  }
});
