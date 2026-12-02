// Checks the tour data files (src/tours/*.md) before the site is built (docs/architecture.md §3).
// If anything is wrong, the build stops with a list of problems, each naming the file and the field.
// A mistake then shows up on the pull request, not on the live site.
//
// In Java terms this does the job of Bean Validation on a DTO; in Python terms, of a Pydantic model.
// The rules are written as a table of fields (RULES below), and the code walks over that table.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import yaml from "js-yaml";

// Addresses that already belong to other pages under /tours/.
const RESERVED_SLUGS = ["featured", "companies", "events", "seniors", "youth"];

/**
 * Reads YAML, leaving dates as plain text.
 * By default the YAML reader turns 2026-02-30 into a date object and silently moves it to 2 March.
 * CORE_SCHEMA has no date type, so we see exactly what was typed and can reject it.
 * Eleventy uses this same function (see eleventy.config.js), so the build and this check read files alike.
 */
export function parseYaml(text) {
  return yaml.load(text, { schema: yaml.CORE_SCHEMA }) ?? {};
}

/** Returns the data block of a tour file: the YAML between the two --- lines at the top. */
export function parseTourFile(text) {
  // Some Windows editors put an invisible "byte order mark" at the start of a file.
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(text.replace(/^\uFEFF/, ""));
  if (!match) throw new Error("the file must start with a data block between two --- lines");
  const data = parseYaml(match[1]);
  if (!isObject(data)) throw new Error("the data block must be lines of the form  field: value");
  return data;
}

/**
 * True if src is an existing file under /images/, spelled with exactly the same upper and lower case.
 * existsSync is not enough: Windows would accept "A.jpg" for "a.jpg", but the web server would not.
 * So we walk the path one folder at a time and compare each name with what is really on disk.
 */
export function imageExists(rootDir, src) {
  if (!src.startsWith("/images/")) return false;
  const parts = src.slice(1).split("/");
  if (parts.some((part) => part === "" || part === "." || part === "..")) return false;
  let current = rootDir;
  for (const part of parts) {
    if (!statSync(current).isDirectory() || !readdirSync(current).includes(part)) return false;
    current = join(current, part);
  }
  return statSync(current).isFile();
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

// ---------------------------------------------------------------------------
// Field types. Each one is a function that checks a value and reports problems with fail(field, message).
// ---------------------------------------------------------------------------

const isText = (value) => typeof value === "string" && value.trim() !== "";

function text(value, field, fail) {
  if (!isText(value)) fail(field, "must be text (put it in quotes if it looks like a number)");
}

function flag(value, field, fail) {
  if (typeof value !== "boolean") fail(field, "must be true or false (without quotes)");
}

function wholeNumber(value, field, fail) {
  if (!Number.isInteger(value) || value < 1) fail(field, "must be a whole number, 1 or higher (without quotes)");
}

function calendarDate(value, field, fail) {
  const match = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const [year, month, day] = match.slice(1).map(Number);
    // Date.UTC "rolls over" impossible days (30 February becomes 2 March), so a real date comes back unchanged.
    if (new Date(Date.UTC(year, month - 1, day)).toISOString().startsWith(value)) return;
  }
  fail(field, "must be a real date written as YYYY-MM-DD, for example 2026-12-31");
}

function clockTime(value, field, fail) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    fail(field, "must be a time written as HH:MM on a 24-hour clock, for example 18:30");
  }
}

/**
 * Is this the https:// address of a Google Form? Only forms.gle/... and docs.google.com/forms/... count,
 * so a mistyped or unsafe address (for example javascript:) can't become the registration button.
 */
export function isGoogleFormAddress(value) {
  if (!isText(value) || !URL.canParse(value)) return false;
  const { protocol, hostname, pathname } = new URL(value);
  if (protocol !== "https:") return false;
  return (hostname === "forms.gle" && pathname.length > 1) || (hostname === "docs.google.com" && pathname.startsWith("/forms/"));
}

function googleFormAddress(value, field, fail) {
  if (!isGoogleFormAddress(value)) {
    fail(field, "must be the https:// address of a Google Form (forms.gle/... or docs.google.com/forms/...)");
  }
}

function listOf(itemType) {
  return (value, field, fail, context) => {
    if (!Array.isArray(value) || value.length === 0) {
      fail(field, "must be a list with at least one item (each item on its own line, starting with -)");
      return;
    }
    // Items are numbered from 1, the way a person counts the lines in the file.
    value.forEach((item, index) => itemType(item, `${field}[${index + 1}]`, fail, context));
  };
}

function imagePath(value, field, fail, context) {
  if (!isText(value)) text(value, field, fail);
  else if (!context.imageExists(value)) {
    fail(field, `no such file: ${value} (the path starts with /images/, and upper and lower case must match)`);
  }
}

function picture(value, field, fail, context) {
  if (!isObject(value)) {
    fail(field, "must have src and alt");
    return;
  }
  checkFields(value, { src: { type: imagePath, required: true }, alt: { type: text, required: true } }, fail, context, `${field}.`);
}

