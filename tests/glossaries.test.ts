import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_BOOKS } from "../scripts/lib/books.ts";
import {
  ARTICLE,
  buildGlossary,
  GLOSSARY_BOOKS,
  headingOf,
  headword,
  inScript,
  isGlossaryInput,
  linkedArticles,
  parseTwl,
  refOf,
  TW,
  TWL,
  TWL_BOOKS,
  TWL_UNRELEASED,
  twId,
  twlId,
  twlUrl,
  twUrl,
  type Glossary,
  type TwRepo,
  headwordConflicts,
} from "../scripts/lib/glossaries.ts";
import { DRAFT_LANGUAGES } from "../scripts/lib/key-terms.ts";
import { readSource, sources } from "../scripts/lib/sources.ts";

// data/glossaries/<lang>/<BOOK>.json, built by scripts/data/glossaries.ts.
// See docs/scoping/glossaries.md.

const HEAD = "Reference\tID\tTags\tOrigWords\tOccurrence\tTWLink";
const row = (ref: string, article: string) =>
  `${ref}\tx\t\tλόγος\t1\trc://*/tw/dict/bible/${article}`;

describe("parseTwl", () => {
  it("reads the reference and the linked article of each row", () => {
    const tsv = [HEAD, row("1:2", "kt/god"), row("3:15", "names/paul"), ""];
    expect(parseTwl(tsv.join("\n"))).toEqual([
      { chapter: 1, verse: 2, article: "kt/god" },
      { chapter: 3, verse: 15, article: "names/paul" },
    ]);
  });

  it("reads a psalm superscription as the chapter's front, before verse 1", () => {
    const tsv = [
      HEAD,
      row("3:1", "names/david"),
      row("3:front", "names/david"),
      row("2:12", "names/david"),
    ];
    const rows = parseTwl(tsv.join("\n"));
    expect(rows[1]).toEqual({ chapter: 3, verse: 0, article: "names/david" });
    expect(rows.map(refOf)).toEqual(["3:1", "3:front", "2:12"]);
    expect(linkedArticles(rows).get("names/david")).toEqual([
      "2:12",
      "3:front",
      "3:1",
    ]);
  });

  it("refuses a row it cannot read", () => {
    expect(() =>
      parseTwl([HEAD, row("front:intro", "kt/god")].join("\n"))
    ).toThrow(/line 2/);
    expect(() => parseTwl([HEAD, row("1:1", "kt/../god")].join("\n"))).toThrow(
      /line 2/
    );
    expect(() => parseTwl([HEAD, row("1:0", "kt/god")].join("\n"))).toThrow(
      /line 2/
    );
    expect(() => parseTwl([HEAD, row("front:1", "kt/god")].join("\n"))).toThrow(
      /line 2/
    );
  });

  it("refuses a file without the columns it needs", () => {
    expect(() => parseTwl("Reference\tID\n1:1\tx")).toThrow(/column/);
  });
});

describe("headword", () => {
  it.each([
    ["# God\n\n## Definition:", "God"],
    ["﻿﻿# निर्दोष \n", "निर्दोष"],
    ["#menegur, memperingatkan\n", "menegur, memperingatkan"],
    ["## baik, benar\n", "baik, benar"],
    ["# पौलुस, शाऊल #\n", "पौलुस, शाऊल"],
    ["\r\n#  Paul,   Saul \r\n", "Paul, Saul"],
    // Xenizo/fr_tw other/perseverance repeats the marker.
    ["# # persévérer, persévérance\n", "persévérer, persévérance"],
    ["## # word # #\n", "word"],
  ])("reads %j", (md, word) => {
    expect(headword(md)).toBe(word);
  });

  it("refuses an article that does not open with a heading", () => {
    expect(() => headword("God\n")).toThrow(/heading/);
    expect(() => headword("#\n")).toThrow(/heading/);
    // As in bahtraku/id_tw other/partial and other/rod.
    expect(headingOf("mendukung# pilih kasih\n")).toBeUndefined();
    expect(headingOf(".# tongkat\n")).toBeUndefined();
    expect(headingOf("# tongkat\n")).toBe("tongkat");
  });
});

