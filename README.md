# meronst.github.io
My landing page
https://meron.tours/

## Run locally (v3.0 branches)
Needs Node 22 or newer.

```
npm ci          # install the locked versions
npm run serve   # build and preview with live reload (the address is printed)
npm run build   # production build into _site/
npm test        # build tests
```

A new public file or folder must be added to `lib/copy-list.js`, or it won't be published.
`images/`, `assets/` and `fonts/` are copied whole, so keep drafts and original photos out of them.
`main` still publishes the repository files directly; the generated build goes live with the v3.0 release.
