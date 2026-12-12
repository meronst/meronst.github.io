# Changelog

All notable changes to meron.tours. Newest first. Jira keys are in brackets.

## v3.3 — released 12/12/2026

### Added
- The footer of every page links to the Instagram account, @meron.tours [MT-42].

## v3.2 — released 03/12/2026

### Changed
- One heading on the client logos strip and on the quote sections, with tighter quote cards. The featured page quotes run from the start, and the play/pause button is a small icon [MT-39].
- Every quote carousel and the client logos strip has that pause button, and a "להמלצות נוספות" button under the quotes opens the Facebook page in a new tab. The four carousels share one script [MT-39].
- The hand-written pages load the fonts from meron.tours, not from Google Fonts [MT-37].
- Less empty space: smaller padding on the quote strip, sections and footer, and under section headings. Jumping to the contact section keeps its heading below the header [MT-38].

## v3.1 — released 03/12/2026

### Changed
- Booking box: no visible title (screen readers still get it), and the button reads "להרשמה ותשלום" in place of the line under it [MT-33].
- The registration button (or the waiting-list button) is repeated at the end of the tour page; it disappears after the date [MT-33].
- Removed the "jump to booking" button from the hero: the box is already on the first screen of a phone [MT-35].

## v3.0 — released 03/12/2026
Tour pages and registration.

### Added
- Dedicated tour pages generated from one data file per tour (`src/tours/*.md`), with Eleventy 3. The first is the Mar Saba
  Lights Trek, with a photo gallery, route, what to know and a cancellation policy [MT-3, MT-6, MT-13, MT-17].
- The featured tours page and `sitemap.xml` are built from the same data [MT-7, MT-26].
- Registration by a Google Form per tour, payment by PayBox from the form's confirmation message, and one waiting-list
  form. Five booking states on the page: no date, coming soon, open, sold out, past [MT-8, MT-9, MT-10].
  A sales guard keeps the registration link off the live site until Meron opens sales.
- Checks on every pull request (conventions, RTL, secret scan, lint, unit, build, E2E) [MT-3].
- `deploy.yml`: tests, builds and publishes the site to GitHub Pages on every push to `main` [MT-12].
- Sales are open for the Mar Saba tour: its page has the "להרשמה" button, leading to the registration Google Form [MT-32].
- `npm run compare-live`: compares the built site with the live one before the cutover [MT-12].
- Accessibility checks of every booking state and of reflow at 320 px; the hero loads first and the gallery loads lazily. The record of the pass, and the manual check that is left for Meron, are in docs/accessibility-check.md [MT-11, MT-30].

### Changed
- The registration partner is Google Forms + PayBox, not Tickchak (5% fee) — ADR 0004.
- On tour pages the "story", "gallery" and "what to know" titles are hidden from sight (kept for screen readers),
  and the other titles are wine-colored [MT-27].
- The gallery photos have no alt text (marked as decoration) at Meron's request.
- `sitemap.xml` and `tours/featured.html` are generated (see docs/release-comparison.md).
- `lectures.html` no longer ends with 1,537 stray NUL bytes after `</html>`, so Git treats it as text [MT-19].
- The copyright line in the footer is brighter on every page, to reach the 4.5:1 contrast WCAG AA asks for [MT-21].
- The generated pages serve their fonts themselves instead of loading them from Google: no third-party request, and no visitor address shared with Google [MT-29].

### Before it goes live
- Meron: switch Pages to "GitHub Actions" at the cutover.

## v2.0
Earlier release: new pages, assets and images for lectures and tours (hand-written HTML, published from `main`).