describe("inScript", () => {
  const arabic = /\p{Script=Arabic}/u;
  it.each([
    ["إيمان", true],
    ["الله، إله", true],
    // A short English gloss beside the native word: still mostly Arabic.
    ["إيمان، تصديق (faith)", true],
    // Five letters each side: a tie, so not in the script.
    ["إيمان (faith)", false],
    ["faith", false],
    // One letter of the script used to be enough; it no longer is.
    ["faith إ", false],
    // Exactly half is not a majority.
    ["ab بت", false],
    ["", false],
    ["1:1 —", false],
  ])("%j → %s", (word, expected) => {
    expect(inScript(word, arabic)).toBe(expected);
  });

  it("counts letters, not vowel signs or other marks", () => {
    // न, र, द and ष: 4 letters, all Devanagari; the vowel signs ि and ो
    // and the virama ् are marks, not letters.
    expect(inScript("निर्दोष", /\p{Script=Devanagari}/u)).toBe(true);
    // Two Latin letters against two Devanagari letters with their signs.
    expect(inScript("ab नि दो", /\p{Script=Devanagari}/u)).toBe(false);
  });

  it.each(["g", "y", "gy"])(
    "gives the same answer with a %s-flagged pattern, every call",
    (flags) => {
      const script = new RegExp("\\p{Script=Arabic}", `u${flags}`);
      for (let i = 0; i < 3; i++) {
        expect(inScript("الله", script)).toBe(true);
        expect(inScript("ab بت", script)).toBe(false);
      }
      expect(script.lastIndex).toBe(0);
    }
  );
});

describe("twId", () => {
  it("writes a plain slug, an underscore as a double hyphen", () => {
    expect(twId("pt-BR", "kt/god")).toBe("tw-pt-br-kt-god");
    expect(twId("fr", "other/bear-witness_testify")).toBe(
      "tw-fr-other-bear-witness--testify"
    );
    // Distinct from a name with a hyphen there, if one is ever added.
    expect(twId("fr", "other/bear-witness-testify")).not.toBe(
      twId("fr", "other/bear-witness_testify")
    );
  });

  it("reads TWL links with an underscore in the article name", () => {
    expect(
      parseTwl([HEAD, row("1:1", "other/house-descendants_nation")].join("\n"))
    ).toEqual([
      { chapter: 1, verse: 1, article: "other/house-descendants_nation" },
    ]);
  });
});

describe("isGlossaryInput", () => {
  it.each([
    "twl-en-tit",
    "twl-en-1co",
    "tw-en-kt-god",
    "tw-ar-names-titus",
    "tw-es-419-other-age-timeperiod",
    "tw-pt-br-kt-bornagain",
    "tw-fr-other-bear-witness--testify",
  ])("claims %s", (id) => {
    expect(isGlossaryInput(id)).toBe(true);
  });

  it.each([
    "bsb-tit",
    "ufw-vrs",
    "ufw-chunks-tit",
    "twl-fr-tit",
    "twl-en-titus",
    "twl-en-tit-v2",
    "tw-en",
    "tw-en-god",
    "tw-notes-tit",
    "tw-en-misc-god",
    "tw-en-kt-",
    "twx-en-kt-god",
    "tw-en-other-bear---witness",
    "tw-en-other-bear-witness_testify",
  ])("leaves %s alone", (id) => {
    expect(isGlossaryInput(id)).toBe(false);
  });
});

