// Build tests for the booking states and the sales guard. They build a copy of src/ with one made-up tour per state,
// with chosen sales settings and a fixed "today".
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eleventy = join(root, "node_modules", "@11ty", "eleventy", "cmd.cjs");
const temporary = [];
const TODAY = "2027-03-10";
// A made-up address, so that finding it anywhere in the output means a registration link got in.
const { waitlistUrl } = JSON.parse(readFileSync(join(root, "src", "_data", "site.json"), "utf8"));
const LINK = "https://forms.gle/guardTest";

const tour = (name, order, extra) => `---
title: סיור ${name}
location: ירושלים
hook: x
order: ${order}
image:
  src: /images/tours/tour-mar-saba.jpg
  alt: תמונה
hasPage: true
description: תיאור ${name}
meetingPoint: חניון
difficulty: קל
distance: קצר
ages: לכולם
bring:
  - מים
suitability: לכולם
${extra}---
סיפור.
`;

const dated = (date) => `date: ${date}\ntime: "09:00"\nregistrationUrl: ${LINK}\n`;
const fixtures = {
  "state-no-date.md": tour("בלי תאריך", 101, ""),
  "state-future.md": tour("עתידי", 102, dated("2027-04-01")),
  "state-today.md": tour("היום", 103, dated(TODAY)),
  "state-sold-out.md": tour("מלא", 104, `${dated("2027-04-02")}soldOut: true\n`),
  "state-past.md": tour("עבר", 105, dated("2027-03-09")),
};

function build({ salesOpen, cancellationPolicyFinal, env = {} }) {
  // Inside the project, because Eleventy expects its input folder to be under the folder it runs in.
  const input = mkdtempSync(join(root, ".test-src-"));
  const output = mkdtempSync(join(tmpdir(), "meron-tours-booking-"));
  temporary.push(input, output);
  cpSync(join(root, "src"), input, { recursive: true });
  for (const [name, text] of Object.entries(fixtures)) writeFileSync(join(input, "tours", name), text);
  const siteFile = join(input, "_data", "site.json");
  const site = JSON.parse(readFileSync(siteFile, "utf8"));
  writeFileSync(siteFile, JSON.stringify({ ...site, salesOpen, cancellationPolicyFinal }));
  execFileSync(process.execPath, [eleventy, `--input=${relative(root, input)}`, `--output=${output}`, "--quiet"], {
    cwd: root,
    // Variables left over in your terminal must not change the result.
    env: { ...process.env, PREVIEW_BOOKING: "", BOOKING_TODAY: TODAY, ...env },
  });
  return output;
}

