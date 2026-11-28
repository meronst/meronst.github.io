// Build test: every local link, image, script and stylesheet in the built pages points to a published file,
// and every address in the sitemap exists. It builds into its own temporary folder.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const SITE = "https://meron.tours";
let outDir;

before(() => {
  outDir = mkdtempSync(join(tmpdir(), "meron-tours-links-"));
  const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });
});

after(() => rmSync(outDir, { recursive: true, force: true }));

// Does this site address lead to a published file? A folder address means its index.html.
function isPublished(pathname) {
  let file = join(outDir, decodeURIComponent(pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  return existsSync(file);
}

test("local links and files used by the pages exist", () => {
  const pages = readdirSync(outDir, { recursive: true }).filter((name) => name.endsWith(".html"));
  assert.ok(pages.length > 0);
  const broken = [];
  for (const page of pages) {
    const pageUrl = new URL(relative(outDir, join(outDir, page)).split(sep).join("/"), `${SITE}/`);
    const html = readFileSync(join(outDir, page), "utf8")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (script) => script.slice(0, script.indexOf(">") + 1));
    for (const [, , value] of html.matchAll(/\s(href|src)\s*=\s*"([^"]*)"/g)) {
      const target = new URL(value, pageUrl); // resolves "../x" and "x" against the page's own address
      if (target.origin !== SITE) continue; // other sites, tel:, mailto:
      if (!isPublished(target.pathname)) broken.push(`${page} -> ${value}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("every sitemap address exists", () => {
  const sitemap = readFileSync(join(outDir, "sitemap.xml"), "utf8");
  const addresses = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  assert.ok(addresses.length > 0);
  const broken = addresses.filter((a) => new URL(a).origin !== SITE || !isPublished(new URL(a).pathname));
  assert.deepEqual(broken, []);
});
