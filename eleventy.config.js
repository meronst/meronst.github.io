// Eleventy configuration: tells the site generator what to build and where to put it.
// `npm run build` reads this file and writes the finished site to _site/, which is what gets published.
//
// Two kinds of content end up in _site/:
//   1. Templates under src/ are turned into pages (none yet; tour pages arrive in later stories).
//   2. The existing hand-written files are copied as they are ("passthrough copy" in Eleventy terms).
import { copyList } from "./lib/copy-list.js";

// Eleventy calls this function once at startup and passes in its settings object.
export default function (eleventyConfig) {
  for (const path of copyList) {
    eleventyConfig.addPassthroughCopy(path);
  }

  // Only src/ is scanned for templates, so a new file elsewhere in the repo is never published by accident.
  return {
    dir: { input: "src", output: "_site" },
  };
}
