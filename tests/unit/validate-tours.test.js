// Unit tests for the tour data rules (lib/validate-tours.js), one for each failure case in docs/architecture.md §3.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { checkTourFiles, imageExists, parseTourFile, validateTours } from "../../lib/validate-tours.js";

// A card-only tour: the smallest valid data.
const card = () => ({
  title: "סיור",
  location: "ירושלים",
  hook: "טקסט עם **הדגשה**",
  order: 1,
  image: { src: "/images/tours/a.jpg", alt: "תמונה" },
});

// A tour with its own page.
const paged = () => ({
  ...card(),
  hasPage: true,
  description: "תיאור",
  meetingPoint: "חניון",
  difficulty: "קל",
  distance: "3 ק״מ",
  ages: "8+",
  route: ["תחנה"],
  bring: ["מים"],
  suitability: "לכולם",
});

const dated = () => ({ ...paged(), date: "2026-12-10", time: "18:30", registrationUrl: "https://forms.gle/abc123" });

// Pretend that every image exists, except ones with "missing" in the name.
const options = { imageExists: (src) => !src.includes("missing") };
const errorsFor = (data, file = "src/tours/a.md") => validateTours([{ file, data }], options);

/** Asserts that there is exactly one error, and that it names the file and the field. */
function assertOneError(data, field, message) {
  const errors = errorsFor(data);
  assert.equal(errors.length, 1, errors.join("\n") || "expected an error, got none");
  assert.ok(errors[0].startsWith(`src/tours/a.md: "${field}" `), errors[0]);
  assert.match(errors[0], message);
}

describe("valid data", () => {
  test("a card-only tour, a tour with a page and a dated tour pass", () => {
    assert.deepEqual(errorsFor(card()), []);
    assert.deepEqual(errorsFor(paged()), []);
    assert.deepEqual(errorsFor(dated()), []);
  });

  test("a tour with a page can leave out the packing list, when it is sent after registration", () => {
    const data = paged();
    delete data.bring;
    assert.deepEqual(errorsFor(data), []);
  });

  test("a tour with a page can leave out the route, when the story already describes the day", () => {
    const data = paged();
    delete data.route;
    assert.deepEqual(errorsFor(data), []);
  });

  // The date is announced before registration opens, so the form may not exist yet.
  test("a date doesn't need a registration address", () => {
    const data = dated();
    delete data.registrationUrl;
    assert.deepEqual(errorsFor(data), []);
  });

  test("the optional fields pass", () => {
    const data = {
      ...dated(),
      soldOut: true,
      ogImage: "/images/tours/og.jpg",
      gallery: [{ src: "/images/tours/b.jpg", alt: "עוד תמונה" }],
    };
    assert.deepEqual(errorsFor(data), []);
  });
});

describe("missing fields", () => {
  for (const field of ["title", "location", "hook", "order", "image"]) {
    test(`every tour needs ${field}`, () => {
      const data = card();
      delete data[field];
      assertOneError(data, field, /is required/);
    });
  }

  for (const field of ["description", "meetingPoint", "difficulty", "distance", "ages", "suitability"]) {
    test(`a tour with a page needs ${field}`, () => {
      const data = paged();
      delete data[field];
      assertOneError(data, field, /is required when hasPage is true/);
    });
  }

  test("an image needs src and alt", () => {
    assertOneError({ ...card(), image: { src: "/images/tours/a.jpg" } }, "image.alt", /is required/);
    assertOneError({ ...card(), image: { alt: "תמונה" } }, "image.src", /is required/);
  });

  test("a gallery picture can leave out alt, and is named by its position", () => {
    const gallery = [{ src: "/images/tours/b.jpg", alt: "x" }, { src: "/images/tours/c.jpg" }];
    assert.deepEqual(errorsFor({ ...paged(), gallery }), []);
    assertOneError({ ...paged(), gallery: [{ src: "/images/tours/b.jpg" }, { alt: "x" }] }, "gallery[2].src", /is required/);
  });

  test("date and time go together", () => {
    const noTime = dated();
    delete noTime.time;
    assertOneError(noTime, "time", /is required with a date/);
    assertOneError({ ...paged(), time: "18:30" }, "date", /is required with a time/);
  });
});

