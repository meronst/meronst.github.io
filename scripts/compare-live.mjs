// Compare the built site (_site/) with the live site. Run after `npm run build`:  npm run compare-live
// Prints what is the same, what changed, what is new, and which live pages the build is missing.
// It only reads (plain GET requests to the public site) and changes nothing.
import { compareSites, sitemapPaths } from "../lib/compare-live.js";

const SITE = process.env.LIVE_URL ?? "https://meron.tours";
const BUILT = process.env.BUILT_FOLDER ?? "_site";

async function get(path) {
  // A cache-busting query string keeps a CDN from answering with an older copy.
  const response = await fetch(`${SITE}/${path}?compare=${Date.now()}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${SITE}/${path} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const sitemap = await get("sitemap.xml");
if (sitemap === null) throw new Error("The live site has no sitemap.xml to read the page list from");
const livePaths = sitemapPaths(sitemap.toString("utf8"), SITE);

const result = await compareSites({ builtFolder: BUILT, livePaths, fetchLive: get });

const show = (title, paths) => {
  console.log(`\n${title} (${paths.length})`);
  for (const path of paths) console.log(`  ${path}`);
};
console.log(`Built site: ${BUILT}/   Live site: ${SITE}`);
console.log(`Same as live: ${result.same.length} files`);
show("Changed", result.changed);
show("New (not on the live site)", result.added);
show("On the live site's sitemap but missing from the build", result.missing);
// Exit code 1 when a live page would disappear: that is never expected.
process.exit(result.missing.length > 0 ? 1 : 0);
