// Figures of speech per segment, from the pinned Translation Notes and
// Translation Academy (ADR 0011; docs/scoping/metadata.md, "Figures of
// speech" and "6B: reading Translation Notes"). Pure: callers read the
// pinned files with scripts/lib/sources.ts and pass the text in.
import type { Segment } from "./structure.ts";

const HOST = "https://git.door43.org";

/** A Door43 repository at one catalog release. */
export type Release = { repo: string; release: string; commit: string };

/** Translation Notes: `en_tn` v93 (8 Dec 2026), 62 books. */
export const TN: Release = {
  repo: "unfoldingWord/en_tn",
  release: "v93",
  commit: "bbe78dee31a50730b73b6401733243e554a8402e",
};

/**
 * Books whose metadata is built. Titus first (AGENTS.md, "Sample before
 * scale"); the other books follow once a person has checked it (#174).
 */
export const METADATA_BOOKS: readonly string[] = ["TIT"];

/**
 * Books the pinned `en_tn` release has no notes for (Door43 API listing of
 * v93, 15 Dec 2026). They ship an explicit empty figure set (ADR 0011
 * decision 4) until a release that has them is pinned.
 */
export const TN_UNRELEASED: readonly string[] = ["1CH", "ISA", "JER", "EZK"];

/** A language's Translation Academy, for figure names (ADR 0011 decision 3). */
export type TaRepo = Release & {
  /** The tag this dataset uses for the language (BCP-47). */
  language: string;
  /** The tag Door43's catalog publishes it under, for the attribution. */
  door43: string;
};

/**
 * English first: its `translate/toc.yaml` says which articles are figures.
 * The others are the Translation Academies of docs/scoping/metadata.md,
 * "Figure names in the v0.1 languages", at the latest release on 21 Dec
 * 2026 (Door43 releases API; Arabic moved from v3 to v4 on 4 Dec). Portuguese,
 * Swahili and Chinese have none on Door43, so they get no names.
 */
export const TA: readonly TaRepo[] = [
  {
    language: "en",
    door43: "en",
    repo: "unfoldingWord/en_ta",
    release: "v93",
    commit: "27e4678afc5b46563ab1d728699e3f6cda69892b",
  },
  {
    language: "ar",
    door43: "ar",
    repo: "BSOJ/ar_ta",
    release: "v4",
    commit: "ae2f32427b23edc2a8a2779d0eb0fee929811edd",
  },
  {
    language: "es-419",
    door43: "es-419",
    repo: "es-419_gl/es-419_ta",
    release: "v4",
    commit: "26606b578c37cc2c0ee09bb7b9a291860ff59444",
  },
  {
    language: "fr",
    door43: "fr",
    repo: "Xenizo/fr_ta",
    release: "v2.0",
    commit: "358e294289264493399638fdbd0025df6397b2bb",
  },
  {
    language: "hi",
    door43: "hi",
    repo: "translationCore-Create-BCS/hi_ta",
    release: "v7",
    commit: "63a00a283591a7f0e7b2bad52755331207f3d645",
  },
  {
    language: "id",
    door43: "id",
    repo: "bahtraku/id_ta",
    release: "v30",
    commit: "f80201223ab26f79913e0caa6b7d126dea39924e",
  },
  {
    language: "ru",
    door43: "ru",
    repo: "ru_gl/ru_ta",
    release: "v13.3",
    commit: "815b9d95ca21b3efe6a8a922fea52e9a7cdd2861",
  },
];

export const tnId = (book: string) => `tn-en-${book.toLowerCase()}`;
export const tnUrl = (book: string) =>
  `${HOST}/${TN.repo}/raw/commit/${TN.commit}/tn_${book}.tsv`;
export const TOC_ID = "ta-en-toc";
export const tocUrl = () =>
  `${HOST}/${TA[0]!.repo}/raw/commit/${TA[0]!.commit}/translate/toc.yaml`;
/** `figs-metaphor` in hi → `ta-hi-figs-metaphor`. */
export const taId = (language: string, figure: string) =>
  `ta-${language.toLowerCase()}-${figure}`;
export const taUrl = (repo: TaRepo, figure: string) =>
  `${HOST}/${repo.repo}/raw/commit/${repo.commit}/translate/${figure}/title.md`;

