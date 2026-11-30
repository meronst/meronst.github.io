// Eleventy configuration: tells the site generator what to build and where to put it.
// `npm run build` reads this file and writes the finished site to _site/, which is what gets published.
//
// Two kinds of content end up in _site/:
//   1. Templates and tour data under src/ are turned into pages (src/tours/<slug>.md -> /tours/<slug>.html).
//   2. The existing hand-written files are copied as they are ("passthrough copy" in Eleventy terms).
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { copyList } from "./lib/copy-list.js";
import { displayDate } from "./lib/format-date.js";
import { checkTourFiles, parseYaml } from "./lib/validate-tours.js";

// Eleventy calls this function once at startup and passes in its settings object.
export default function (eleventyConfig) {
  for (const path of copyList) {
    eleventyConfig.addPassthroughCopy(path);
  }

  // Read the data block at the top of each template with the same reader that the tour check uses.
  eleventyConfig.setFrontMatterParsingOptions({ engines: { yaml: parseYaml } });

  // Validation hook: runs before every build (also on each rebuild of `npm run serve`).
  // It throws if any tour file is wrong, and that stops the build before a page is written.
  const rootDir = fileURLToPath(new URL("./", import.meta.url));
  eleventyConfig.on("eleventy.before", ({ directories }) => {
    checkTourFiles({ toursDir: join(resolve(rootDir, directories.input), "tours"), rootDir });
  });

  // In a template, {{ date | displayDate }} shows a tour date as dd/MM/yyyy.
  eleventyConfig.addFilter("displayDate", displayDate);

  // In a tour's story, raw HTML is shown as text instead of being run: Markdown is all a story needs.
  eleventyConfig.amendLibrary("md", (markdown) => markdown.set({ html: false }));

  // Only src/ is scanned for templates, so a new file elsewhere in the repo is never published by accident.
  return {
    dir: { input: "src", output: "_site" },
    // By default Eleventy also runs a template language over Markdown files; off, so "{{" in a story stays text.
    markdownTemplateEngine: false,
  };
}
