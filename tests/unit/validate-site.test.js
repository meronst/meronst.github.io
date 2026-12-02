// Unit tests for the site settings check.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { validateSite } from "../../lib/validate-site.js";

const good = { salesOpen: false, cancellationPolicyFinal: false, waitlistUrl: "https://forms.gle/abc" };

describe("site settings", () => {
  test("valid settings pass", () => assert.deepEqual(validateSite(good), []));

  for (const waitlistUrl of [undefined, "", "https://example.com/form", "http://forms.gle/abc"]) {
    test(`waiting-list address ${waitlistUrl} is rejected`, () => {
      const errors = validateSite({ ...good, waitlistUrl });
      assert.equal(errors.length, 1);
      assert.match(errors[0], /waitlistUrl.*Google Form/);
    });
  }

  test("the sales settings must be true or false, not text that looks like it", () => {
    assert.equal(validateSite({ ...good, salesOpen: "false" }).length, 1);
    assert.equal(validateSite({ ...good, cancellationPolicyFinal: undefined }).length, 1);
  });
});