describe("buildGlossary", () => {
  const rows = parseTwl(
    [
      HEAD,
      row("1:4", "names/titus"),
      row("1:1", "kt/god"),
      row("1:1", "kt/god"),
      row("2:1", "kt/faith"),
    ].join("\n")
  );
  const english = async (a: string) => `# ${a.split("/")[1]}\n`;
  const credit = (id: string) => ({
    licence: "CC-BY-SA-4.0",
    attribution: id.startsWith("twl-") ? "TWL" : `tW ${id.split("-")[1]}`,
  });
  const repo = (over: Partial<TwRepo> = {}): TwRepo => ({
    language: "ar",
    door43: "ar",
    repo: "o/ar_tw",
    release: "v1",
    commit: "c",
    absent: [],
    ...over,
  });

  it("maps each linked article to its headword, verses in order", async () => {
    const g = await buildGlossary(
      repo({ absent: ["kt/faith"] }),
      "TIT",
      rows,
      english,
      async (a) =>
        ({ "kt/god": "# الله، إله\n", "names/titus": "# تيطس\n" })[a],
      credit
    );
    expect(g.terms).toEqual({
      "kt/god": {
        en: "god",
        headword: "الله، إله",
        source: "tw-ar-kt-god",
        refs: ["1:1"],
      },
      "names/titus": {
        en: "titus",
        headword: "تيطس",
        source: "tw-ar-names-titus",
        refs: ["1:4"],
      },
    });
    expect(g.gaps).toEqual({ "kt/faith": "no-article" });
    expect(g.licence).toBe("CC-BY-SA-4.0");
    // The TWL file, then this language's tW, then English tW for `en`.
    expect(g.attribution).toEqual(["TWL", "tW ar", "tW en"]);
  });

  it("refuses sources under more than one licence", async () => {
    await expect(
      buildGlossary(
        repo({ absent: ["kt/faith"] }),
        "TIT",
        rows,
        english,
        async (a) => (a === "kt/faith" ? undefined : "# كلمة\n"),
        (id) => ({
          licence: id.startsWith("twl-") ? "CC-BY-SA-4.0" : "CC-BY-4.0",
          attribution: id,
        })
      )
    ).rejects.toThrow(
      "sources under 2 licences, not one (CC-BY-SA-4.0: twl-en-tit; CC-BY-4.0: tw-ar-kt-god, tw-en-kt-god, tw-ar-names-titus, tw-en-names-titus)"
    );
  });

  it.each([
    ["licence", { licence: " ", attribution: "x" }],
    ["attribution", { licence: "CC-BY-SA-4.0", attribution: "" }],
  ])("refuses a pin with a blank %s, naming it", async (_, blank) => {
    await expect(
      buildGlossary(
        repo({ absent: ["kt/faith"] }),
        "TIT",
        rows,
        english,
        async (a) => (a === "kt/faith" ? undefined : "# كلمة\n"),
        (id) => (id === "tw-en-kt-god" ? blank : credit(id))
      )
    ).rejects.toThrow(
      "blank licence or attribution in sources.json for tw-en-kt-god"
    );
  });

  it("records an English headword in a non-Latin language as a gap", async () => {
    const g = await buildGlossary(
      repo({ script: /\p{Script=Arabic}/u }),
      "TIT",
      rows,
      english,
      async (a) =>
        a === "kt/faith"
          ? "# faith\n"
          : a === "kt/god"
            ? "# god إ\n"
            : "# كلمة\n",
      credit
    );
    // `kt/god` has one Arabic letter of five: English, so a gap.
    expect(g.gaps).toEqual({
      "kt/faith": "english-headword",
      "kt/god": "english-headword",
    });
    expect(Object.keys(g.terms)).toEqual(["names/titus"]);
  });

  it("records an article whose first line is not a heading as a gap", async () => {
    const g = await buildGlossary(
      repo(),
      "TIT",
      rows,
      english,
      async (a) =>
        a === "kt/faith"
          ? "mendukung# pilih kasih\n\n## Definisi:\n"
          : a === "kt/god"
            ? "* يعقوب\n"
            : "# كلمة\n",
      credit
    );
    expect(g.gaps).toEqual({
      "kt/faith": "no-heading",
      "kt/god": "no-heading",
    });
    expect(Object.keys(g.terms)).toEqual(["names/titus"]);
  });

  it("credits only the TWL file when every article is a gap", async () => {
    const g = await buildGlossary(
      repo({ script: /\p{Script=Arabic}/u }),
      "TIT",
      rows,
      english,
      async () => "# faith\n",
      credit
    );
    expect(g.attribution).toEqual(["TWL"]);
  });

  it("refuses an article neither pinned nor listed absent", async () => {
    await expect(
      buildGlossary(
        repo(),
        "TIT",
        rows,
        english,
        async (a) => (a === "kt/faith" ? undefined : "# x\n"),
        credit
      )
    ).rejects.toThrow(/neither/);
  });

  it("refuses an article both pinned and listed absent", async () => {
    await expect(
      buildGlossary(
        repo({ absent: ["kt/god"] }),
        "TIT",
        rows,
        english,
        async () => "# x\n",
        credit
      )
    ).rejects.toThrow(/both/);
  });

  it("ignores an absent entry this book does not link", async () => {
    // The absent list is per release, measured over every book: an article
    // another book links is no gap here.
    const g = await buildGlossary(
      repo({ absent: ["kt/love"] }),
      "TIT",
      rows,
      english,
      async () => "# كلمة\n",
      credit
    );
    expect(g.gaps).toEqual({});
    expect(Object.keys(g.terms)).toHaveLength(3);
  });
});

