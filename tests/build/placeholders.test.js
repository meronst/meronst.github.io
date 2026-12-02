// Release check: no published tour page may still contain placeholder text.
// Placeholders are fine while a version is being built, so this runs only when RELEASE_CHECK=1,
// which the pre-merge gate sets for pull requests into main (the live site).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const MARKER = "[להשלמה]";

test("no placeholder text on a page headed for the live site", { skip: process.env.RELEASE_CHECK !== "1" }, () => {
  const outDir = mkdtempSync(join(tmpdir(), "meron-tours-release-"));
  try {
    const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
    execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });
    const unfinished = readdirSync(outDir, { recursive: true })
      .filter((name) => name.endsWith(".html"))
      .filter((name) => readFileSync(join(outDir, name), "utf8").includes(MARKER));
    assert.deepEqual(unfinished, [], `Replace the ${MARKER} text before this reaches main`);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
