// Build test: builds the real site into a temporary folder and checks what would be published.
// It protects the existing pages while the site moves to a generator.
//
// Uses Node's built-in test runner (like Java's JUnit or Python's unittest), so no test library is needed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
let outDir;
let published; // every file in the build output, as "folder/name" paths

// This list is deliberately written out again instead of importing lib/copy-list.js:
// if someone removes an entry from the copy list by mistake, the test must still expect the file.
const requiredFiles = [
  "index.html",
  "about.html",
  "lectures.html",
  "tours.html",
  "tours/companies.html",
  "tours/events.html",
  "tours/featured.html",
  "tours/seniors.html",
  "tours/youth.html",
  "assets/site.css",
  "assets/site.js",
  "fonts/gveret-levin-hebrew.woff2",
  "fonts/gveret-levin-latin.woff2",
  "images/favicon.ico",
  "robots.txt",
  "sitemap.xml",
];

// Files that are in Git, as "folder/name" paths. Optional arguments limit the search to some paths.
function trackedFiles(...paths) {
  return execFileSync("git", ["ls-files", "-z", ...paths], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
}

before(() => {
  outDir = mkdtempSync(join(tmpdir(), "meron-tours-build-"));
  // Run Eleventy through Node itself; calling `npx` from code behaves differently on Windows and Linux.
  const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });
  published = readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split(sep).join("/"));
});

after(() => rmSync(outDir, { recursive: true, force: true }));

test("every required file is published", () => {
  const missing = requiredFiles.filter((file) => !published.includes(file));
  assert.deepEqual(missing, []);
});

test("every HTML page and asset in Git is published", () => {
  const expected = trackedFiles("*.html", "assets", "images", "fonts").filter(
    (file) => !file.startsWith("src/") && !file.startsWith("tests/"),
  );
  const missing = expected.filter((file) => !published.includes(file));
  assert.deepEqual(missing, []);
});

test("copied files are byte-identical to their source", () => {
  const changed = published.filter(
    (file) => !existsSync(join(root, file)) || !readFileSync(join(root, file)).equals(readFileSync(join(outDir, file))),
  );
  assert.deepEqual(changed, []);
});

test("internal files are not published", () => {
  const internal = /^(docs|lib|src|tests|node_modules|\.claude|\.github)\/|\.md$|^(package(-lock)?\.json|eleventy\.config\.js|Makefile|CNAME|\.git.*)$/;
  assert.deepEqual(published.filter((file) => internal.test(file)), []);
});
