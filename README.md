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

Each tour is one file in `src/tours/`; the fields and their formats are in `docs/architecture.md` §3.
The build stops and lists every problem (file and field) if a tour file is wrong.
The featured page (`src/featured.njk`) and the sitemap are built from these files: to add a card, add a file.
A card without a page needs only `title`, `location`, `hook`, `order` and `image`.

A new public file or folder must be added to `lib/copy-list.js`, or it won't be published.
`images/`, `assets/` and `fonts/` are copied whole, so keep drafts and original photos out of them.
`main` still publishes the repository files directly; the generated build goes live with the v3.0 release.
