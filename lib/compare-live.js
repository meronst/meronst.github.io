// Compares the built site (_site/) with the live site, file by file, before the cutover.
//
// Why: the first deploy from GitHub Actions replaces what visitors see today. This tells Meron, before that
// happens, which pages are identical, which change, which are new, and which live pages would disappear.
// Every difference should be one we expect; the script only reports, a person decides.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** All files under a folder, as paths like "tours/mar-saba.html" (forward slashes, on every system). */
export function listFiles(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll("\\", "/"))
    .sort();
}

/** The page addresses in a sitemap, as paths: "https://meron.tours/lectures.html" becomes "lectures.html". */
export function sitemapPaths(xml, siteUrl) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => match[1].trim())
    .filter((address) => address.startsWith(siteUrl))
    .map((address) => address.slice(siteUrl.length).replace(/^\//, "") || "index.html");
}

/**
 * Sorts every built file into: same as live, changed, new (live has no such file), and lists the live pages
 * (from the live sitemap) that the build doesn't have.
 *
 * fetchLive(path) returns the live file's bytes as a Buffer, or null when the live site answers "not found".
 * It is passed in, so the unit tests need no network.
 */
export async function compareSites({ builtFolder, livePaths, fetchLive }) {
  const built = listFiles(builtFolder);
  const same = [];
  const changed = [];
  const added = [];
  for (const path of built) {
    const live = await fetchLive(path);
    if (live === null) added.push(path);
    else if (live.equals(readFileSync(join(builtFolder, path)))) same.push(path);
    else changed.push(path);
  }
  const builtSet = new Set(built);
  const missing = livePaths.filter((path) => !builtSet.has(path));
  return { same, changed, added, missing };
}
