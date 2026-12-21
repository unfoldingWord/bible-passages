import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  distMetadata,
  figureArticles,
  figureSets,
  isMetadataInput,
  METADATA_BOOKS,
  parseTn,
  TA,
  taId,
  titleOf,
  tnId,
  TOC_ID,
  type DistMetadata,
  type GlossaryFile,
  type Metadata,
} from "../scripts/lib/metadata.ts";
import { readSource, sources } from "../scripts/lib/sources.ts";
import type { Structure } from "../scripts/lib/structure.ts";

// Metadata (ADR 0011; docs/schema.md, "dist/metadata/"): figures of speech
// per segment from the pinned Translation Notes, and key terms from
// data/glossaries/, in one file per book.
const json = <T>(path: string): T =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8")) as T;
const HEADER = "Reference\tID\tTags\tSupportReference\tQuote\tOccurrence\tNote";
const row = (ref: string, article: string) =>
  `${ref}\tabcd\t\trc://*/ta/man/translate/${article}\tq\t1\tn`;

describe("parseTn", () => {
  it("reads each reference form by the 6B rule", () => {
    const tsv = [
      HEADER,
      row("1:5", "figs-metaphor"),
      row("2:3-5", "figs-idiom"),
      row("5:1,3", "writing-poetry"),
      row("3:front", "figs-doublet"),
      row("3:intro", "figs-metaphor"),
      row("front:intro", "figs-metaphor"),
      "1:6\tefgh\t\t\tq\t1\tno article",
      "",
    ].join("\n");
    expect(parseTn(tsv)).toEqual([
      { chapter: 1, verse: 5, article: "figs-metaphor" },
      { chapter: 2, verse: 3, article: "figs-idiom" },
      { chapter: 2, verse: 4, article: "figs-idiom" },
      { chapter: 2, verse: 5, article: "figs-idiom" },
      { chapter: 5, verse: 1, article: "writing-poetry" },
      { chapter: 5, verse: 3, article: "writing-poetry" },
      { chapter: 3, verse: 1, article: "figs-doublet" },
    ]);
  });

  it("fails on any other reference form, a backwards range or a bad header", () => {
    for (const ref of ["1", "1:5a", "1:5-2:3", "x:1", "1:", "1:5-"])
      expect(() =>
        parseTn(`${HEADER}\n${row(ref, "figs-idiom")}`, "TIT")
      ).toThrow(`reference "${ref}" is not a form the reader takes`);
    expect(() => parseTn(`${HEADER}\n${row("1:5-3", "figs-idiom")}`)).toThrow(
      "runs backwards"
    );
    expect(() => parseTn("Book\tChapter\n", "TIT")).toThrow(
      "unexpected header"
    );
  });

  // #308: a support link in another form fails rather than dropping the row.
  it("skips a blank SupportReference and fails on any other form", () => {
    const line = (support: string) =>
      `${HEADER}\n1:5\tabcd\t\t${support}\tq\t1\tn`;
    expect(parseTn(line("  "))).toEqual([]);
    expect(parseTn(line(" rc://*/ta/man/translate/figs-idiom "))).toEqual([
      { chapter: 1, verse: 5, article: "figs-idiom" },
    ]);
    // en_tn v93 links the checking manual on 9 rows (1JN, 2TH, PHM).
    expect(parseTn(line("rc://*/ta/man/checking/headings"))).toEqual([]);
    for (const bad of [
      "rc://en/ta/man/translate/figs-idiom",
      "rc://*/ta/man/translate/figs_idiom",
      "rc://*/ta/man/translate/figs-idiom;rc://*/ta/man/translate/figs-irony",
      "rc://*/ta/man/translate",
      "rc://*/tw/dict/bible/kt/god",
      "figs-idiom",
    ])
      expect(() => parseTn(line(bad), "TIT"), bad).toThrow(
        `tn_TIT.tsv line 2: SupportReference "${bad}" is not rc://*/ta/man/<manual>/<article>`
      );
  });
});

