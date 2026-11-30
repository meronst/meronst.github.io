// Build test: bad tour data must stop a real Eleventy build, with the file and field named.
// The unit tests check the rules themselves; this one checks that the build actually runs them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));

test("a tour file with a price and an impossible date stops the build", () => {
  const workDir = mkdtempSync(join(root, ".test-src-"));
  const outDir = mkdtempSync(join(tmpdir(), "meron-tours-bad-"));
  try {
    cpSync(join(root, "src"), workDir, { recursive: true });
    writeFileSync(
      join(workDir, "tours", "bad.md"),
      "---\ntitle: x\nlocation: x\nhook: x\norder: 98\nimage:\n  src: /images/tours/tour-mar-saba.jpg\n  alt: x\nprice: 100\ndate: 2026-02-30\n---\n",
    );
    const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
    const build = spawnSync(
      process.execPath,
      [eleventy, `--input=${relative(root, workDir)}`, `--output=${outDir}`, "--quiet"],
      { cwd: root, encoding: "utf8" },
    );
    const output = build.stdout + build.stderr;

    assert.notEqual(build.status, 0, output);
    assert.match(output, /tours\/bad\.md: "price" is not a known field/);
    assert.match(output, /tours\/bad\.md: "date" must be a real date/);
    // Nothing is generated from data that failed the check.
    assert.equal(existsSync(join(outDir, "tours", "bad.html")), false);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
    rmSync(outDir, { recursive: true, force: true });
  }
});
