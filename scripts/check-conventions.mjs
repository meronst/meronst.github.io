// Conventions check: the branch name and PR title must follow the project rules.
// Part of the pre-merge gate. The workflow passes the PR details in the environment variables
// PR_BASE (target branch), PR_BRANCH (source branch) and PR_TITLE.
import { pathToFileURL } from "node:url";

const SLUG = "[a-z0-9]+(?:[.-][a-z0-9]+)*";

// Which source branches may target which branch.
const WORK_BRANCH = new RegExp(`^(?:feature|bugfix|hotfix|refactor|chore|docs)/MT-\\d+-${SLUG}$`);
const RELEASE_BRANCH = /^release\/v\d+\.\d+$/;
const HOTFIX_BRANCH = new RegExp(`^hotfix/MT-\\d+-${SLUG}$`);
const CONTENT_BRANCH = new RegExp(`^content/${SLUG}$`);

// "type(scope): description", the format of conventional commits.
const CONVENTIONAL = /^(?:feat|fix|refactor|test|docs|chore|style|perf|release)(?:\([a-z0-9-]+\))?: \S.*$/;
// One or more Jira keys at the end: (MT-3) or (MT-3, MT-20)
const JIRA_KEYS = / \(MT-\d+(?:, MT-\d+)*\)$/;

/** Returns a list of problems; an empty list means the PR follows the rules. */
export function checkConventions({ base, branch, title }) {
  const errors = [];
  const isContent = base === "main" && CONTENT_BRANCH.test(branch);

  if (base === "main") {
    if (!isContent && !RELEASE_BRANCH.test(branch) && !HOTFIX_BRANCH.test(branch)) {
      errors.push(`Branch "${branch}" can't target main. Use release/vX.Y, hotfix/MT-<n>-desc or content/<slug>.`);
    }
  } else if (RELEASE_BRANCH.test(base)) {
    if (!WORK_BRANCH.test(branch)) {
      errors.push(`Branch "${branch}" can't target ${base}. Use e.g. feature/MT-<n>-short-desc or bugfix/MT-<n>-short-desc.`);
    }
  } else {
    errors.push(`PRs must target main or release/vX.Y, not "${base}".`);
  }

  if (!CONVENTIONAL.test(title)) {
    errors.push(`Title "${title}" is not in the form "type(scope): description".`);
  }
  // Tour content PRs don't need a ticket (decided 28/11/2026).
  if (!isContent && !JIRA_KEYS.test(title)) {
    errors.push(`Title "${title}" must end with a Jira key, e.g. (MT-3).`);
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { PR_BASE = "", PR_BRANCH = "", PR_TITLE = "" } = process.env;
  const errors = checkConventions({ base: PR_BASE, branch: PR_BRANCH, title: PR_TITLE });
  if (errors.length > 0) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log("Branch name and PR title are fine.");
}
