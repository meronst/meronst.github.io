# ADR 0003 — Booking by a link to Tickchak, not an embedded form

Status: accepted, 30/11/2026 (merged in PR #37). Tickchak was dropped on 02/12/2026 ([ADR 0004](0004-google-form-and-paybox.md)); the idea of linking out stays

## Context
ADR 0001 chose Tickchak, and the design embedded its form in the tour page. The embed markup was never confirmed: the
script address named by Tickchak's WordPress plugin returned 404 to our page fetcher. The Mar Saba trek is on 18/12/2026,
and the new tour pages go live only with the v3.0 release.

## Options considered
| | Link to the Tickchak page | Embedded form |
|---|---|---|
| Setup | the page's address | embed code, not confirmed |
| Third-party script on our page | none | yes |
| Visitor | leaves meron.tours to register | stays |
| Usable before the v3.0 release | yes: the address can be shared directly | no |

## Decision
Link. Each tour has the address of its own Tickchak page (`tickchakUrl`), and the booking box shows a button to it.

## Consequences
- S8 gets smaller: no embed code, delayed loading or test stub.
- Nothing on our page can show Tickchak's sold-out state. The manual `soldOut` flag is what changes our page.
- The sales guard hides only our link. A Tickchak address that is shared directly sells regardless, so the cancellation
  policy must be on the Tickchak page, and the receipt check (requirements §8) done, before it is shared.
- Prices and ticket limits still live only in Tickchak. Date, time and description now appear in both places.
- An embedded form can be added later without changing page addresses.
