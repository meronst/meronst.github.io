// Unit tests for the bold formatting of a card's text (lib/rich-text.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { boldText } from "../../lib/rich-text.js";

test("**words** become bold, each pair on its own", () => {
  assert.equal(boldText("a **b** c **d**"), "a <strong>b</strong> c <strong>d</strong>");
});

test("HTML is shown as text, also inside bold", () => {
  assert.equal(boldText(`**<b>** & "x" 'y'`), "<strong>&lt;b&gt;</strong> &amp; &quot;x&quot; &#39;y&#39;");
});

test("a lone pair of stars stays as it was typed", () => {
  assert.equal(boldText("2 ** 3"), "2 ** 3");
});
