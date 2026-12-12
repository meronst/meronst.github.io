// Build test: the footer of every page links to both the Facebook page and the Instagram account (MT-42).
// The hand-written pages have their own copy of the footer, so each page is checked.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
let outDir;

before(() => {
  outDir = mkdtempSync(join(tmpdir(), "meron-tours-social-"));
  const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });
});

after(() => rmSync(outDir, { recursive: true, force: true }));

test("every footer links to Facebook and Instagram", () => {
  const footers = readdirSync(outDir, { recursive: true })
    .filter((name) => name.endsWith(".html"))
    .map((name) => ({ name, footer: readFileSync(join(outDir, name), "utf8").match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0] }))
    .filter(({ footer }) => footer);
  assert.ok(footers.length >= 10, "expected the eight hand-written pages and the generated ones");
  for (const { name, footer } of footers) {
    for (const [address, label] of [
      ["https://www.facebook.com/meron.tours", "פייסבוק"],
      ["https://www.instagram.com/meron.tours/", "אינסטגרם"],
    ]) {
      const link = footer.match(new RegExp(`<a href="${address}" target="_blank" rel="noopener">.*?</a>`))?.[0];
      assert.ok(link, `${name}: no link to ${address}`);
      assert.ok(link.endsWith(`</svg>${label}</a>`), `${name}: the link to ${address} should read "${label}"`);
    }
  }
});
