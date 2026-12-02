# Built site compared with the live site

Run on 02/12/2026 (S11, MT-12) against https://meron.tours, with `npm run compare-live` after a clean build
(delete `_site`, then `npm run build`). Run it again right before the cutover: `main` may have changed since.

**Result: 83 files are byte-for-byte the same as live, 4 files change, 20 are new, and no live page is missing.** (Updated for the self-hosted fonts, MT-29.)
The script lists "missing" pages from the live `sitemap.xml`, and exits with an error if there is any.

## Changed (4) — all expected
| File | Why it changes |
|---|---|
| `tours/featured.html` | Now generated from the tour data files. Same cards, but the page uses the shared header, footer and styles (`assets/tour.css`), has a skip link, `type="button"` and hidden decorative icons, and links with `/tours.html` instead of `../tours.html`. Its inline `<style>` block moved into `assets/tour.css`. Before the cutover, check that every card on the live page is a data file in `src/tours/` (see the note in architecture §7). |
| `assets/site.css` | The footer copyright line is brighter, to reach the 4.5:1 contrast WCAG AA asks for (MT-21). |
| `lectures.html` | The 1,537 NUL bytes after `</html>` are cut off (MT-19). The page itself is unchanged. |
| `sitemap.xml` | Now generated. The only change today is the new entry for `/tours/mar-saba.html`. |

## New (20) — all expected
- `tours/mar-saba.html`, the first tour page.
- `assets/tour.css`, `assets/booking-date.js`, `assets/carousel.js`, `assets/featured-copy-block.js`: styles and scripts of the generated pages.
- Eight Mar Saba gallery photos in `images/tours/mar-saba/`.
- `assets/fonts.css`, four font files (`fonts/assistant-*.woff2`, `fonts/frank-ruhl-libre-*.woff2`) and the two font licences (`fonts/OFL-*.txt`): the generated pages no longer load Google Fonts.

## Not published
`docs/`, `CHANGELOG.md`, `README.md`, tests, `src/` and `package.json` are not in `_site/`: only the files named in `lib/copy-list.js` are copied.
`CNAME` is not copied either: with a GitHub Actions deploy, the custom domain comes from the repository's Pages settings
(check that `meron.tours` is still set there at the cutover).

## Lessons from the first run
- A build folder left over from older builds still held three old photos, so the comparison showed extra new files.
- A working-tree copy of `about.html` with Windows line endings showed up as "changed".

So always compare after deleting `_site` and building from a clean checkout. CI always does.
