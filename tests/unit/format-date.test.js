// Unit tests for the date shown to visitors (lib/format-date.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { displayDate } from "../../lib/format-date.js";

test("a date from the tour data is shown as dd/MM/yyyy", () => {
  assert.equal(displayDate("2026-12-10"), "10/12/2026");
  assert.equal(displayDate("2027-01-05"), "05/01/2027");
});
