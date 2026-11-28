// The existing files and folders that are published unchanged (paths from the repository root).
//
// This is an allow-list: anything not named here (docs/, CLAUDE.md, tests, package.json...) stays off the site.
// A new public file must be added here. Folders (assets, images, fonts) are copied with everything in them.
// CNAME is not listed: with a GitHub Actions deploy the custom domain comes from the repository's Pages settings.
export const copyList = [
  "index.html",
  "about.html",
  "lectures.html",
  "tours.html",
  "tours/companies.html",
  "tours/events.html",
  "tours/featured.html",
  "tours/seniors.html",
  "tours/youth.html",
  "assets",
  "images",
  "fonts",
  "robots.txt",
  "sitemap.xml",
];
