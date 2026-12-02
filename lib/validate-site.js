// Checks the site-wide settings (src/_data/site.json) before the build, like lib/validate-tours.js does for tours.
// The waiting-list address is required: the sold-out state shows a button to it, so a wrong one would break
// a page that only appears on the day a tour fills up.
import { isGoogleFormAddress } from "./validate-tours.js";

/** Returns a list of problems (empty when everything is fine). */
export function validateSite(site) {
  const errors = [];
  if (!isGoogleFormAddress(site.waitlistUrl)) {
    errors.push('src/_data/site.json: "waitlistUrl" must be the https:// address of a Google Form (forms.gle/... or docs.google.com/forms/...)');
  }
  for (const name of ["salesOpen", "cancellationPolicyFinal"]) {
    if (typeof site[name] !== "boolean") errors.push(`src/_data/site.json: "${name}" must be true or false`);
  }
  return errors;
}
