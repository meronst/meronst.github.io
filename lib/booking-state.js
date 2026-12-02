// What a tour's booking box and card show: one of five states (docs/architecture.md section 5).
// The build uses these functions. assets/booking-date.js repeats only the "has the date passed" check
// in the visitor's browser.

/**
 * Today's date in Israel, as "YYYY-MM-DD".
 * The build runs on a server whose clock is in UTC, so "today" there can still be yesterday in Israel.
 * The en-CA locale happens to write dates as YYYY-MM-DD.
 */
export function jerusalemDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * The sales guard: may the registration link be shown?
 * Both settings must be exactly true. (In JavaScript the text "false" counts as true, so "=== true" matters.)
 * preview is for looking at the open state on your own computer.
 */
export function salesAllowed(site, preview = false) {
  return preview || (site.salesOpen === true && site.cancellationPolicyFinal === true);
}

/**
 * @returns {"no-date" | "past" | "sold-out" | "coming-soon" | "open"}
 * The order of the checks is the order of precedence. Dates written YYYY-MM-DD sort like text,
 * so they can be compared with >.
 */
export function bookingState({ date, soldOut, registrationUrl }, { today, allowed }) {
  if (!date) return "no-date";
  if (today > date) return "past"; // on the day of the tour itself it isn't past yet
  if (soldOut === true) return "sold-out";
  if (!allowed || !registrationUrl) return "coming-soon";
  return "open";
}
