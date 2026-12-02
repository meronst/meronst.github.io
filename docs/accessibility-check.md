# Accessibility and performance check (S10, MT-11)

Done on 02/12/2026 on the Mar Saba page, the featured page, and a test copy of the site with every booking state.
Target: IS 5568 / WCAG 2.1 AA. Automated checks do not prove compliance: the manual part (bottom) is Meron's.

## Automated, repeated on every PR
| Check | Where |
|---|---|
| axe (WCAG 2.0 and 2.1 A and AA) on the Mar Saba page, the featured page and the breadcrumb | `tests/e2e/tour.spec.js`, `featured.spec.js`, `breadcrumb.spec.js` |
| axe on **every booking state** with sales open: no date, coming soon, open (registration button), sold out (waiting-list button), past. The registration button is reachable with the Tab key and has a visible focus ring | `tests/e2e/booking-states.spec.js` (new) |
| No sideways scrolling at 320 px wide (WCAG reflow), tour page and featured page | `tests/e2e/tour.spec.js` (new) |
| Skip link, headings order, one `h1`, landmarks, `lang="he" dir="rtl"` | `tests/e2e/tour.spec.js`, `tests/build/tour-page.test.js` |
| On a phone the booking box is on the first screen (no jump button, MT-35) | `tests/e2e/tour.spec.js` |
| Gallery pictures load lazily; the hero never does and loads first (`fetchpriority="high"`) | `tests/build/tour-page.test.js` (new) |
| The registration and waiting-list links are checked, not followed | `tests/e2e/booking.spec.js` |

## Measured on the Mar Saba page (phone, 390 px, local server)
- Largest paint 0.37 s, layout shift 0, no sideways scrolling at 390 or 320 px.
- Requests: HTML, `site.css` (38 KB), `tour.css` (6 KB), two small scripts, the hero (308 KB), two logo font files (20 KB). The gallery's eight photos (112-457 KB each) are loaded only when scrolled to.
- **One third-party request: Google Fonts** (bug MT-29, below).
- Touch targets: header and buttons are 42 px or more; footer text links are 25 px tall (above the 24 px minimum of WCAG 2.2, which the law doesn't require yet).

## Found
| Ticket | Finding | Status |
|---|---|---|
| MT-30 | Featured page: the carousel controls stuck out 1 px at 320 px wide with the fallback font | Fixed in this PR, with a regression test |
| MT-29 | Every page loads fonts from Google: a third-party request, which requirements §Performance says tour pages must not have, and it shares the visitor's address with Google | Open. Fix needs the two font families downloaded and served from `fonts/`: needs Meron's OK |
| MT-21 | Footer copyright line contrast on the old pages | Fixed, with a test on all ten pages |
| - | Gallery photos have no alt text, at Meron's request. Screen readers skip them (empty `alt`). IS 5568 expects informative photos to be described | Accepted by Meron, 02/12/2026 |

## Still manual: Meron, before sales open
Nobody can do these for you, and no tool replaces them. Write each failure as a bug ticket.
1. **Keyboard only** (no mouse), on a computer: Tab through the Mar Saba page. Can you reach the menu, the booking button, every link? Is it always clear where the focus is? Does Esc close the phone menu?
2. **Screen reader**, 10 minutes: NVDA on Windows (free) or TalkBack on Android. Listen to the Mar Saba page from the top: title, date, booking box, story, route. Are the hidden section titles read ("הסיפור", "תמונות", "כדאי לדעת")?
3. **The way to the form and back**, on your phone, with a real registration form once sales open: tour page → "להרשמה" → the Google Form → your confirmation message → the PayBox link → back. Is every step clear, and can you get back to the site?
4. **Zoom**: browser at 200% on the Mar Saba page. Is anything cut or overlapping?
5. **Phone, outdoors**: sunlight on a phone screen. Can you read the wine and gold text?