const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const page = (dir, name) => read(dir, `tours/state-${name}.html`);
const box = (html) => html.match(/<section class="booking-box"[\s\S]*?<\/section>/)[0];
// What the visitor sees: the box without the hidden template that is used after the date passes.
const shown = (html) => box(html).replace(/<template[\s\S]*?<\/template>/, "");
const card = (dir, name) =>
  read(dir, "tours/featured.html")
    .match(/<article class="tour-card[\s\S]*?<\/article>/g)
    .find((html) => html.includes(`href="/tours/state-${name}.html"`));
// Every generated page and data file that mentions the registration address.
const filesWithLink = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((file) => /\.(html|js|xml|json)$/.test(file))
    .filter((file) => read(dir, file).includes(LINK));

after(() => temporary.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

describe("the sales guard keeps the registration link off the site", () => {
  for (const [salesOpen, cancellationPolicyFinal] of [[false, false], [true, false], [false, true]]) {
    test(`salesOpen ${salesOpen}, cancellationPolicyFinal ${cancellationPolicyFinal}`, () => {
      const site = build({ salesOpen, cancellationPolicyFinal });
      assert.deepEqual(filesWithLink(site), []);
      assert.match(box(page(site, "future")), /data-state="coming-soon"/);
    });
  }

  // The real Mar Saba file has its form address (MT-31). Built a day before its date, with the real site settings.
  const MAR_SABA_FORM = "https://forms.gle/bEAuAnJim9mpfuYU7";
  const marSaba = (site) => read(site, "tours/mar-saba.html");

  test("Mar Saba has its real form address, but no link to it while sales are closed", () => {
    const site = build({ salesOpen: false, cancellationPolicyFinal: true, env: { BOOKING_TODAY: "2026-12-01" } });
    assert.doesNotMatch(marSaba(site), /forms\.gle\/bEA/);
    assert.match(box(marSaba(site)), /data-state="coming-soon"/);
  });

  test("Mar Saba's button leads to its form once sales are open", () => {
    const site = build({ salesOpen: true, cancellationPolicyFinal: true, env: { BOOKING_TODAY: "2026-12-01" } });
    assert.match(box(marSaba(site)), new RegExp(`class="btn btn-dark booking-register" href="${MAR_SABA_FORM}"`));
  });

  test("the local preview flag shows the link, to check the open state", () => {
    const site = build({ salesOpen: false, cancellationPolicyFinal: false, env: { PREVIEW_BOOKING: "1" } });
    assert.match(box(page(site, "future")), /data-state="open"/);
  });

  test("no workflow sets the preview flag or a made-up date", () => {
    const folder = join(root, ".github", "workflows");
    for (const file of readdirSync(folder)) {
      assert.doesNotMatch(read(folder, file), /PREVIEW_BOOKING|BOOKING_TODAY/, file);
    }
  });
});

describe("the five states, with sales open", () => {
  let site;
  before(() => {
    site = build({ salesOpen: true, cancellationPolicyFinal: true });
  });

  const expected = {
    "no-date": { state: "no-date", message: /המועד הבא טרם נקבע/, jump: "לפרטים על המועד הבא", cardDate: null },
    future: { state: "open", message: /booking-register[^>]*>להרשמה ותשלום</, jump: "להרשמה", cardDate: "01/04/2027", badge: "להרשמה" },
    today: { state: "open", message: /booking-register[^>]*>להרשמה ותשלום</, jump: "להרשמה", cardDate: "10/03/2027", badge: "להרשמה" },
    "sold-out": { state: "sold-out", message: /אזלו המקומות\.[\s\S]*לרשימת המתנה - מלאו את הטופס\./, jump: "לפרטים על המועד הבא", cardDate: "02/04/2027", badge: "אזלו המקומות" },
    past: { state: "past", message: /הסיור התקיים — רוצים לשמוע על המועד הבא\?/, jump: "לפרטים על המועד הבא", cardDate: null },
  };

  for (const [name, want] of Object.entries(expected)) {
    test(`${name}: the booking box and the button in the hero`, () => {
      const html = page(site, name);
      assert.match(box(html), new RegExp(`data-state="${want.state}"`));
      assert.match(shown(html), want.message);
      assert.match(html, new RegExp(`<a class="tour-jump[^>]*>${want.jump}</a>`));
      // Only the open state links to the registration form, and only the sold-out state to the waiting list.
      assert.equal(shown(html).includes(`href="${LINK}"`), want.state === "open");
      assert.equal(shown(html).includes(`href="${waitlistUrl}"`), want.state === "sold-out");
      assert.equal(shown(html).includes("booking-purpose"), want.state === "sold-out");
      // The open and sold-out states have their own buttons; the others offer WhatsApp.
      assert.equal(shown(html).includes("booking-whatsapp"), !["open", "sold-out"].includes(want.state));
    });

    test(`${name}: the card on the featured page`, () => {
      const html = card(site, name);
      if (!want.cardDate) {
        assert.doesNotMatch(html, /tour-date|tour-badge/);
        return;
      }
      assert.match(html, new RegExp(`<p class="tour-date" data-tour-date="[\\d-]+">\\s*<bdi>${want.cardDate}</bdi>`));
      assert.match(html, new RegExp(`<span class="tour-badge">${want.badge}</span>`));
    });
  }

  test("a coming-soon card shows its date without a badge", () => {
    const guarded = build({ salesOpen: false, cancellationPolicyFinal: false });
    assert.match(card(guarded, "future"), /tour-date/);
    assert.doesNotMatch(card(guarded, "future"), /tour-badge/);
  });

  test("a second button at the end of the page, only for the open and sold-out states, removed after the date", () => {
    const bottom = (name) => page(site, name).match(/<p class="tour-bottom-cta"[^>]*>[\s\S]*?<\/p>/)?.[0];
    for (const name of ["future", "today"]) {
      assert.match(bottom(name), new RegExp(`data-tour-date="[\\d-]+"[\\s\\S]*href="${LINK}">להרשמה ותשלום<`));
    }
    assert.match(bottom("sold-out"), new RegExp(`href="${waitlistUrl}">לרשימת ההמתנה<`));
    for (const name of ["no-date", "past"]) assert.equal(bottom(name), undefined, name);
  });

  test("only the two open pages hold the link, never the featured page", () => {
    assert.deepEqual(filesWithLink(site).map((file) => file.replaceAll("\\", "/")).sort(), [
      "tours/state-future.html",
      "tours/state-today.html",
    ]);
  });

  test("no generated page loads a third-party script or frame", () => {
    const pages = readdirSync(site, { recursive: true }).filter((file) => file.endsWith(".html"));
    for (const file of pages) {
      const html = read(site, file);
      assert.doesNotMatch(html, /<iframe/i, file);
      assert.doesNotMatch(html, /<script[^>]+src="(?:https?:)?\/\//i, file);
    }
  });

  test("a date that can still pass carries what to show afterwards, and the script that checks it", () => {
    for (const name of ["future", "today", "sold-out"]) {
      assert.match(box(page(site, name)), /data-tour-date="[\d-]+"[\s\S]*<template class="booking-past">[\s\S]*הסיור התקיים/);
    }
    for (const name of ["no-date", "past"]) {
      assert.doesNotMatch(box(page(site, name)), /data-tour-date|<template/);
    }
    for (const html of [page(site, "future"), read(site, "tours/featured.html")]) {
      assert.match(html, /<script src="\/assets\/booking-date\.js"/);
    }
  });
});
