// Unit tests for the branch name and PR title rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkConventions } from "../../scripts/check-conventions.mjs";

const ok = [
  ["story into the version branch", "release/v3.0", "feature/MT-3-pre-merge-gate", "feat(ci): add the gate (MT-3)"],
  ["two keys", "release/v3.0", "bugfix/MT-20-lock-file", "fix(build): repair install (MT-20, MT-3)"],
  ["sync of main", "release/v3.0", "chore/MT-18-sync-main", "chore: sync main into release/v3.0 (MT-18)"],
  ["release", "main", "release/v3.0", "release: v3.0 (MT-1)"],
  ["hotfix", "main", "hotfix/MT-18-featured-tour-count", "fix(tours): count (MT-18)"],
  ["tour content without a key", "main", "content/mar-saba-june", "feat(tours): open a Mar Saba date"],
];

const bad = [
  ["no Jira key", "release/v3.0", "feature/MT-3-x", "feat: add something", /Jira key/],
  ["not a conventional title", "release/v3.0", "feature/MT-3-x", "Add something (MT-3)", /type\(scope\)/],
  ["branch without a key", "release/v3.0", "feature/add-something", "feat: x (MT-3)", /can't target/],
  ["feature straight into main", "main", "feature/MT-3-x", "feat: x (MT-3)", /can't target main/],
  ["content into a version branch", "release/v3.0", "content/mar-saba", "feat: x (MT-3)", /can't target/],
  ["content without a conventional title", "main", "content/mar-saba", "new date", /type\(scope\)/],
  ["unknown target", "feature/MT-3-x", "feature/MT-4-y", "feat: y (MT-4)", /must target/],
];

for (const [name, base, branch, title] of ok) {
  test(`accepts: ${name}`, () => assert.deepEqual(checkConventions({ base, branch, title }), []));
}

for (const [name, base, branch, title, message] of bad) {
  test(`rejects: ${name}`, () => {
    const errors = checkConventions({ base, branch, title });
    assert.equal(errors.length, 1);
    assert.match(errors[0], message);
  });
}
