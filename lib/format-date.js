// How a date from the tour data is shown to visitors.

/**
 * "2026-12-10" (as written in a tour file) becomes "10/12/2026" (as read in Israel).
 * It only rearranges the text. Turning it into a Date object first would bring in time zones,
 * which can move a date to the day before.
 * The tour check (lib/validate-tours.js) has already made sure the input is a real YYYY-MM-DD date.
 */
export function displayDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}
