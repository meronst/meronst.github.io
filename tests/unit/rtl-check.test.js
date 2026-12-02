// Unit tests for the RTL checker: what must pass and what must fail.
import assert from "node:assert/strict";
import { test } from "node:test";
import { changedLines, findViolations } from "../../scripts/rtl-check.mjs";

const matches = (text, file) => findViolations(text, file).map((v) => v.match);

const passing = [
  ["CSS comment", "a.css", "/* never use margin-left: here */\n.a { margin-inline-start: 1px; }"],
  ["multi-line CSS comment", "a.css", "/*\n  left: 0;\n*/"],
  ["HTML comment", "a.html", '<!-- class="ml-4" style="left: 0" -->'],
  ["template comment", "a.njk", '{# class="ml-4" #}'],
  ["JavaScript comments", "a.js", "// marginLeft is not allowed\n/* textAlign: 'left' */"],
  ["the words right-to-left", "a.html", "<p>Hebrew is right-to-left. Turn left: there.</p>"],
  ["right-to-left in a class", "a.html", '<p class="right-to-left-note rtl">x</p>'],
  ["URL", "a.css", '.a { background: url("https://example.com/left.png"); }'],
  ["rtl-ok marker", "a.css", ".a { left: 0; } /* rtl-ok: centred */"],
  ["rtl-ok on a class", "a.html", '<i class="ml-4"></i> <!-- rtl-ok -->'],
  ["logical properties", "a.css", ".a { inset-inline-end: 0; text-align: start; padding-block: 2px; }"],
  ["logical utility classes", "a.html", '<i class="ms-4 pe-2 text-start border-b rounded-lg"></i>'],
  ["unrelated file type", "a.md", "margin-left: 0"],
];

const failing = [
  ["ml-4", "a.html", '<i class="ml-4"></i>'],
  ["md:text-right", "a.html", '<i class="md:text-right"></i>'],
  ["negative class with variants", "a.jsx", '<i className="hover:!-mr-2" />'],
  ["side border class", "a.html", '<i class="border-l-2"></i>'],
  ["margin-left:", "a.css", ".a { margin-left: 1px; }"],
  ["positioning", "a.css", ".a { position: absolute; right: 0; }"],
  ["text-align", "a.css", ".a{text-align:left}"],
  ["style block", "a.html", "<style>\n.a { padding-right: 2px; }\n</style>"],
  ["style attribute", "a.njk", '<i style="float: left"></i>'],
  ["marginLeft", "a.tsx", "const s = { marginLeft: 4 };"],
  ["textAlign in script", "a.js", 'el.style.textAlign = "right";'],
  ["code after a URL string", "a.js", 'const u = "https://x.test"; el.style.paddingLeft = 0;'],
];

for (const [name, file, text] of passing) {
  test(`allows: ${name}`, () => assert.deepEqual(matches(text, file), []));
}

for (const [name, file, text] of failing) {
  test(`rejects: ${name}`, () => assert.equal(matches(text, file).length, 1));
}

test("reports the line number, also with Windows line endings", () => {
  const css = "/* one\r\ntwo */\r\n.a {\r\n  left: 0;\r\n}\r\n";
  assert.deepEqual(findViolations(css, "a.css"), [{ line: 4, match: "left:" }]);
});

test("reads added and changed line numbers from a diff", () => {
  const diff = [
    "+++ b/a.css",
    "@@ -1 +1 @@",
    "@@ -9,0 +10,2 @@",
    "@@ -20,2 +22,0 @@",
    "+++ /dev/null",
    "@@ -1,3 +0,0 @@",
  ].join("\n");
  assert.deepEqual([...changedLines(diff)].map(([f, l]) => [f, [...l]]), [["a.css", [1, 10, 11]]]);
});