describe("wrong types and formats", () => {
  const cases = [
    ["title", 5, /must be text/],
    ["title", "   ", /must be text/],
    ["hook", ["a"], /must be text/],
    ["order", "1", /must be a whole number/],
    ["order", 1.5, /must be a whole number/],
    ["order", 0, /must be a whole number/],
    ["image", "/images/tours/a.jpg", /must have src and alt/],
    ["hasPage", "yes", /must be true or false/],
    ["meetingPoint", 7, /must be text/],
    ["route", "תחנה", /must be a list/],
    ["bring", [], /must be a list/],
    ["gallery", { src: "/images/tours/b.jpg", alt: "x" }, /must be a list/],
    ["ogImage", true, /must be text/],
  ];
  for (const [field, value, message] of cases) {
    test(`${field}: ${JSON.stringify(value)} is rejected`, () => {
      assertOneError({ ...paged(), [field]: value }, field, message);
    });
  }

  test("a wrong item inside a list is named by its position", () => {
    assertOneError({ ...paged(), route: ["תחנה", 2] }, "route[2]", /must be text/);
  });

  test("a field that was left empty is rejected, even an optional one", () => {
    assertOneError({ ...paged(), ogImage: null }, "ogImage", /is empty/);
  });

  for (const date of ["10/12/2026", "2026-1-5", "2026-02-30", "2027-02-29", "2026-13-01", 20261210]) {
    test(`date ${date} is rejected`, () => {
      assertOneError({ ...dated(), date }, "date", /YYYY-MM-DD/);
    });
  }

  test("29 February passes in a leap year", () => {
    assert.deepEqual(errorsFor({ ...dated(), date: "2028-02-29" }), []);
  });

  for (const time of ["24:00", "18:60", "6:30", "18.30", 1830]) {
    test(`time ${time} is rejected`, () => {
      assertOneError({ ...dated(), time }, "time", /HH:MM/);
    });
  }

  const notForms = [
    "abc123",
    "forms.gle/abc",
    "http://forms.gle/abc",
    "https://forms.gle/",
    "https://forms.gle.evil.example/abc",
    "https://docs.google.com/document/d/abc",
    "https://tickchak.example/abc",
    "javascript:alert(1)",
    123,
  ];
  for (const registrationUrl of notForms) {
    test(`registration address ${registrationUrl} is rejected`, () => {
      assertOneError({ ...dated(), registrationUrl }, "registrationUrl", /Google Form/);
    });
  }

  for (const registrationUrl of ["https://forms.gle/bEAuAnJim9mpfuYU7", "https://docs.google.com/forms/d/e/abc/viewform"]) {
    test(`registration address ${registrationUrl} is accepted`, () => {
      assert.deepEqual(errorsFor({ ...dated(), registrationUrl }), []);
    });
  }

  test("soldOut must be true or false", () => {
    assertOneError({ ...dated(), soldOut: "no" }, "soldOut", /must be true or false/);
  });
});

describe("date rules", () => {
  test("a dated tour needs its own page", () => {
    const data = { ...card(), date: "2026-12-10", time: "18:30" };
    assertOneError(data, "date", /hasPage: true/);
  });

  test("a registration address needs a date", () => {
    assertOneError({ ...paged(), registrationUrl: "https://forms.gle/a" }, "registrationUrl", /needs a date/);
  });

  test("soldOut: true needs a date", () => {
    assertOneError({ ...paged(), soldOut: true }, "soldOut", /needs a date/);
  });
});

describe("unknown fields", () => {
  for (const field of ["price", "capacity", "maxTickets", "titel", "layout", "permalink", "constructor"]) {
    test(`${field} is rejected`, () => {
      assertOneError({ ...card(), [field]: "100" }, field, /is not a known field/);
    });
  }

  test("an unknown field inside an image is rejected", () => {
    const image = { src: "/images/tours/a.jpg", alt: "x", caption: "y" };
    assertOneError({ ...card(), image }, "image.caption", /is not a known field/);
  });
});

