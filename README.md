# meronst.github.io
My landing page
https://meron.tours/

## Run locally (v3.0 branches)
Needs Node 22 or newer.

```
npm ci          # install the locked versions
npm run serve   # build and preview with live reload (the address is printed)
npm run build   # production build into _site/
npm test        # unit and build tests
npm run lint
npm run rtl-check
npm run test:e2e   # browser tests
```

To see the booking box with the registration button on your own computer (the live settings stay closed),
set this before `npm run serve`, and give the tour file a `date` and a `registrationUrl` (a Google Form address; a made-up one is fine):

```powershell
$env:PREVIEW_BOOKING = "1"
```

E2E tests need a browser. On Windows, use the installed Edge instead of downloading one:

```powershell
$env:E2E_CHANNEL = "msedge"
```

Every PR into `release/**` runs the pre-merge gate (`.github/workflows/pre-merge.yml`).
Before comparing or testing a build, delete the old `_site` folder: Eleventy doesn't clean its output folder.

Each tour is one file in `src/tours/`; the fields and their formats are in `docs/architecture.md` §3.
The build stops and lists every problem (file and field) if a tour file is wrong.
The featured page (`src/featured.njk`) and the sitemap are built from these files: to add a card, add a file.
A card without a page needs only `title`, `location`, `hook`, `order` and `image`.

## Publish a tour
1. Create the event's registration Google Form (its confirmation message leads to PayBox).
2. Add or edit `src/tours/<slug>.md` and its images. Put `registrationUrl` in the file only when sales open (the repository is public).
3. Open a PR (a short `content/<slug>` branch, straight into `main` after the release). When the checks pass and it is merged, the site deploys.

## Deploy
`.github/workflows/deploy.yml` runs on every push to `main`: tests, build, then publish to GitHub Pages. It takes a few
minutes. Follow it in the repository's **Actions** tab. If it fails, nothing is published and the previous site stays.
To run it again without a new commit: Actions → Deploy → Run workflow (on `main`).
Details, and the one-time cutover to GitHub Actions: `docs/architecture.md` §7.

## Roll back
Revert the bad change on `main` (GitHub: open the merged PR → **Revert**, then merge the new PR). The deploy runs and
publishes the previous files. If the deploy workflow itself is broken: Settings → Pages → Source → "Deploy from a branch" → `main`.

Before the v3.0 cutover, compare the build with the live site: `npm run compare-live` (see `docs/release-comparison.md`).
What changed in each version: `CHANGELOG.md`.

A new public file or folder must be added to `lib/copy-list.js`, or it won't be published.
`images/`, `assets/` and `fonts/` are copied whole, so keep drafts and original photos out of them.
`main` still publishes the repository files directly; the generated build goes live with the v3.0 release.