export const tnAttribution = () =>
  `unfoldingWord Translation Notes, ${TN.repo} ${TN.release}, CC BY-SA 4.0. Original work available at ${HOST}/${TN.repo}`;
export const taAttribution = (repo: TaRepo) =>
  `Translation Academy (${repo.door43}), ${repo.repo} ${repo.release}, CC BY-SA 4.0. Original work available at ${HOST}/${repo.repo}`;

/** The two `translate/toc.yaml` sections whose articles are figures. */
const FIGURE_SECTIONS = ["Figures of Speech", "Biblical Imagery"];

/**
 * The figure article ids in Translation Academy's table of contents: every
 * `link:` under its "Figures of Speech" and "Biblical Imagery" sections,
 * nested ones included, without each section's introduction (its first
 * link, `figs-intro` and `biblicalimageryta`). Not the `figs-` prefix, which
 * also covers grammar notes (docs/scoping/metadata.md, "What counts as a
 * figure"). Fails if a section is missing or empty.
 */
export function figureArticles(toc: string): string[] {
  const lines = toc.split(/\r?\n/);
  const found: string[] = [];
  for (const section of FIGURE_SECTIONS) {
    const start = lines.findIndex(
      (l) => l.trim() === `- title: "${section}"` && /^\s*-/.test(l)
    );
    if (start < 0) throw new Error(`toc.yaml: no "${section}" section`);
    const indent = lines[start]!.search(/\S/);
    const links: string[] = [];
    for (const line of lines.slice(start + 1)) {
      if (line.trim() === "") continue;
      if (line.search(/\S/) <= indent) break;
      const m = /^\s*link:\s*(\S+)\s*$/.exec(line);
      if (m) links.push(m[1]!);
    }
    if (links.length < 2)
      throw new Error(`toc.yaml: "${section}" has no figure articles`);
    found.push(...links.slice(1));
  }
  return found;
}

/** One verse a Translation Notes row is on, with the article it names. */
export type NoteVerse = { chapter: number; verse: number; article: string };

/** A Translation Academy link: manual (`translate`, `checking`, …) and article. */
const SUPPORT = /^rc:\/\/\*\/ta\/man\/([a-z0-9-]+)\/([a-z0-9-]+)$/;

/**
 * The verses each row of a `tn_<BOOK>.tsv` is on, for rows whose
 * `SupportReference` names a Translation Academy article. The rule for each
 * reference form (docs/scoping/metadata.md, "6B: reading Translation Notes"):
 * `c:v` is that verse; `c:v-v` and a verse list `c:v,v` are each of their
 * verses; `c:front` is the chapter's verse 1; `c:intro` and `front:intro`
 * are skipped. Any other form, or a header that is not the 7-column TSV,
 * fails. A blank `SupportReference` names no article and is skipped. A
 * Translation Academy link in another manual (`ta/man/checking/headings`,
 * 9 rows in en_tn v93: 1JN, 2TH, PHM) names no translate article and is
 * skipped too. Any other value (after trimming) fails, so a changed link
 * form cannot drop rows silently (#308).
 */
export function parseTn(tsv: string, book = "?"): NoteVerse[] {
  const [header, ...rows] = tsv.split(/\r?\n/);
  const cols = header?.split("\t") ?? [];
  const ref = cols.indexOf("Reference");
  const sup = cols.indexOf("SupportReference");
  if (ref !== 0 || sup < 0)
    throw new Error(`tn_${book}.tsv: unexpected header "${header}"`);
  const out: NoteVerse[] = [];
  rows.forEach((row, i) => {
    if (row.trim() === "") return;
    const f = row.split("\t");
    const support = (f[sup] ?? "").trim();
    if (support === "") return;
    const m = SUPPORT.exec(support);
    if (!m)
      throw new Error(
        `tn_${book}.tsv line ${i + 2}: SupportReference "${support}" is not rc://*/ta/man/<manual>/<article>`
      );
    if (m[1] !== "translate") return;
    const article = m[2]!;
    const r = f[ref]!;
    const at = `tn_${book}.tsv line ${i + 2}: reference "${r}"`;
    if (/^(?:\d+|front):intro$/.test(r)) return;
    const front = /^(\d+):front$/.exec(r);
    if (front) {
      out.push({ chapter: Number(front[1]), verse: 1, article });
      return;
    }
    const cv = /^(\d+):(\d+(?:-\d+|(?:,\d+)+)?)$/.exec(r);
    if (!cv) throw new Error(`${at} is not a form the reader takes`);
    const chapter = Number(cv[1]);
    const part = cv[2]!;
    const verses: number[] = [];
    if (part.includes("-")) {
      const [a, b] = part.split("-").map(Number) as [number, number];
      if (b < a) throw new Error(`${at} runs backwards`);
      for (let v = a; v <= b; v++) verses.push(v);
    } else verses.push(...part.split(",").map(Number));
    for (const verse of verses) out.push({ chapter, verse, article });
  });
  return out;
}

