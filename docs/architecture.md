# meron.tours v3.0 — Architecture

Status: approved, 27/11/2026. Changed 30/11/2026: booking by link. Changed 02/12/2026: Google Form and PayBox replace Tickchak

Implements [requirements.md](requirements.md). Decisions: [ADR 0001](decisions/0001-ticketing-provider.md) (Tickchak, superseded),
[ADR 0002](decisions/0002-tour-page-generator.md) (Eleventy + GitHub Actions), [ADR 0003](decisions/0003-booking-by-link.md) (booking by link),
[ADR 0004](decisions/0004-google-form-and-paybox.md) (Google Form and PayBox).

## 1. Components
```
src/tours/<slug>.md ─┐
src templates ───────┼─► validate ─► Eleventy build ─► _site/ ─► GitHub Actions ─► GitHub Pages (meron.tours)
existing pages ──────┘   (fails on bad data)          (only listed files)

Visitor's browser ─► tour page ─► link to the registration Google Form ─► its confirmation leads to PayBox
                               └► link to the waiting-list Google Form (only when sold out)
```

## 2. Repository layout
```
src/
  tours/<slug>.md            one data file per tour
  tours/tours.11tydata.js    shared settings for tour files (layout, address; no page without hasPage)
  _data/site.json            site-wide settings (§4)
  _data/strings.json         Hebrew UI text used by the templates
  _data/testimonials.json    customer quotes on the featured page
  _data/sitemapPages.json    the hand-written pages listed in the sitemap (tour pages are added by themselves)
  _includes/                 base layout, tour page template (tour.njk), header, footer, booking box,
                             cancellation policy, tour card, testimonials
  featured.njk               featured page        -> /tours/featured.html (+ featured.11tydata.js: the tour count)
  sitemap.njk                                     -> /sitemap.xml
lib/                         copy list; tour validation, date display, card bold text and booking-state logic (unit-tested)
tests/                       unit and E2E tests
eleventy.config.js           copy list, collections, validation hook
index.html, about.html, lectures.html, tours.html, tours/{companies,events,seniors,youth}.html
assets/, images/, fonts/, robots.txt           copied unchanged
_site/                       build output, not committed
```
- The hand-written `tours/featured.html` and `sitemap.xml` were removed in S6: the templates produce both. The quote
  slider's script is `assets/carousel.js`. Since v3.2 the same script runs the quote carousels on the hand-written pages
  and the pause button of the home page's logos strip; moving content always has a pause button (WCAG 2.2.2).
- The existing pages keep their own header and footer. Generated pages share one include, so a menu or footer change
  must be made in both until the old pages are converted (not part of v3.0).

## 3. Tour data model
The file name is the slug: `src/tours/mar-saba.md` → `/tours/mar-saba.html`. The body is the story.

| Field | Needed | Notes |
|---|---|---|
| `title` | always | |
| `location` | always | card and page label |
| `hook` | always | card text; bold allowed |
| `order` | always | position on the featured page; unique |
| `image` (`src`, `alt`) | always | card and hero |
| `hasPage` | optional, default `false` | `false`: card only, linking to the contact form (not `page`: Eleventy reserves that name) |
| `description` | if `hasPage` | meta description |
| `ogImage` | optional | defaults to `image.src` |
| `meetingPoint`, `difficulty`, `distance`, `ages` | if `hasPage` | detail chips |
| `route` (list) | optional | route of the day; without it the page has no route section |
| `gallery` (list of `src`, optional `alt`) | optional | a picture without `alt` is marked as decoration (`alt=""`), so screen readers skip it |
| `bring` (list) | optional | "what to know"; without it the page says the list is sent to participants after registration |
| `suitability` | if `hasPage` | "what to know" |
| `date`, `time` | optional, together | an open date; needs `hasPage: true` |
| `registrationUrl` | optional | full `https://` address of the tour's registration Google Form; needs a `date`. Add it only when sales are about to open (the repository is public) |
| `soldOut` | optional, default `false` | needs a date |

Validation fails the build when:
- a required field is missing, or has the wrong type or date format;
- a field is **unknown**. This catches typos, and blocks `price`, `capacity`, `maxTickets` and similar (ADR 0004);
- a referenced image doesn't exist;
- `order` is used twice, or a slug is `featured`, `companies`, `events`, `seniors` or `youth`.

Formats:
- `date` is a real calendar day written `YYYY-MM-DD` (pages display it as dd/MM/yyyy). `time` is `HH:MM`, 24-hour.
- `order` is a whole number from 1. `hasPage` and `soldOut` are `true` or `false`. Text and lists can't be empty.
- `registrationUrl` is an `https://` address of a Google Form (`forms.gle/...` or `docs.google.com/forms/...`), so a mistyped
  or foreign address fails the build. `waitlistUrl` in `site.json` follows the same rule.
- An image path starts with `/images/` and matches the file's upper and lower case (the web server cares, Windows doesn't).

