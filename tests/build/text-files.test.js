// Regression test for MT-19: lectures.html had 1,537 NUL bytes after </html>, which made Git treat it as a binary file.
// No published text file (page, style, script, text) may contain a NUL byte.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { copyList } from "../../lib/copy-list.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const TEXT = /\.(html|css|js|svg|txt|xml|json|md)$/i;

/** Every file named by the copy list, going into folders. */
function publishedFiles(path) {
  const full = join(root, path);
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length).replaceAll("\\", "/").replace(/^\//, ""));
}

test("no published text file contains a NUL byte", () => {
  const bad = copyList
    .flatMap(publishedFiles)
    .filter((file) => TEXT.test(file))
    .filter((file) => readFileSync(join(root, file)).includes(0));
  assert.deepEqual(bad, [], "These files contain NUL bytes: cut them off after the closing tag");
});

test("every published page ends right after its closing html tag", () => {
  const bad = copyList
    .flatMap(publishedFiles)
    .filter((file) => file.endsWith(".html"))
    .filter((file) => !/<\/html>\s*$/i.test(readFileSync(join(root, file), "utf8")));
  assert.deepEqual(bad, []);
});
