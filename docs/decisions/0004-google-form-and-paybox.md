# ADR 0004 — Registration by Google Form and payment by PayBox, not Tickchak

Status: accepted, 02/12/2026 (Meron's decision). Replaces [ADR 0001](0001-ticketing-provider.md). [ADR 0003](0003-booking-by-link.md) still
applies in one respect: the booking box links out, with no third-party script on our pages.

## Context
ADR 0001 chose Tickchak for capacity, automatic sold out, reminders and the attendee list, at 5% per ticket. Tickchak
insisted on the 5% fee, and Meron decided that it is too much for his public tours. Before v3.0, registration was a Google
Form and a PayBox payment link.

## Options considered
| | Tickchak link (ADR 0003) | Google Form + PayBox |
|---|---|---|
| Fee | 5% per ticket | no ticketing-platform fee; PayBox's own terms still to be checked (M4) |
| Capacity and sold out | automatic | Meron counts the form's responses and sets `soldOut` |
| Payment matched to registration | automatic | by hand, as before v3.0 |
| SMS ticket, reminder, attendee list | yes | the form's responses; reminders by hand |
| Our page | one link | one link |

## Decision
- Each tour with an open date has its own registration Google Form. The booking box links to it (`registrationUrl`).
- The form's confirmation message leads to the PayBox payment link. The payment address is never on meron.tours.
- One waiting-list Google Form serves all tours. It asks which tour (`waitlistUrl` in `site.json`).
- Everything else in the v3.0 design stays: the five booking states, the sales guard, the `soldOut` flag.

## Consequences
- Matching payments to registrations, counting places and sending reminders are manual again. Requirements §1 set out to
  remove the matching; for now it stays.
- Prices and the number of places live in the form and the PayBox link, never in the tour data (`price`, `capacity` and
  `maxTickets` are still rejected).
- The repository is public, so a form address in a tour file is public once it is pushed. The sales guard hides the link
  on our page, not in the repository. A tour file gets its `registrationUrl` only when sales are about to open.
- The registration form is reachable by anyone who has its address. The cancellation policy and a purpose line for the
  personal details must be on the form itself, and the receipt question (M4) answered, before the address is shared.
- The Tickchak-specific checks are gone: native waiting list, sold-out display, Tickchak's domain.
- Moving to a ticketing platform later changes only the address in the tour file and the checks in `lib/validate-tours.js`.
