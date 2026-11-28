// RTL check: fails when new code uses "physical" left/right styling instead of CSS logical properties.
// The site is Hebrew (right-to-left). `margin-inline-start` follows the text direction; `margin-left` does not.
//
// Part of the pre-merge gate (`make rtl-check`). Only lines added or changed since the base branch are reported,
// because assets/site.css already has older physical declarations.
// To allow a line on purpose, put the marker rtl-ok in a comment on that line.
//
// A plain grep isn't enough: it would flag comments that explain this rule, and words like "right-to-left".
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";

const STYLE_FILES = [".css", ".scss"];
const MARKUP_FILES = [".html", ".njk"];
const SCRIPT_FILES = [".js", ".mjs", ".jsx", ".ts", ".tsx"];

// A CSS property must start a declaration: at the start of the text or after { ; a quote or a space.
const CSS_RULES = [
  /(?<=^|[{;"'\s])(?:margin|padding)-(?:left|right)\s*:/g,
  /(?<=^|[{;"'\s])border-(?:left|right)(?:-(?:width|style|color))?\s*:/g,
  /(?<=^|[{;"'\s])border-(?:top|bottom)-(?:left|right)-radius\s*:/g,
  /(?<=^|[{;"'\s])(?:left|right)\s*:/g,
  /(?<=^|[{;"'\s])(?:text-align|float|clear)\s*:\s*(?:left|right)\b/g,
];

// Utility classes (Tailwind style) with a physical side. Spacing and position classes need a real value
// (4, 1/2, px, auto, full, [3px]), so an ordinary class name like "right-to-left-note" is not flagged.
const CLASS_RULE =
  /^(?:(?:ml|mr|pl|pr|left|right|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-(?:\d[\d./]*|px|auto|full|\[.*\]|\(.*\))|(?:text|float|clear)-(?:left|right)|(?:border|rounded)-(?:l|r|tl|tr|bl|br)(?:-(?:\d+|none|sm|md|lg|xl|2xl|3xl|full|\[.*\]))?)$/;

// Style properties written in JavaScript, such as element.style.marginLeft or { textAlign: "left" }.
const SCRIPT_RULES = [
  /\b(?:margin|padding)(?:Left|Right)\b/g,
  /\bborder(?:Left|Right)(?:Width|Style|Color)?\b/g,
  /\bborder(?:Top|Bottom)(?:Left|Right)Radius\b/g,
  /\b(?:textAlign|cssFloat)\s*[:=]\s*["'`](?:left|right)["'`]/g,
];

// Replaces every character except line breaks with a space, so line numbers stay the same.
const blank = (text) => text.replace(/[^\n]/g, " ");

// Removes comments. Strings are matched too (and kept), so "https://..." isn't mistaken for a comment.
function blankComments(text, type) {
  let result = text;
  if (MARKUP_FILES.includes(type)) {
    result = result.replace(/<!--[\s\S]*?-->|\{#[\s\S]*?#\}/g, blank);
    // CSS comments only count inside <style> blocks and style attributes.
    return result.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (match, open, css, close) =>
      open + css.replace(/\/\*[\s\S]*?\*\//g, blank) + close,
    );
  }
  const tokens = SCRIPT_FILES.includes(type)
    ? /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g
    : type === ".scss"
      ? /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|url\([^)]*\))|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g
      : /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\/\*[\s\S]*?\*\//g;
  return result.replace(tokens, (match, kept) => (kept === undefined ? blank(match) : match));
}

// The parts of a markup file that hold CSS. Ordinary page text is never checked.
function cssRegions(text) {
  const regions = [];
  for (const m of text.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) {
    regions.push({ start: m.index + m[1].length, value: m[2] });
  }
  for (const m of text.matchAll(/(?<=\s)(style\s*=\s*)(["'])([\s\S]*?)\2/gi)) {
    regions.push({ start: m.index + m[1].length + 1, value: m[3] });
  }
  return regions;
}

/**
 * Returns the violations in one file as { line, match } objects.
 * Pure function: no file or Git access, so it is easy to unit test.
 */
export function findViolations(text, file) {
  const type = extname(file).toLowerCase();
  if (![...STYLE_FILES, ...MARKUP_FILES, ...SCRIPT_FILES].includes(type)) return [];

  const source = text.replace(/\r\n/g, "\n");
  const code = blankComments(source, type);
  const found = []; // { index, match }

  const scan = (value, start, rules) => {
    for (const rule of rules) {
      for (const m of value.matchAll(rule)) found.push({ index: start + m.index, match: m[0] });
    }
  };

  if (STYLE_FILES.includes(type)) scan(code, 0, CSS_RULES);
  if (MARKUP_FILES.includes(type)) for (const region of cssRegions(code)) scan(region.value, region.start, CSS_RULES);
  if (SCRIPT_FILES.includes(type)) scan(code, 0, SCRIPT_RULES);

  // class="..." / className="..." values
  for (const attribute of code.matchAll(/\b(class(?:Name)?\s*=\s*)(["'])([\s\S]*?)\2/g)) {
    const valueStart = attribute.index + attribute[1].length + 1;
    for (const word of attribute[3].matchAll(/\S+/g)) {
      // Strip variants and modifiers first: "md:!-ml-4" is checked as "ml-4".
      const name = word[0].split(":").pop().replace(/^[!-]+/, "");
      if (CLASS_RULE.test(name)) found.push({ index: valueStart + word.index, match: word[0] });
    }
  }

  const lines = source.split("\n");
  return found
    .map(({ index, match }) => ({ line: code.slice(0, index).split("\n").length, match: match.trim() }))
    .filter(({ line }) => !lines[line - 1].includes("rtl-ok"))
    .sort((a, b) => a.line - b.line);
}

/**
 * Reads `git diff --unified=0` output and returns a Map of file -> Set of added or changed line numbers.
 */
export function changedLines(diff) {
  const files = new Map();
  let current = null;
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ ")) {
      current = line.startsWith("+++ b/") ? line.slice(6).trimEnd() : null; // null: the file was deleted
    } else if (current && line.startsWith("@@")) {
      // "@@ -10,2 +12,3 @@" means 3 lines starting at line 12 in the new version.
      const [, start, count = "1"] = line.match(/\+(\d+)(?:,(\d+))?/);
      if (!files.has(current)) files.set(current, new Set());
      for (let i = 0; i < Number(count); i++) files.get(current).add(Number(start) + i);
    }
  }
  return files;
}

function main() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  // In CI, RTL_BASE is the PR's target branch. Locally it defaults to the current version branch.
  const base = process.env.RTL_BASE || "origin/release/v3.0";
  const from = git("merge-base", base, "HEAD").trim();
  // Compare with the working folder, so uncommitted edits are checked too (new files must be `git add`ed).
  const diff = git("-c", "core.quotepath=off", "diff", "--unified=0", "--no-color", "--no-ext-diff", from);

  let count = 0;
  for (const [file, lines] of changedLines(diff)) {
    // tests/ holds forbidden examples on purpose.
    if (file.startsWith("tests/")) continue;
    for (const violation of findViolations(readFileSync(file, "utf8"), file)) {
      if (!lines.has(violation.line)) continue;
      console.error(`${file}:${violation.line}  ${violation.match}`);
      count++;
    }
  }

  if (count > 0) {
    console.error(`\nRTL check failed: ${count} physical left/right style(s). Use logical properties`);
    console.error("(margin-inline-start, inset-inline-end, text-align: start), or add rtl-ok if it is intended.");
    process.exit(1);
  }
  console.log(`RTL check passed (changes since ${base}).`);
}

// Run only when called from the command line, not when a test imports this file.
if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