describe("figureSets", () => {
  const segments = [
    { key: "X.1.1-2", start: [1, 1], end: [1, 2] },
    { key: "X.1.3-3", start: [1, 3], end: [1, 3] },
  ] as { key: string; start: [number, number]; end: [number, number] }[];

  it("lists every segment, with distinct sorted figures and non-figures left out", () => {
    expect(
      figureSets(
        [
          { chapter: 1, verse: 2, article: "figs-metaphor" },
          { chapter: 1, verse: 1, article: "figs-idiom" },
          { chapter: 1, verse: 1, article: "figs-metaphor" },
          { chapter: 1, verse: 3, article: "figs-activepassive" },
        ],
        segments,
        ["figs-idiom", "figs-metaphor"]
      )
    ).toEqual({ "X.1.1-2": ["figs-idiom", "figs-metaphor"], "X.1.3-3": [] });
  });

  // #308: overlapping segments would give a verse to the first one only.
  it("fails on a figure verse more than one segment covers", () => {
    expect(() =>
      figureSets(
        [{ chapter: 1, verse: 2, article: "figs-idiom" }],
        [...segments, { key: "X.1.2-3", start: [1, 2], end: [1, 3] }],
        ["figs-idiom"],
        "X"
      )
    ).toThrow("X 1:2: segments overlap (X.1.1-2, X.1.2-3)");
  });

  it("fails on a figure verse no segment covers", () => {
    expect(() =>
      figureSets(
        [{ chapter: 1, verse: 4, article: "figs-idiom" }],
        segments,
        ["figs-idiom"],
        "X"
      )
    ).toThrow("X 1:4: no segment covers this verse");
  });
});

describe("titleOf", () => {
  it("takes the one line of a title.md", () => {
    expect(titleOf("\nMetaphor\n")).toBe("Metaphor");
    expect(() => titleOf("", "ta-en-x")).toThrow("0 non-blank lines");
    expect(() => titleOf("A\nB")).toThrow("2 non-blank lines");
  });
});

describe("figureArticles on the pinned toc.yaml", () => {
  // docs/scoping/metadata.md, "What counts as a figure": 19 in "Figures of
  // Speech" and 13 in "Biblical Imagery", without the two introductions.
  it("is the 32 figure articles of the scoping", async () => {
    const figures = figureArticles(await readSource(TOC_ID));
    expect(figures).toHaveLength(32);
    expect(figures.slice(0, 19)).toEqual([
      "figs-apostrophe",
      "figs-aside",
      "figs-doublet",
      "figs-euphemism",
      "figs-hendiadys",
      "figs-hyperbole",
      "figs-idiom",
      "figs-irony",
      "figs-litany",
      "figs-litotes",
      "figs-merism",
      "figs-metaphor",
      "figs-metonymy",
      "figs-parallelism",
      "figs-personification",
      "figs-pastforfuture",
      "figs-rquestion",
      "figs-simile",
      "figs-synecdoche",
    ]);
    expect(figures).toContain("figs-exmetaphor");
    expect(figures).not.toContain("figs-intro");
    expect(figures).not.toContain("biblicalimageryta");
    expect(figures).not.toContain("figs-activepassive");
  });
});

describe("sources.json metadata inputs", () => {
  const ids = sources().map((s) => s.id);
  const meta = ids.filter(isMetadataInput);

  it("are the notes, the toc and title.md files, and nothing else matches", () => {
    expect(meta).toContain(TOC_ID);
    for (const book of METADATA_BOOKS) expect(meta).toContain(tnId(book));
    for (const id of meta)
      expect(id).toMatch(
        /^(?:tn-en-[a-z0-9]{3}|ta-en-toc|ta-.+-(?:figs|bita)-.+)$/
      );
    expect(ids.filter((id) => /^(?:tn|ta)-/.test(id))).toEqual(meta);
  });

  it("are pinned at the releases in scripts/lib/metadata.ts", () => {
    const byId = new Map(sources().map((s) => [s.id, s]));
    for (const repo of TA)
      for (const id of meta.filter((i) => i.startsWith(`ta-${repo.language}-`)))
        expect(byId.get(id)?.url).toContain(
          `/${repo.repo}/raw/commit/${repo.commit}/`
        );
  });
});

