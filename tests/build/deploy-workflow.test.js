// The deploy workflow publishes the live site, so its safety rules are checked here, not left to memory.
// js-yaml reads the file the same way GitHub does, so a typo that breaks the workflow fails this test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const file = fileURLToPath(new URL("../../.github/workflows/deploy.yml", import.meta.url));
const text = readFileSync(file, "utf8");
const workflow = yaml.load(text);
// "on" is a YAML keyword that some parsers turn into true, so read it either way.
const triggers = workflow.on ?? workflow[true];
const steps = (job) => workflow.jobs[job].steps;

test("deploys only on a push to main, or by hand", () => {
  assert.deepEqual(Object.keys(triggers).sort(), ["push", "workflow_dispatch"]);
  assert.deepEqual(triggers.push.branches, ["main"]);
  assert.equal(workflow.jobs.build.if, "github.ref == 'refs/heads/main'");
});

test("tests, builds and uploads _site before it deploys", () => {
  const runs = steps("build").map((step) => step.run).filter(Boolean);
  assert.deepEqual(runs, ["make test-unit", "make build", "make test-build"]);
  const upload = steps("build").find((step) => step.uses?.startsWith("actions/upload-pages-artifact"));
  assert.equal(upload.with.path, "_site");
  assert.equal(workflow.jobs.deploy.needs, "build");
  assert.match(steps("deploy")[0].uses, /^actions\/deploy-pages@/);
});

test("runs the placeholder check, so unfinished text can't go live", () => {
  const build = steps("build").find((step) => step.run === "make test-build");
  assert.equal(build.env.RELEASE_CHECK, "1");
});

test("only the deploy job can write, and only what Pages needs", () => {
  assert.deepEqual(workflow.permissions, { contents: "read" });
  assert.equal(workflow.jobs.build.permissions, undefined);
  assert.deepEqual(workflow.jobs.deploy.permissions, { pages: "write", "id-token": "write" });
});

test("never cancels a deploy that is running", () => {
  assert.equal(workflow.concurrency["cancel-in-progress"], false);
});

test("does not read secrets, and doesn't paste untrusted text into a command", () => {
  assert.doesNotMatch(text, /secrets\./);
  assert.doesNotMatch(text, /github\.event\./);
});