const pins = new Map(sources().map((s) => [s.id, s]));

describe("book lists", () => {
  it("splits ALL_BOOKS into TWL_BOOKS and TWL_UNRELEASED, in order", () => {
    const all = ALL_BOOKS.map(([b]) => b);
    expect(TWL_UNRELEASED.every((b) => all.includes(b))).toBe(true);
    expect(TWL_BOOKS).toEqual(all.filter((b) => !TWL_UNRELEASED.includes(b)));
    // As measured in en_twl v93's file listing (Door43 API, 2026-12-15).
    expect(TWL_BOOKS).toHaveLength(62);
    expect(TWL_UNRELEASED).toEqual(["1CH", "ISA", "JER", "EZK"]);
  });

  it("builds glossaries only for books the TWL release has", () => {
    for (const b of GLOSSARY_BOOKS) expect(TWL_BOOKS).toContain(b);
    expect(new Set(GLOSSARY_BOOKS).size).toBe(GLOSSARY_BOOKS.length);
  });
});

describe("absent lists", () => {
  it.each(TW.map((r) => [r.language, r] as const))(
    "%s: sorted, unique tW article paths",
    (_, repo) => {
      for (const a of repo.absent) expect(a).toMatch(ARTICLE);
      expect([...repo.absent]).toEqual([...new Set(repo.absent)].sort());
    }
  );

  it("has the lengths measured on 2026-12-15", () => {
    // A tripwire: CI does not run the pin script that re-derives the lists,
    // so a dropped or added line must also change this table on purpose.
    // docs/scoping/glossaries.md, "Every book".
    expect(
      Object.fromEntries(TW.map((r) => [r.language, r.absent.length]))
    ).toEqual({
      en: 1,
      ar: 5,
      "es-419": 40,
      fr: 70,
      hi: 42,
      id: 243,
      "pt-BR": 71,
      ru: 42,
      sw: 42,
    });
  });

  it("has the lists measured on 2026-12-15, each in its language", () => {
    // Lengths miss two lists of one length swapped (hi, ru and sw have 42
    // each), so each list is also checked by its SHA-256 (the articles
    // joined by newlines). hi and ru lack the same 42 articles.
    const digest = (list: readonly string[]) =>
      createHash("sha256").update(list.join("\n")).digest("hex");
    expect(
      Object.fromEntries(TW.map((r) => [r.language, digest(r.absent)]))
    ).toEqual({
      en: "c6d07fe737584b13ed3c11987bc5ad7211f2d3777cab399d500acfaf8382ffc2",
      ar: "9a9bb21e99e474999cd1a38c00e77277c7ba118101b82708c2f3f9c1c2c18859",
      "es-419":
        "04b15c8c1e53022ae68a03a609a3229f5a2d664e6ba51dcac57618306b3ae3e0",
      fr: "8f8e2cfcca7c3d16afe8fcdcbc994f7ef0b6534871c1cc516b0a786f2d3d7a7e",
      hi: "44f382380b0f3960914df43a33ff0c6eed02599b46971293754716dc5017a8fd",
      id: "f52fc46dc6ab5ca234a56323e732e23ec07b1088874c465f1367d34a8f84ab58",
      "pt-BR":
        "acb46b017ad9d0f03d86bba2b74fba85b278b0c7302bb01b73cab38d20045a37",
      ru: "44f382380b0f3960914df43a33ff0c6eed02599b46971293754716dc5017a8fd",
      sw: "91e5d388298a030aaddc1fd2dcab1979c6611c6152507e3c5d761180f58284e1",
    });
  });

  it("pins no article a language lists as absent", () => {
    for (const repo of TW) {
      for (const a of repo.absent) {
        expect(pins.has(twId(repo.language, a))).toBe(false);
      }
    }
  });
});

