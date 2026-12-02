# meron.tours v3.0 — Task breakdown

Status: approved, 28/11/2026. Changed 30/11/2026: S7, S8, S10, M2 and M3 follow booking by link ([ADR 0003](decisions/0003-booking-by-link.md)). Changed 02/12/2026: S8, S9, S10 and M2–M4 follow Google Form and PayBox ([ADR 0004](decisions/0004-google-form-and-paybox.md))

The Jira epic and its issues, created in project MT on 28/11/2026. Jira is the source of truth for their status.

**Epic:** MT-1 "v3.0 — Tour pages and online booking"

Jira keys: S1–S11 are MT-2 to MT-12, M1–M5 are MT-13 to MT-17, B1 is MT-18, B2 is MT-19.

## Stories
Each story is at most one day. The acceptance criteria become its tests. Order matters: S1–S3 give a thin slice from a
data file to a checked, built tour page. The slice stops at the build because the site deploys only from `main`.

### Slice 1 — one tour from data to a checked build
**S1. Eleventy skeleton that keeps the current site** (labels: `build`, `slice-1`)
- `npm run build` produces `_site/` with every existing page and asset on the copy list, byte-identical to its source.
- A test fails if a required file is missing (home, about, lectures, tours pages, assets, images, fonts, robots.txt).
- `docs/`, `CLAUDE.md`, `README.md` and test files are not in `_site/`.
- The Eleventy version is locked; `Makefile` targets call the npm scripts.

**S2. Pre-merge gate** (`ci`, `slice-1`)
- `pre-merge.yml` runs the seven checks in architecture §7, with read-only permissions, plus the PR template.
- The RTL checker passes the allowed cases and fails the forbidden ones listed in the dev-workflow conventions, and
  checks only new and changed lines.
- A deliberately bad PR (no Jira key, one physical CSS class) fails. It is closed without merging.
- Needs Meron: create the `pre-merge gate` ruleset after the checks have run once.

**S3. First generated tour page: Mar Saba** (`tour-page`, `slice-1`)
- `src/tours/mar-saba.md` builds `/tours/mar-saba.html` with title, hero, detail chips and story.
- The page is `lang="he" dir="rtl"`; UI text comes from `strings.json`.
- HTML in a data field is escaped; the story body renders from Markdown.
- A smoke E2E test opens the page on phone and desktop.

### Slice 2 — complete pages from validated data
**S4. Tour data validation** (`data`, `slice-2`)
- Each failure case in architecture §3 stops the build with the file and field named, and has a unit test.
- `price`, `capacity` and `maxTickets` are rejected.

**S5. Full tour page** (`tour-page`, `slice-2`)
- All F1 sections show; optional gallery is left out cleanly when absent.
- Cancellation policy shows the placeholder; there is a "private group? request a quote" link.
- Booking box is in the side column on desktop and directly under the title on phone.
- Unique title, description, canonical URL and Open Graph image.
- No copy, right-click or keyboard blocking.
- Needs Meron: Mar Saba content and photos (M1).

**S6. Featured page and sitemap from data** (`listing`, `slice-2`)
- All eight current cards come from data files, in today's order and with today's text and images.
- A `hasPage: true` card links to its page; the others link to the contact form.
- The tour count in both descriptions is calculated.
- The featured page keeps the copy, right-click and keyboard blocking; tour pages have none (changed 30/11/2026).
- The sitemap keeps today's URLs and adds every tour page.
- The old root `featured.html` and `sitemap.xml` are removed. Cards added on `main` meanwhile are included.

### Slice 3 — booking
**S7. Booking states and sales guard** (`booking`, `slice-3`)
- The five states and their precedence match architecture §5, on the tour page and the featured card.
- Unit tests cover the day of the tour and the day after, in `Asia/Jerusalem`.
- The browser check switches an already-built page to Past.
- The registration link is absent unless `salesOpen` and `cancellationPolicyFinal` are both true. A build test proves it, and the
  deploy workflow can't set the preview flag.

**S8. Registration form link** (`booking`, `slice-3`)
- `registrationUrl` replaces `tickchakUrl` (added in S7). An address that isn't a Google Form stops the build, with unit tests.
- The Open state's "להרשמה" button leads to it, with "לחצו לתשלום והרשמה" under it.
- No page loads a third-party script or frame. A build test proves it.
- A manual check on a phone, when sales are about to open: the way to the real form, to PayBox and back.

**S9. Sold out and waiting list** (`booking`, `slice-3`)
- `soldOut: true` shows "אזלו המקומות" on the page and the card.
- The waiting-list button (`waitlistUrl` in `site.json`, a Google Form address checked by the build) is offered only in that state.
- The box shows the purpose line.

### Slice 4 — ready to release
**S10. Accessibility and performance pass** (`quality`, `slice-4`)
- Automated accessibility checks pass on generated pages.
- A manual keyboard, screen reader and phone check against IS 5568 / WCAG 2.1 AA, including the way to the real form and PayBox and back, is
  recorded. Each failure gets a bug ticket.
- On a phone, booking is reachable from the hero; gallery images load lazily.
- Done 02/12/2026 (automated part): `docs/accessibility-check.md`. The manual check is Meron's.

**S11. Deploy workflow and release preparation** (`release`, `slice-4`)
- `deploy.yml` tests, builds and deploys on a push to `main`.
- `_site/` is compared with the live site; every difference is expected and listed.
- README (run, publish a tour, deploy, roll back) and CHANGELOG are written.
- The cutover itself happens in Phase 5.
- Done: `deploy.yml`, `npm run compare-live` and `docs/release-comparison.md`, README sections, `CHANGELOG.md`. Meron switches the Pages source at the cutover.

## Meron's tasks (Jira type: Task)
| ID | Task | Needed for |
|---|---|---|
| M1 | Mar Saba content: story, route, meeting point, difficulty, distance, ages, what to bring, suitability, photos with alt text | S3 (first draft), S5 |
| M2 | Create the registration Google Form (its confirmation message leads to PayBox). Done 02/12/2026; the address goes into the tour file when sales open | opening sales |
| M3 | Create the waiting-list Google Form. Done 02/12/2026 | S9 |
| M4 | Receipt and PayBox: check with the accountant who issues the tax receipt, how refunds work, and that PayBox allows this use | opening sales |
| M5 | Final refund/cancellation text, checked against consumer protection law | opening sales |

## Bugs already known (Jira type: Bug)
| ID | Bug | Severity | Proposed fix |
|---|---|---|---|
| B1 | Live featured page: both descriptions say 7 tours, there are 8 | low | Hotfix to `main` now; S6 then calculates the count |
| B2 | `lectures.html` has 1,537 NUL bytes after `</html>`, so Git treats it as binary | low | Fix on the release branch with a regression test, after S2 |

## Decisions made at approval (28/11/2026)
| # | Question | Decision |
|---|---|---|
| 1 | The gate requires a Jira key in every PR title. What about `content/<slug>` PRs? | They are exempt, so publishing a tour doesn't need a ticket. The other checks still run. |
| 2 | B1 is on the live site, and there is no gate on `main` yet | Hotfix it with a manual check, after its bug ticket is opened. The regression test arrives with S6, an agreed exception to the dev-workflow rule. |