describe("images", () => {
  test("a missing image is rejected wherever it is referenced", () => {
    const src = "/images/tours/missing.jpg";
    assertOneError({ ...card(), image: { src, alt: "x" } }, "image.src", /no such file/);
    assertOneError({ ...paged(), ogImage: src }, "ogImage", /no such file/);
    assertOneError({ ...paged(), gallery: [{ src, alt: "x" }] }, "gallery[1].src", /no such file/);
  });

  describe("on disk", () => {
    let root;
    before(() => {
      root = mkdtempSync(join(tmpdir(), "meron-tours-images-"));
      mkdirSync(join(root, "images", "tours"), { recursive: true });
      writeFileSync(join(root, "images", "tours", "a.jpg"), "x");
      writeFileSync(join(root, "secret.jpg"), "x");
    });
    after(() => rmSync(root, { recursive: true, force: true }));

    test("finds a real file", () => assert.equal(imageExists(root, "/images/tours/a.jpg"), true));

    // Windows ignores upper and lower case, but the web server does not.
    test("the letter case must match exactly", () => {
      assert.equal(imageExists(root, "/images/tours/A.jpg"), false);
      assert.equal(imageExists(root, "/images/Tours/a.jpg"), false);
    });

    test("only files under /images/ count", () => {
      for (const src of ["images/tours/a.jpg", "/secret.jpg", "/images/../secret.jpg", "/images/tours", "https://x/a.jpg"]) {
        assert.equal(imageExists(root, src), false, src);
      }
    });
  });
});

describe("rules across files", () => {
  test("two tours with the same order are rejected, naming both files", () => {
    const errors = validateTours(
      [
        { file: "src/tours/a.md", data: card() },
        { file: "src/tours/b.md", data: card() },
      ],
      options,
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^src\/tours\/b\.md: "order" is 1, which src\/tours\/a\.md already uses/);
  });

  for (const slug of ["featured", "companies", "events", "seniors", "youth", "Featured"]) {
    test(`the file name ${slug}.md is reserved`, () => {
      const errors = errorsFor(card(), `src/tours/${slug}.md`);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /reserved/);
    });
  }

  test("all problems are reported together", () => {
    const data = { ...card(), price: 100 };
    delete data.title;
    assert.equal(errorsFor(data).length, 2);
  });
});

describe("reading a tour file", () => {
  test("a date stays text, so a day that doesn't exist isn't silently moved to the next month", () => {
    assert.equal(parseTourFile("---\ndate: 2026-02-30\ntime: 18:30\n---\nstory").date, "2026-02-30");
  });

  test("Windows line endings and a byte order mark are accepted", () => {
    assert.deepEqual(parseTourFile("\uFEFF---\r\ntitle: x\r\n---\r\n"), { title: "x" });
  });

  for (const [name, text] of [
    ["no data block", "just a story"],
    ["a data block that never ends", "---\ntitle: x\n"],
    ["another data language", "---js\n({})\n---\n"],
    ["broken YAML", "---\nroute: [a\n---\n"],
    ["a field written twice", "---\ntitle: a\ntitle: b\n---\n"],
    ["a data block that is only a list", "---\n- a\n---\n"],
  ]) {
    test(`${name} is rejected`, () => assert.throws(() => parseTourFile(text)));
  }
});

describe("checking a folder", () => {
  let root;
  before(() => {
    root = mkdtempSync(join(tmpdir(), "meron-tours-folder-"));
    mkdirSync(join(root, "tours"));
    writeFileSync(join(root, "tours", "broken.md"), "---\ntitle: [x\n---\n");
    writeFileSync(join(root, "tours", "priced.md"), "---\nprice: 50\n---\n");
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  test("the error names every bad file and field", () => {
    assert.throws(
      () => checkTourFiles({ toursDir: join(root, "tours"), rootDir: root }),
      (error) => /broken\.md: /.test(error.message) && /priced\.md: "price" is not a known field/.test(error.message),
    );
  });
});
