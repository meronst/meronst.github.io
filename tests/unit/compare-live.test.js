import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { compareSites, listFiles, sitemapPaths } from "../../lib/compare-live.js";

describe("comparing the built site with the live site", () => {
  let folder;
  before(() => {
    folder = mkdtempSync(join(tmpdir(), "meron-compare-"));
    mkdirSync(join(folder, "tours"));
    writeFileSync(join(folder, "index.html"), "home");
    writeFileSync(join(folder, "about.html"), "about, edited");
    writeFileSync(join(folder, "tours", "mar-saba.html"), "new page");
  });
  after(() => rmSync(folder, { recursive: true, force: true }));

  test("lists files in sub-folders with forward slashes", () => {
    assert.deepEqual(listFiles(folder), ["about.html", "index.html", "tours/mar-saba.html"]);
  });

  test("sorts files into same, changed and new, and finds a live page the build lacks", async () => {
    const live = { "index.html": "home", "about.html": "about" };
    const fetchLive = async (path) => (path in live ? Buffer.from(live[path]) : null);
    const result = await compareSites({
      builtFolder: folder,
      livePaths: ["index.html", "about.html", "lectures.html"],
      fetchLive,
    });
    assert.deepEqual(result, {
      same: ["index.html"],
      changed: ["about.html"],
      added: ["tours/mar-saba.html"],
      missing: ["lectures.html"],
    });
  });

  test("turns sitemap addresses into paths, and ignores other hosts", () => {
    const xml = `<urlset>
      <url><loc>https://meron.tours/</loc></url>
      <url><loc>https://meron.tours/lectures.html</loc></url>
      <url><loc>https://elsewhere.example/page.html</loc></url>
    </urlset>`;
    assert.deepEqual(sitemapPaths(xml, "https://meron.tours"), ["index.html", "lectures.html"]);
  });
});