// Titus, per segment: docs/scoping/metadata.md, "Counts", measured on
// en_tn v91 and re-measured on v93 for #174 (21 Dec 2026, same sets).
const TITUS: Record<string, string[]> = {
  "TIT.1.1-3": ["metaphor"],
  "TIT.1.4-4": ["metaphor"],
  "TIT.1.5-5": [],
  "TIT.1.6-7": ["metaphor"],
  "TIT.1.8-9": ["doublet", "metaphor"],
  "TIT.1.10-11": ["hendiadys", "metaphor", "metonymy"],
  "TIT.1.12-13": ["hyperbole", "metaphor", "synecdoche"],
  "TIT.1.14-14": ["metaphor"],
  "TIT.1.15-16": ["metaphor"],
  "TIT.2.1-2": ["doublet", "metaphor"],
  "TIT.2.3-5": ["metaphor", "metonymy"],
  "TIT.2.6-8": ["metaphor"],
  "TIT.2.9-10": [],
  "TIT.2.11-13": ["hendiadys", "personification"],
  "TIT.2.14-14": ["metaphor"],
  "TIT.2.15-15": [],
  "TIT.3.1-2": ["doublet"],
  "TIT.3.3-3": ["personification"],
  "TIT.3.4-5": ["metaphor"],
  "TIT.3.6-7": ["metaphor"],
  "TIT.3.8-8": [],
  "TIT.3.9-11": ["metaphor"],
  "TIT.3.12-13": [],
  "TIT.3.14-14": ["metaphor"],
  "TIT.3.15-15": ["idiom"],
};

describe("data/metadata/TIT.json", () => {
  const tit = json<Metadata>("data/metadata/TIT.json");

  it("has the scoping's figure set for each of Titus's 25 segments", () => {
    const named = Object.fromEntries(
      Object.entries(tit.segments).map(([k, figs]) => [
        k,
        figs.map((f) => tit.names[f]!.en!.toLowerCase()),
      ])
    );
    expect(named).toEqual(TITUS);
    const sets = Object.values(tit.segments);
    expect(sets.filter((s) => s.length > 0)).toHaveLength(20);
    expect(sets.flat()).toHaveLength(28);
    expect(new Set(sets.flat()).size).toBe(8);
    expect(tit.figures).toBe("built");
    expect(tit.notes).toBe("tn-en-tit");
  });

  it("equals a rebuild from the pinned notes and Translation Academies", async () => {
    const structure = json<Structure>("data/structure/TIT.json");
    const figures = figureArticles(await readSource(TOC_ID));
    expect(tit.segments).toEqual(
      figureSets(
        parseTn(await readSource(tnId("TIT")), "TIT"),
        structure.segments,
        figures,
        "TIT"
      )
    );
    const pinned = new Set(sources().map((s) => s.id));
    for (const [figure, byLang] of Object.entries(tit.names)) {
      const want: Record<string, string> = {};
      for (const repo of TA) {
        const id = taId(repo.language, figure);
        if (pinned.has(id)) want[repo.language] = titleOf(await readSource(id));
      }
      expect(byLang, figure).toEqual(want);
      expect(byLang.en, figure).toBeTruthy();
    }
  });
});