const dir = new URL("../data/glossaries/", import.meta.url);
const drafts = new URL("../data/glossary-drafts/", import.meta.url);
const read = (lang: string, book: string): Glossary =>
  JSON.parse(readFileSync(new URL(`${lang}/${book}.json`, dir), "utf8"));

describe("data/glossaries", () => {
  it("has one directory per configured language and nothing else", () => {
    const langs = readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    // Languages with Translation Words, and AI-drafted ones with a record
    // (tests/key-terms.test.ts checks those).
    const drafted = readdirSync(drafts).filter(
      (l) => DRAFT_LANGUAGES[l] !== undefined
    );
    expect(langs).toEqual([...TW.map((r) => r.language), ...drafted].sort());
    // Every glossary book for a Translation Words language; for an
    // AI-drafted one, the books it has a record for.
    for (const lang of langs) {
      const books = drafted.includes(lang)
        ? readdirSync(new URL(`${lang}/`, drafts))
        : GLOSSARY_BOOKS.map((b) => `${b}.json`);
      expect(readdirSync(new URL(`${lang}/`, dir)).sort()).toEqual(
        books.sort()
      );
    }
  });

  describe.each(GLOSSARY_BOOKS)("%s", (book) => {
    // The pinned TWL file, read through the cache and checked against its
    // SHA-256 by readSource, so each glossary is traced to it.
    const linked = readSource(twlId(book), { pin: pins.get(twlId(book)) }).then(
      (tsv) => linkedArticles(parseTwl(tsv))
    );

    it.each(TW.map((r) => [r.language, r] as const))(
      "%s traces every term to a TWL row and a pinned article",
      async (lang, repo) => {
        const g = read(lang, book);
        const links = await linked;
        expect(Object.keys(g)).toEqual([
          "language",
          "book",
          "links",
          "words",
          "licence",
          "attribution",
          "terms",
          "gaps",
        ]);
        expect(g.language).toBe(lang);
        expect(g.book).toBe(book);
        expect(g.links).toBe(twlId(book));
        expect(g.words).toEqual({
          repo: repo.repo,
          release: repo.release,
          commit: repo.commit,
        });

        // Licence and attribution are those of the pins the content comes
        // from: the TWL file, this language's tW and English tW.
        const drawn = [
          twlId(book),
          ...Object.keys(g.terms).flatMap((a) => [
            twId(lang, a),
            twId("en", a),
          ]),
        ].map((id) => pins.get(id));
        expect(g.licence).toBe("CC-BY-SA-4.0");
        for (const p of drawn) expect(p?.licence).toBe(g.licence);
        expect(g.attribution).toEqual([
          ...new Set(drawn.map((p) => p?.attribution)),
        ]);

        // Every linked article is a term or a gap, never both, never neither.
        const keys = [...Object.keys(g.terms), ...Object.keys(g.gaps)].sort();
        expect(keys).toEqual([...links.keys()].sort());

        for (const [article, term] of Object.entries(g.terms)) {
          expect(article).toMatch(ARTICLE);
          expect(term.refs).toEqual(links.get(article));
          expect(term.headword.trim()).not.toBe("");
          expect(term.headword).toBe(term.headword.normalize("NFC"));
          expect(term.en.trim()).not.toBe("");
          expect(term.source).toBe(twId(lang, article));
          const pin = pins.get(term.source);
          expect(pin?.url).toBe(twUrl(repo, article));
          expect(pin?.revision).toBe(repo.commit);
          expect(pin?.licence).toBe("CC-BY-SA-4.0");
          if (repo.script) {
            expect(inScript(term.headword, repo.script)).toBe(true);
          }
        }
        for (const [article, gap] of Object.entries(g.gaps)) {
          const absent = repo.absent.includes(article);
          if (absent) {
            expect(gap).toBe("no-article");
            continue;
          }
          // Otherwise the article is pinned and read: re-derive the gap.
          const id = twId(lang, article);
          const md = await readSource(id, { pin: pins.get(id) });
          const word = headingOf(md);
          if (word === undefined) {
            expect(gap).toBe("no-heading");
            continue;
          }
          expect(gap).toBe("english-headword");
          expect(repo.script).toBeDefined();
          if (repo.script) {
            expect(inScript(word, repo.script)).toBe(false);
          }
        }
      },
      // Re-deriving a gap reads its pinned article: from the cache once
      // `npm run build` has run, else one by one from Door43 (slow, cold).
      120_000
    );

    it("pins the TWL file at the configured commit", () => {
      const pin = pins.get(twlId(book));
      expect(pin?.url).toBe(twlUrl(book));
      expect(pin?.revision).toBe(TWL.commit);
    });
  });

  it("pins no glossary input the build does not use", () => {
    const used = new Set<string>();
    for (const book of GLOSSARY_BOOKS) {
      used.add(twlId(book));
      for (const repo of TW) {
        for (const t of Object.values(read(repo.language, book).terms)) {
          used.add(t.source);
        }
        // An English or missing headword is still read, so its pin is used.
        for (const [a, gap] of Object.entries(read(repo.language, book).gaps)) {
          if (gap !== "no-article") used.add(twId(repo.language, a));
        }
      }
    }
    const glossaryPins = [...pins.keys()].filter(isGlossaryInput);
    expect(glossaryPins.sort()).toEqual([...used].sort());
  });

  it("keeps Persian-only letters out of the Arabic glossary", () => {
    // ar_gt/ar_tw, tagged ar on Door43, is written with Persian letters
    // (docs/scoping/glossaries.md); this guards against it creeping back in.
    for (const book of GLOSSARY_BOOKS) {
      for (const t of Object.values(read("ar", book).terms)) {
        expect(t.headword).not.toMatch(/[پچژکگی]/);
      }
    }
  });
});