// A gallery picture may leave out its alt text (Meron, 02/12/2026). The page then marks it as decoration (alt="").
function galleryPicture(value, field, fail, context) {
  if (!isObject(value)) {
    fail(field, "must have src, and may have alt");
    return;
  }
  checkFields(value, { src: { type: imagePath, required: true }, alt: { type: text } }, fail, context, `${field}.`);
}

// ---------------------------------------------------------------------------
// The table of fields. A field that is not listed here is an error. That catches typos, and it keeps
// prices and seat numbers out of the site: they live only in the form and the PayBox link (docs/decisions/0004).
// required: true = always; "page" = when hasPage is true.
// ---------------------------------------------------------------------------

const RULES = {
  title: { type: text, required: true },
  location: { type: text, required: true },
  hook: { type: text, required: true },
  order: { type: wholeNumber, required: true },
  image: { type: picture, required: true },
  hasPage: { type: flag },
  description: { type: text, required: "page" },
  ogImage: { type: imagePath },
  meetingPoint: { type: text, required: "page" },
  difficulty: { type: text, required: "page" },
  distance: { type: text, required: "page" },
  ages: { type: text, required: "page" },
  route: { type: listOf(text) },
  gallery: { type: listOf(galleryPicture) },
  bring: { type: listOf(text) },
  suitability: { type: text, required: "page" },
  date: { type: calendarDate },
  time: { type: clockTime },
  registrationUrl: { type: googleFormAddress },
  soldOut: { type: flag },
};

/** Checks one object (a whole tour, or one picture inside it) against a table of fields. */
function checkFields(data, rules, fail, context, prefix = "") {
  for (const name of Object.keys(data)) {
    // Object.hasOwn, not "name in rules": every JavaScript object inherits names such as "constructor".
    if (!Object.hasOwn(rules, name)) fail(prefix + name, "is not a known field (check the spelling)");
  }
  for (const [name, rule] of Object.entries(rules)) {
    const field = prefix + name;
    if (!Object.hasOwn(data, name)) {
      if (rule.required === true) fail(field, "is required");
      else if (rule.required === "page" && data.hasPage === true) fail(field, "is required when hasPage is true");
    } else if (data[name] === null) {
      fail(field, "is empty: give it a value or delete the line");
    } else {
      rule.type(data[name], field, fail, context);
    }
  }
}

/** Rules that involve more than one field. */
function checkDateRules(data, fail) {
  const has = (name) => Object.hasOwn(data, name);
  if (has("date")) {
    if (!has("time")) fail("time", "is required with a date");
    if (data.hasPage !== true) fail("date", "needs hasPage: true, because people register on the tour's page");
  } else {
    if (has("registrationUrl")) fail("registrationUrl", "needs a date");
    if (has("time")) fail("date", "is required with a time");
    if (data.soldOut === true) fail("soldOut", "needs a date");
  }
}

/**
 * Checks all the tours together and returns a list of problems (empty when everything is fine).
 * It touches no files itself (images are looked up through imageExists), so unit tests can call it directly.
 *
 * @param {{file: string, data: object}[]} tours
 * @param {{imageExists: (src: string) => boolean}} context
 * @returns {string[]}
 */
export function validateTours(tours, context) {
  const errors = [];
  const orderUsedBy = new Map();
  for (const { file, data } of tours) {
    const fail = (field, message) => errors.push(`${file}: "${field}" ${message}`);

    const slug = basename(file, ".md");
    if (RESERVED_SLUGS.includes(slug.toLowerCase())) {
      errors.push(`${file}: the file name "${slug}" is reserved for another page; choose a different name`);
    }

    checkFields(data, RULES, fail, context);
    checkDateRules(data, fail);

    if (Number.isInteger(data.order)) {
      if (orderUsedBy.has(data.order)) {
        fail("order", `is ${data.order}, which ${orderUsedBy.get(data.order)} already uses`);
      } else {
        orderUsedBy.set(data.order, file);
      }
    }
  }
  return errors;
}

/**
 * Reads every .md file in the tours folder and throws one error that lists every problem,
 * so they can all be fixed in one go.
 */
export function checkTourFiles({ toursDir, rootDir }) {
  const errors = [];
  const tours = [];
  const names = readdirSync(toursDir, { recursive: true }).filter((name) => name.endsWith(".md")).sort();
  for (const name of names) {
    const path = join(toursDir, name);
    const file = relative(rootDir, path).replaceAll("\\", "/");
    try {
      tours.push({ file, data: parseTourFile(readFileSync(path, "utf8")) });
    } catch (error) {
      errors.push(`${file}: ${error.message}`);
    }
  }
  errors.push(...validateTours(tours, { imageExists: (src) => imageExists(rootDir, src) }));
  if (errors.length > 0) {
    throw new Error(`The tour data has ${errors.length} problem(s):\n  ${errors.join("\n  ")}`);
  }
}