describe("data/metadata/ and dist/metadata/", () => {
  const files = (dir: string) =>
    readdirSync(new URL(`../${dir}`, import.meta.url))
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
      .sort();

  it("hold a file for exactly the books in METADATA_BOOKS", () => {
    expect(files("data/metadata")).toEqual([...METADATA_BOOKS].sort());
    expect(files("dist/metadata")).toEqual([...METADATA_BOOKS].sort());
  });

  describe.each(METADATA_BOOKS.map((b) => [b]))("%s", (book) => {
    const dist = json<DistMetadata>(`dist/metadata/${book}.json`);
    const data = json<Metadata>(`data/metadata/${book}.json`);
    const pkg = json<{
      id: string;
      version: string;
      bookCode: string;
      source: unknown;
      chapters: { segments: { key: string }[] }[];
    }>(`dist/tc-mobile/${book}.json`);
    const structure = json<Structure>(`data/structure/${book}.json`);
    const languages = readdirSync(
      new URL("../data/glossaries/", import.meta.url)
    ).sort();
    const glossaries = languages
      .map((l) => {
        try {
          return json<GlossaryFile>(`data/glossaries/${l}/${book}.json`);
        } catch {
          return undefined;
        }
      })
      .filter((g): g is GlossaryFile => g !== undefined);

    it("is tied to its package", () => {
      expect(dist.format).toBe("bible-passages-metadata");
      expect(dist.packageId).toBe(pkg.id);
      expect(dist.version).toBe(pkg.version);
      expect(dist.bookCode).toBe(pkg.bookCode);
      expect(dist.source).toEqual(pkg.source);
      expect(dist.dataLicence).toBe("CC-BY-SA-4.0");
    });

    it("lists every package segment, in order, for figures and key terms", () => {
      const keys = pkg.chapters.flatMap((c) => c.segments.map((s) => s.key));
      expect(Object.keys(dist.figures.segments)).toEqual(keys);
      expect(Object.keys(dist.keyTerms.segments)).toEqual(keys);
    });

    it("carries data/metadata's figures unchanged", () => {
      expect(dist.figures).toEqual({
        status: data.figures,
        names: data.names,
        segments: data.segments,
      });
    });

    // Re-derived here with a plain loop over each glossary's refs, not with
    // distMetadata.
    it("carries each language's glossary as built, on the segments its refs fall in", () => {
      expect(dist.keyTerms.languages).toEqual(
        glossaries.map((g) => g.language)
      );
      const want = new Map(
        structure.segments.map((s) => [s.key, new Set<string>()])
      );
      let entries = 0;
      for (const g of glossaries) {
        for (const [article, t] of Object.entries(g.terms)) {
          if (t.status === "unreviewed") {
            expect(dist.keyTerms.terms[article]?.[g.language]).toBeUndefined();
            continue;
          }
          entries++;
          const got = dist.keyTerms.terms[article]?.[g.language];
          expect(got, `${g.language} ${article}`).toEqual({
            headword: t.headword,
            source: t.source,
            ...(t.status === undefined ? {} : { status: t.status }),
          });
          for (const ref of t.refs) {
            const [c, v] = ref.split(":");
            const at = [Number(c), v === "front" ? 1 : Number(v)];
            for (const s of structure.segments) {
              const after =
                s.start[0] < at[0]! ||
                (s.start[0] === at[0] && s.start[1] <= at[1]!);
              const before =
                at[0]! < s.end[0] || (at[0] === s.end[0] && at[1]! <= s.end[1]);
              if (after && before) want.get(s.key)!.add(article);
            }
          }
        }
      }
      const inDist = Object.values(dist.keyTerms.terms).reduce(
        (n, byLang) => n + Object.keys(byLang).length,
        0
      );
      expect(inDist).toBe(entries);
      expect(dist.keyTerms.segments).toEqual(
        Object.fromEntries([...want].map(([k, set]) => [k, [...set].sort()]))
      );
    });

    // AGENTS.md, "Label AI output": an AI-drafted headword keeps its model
    // and its status, and one still unreviewed is held.
    it("keeps the source and status of every AI-drafted headword", () => {
      for (const byLang of Object.values(dist.keyTerms.terms))
        for (const t of Object.values(byLang))
          if (t.source.startsWith("ai:"))
            expect(["ai-checked", "human-reviewed", "approved"]).toContain(
              t.status
            );
    });

    it("credits the notes, every Translation Academy named and every glossary", () => {
      for (const a of data.attribution) expect(dist.attribution).toContain(a);
      for (const g of glossaries)
        for (const a of g.attribution) expect(dist.attribution).toContain(a);
    });
  });
});

