// ESLint finds likely mistakes in JavaScript (unused or undefined names and similar). `npm run lint` runs it.
import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["_site/", "node_modules/", "test-results/", "playwright-report/"] },
  js.configs.recommended,
  {
    // Build code, scripts and tests run in Node.
    files: ["**/*.{js,mjs}"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.node },
  },
  {
    // The site's own script runs in the visitor's browser, as a classic (non-module) script.
    files: ["assets/**/*.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
    // Top-level functions are called from onclick="..." in the HTML, which ESLint can't see.
    rules: { "no-unused-vars": ["error", { vars: "local" }] },
  },
  {
    // E2E tests are Node code, but the functions they pass to page.evaluate() run in the browser.
    files: ["tests/e2e/**/*.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