const cmp = (a: [number, number], b: [number, number]) =>
  a[0] - b[0] || a[1] - b[1];

/**
 * The one segment covering verse `at`. Fails when none covers it, and when
 * more than one does: overlapping segments would otherwise give a figure or
 * term to the first only (#308). `what` names the verse in the message.
 */
export function coveringSegment<
  S extends Pick<Segment, "key" | "start" | "end">,
>(segments: readonly S[], at: [number, number], what: string): S {
  const covering = segments.filter(
    (s) => cmp(s.start, at) <= 0 && cmp(at, s.end) <= 0
  );
  if (covering.length === 0)
    throw new Error(`${what}: no segment covers this verse`);
  if (covering.length > 1)
    throw new Error(
      `${what}: segments overlap (${covering.map((s) => s.key).join(", ")})`
    );
  return covering[0]!;
}

/**
 * Each segment's figures: the distinct figure articles named by a row on any
 * of its verses, sorted. Every segment key is present, with `[]` when it has
 * none. Fails on a verse no segment, or more than one, covers.
 */
export function figureSets(
  verses: readonly NoteVerse[],
  segments: readonly Pick<Segment, "key" | "start" | "end">[],
  figures: readonly string[],
  book = "?"
): Record<string, string[]> {
  const isFigure = new Set(figures);
  const sets = new Map(segments.map((s) => [s.key, new Set<string>()]));
  for (const v of verses) {
    if (!isFigure.has(v.article)) continue;
    const at: [number, number] = [v.chapter, v.verse];
    const seg = coveringSegment(
      segments,
      at,
      `${book} ${v.chapter}:${v.verse}`
    );
    sets.get(seg.key)!.add(v.article);
  }
  return Object.fromEntries(
    segments.map((s) => [s.key, [...sets.get(s.key)!].sort()])
  );
}

/**
 * A figure's name from its `title.md`: the file's one line, trimmed. Fails
 * on an empty file or one with more than one non-blank line.
 */
export function titleOf(md: string, id = "?"): string {
  const lines = md
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "");
  if (lines.length !== 1)
    throw new Error(`${id}: title.md has ${lines.length} non-blank lines`);
  return lines[0]!;
}

/** `data/metadata/<BOOK>.json`. */
export type Metadata = {
  book: string;
  /** "built" from the pinned notes, or "no-notes": the release has none. */
  figures: "built" | "no-notes";
  /** The `sources.json` id of the notes read, or null for "no-notes". */
  notes: string | null;
  /** Every segment key, with its figure article ids (sorted, or `[]`). */
  segments: Record<string, string[]>;
  /** Each figure used, with its name in each language whose TA has it. */
  names: Record<string, Record<string, string>>;
  licence: "CC-BY-SA-4.0";
  attribution: string[];
};

/**
 * Whether a sources.json id is a metadata input: `tn-en-<book>` (notes),
 * `ta-en-toc` (the figure list) or `ta-<lang>-<article>` (a figure's
 * `title.md`). No glossary or structure id has this shape.
 */
export const isMetadataInput = (id: string) =>
  /^tn-en-[a-z0-9]{3}$/.test(id) ||
  id === TOC_ID ||
  /^ta-[a-z]{2,3}(?:-[a-z0-9]{2,8})*-(?:figs|bita)-[a-z0-9]+$/.test(id);

/** A key term's entry in one language, as `data/glossaries/` holds it. */
type GlossaryTerm = {
  headword: string;
  source: string;
  status?: string;
  refs: string[];
};
/** The part of `data/glossaries/<lang>/<BOOK>.json` metadata reads. */
export type GlossaryFile = {
  language: string;
  terms: Record<string, GlossaryTerm>;
  attribution: string[];
};