describe("distMetadata", () => {
  const pkg = {
    id: "bible-passages:X",
    version: "0.1.0",
    bookCode: "X",
    source: { url: "u", revision: "unreleased" },
  };
  const segments = [
    { key: "X.1.1-2", start: [1, 1], end: [1, 2] },
    { key: "X.2.1-1", start: [2, 1], end: [2, 1] },
  ] as { key: string; start: [number, number]; end: [number, number] }[];

  // ADR 0011 decision 4: a book the pinned notes lack.
  it("writes an explicit empty figure set for a book with no notes", () => {
    const meta: Metadata = {
      book: "X",
      figures: "no-notes",
      notes: null,
      segments: { "X.1.1-2": [], "X.2.1-1": [] },
      names: {},
      licence: "CC-BY-SA-4.0",
      attribution: [],
    };
    const out = distMetadata(pkg, segments, meta, [
      {
        language: "en",
        terms: {
          "kt/god": {
            headword: "God",
            source: "tw-en-kt-god",
            refs: ["2:front"],
          },
        },
        attribution: ["TW"],
      },
    ]);
    expect(out.figures).toEqual({
      status: "no-notes",
      names: {},
      segments: { "X.1.1-2": [], "X.2.1-1": [] },
    });
    expect(out.keyTerms.segments).toEqual({
      "X.1.1-2": [],
      "X.2.1-1": ["kt/god"],
    });
    expect(out.attribution).toBe("TW");
  });

  it("fails when data/metadata's segments do not match the package's", () => {
    const meta = {
      book: "X",
      figures: "built",
      notes: "tn-en-x",
      segments: { "X.1.1-2": [] },
      names: {},
      licence: "CC-BY-SA-4.0",
      attribution: [],
    } as Metadata;
    expect(() => distMetadata(pkg, segments, meta, [])).toThrow(
      "data/metadata segments do not match the package"
    );
  });

  it("fails on a key-term ref no segment covers, or one it cannot read", () => {
    const meta: Metadata = {
      book: "X",
      figures: "built",
      notes: "tn-en-x",
      segments: { "X.1.1-2": [], "X.2.1-1": [] },
      names: {},
      licence: "CC-BY-SA-4.0",
      attribution: [],
    };
    const g = (ref: string): GlossaryFile => ({
      language: "en",
      terms: { "kt/god": { headword: "God", source: "s", refs: [ref] } },
      attribution: [],
    });
    expect(() => distMetadata(pkg, segments, meta, [g("3:1")])).toThrow(
      "no segment covers this verse"
    );
    expect(() => distMetadata(pkg, segments, meta, [g("1:2-3")])).toThrow(
      'bad ref "1:2-3"'
    );
  });

  it("fails on a key-term ref more than one segment covers", () => {
    const meta: Metadata = {
      book: "X",
      figures: "built",
      notes: "tn-en-x",
      segments: { "X.1.1-2": [], "X.2.1-1": [], "X.2.1-2": [] },
      names: {},
      licence: "CC-BY-SA-4.0",
      attribution: [],
    };
    const g = (ref: string): GlossaryFile => ({
      language: "en",
      terms: { "kt/god": { headword: "God", source: "s", refs: [ref] } },
      attribution: [],
    });
    const overlapping: {
      key: string;
      start: [number, number];
      end: [number, number];
    }[] = [...segments, { key: "X.2.1-2", start: [2, 1], end: [2, 2] }];
    expect(() => distMetadata(pkg, overlapping, meta, [g("2:1")])).toThrow(
      "en kt/god 2:1: segments overlap (X.2.1-1, X.2.1-2)"
    );
  });
});