The check (`lib/validate-tours.js`) runs before every build, including each rebuild of `npm run serve`, and lists
all problems at once. It and Eleventy read YAML without a date type: the default reader would silently turn
`2026-02-30` into 2 March, so dates stay text.

All eight cards are data files. Seven are `hasPage: false`; the pilot, Mar Saba, has `hasPage: true`. This keeps
one source for the featured page, and the card count in both its descriptions is calculated. In `hook`, `**words**`
become bold; any HTML is shown as text.

## 4. Site settings (`site.json`)
| Setting | Purpose |
|---|---|
| `salesOpen` | `true` since 03/12/2026: Meron opened sales after adding the cancellation text and a purpose line to the registration form. Set it to `false` to close sales again. The tests don't depend on it |
| `cancellationPolicyFinal` | `true` since 02/12/2026: Meron accepted the policy text ("OK for now"), without a separate legal check (MT-17). Set it back to `false` if the text is in doubt |
| `waitlistUrl` | address of the waiting-list Google Form; required |

**Sales guard:** the production build includes the registration link only if both `salesOpen` and
`cancellationPolicyFinal` are true. Otherwise the booking box says registration will open soon. A local preview flag
shows the link for testing; the deploy workflow never sets it. This guard controls only our page: it can't stop
sales through a direct link to the form or to PayBox, and a form address in a tour file is public in the repository.
So the address goes into the tour file, and the form is shared, only when sales open.

## 5. Booking box states
| State | When | Booking box | Featured card |
|---|---|---|---|
| No date | no `date` | "next date" message + WhatsApp/contact link | no date, no badge |
| Coming soon | open date, and the sales guard is off or there is no `registrationUrl` | "registration opens soon" + contact link | date, no badge |
| Open | open date, `registrationUrl`, guard on | "להרשמה" button to the form | date + "להרשמה" |
| Sold out | `soldOut: true` | "אזלו המקומות" + waiting-list button and purpose line | date + "אזלו המקומות" |
| Past | today is after `date` | "הסיור התקיים…" + contact link | no date, no badge |

Order of precedence: past, then sold out, then coming soon, then open. A tour with `hasPage: false` is outside this table.

The build works out the state in `lib/booking-state.js`. To look at the open state on your own computer, build with
`PREVIEW_BOOKING=1`; `BOOKING_TODAY=YYYY-MM-DD` builds as if that were today. A test fails if a workflow mentions either.

- **Past without a daily rebuild:** the build sets the state using the `Asia/Jerusalem` date. A small script on the
  tour and featured pages checks the date again in the browser, so the page changes on time even if nothing is
  redeployed. Without JavaScript the visitor sees the state from the last build. We don't rely on a scheduled workflow.
- Until Meron sets `soldOut`, the button still leads to the form. He can also stop the form from accepting responses.
- A new date for a past tour: update `date` and `time`, change `registrationUrl` if the new date has its own form, and reset `soldOut`.

## 6. External interfaces
No API or database of our own.

**Registration form**
- A plain link in the booking box (one include, `booking-box`), built from `registrationUrl`. It opens in the same tab, so
  the back button returns to the tour.
- The button says "להרשמה ותשלום" (Meron, 03/12/2026; before that a line "לחצו לתשלום והרשמה" sat under it). The box title "הרשמה" is read by screen readers only.
- The form's confirmation message leads to the PayBox link, which is not on our site. The form states the cancellation
  policy and a purpose line for the personal details.
- No third-party script or frame on any page. A build test checks it.
- No third-party request at all on the generated pages: the two text fonts (Assistant and Frank Ruhl Libre, Hebrew and Latin parts, SIL Open Font License) are served from `fonts/` through `assets/fonts.css`, with their licences. `tests/build/third-party.test.js` checks it. Since v3.2 the hand-written pages use the same `assets/fonts.css`, so no page loads Google Fonts (MT-37).
- The form's address works for anyone who has it, whatever our sales guard says (§4).

**Waiting list:** a link to one Google Form (name, phone, number of places, tour), from `waitlistUrl`, shown only in the
sold-out state. The box shows a purpose line: the details are used only to offer freed places, and are deleted after the
tour date. Meron turns on the form's email notification and does the deletion.

## 7. Build, tests and deployment
**Commands:** npm scripts do the work. A thin `Makefile` provides the dev-workflow targets for CI, since `make` isn't
installed locally.

**`pre-merge.yml`** (PRs into `release/**` and `main`):

| Check | Content |
|---|---|
| Conventions | branch name and PR title (needs the Jira key, except on `content/<slug>` PRs) |
| RTL | `scripts/rtl-check.mjs` on templates and changed CSS/HTML |
| Secret scan | gitleaks |
| Lint | JavaScript and generated HTML |
| Unit | validation, booking states, date boundaries, escaping, RTL checker |
| Build | production build; required files present, existing pages unchanged, internal links and sitemap valid, no registration link while the sales guard is off |
| E2E | Playwright, `he-IL`, phone and desktop; automated accessibility checks; the registration and waiting-list links are checked but not followed. Smoke for release PRs, full for `main` |