// ADR 0011 decision 5: one headword per Translation Words article per
// language, across every book (#312).
describe("headwordConflicts", () => {
  const g = (
    language: string,
    book: string,
    terms: Record<string, string>
  ) => ({
    language,
    book,
    terms: Object.fromEntries(
      Object.entries(terms).map(([a, headword]) => [a, { headword }])
    ),
  });

  it("passes the same headword in every book, and other languages apart", () => {
    expect(
      headwordConflicts([
        g("zh-Hans", "TIT", { "kt/god": "神" }),
        g("zh-Hans", "PHP", { "kt/god": "神", "kt/grace": "恩典" }),
        g("hi", "TIT", { "kt/god": "परमेश्वर" }),
      ])
    ).toEqual([]);
  });

  it("names the language, the article and each headword with its books", () => {
    expect(
      headwordConflicts([
        g("zh-Hans", "TIT", { "kt/god": "神", "kt/grace": "恩典" }),
        g("zh-Hans", "PHP", { "kt/god": "上帝" }),
        g("zh-Hans", "COL", { "kt/god": "神" }),
        g("fr", "TIT", { "kt/grace": "grâce" }),
        g("fr", "PHP", { "kt/grace": "Grâce" }),
      ])
    ).toEqual([
      'fr kt/grace: 2 headwords across books: "Grâce" (PHP); "grâce" (TIT)',
      'zh-Hans kt/god: 2 headwords across books: "上帝" (PHP); "神" (COL, TIT)',
    ]);
  });

  it("finds none in the committed glossaries", () => {
    const root = new URL("../data/glossaries/", import.meta.url);
    const all = readdirSync(root).flatMap((lang) =>
      readdirSync(new URL(`${lang}/`, root))
        .filter((f) => f.endsWith(".json"))
        .map(
          (f) =>
            JSON.parse(
              readFileSync(new URL(`${lang}/${f}`, root), "utf8")
            ) as Parameters<typeof headwordConflicts>[0][number]
        )
    );
    expect(all.length).toBeGreaterThan(500);
    // The check compared real headwords in every language, not a renamed
    // field read as undefined (#314).
    const languages = new Set(all.map((g) => g.language));
    const dirs = readdirSync(root, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    expect([...languages].sort()).toEqual(dirs.sort());
    for (const language of languages) {
      const words = all
        .filter((g) => g.language === language)
        .flatMap((g) =>
          Object.entries(g.terms).map(([article, t]) => ({
            where: `${language} ${g.book} ${article}`,
            w: t.headword as unknown,
          }))
        );
      expect(words.length, language).toBeGreaterThan(0);
      // A failure names the book, the article and the value (#316).
      for (const { where, w } of words)
        expect(
          typeof w === "string" && w.trim() !== "",
          `${where}: ${JSON.stringify(w)}`
        ).toBe(true);
    }
    expect(headwordConflicts(all)).toEqual([]);
  });

  it("throws on a headword that is not a non-empty string", () => {
    const bad = (headword: unknown) =>
      [
        { language: "zh-Hans", book: "TIT", terms: { "kt/god": { headword } } },
      ] as unknown as Parameters<typeof headwordConflicts>[0];
    for (const h of [undefined, null, "", " ", "\n", 3, ["神"]])
      expect(() => headwordConflicts(bad(h)), String(h)).toThrow(
        "zh-Hans TIT kt/god: headword is not a non-empty string"
      );
    // Padding is not blank: " God " is accepted, and differs from "God"
    // rather than being trimmed into agreement (#316).
    expect(
      headwordConflicts([
        {
          language: "en",
          book: "TIT",
          terms: { "kt/god": { headword: " God " } },
        },
        {
          language: "en",
          book: "PHP",
          terms: { "kt/god": { headword: "God" } },
        },
      ])
    ).toEqual([
      'en kt/god: 2 headwords across books: " God " (TIT); "God" (PHP)',
    ]);
    // A term whose headword field was renamed.
    expect(() =>
      headwordConflicts([
        {
          language: "fr",
          book: "PHP",
          terms: { "kt/grace": { word: "grâce" } },
        },
      ] as unknown as Parameters<typeof headwordConflicts>[0])
    ).toThrow("fr PHP kt/grace: headword is not a non-empty string");
    // A term that is not an object at all.
    for (const term of [null, "grâce"])
      expect(() =>
        headwordConflicts([
          { language: "fr", book: "PHP", terms: { "kt/grace": term } },
        ] as unknown as Parameters<typeof headwordConflicts>[0])
      ).toThrow("fr PHP kt/grace: headword is not a non-empty string");
  });
});
