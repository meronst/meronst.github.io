// Unit tests for the five booking states, their order of precedence and the sales guard.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { bookingState, jerusalemDate, salesAllowed } from "../../lib/booking-state.js";

const tour = { date: "2026-12-18", tickchakUrl: "https://tickchak.example/event" };
const on = (today, allowed = true) => ({ today, allowed });

describe("today's date is the date in Israel", () => {
  // In winter Israel is 2 hours ahead of UTC, in summer 3.
  const cases = [
    ["2026-12-18T21:59:00Z", "2026-12-18"],
    ["2026-12-18T22:00:00Z", "2026-12-19"],
    ["2027-07-01T20:59:00Z", "2027-07-01"],
    ["2027-07-01T21:00:00Z", "2027-07-02"],
  ];
  for (const [instant, expected] of cases) {
    test(`${instant} is ${expected}`, () => assert.equal(jerusalemDate(new Date(instant)), expected));
  }
});

describe("booking states", () => {
  test("on the day of the tour it isn't past yet, and the day after it is", () => {
    assert.equal(bookingState(tour, on("2026-12-18")), "open");
    assert.equal(bookingState(tour, on("2026-12-19")), "past");
  });

  test("dates are compared across months and years", () => {
    assert.equal(bookingState(tour, on("2026-02-28")), "open");
    assert.equal(bookingState(tour, on("2027-01-01")), "past");
  });

  test("without a date there is nothing to book, whatever else the file says", () => {
    assert.equal(bookingState({ soldOut: false }, on("2026-12-01")), "no-date");
  });

  test("coming soon: the sales guard is off, or there is no registration address", () => {
    assert.equal(bookingState(tour, on("2026-12-01", false)), "coming-soon");
    assert.equal(bookingState({ date: tour.date }, on("2026-12-01")), "coming-soon");
  });

  test("precedence: past, then sold out, then coming soon, then open", () => {
    const soldOut = { ...tour, soldOut: true };
    assert.equal(bookingState(soldOut, on("2026-12-19", false)), "past");
    assert.equal(bookingState(soldOut, on("2026-12-01", false)), "sold-out");
  });
});

describe("sales guard", () => {
  test("registration is allowed only when both settings are true", () => {
    assert.equal(salesAllowed({ salesOpen: true, cancellationPolicyFinal: true }), true);
    assert.equal(salesAllowed({ salesOpen: true, cancellationPolicyFinal: false }), false);
    assert.equal(salesAllowed({ salesOpen: false, cancellationPolicyFinal: true }), false);
    assert.equal(salesAllowed({}), false);
  });

  test("text that only looks like true doesn't open sales", () => {
    assert.equal(salesAllowed({ salesOpen: "false", cancellationPolicyFinal: "true" }), false);
  });

  test("the local preview shows the link without changing the settings", () => {
    assert.equal(salesAllowed({}, true), true);
  });
});
