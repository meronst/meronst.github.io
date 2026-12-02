# meron.tours v3.0 — Requirements

Status: approved, 27/11/2026. Changed 30/11/2026: booking by link ([ADR 0003](decisions/0003-booking-by-link.md)). Changed 02/12/2026: a Google Form and PayBox replace Tickchak ([ADR 0004](decisions/0004-google-form-and-paybox.md))

## 1. Purpose
Let people find a specific public tour on meron.tours, read about it on a dedicated page, and register and pay through a short
path from that page: the registration form, then PayBox. Meron still matches payments to registrations by hand
([ADR 0004](decisions/0004-google-form-and-paybox.md)).

## 2. Users and roles
| Role | Who | Needs |
|---|---|---|
| Visitor / buyer | Individuals and families joining an open tour | Understand the tour, see the date, register and pay fast on a phone |
| Organization buyer | Welfare managers, schools, senior clubs, Scout coordinators | Not online payment: a clear path to a quote/contact for a private group |
| Owner | Meron | Publish a tour by adding one data entry; see who registered (the form's responses) |

## 3. Scope decisions (agreed)
- Online payment for **open public tours only** (fixed date, price per person, limited places). Private/company groups keep the quote/contact form.
- Registration is a **Google Form** per tour; payment is a **PayBox** link that the form's confirmation message leads to. The site links to the form. No payment or personal data touches meron.tours. (Tickchak, chosen on 27/11/2026, was dropped on 02/12/2026 over its 5% fee: [ADR 0004](decisions/0004-google-form-and-paybox.md).)
- Registration and payment are **two steps**: the form (name, phone, number of participants), then PayBox.
- One **page template + one data file per tour**. Adding a tour = adding one entry; the page is generated from it.
- Site stays **static on GitHub Pages**. No backend in v3.0.

## 4. Features
### F1 — Dedicated tour page (template)
- URL per tour: `/tours/<slug>.html` (e.g. `/tours/emek-haela.html`).
- Sections: hero image + title, detail chips (date, time, meeting point, difficulty/distance, age), the story, route of the day
  (optional: left out when the story already describes the day), gallery, "what to know" (what to bring, suitability, cancellation policy — see §8), booking box, "private group? request a quote" link.
- Desktop: booking box in the side column. Phone: booking box directly under the title.
- SEO: unique `<title>`, description, Open Graph image per tour; tour added to `sitemap.xml`.

### F2 — Registration box
- A "להרשמה" button that opens the tour's registration Google Form. Each tour has its own address (`registrationUrl`).
- The button says "להרשמה ותשלום" (Meron, 03/12/2026; before that a line "לחצו לתשלום והרשמה" sat under it). The box title "הרשמה" is read by screen readers only. No third-party script or frame is loaded on meron.tours.
- The price lives **only in the form and the PayBox link**; the page does not duplicate it.
- The form's confirmation message holds the PayBox link. The payment address is not on our site.
- The form carries the cancellation policy and a purpose line for the personal details (§8).

### F3 — Max places and sold out
- Meron counts the registrations in the form's responses. When the places are gone he sets `soldOut` and republishes.
- The tour page then shows a clear "אזלו המקומות" state and the waiting-list option (F4). The flag never holds a seat count or capacity.
- Until it is set, the button still leads to the form. Meron can also stop the form from accepting responses.

### F4 — Waiting list
- When a tour is sold out, the visitor can join a waiting list (name, phone, number of places, which tour).
- One **Google Form** serves all tours (`waitlistUrl` in `site.json`). It is offered on the page only when the tour is sold out, with a purpose line.
- Meron is notified of each waiting-list entry and offers freed places manually (in order of signup).

### F5 — Tour listing integration
- "סיורים נבחרים" (`/tours/featured.html`) cards link to the dedicated page; cards for tours with an open date show the date and a "להרשמה" badge.
- Past tours: page stays online (SEO), booking box replaced by "הסיור התקיים — רוצים לשמוע על המועד הבא?" + WhatsApp/contact link.

### F6 — Publishing a tour (owner flow)
1. Create the event's registration Google Form (price, cancellation policy and purpose line in it; the PayBox link in its confirmation message).
2. Add one data entry (slug, title, date, time, meeting point, difficulty, story, optional route, images, optional `soldOut`; the form's address when sales open).
3. Build/publish → page live, listed on the featured page and in the sitemap.

## 5. Non-functional
- Hebrew, RTL-first; CSS logical properties; fonts as in the current site (Assistant, Frank Ruhl Libre).
- Mobile-first: booking reachable without scrolling past the hero on a phone viewport.
- Accessibility: IS 5568 / WCAG 2.1 AA for everything we build (the Google Form and PayBox are theirs, but we check the way to them and back on a phone).
- Privacy: meron.tours collects no personal data for bookings. The registration and waiting-list forms collect name and phone (and the number of places), with a purpose line; waiting-list details are deleted after the tour date.
- Performance: tour pages load no third-party code.
- No secrets in the repo.

## 6. Out of scope (v3.0)
- Our own backend, database or live seat counter.
- Online payment for private/company groups, lectures, or deposits.
- Coupons or discount logic.

## 7. Decisions on the Phase 1 questions (27/11/2026)
| # | Question | Decision |
|---|---|---|
| 1 | Waiting list | Tickchak's own list if it has one; otherwise a Google Form (F4) |
| 2 | Who pays the 5% | Meron. No service fee for the buyer |
| 3 | Tax receipt and terminal | Decided after checking with Tickchak and the accountant (§8) |
| 4 | Refund/cancellation policy | Placeholder for now; final text is required before sales open (§8) |
| 5 | Sold-out state | Check Tickchak's page; keep an optional `soldOut` flag in the tour data (F3) |
| 6 | Pilot tour | "טרק האורות של מר-סבא" (Mar Saba lights trek) |

Rows 1, 2, 3 and 5 were about Tickchak. On 02/12/2026 ADR 0004 replaced it: the waiting list is a Google Form, there is no platform fee, and the receipt question (§8) is now about PayBox.

## 8. To settle before the pilot goes on sale
These don't block Phase 2.
- [x] Waiting list: a Google Form (received 02/12/2026).
- [x] Registration: a Google Form per tour, whose confirmation message leads to PayBox (Meron, 02/12/2026).
- [x] Receipts: Meron issues them himself (02/12/2026). Refunds go through PayBox; the cancellation text already says the clearing fee is kept in some cases.
- [x] The registration form states the cancellation policy and a purpose line for the personal details (Meron, 03/12/2026).
- [x] Refund/cancellation policy: Meron's text is on the pages and he accepted it on 02/12/2026 ("OK for now"), without a separate legal check, so `cancellationPolicyFinal` is `true`. The same text still goes on each registration form, which can be reached without our site.