Differences from the dev-workflow gate: no database integration tests and no type check (plain JavaScript, no
database). `assets/site.css` already has physical left/right declarations, so the RTL check starts with new and changed
lines. HTML linting (`scripts/lint-html.mjs`) and automated accessibility checks cover generated pages only; the
hand-written pages are not held to them. The accessibility check skips the header logo text.

**Placeholders:** unfinished tour text is marked `[להשלמה]`. A PR into `main` fails while a published page still
contains the marker; `deploy.yml` runs the same check before it publishes. Automated checks don't prove IS 5568 compliance: the pilot also gets a manual keyboard, screen reader and
phone check, including the way to the real form and PayBox and back.

**Ruleset:** `pre-merge gate` requires all seven checks. It targets `release/**` from S2. `main` is added at the v3.0
release, once the workflow is on `main`: before that, a hotfix PR into `main` would wait for checks that never run.

**`deploy.yml`:** on a push to `main` (or a manual run on `main`): install, unit tests, build, build tests with
`RELEASE_CHECK=1` (no placeholder text), upload `_site/`, deploy. The full E2E run isn't repeated: the pre-merge gate
already ran it on the PR into `main`. The build job can only read; the deploy job has only `pages: write` and
`id-token: write`. A new push waits for a running deploy and never cancels it. The workflow never sets
`PREVIEW_BOOKING` or `BOOKING_TODAY` (`tests/build/deploy-workflow.test.js` checks this and the rules above). If
any step fails, nothing is published and the current site stays. It does nothing useful until the Pages source is
switched to "GitHub Actions": until then Pages still publishes the `main` branch directly.

**Compare with the live site:** `npm run compare-live` (after deleting `_site` and building) fetches every built file
from the live site and lists what is the same, changed, new, and any page on the live sitemap that the build lacks. The
result of the first run, with the reason for every difference, is in `docs/release-comparison.md`.

**Cutover at the v3.0 release (once):**
1. Build from a clean folder and run `npm run compare-live`. Every difference must be listed in
   `docs/release-comparison.md`; update that file if `main` changed since.
2. Meron: Settings → Pages → Source → **GitHub Actions**.
3. Merge `release/v3.0` → `main`; the deploy workflow runs.
4. Check the custom domain and HTTPS in Pages settings, then smoke-test the old pages, the featured page, the pilot
   page and the sitemap.
5. Rollback: revert the release merge on `main` (the deploy runs again and publishes the old files). If the
   deploy itself is broken: Settings → Pages → Source → "Deploy from a branch" → `main`.

Until the release, `main` keeps deploying as today. **A card added to `tours/featured.html` on `main` before then must
also be added as a tour data file on the release branch.**

## 8. Publishing a tour
1. Create the event's registration Google Form, with its confirmation message leading to PayBox.
2. Add or edit `src/tours/<slug>.md` and its images.
3. Open a PR. After the checks pass and it is merged to `main`, the site deploys.

Marking a tour sold out is the same flow with a one-line edit, which can be made in GitHub's web editor. It is not
instant: it waits for the checks and the deploy.

## 9. Non-functional
- **RTL and mobile:** `lang="he" dir="rtl"`, logical CSS properties, `<bdi>` around dates and times, dates shown as
  dd/MM/yyyy.
- **Booking on phones:** the box sits directly under the title, on the first screen, so the hero has no button that jumps
  to it (removed in v3.1, MT-35; a test checks the box is on the first screen). From 900px wide, the box moves to a side
  column that stays in view. The registration button is repeated at the end of the page (MT-33).
- **Way back:** each tour page has the same breadcrumb as the category pages: טיולים › מיוחדים › the tour.
- **SEO:** unique title, description, canonical URL and Open Graph image per tour page; sitemap generated.
- **Performance:** sized, compressed images; lazy gallery; no third-party code or request on the generated pages (fonts are self-hosted, MT-29).
- **Privacy:** meron.tours stores no booking data. No secrets are needed to build; the deploy uses GitHub's built-in
  token with only the Pages permissions it needs.

## 10. Hosting and cost
| Item | Cost |
|---|---|
| GitHub Pages and Actions (public repository, standard runners) | ₪0 |
| Eleventy, Playwright | ₪0 (open source) |
| Domain meron.tours | existing renewal, unchanged |
| Google Form | ₪0 |
| PayBox | per PayBox terms (to check, M4) |

## 11. Decisions made at approval (27/11/2026)
| # | Question | Decision |
|---|---|---|
| 1 | `tours/featured.html` blocks copy, right-click and some keys, including print. Do generated pages do the same? | **Only the featured page** (changed 30/11/2026; before that, neither). Tour pages don't block them: buyers need to copy the meeting point and print. The featured page keeps the blocking of the page it replaces (`assets/featured-copy-block.js`). Keys used to move around the page keep working. |
| 2 | How are tour data changes published after v3.0? | Short `content/<slug>` branch with a PR straight into `main`, without a version branch, then sync into any open release branch. |
