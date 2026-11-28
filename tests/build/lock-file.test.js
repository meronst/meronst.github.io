// Checks that package-lock.json can be installed on any machine (regression test for MT-20).
// `npm ci` installs exactly what the lock file lists. A stray macOS-only entry made it fail on Windows,
// even though `npm install` (which repairs the list as it goes) still worked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const lock = JSON.parse(readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"));
const packages = Object.entries(lock.packages);

test("lock file has no extraneous packages", () => {
  const stray = packages.filter(([, info]) => info.extraneous).map(([name]) => name);
  assert.deepEqual(stray, []);
});

test("packages limited to one system or processor are optional", () => {
  // A package with "os" or "cpu" can't install everywhere, so npm must be allowed to skip it.
  const blocking = packages
    .filter(([, info]) => (info.os || info.cpu) && !info.optional && !info.devOptional)
    .map(([name]) => name);
  assert.deepEqual(blocking, []);
});