/** The package fields a metadata file names, so it ties to its package. */
type PackageRef = {
  id: string;
  version: string;
  bookCode: string;
  source: { url: string; revision: string };
};

/** `dist/metadata/<BOOK>.json` (docs/schema.md, "dist/metadata/"). */
export type DistMetadata = {
  format: "bible-passages-metadata";
  formatVersion: 0;
  packageId: string;
  version: string;
  bookCode: string;
  source: { url: string; revision: string };
  dataLicence: "CC-BY-SA-4.0";
  attribution: string;
  figures: {
    status: Metadata["figures"];
    names: Metadata["names"];
    segments: Record<string, string[]>;
  };
  keyTerms: {
    languages: string[];
    terms: Record<
      string,
      Record<string, { headword: string; source: string; status?: string }>
    >;
    segments: Record<string, string[]>;
  };
};

/**
 * The metadata file for one package: its figures from `data/metadata/`, and
 * its key terms from each language's glossary, as built (ADR 0011 decisions
 * 1 and 2). A term a language's checks dropped is not in that language's
 * glossary, so it has no entry for that language; nor has an AI-drafted
 * term still `unreviewed`, which is held as an `unreviewed` title is. A key term is on a
 * segment if any of its refs, in any language, falls in it; `c:front` is
 * the chapter's verse 1, as for titles (#54). Every segment key is listed,
 * in package order, with `[]` when it has nothing. An AI-drafted headword
 * keeps its `source` and `status` (AGENTS.md, "Label AI output").
 */
export function distMetadata(
  pkg: PackageRef,
  segments: readonly Pick<Segment, "key" | "start" | "end">[],
  metadata: Metadata,
  glossaries: readonly GlossaryFile[]
): DistMetadata {
  const keys = segments.map((s) => s.key);
  const figureKeys = Object.keys(metadata.segments);
  if (
    metadata.book !== pkg.bookCode ||
    figureKeys.length !== keys.length ||
    figureKeys.some((k, i) => k !== keys[i])
  )
    throw new Error(
      `${pkg.bookCode}: data/metadata segments do not match the package`
    );
  const languages = [...glossaries.map((g) => g.language)].sort();
  const terms: DistMetadata["keyTerms"]["terms"] = {};
  const onSegment = new Map(keys.map((k) => [k, new Set<string>()]));
  for (const g of [...glossaries].sort((a, b) =>
    a.language < b.language ? -1 : 1
  )) {
    for (const [article, t] of Object.entries(g.terms)) {
      // Held, as an `unreviewed` title is held from the title tables: the
      // checker disagreed or a gate failed (docs/schema.md, glossaries).
      if (t.status === "unreviewed") continue;
      (terms[article] ??= {})[g.language] = {
        headword: t.headword,
        source: t.source,
        ...(t.status === undefined ? {} : { status: t.status }),
      };
      for (const ref of t.refs) {
        const m = /^(\d+):(\d+|front)$/.exec(ref);
        if (!m) throw new Error(`${g.language} ${article}: bad ref "${ref}"`);
        const at: [number, number] = [
          Number(m[1]),
          m[2] === "front" ? 1 : Number(m[2]),
        ];
        const seg = coveringSegment(
          segments,
          at,
          `${g.language} ${article} ${ref}`
        );
        onSegment.get(seg.key)!.add(article);
      }
    }
  }
  const sortedTerms = Object.fromEntries(
    Object.keys(terms)
      .sort()
      .map((a) => [a, terms[a]!])
  );
  const attribution = [
    ...new Set([
      ...metadata.attribution,
      ...glossaries.flatMap((g) => g.attribution),
    ]),
  ];
  return {
    format: "bible-passages-metadata",
    formatVersion: 0,
    packageId: pkg.id,
    version: pkg.version,
    bookCode: pkg.bookCode,
    source: pkg.source,
    dataLicence: "CC-BY-SA-4.0",
    attribution: attribution.join("; "),
    figures: {
      status: metadata.figures,
      names: metadata.names,
      segments: metadata.segments,
    },
    keyTerms: {
      languages,
      terms: sortedTerms,
      segments: Object.fromEntries(
        keys.map((k) => [k, [...onSegment.get(k)!].sort()])
      ),
    },
  };
}
