// Lints the HTML that Eleventy generates (the hand-written pages are not checked).
// Builds into a temporary folder, then runs html-validate on every page that came from a template.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatterFactory, HtmlValidate, FileSystemConfigLoader } from "html-validate";

const root = fileURLToPath(new URL("../", import.meta.url));
const outDir = mkdtempSync(join(tmpdir(), "meron-tours-lint-"));
let failed = false;

try {
  const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
  execFileSync(process.execPath, [eleventy, `--output=${outDir}`, "--quiet"], { cwd: root });

  // A published page with no source file of the same name was generated.
  const generated = readdirSync(outDir, { recursive: true }).filter(
    (name) => name.endsWith(".html") && !existsSync(join(root, name)),
  );
  if (generated.length === 0) throw new Error("No generated pages found to lint.");

  const validator = new HtmlValidate(
    new FileSystemConfigLoader({
      extends: ["html-validate:recommended"],
      rules: {
        // Eleventy leaves blank, indented lines where template tags were; that is harmless.
        "no-trailing-whitespace": "off",
        // The site writes <!doctype html> in lower case; both forms are valid HTML.
        "doctype-style": "off",
        // Would put non-breaking hyphens in the phone number, which then copies badly into a phone's dialer.
        "tel-non-breaking": "off",
      },
    }),
  );
  for (const name of generated) {
    const report = await validator.validateFile(join(outDir, name));
    if (!report.valid) {
      failed = true;
      console.error(`${name}\n${formatterFactory("stylish")(report.results)}`);
    }
  }
  if (!failed) console.log(`HTML lint passed (${generated.length} generated page(s)).`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}

if (failed) process.exit(1);
