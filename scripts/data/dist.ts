// Generates dist/tc-mobile/ from data/: one tc-mobile template package per
// book, and a title table per package per language that has titles to ship
// (titles/<lang>/<BOOK>.json). Also dist/metadata/<BOOK>.json for each book
// with data/metadata/<BOOK>.json: its figures and key terms (ADR 0011). dist/ is never edited by hand (AGENTS.md);
// tests/dist.test.ts runs tc-mobile's own checker over the output.
//
//   node scripts/data/dist.ts
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { STRUCTURE_BOOKS } from "../lib/books.ts";
import {
  distMetadata,
  type GlossaryFile,
  type Metadata,
} from "../lib/metadata.ts";
import { source } from "../lib/sources.ts";
import type { Structure } from "../lib/structure.ts";
import { titleTable, type TitleEntries } from "../lib/title-table.ts";
import { clearJson, writeJson } from "../lib/write.ts";

const root = new URL("../../", import.meta.url);
const read = (path: string) =>
  JSON.parse(readFileSync(new URL(path, root), "utf8")) as unknown;

/** Set by the release workflow from the tag; unreleased builds say so. */
const VERSION = (read("package.json") as { version: string }).version;
const REVISION = process.env.RELEASE_TAG ?? "unreleased";

/** The `disputeCheck.verses` source of a book's English draft record, if any. */
const disputeVerses = (book: string): string[] => {
  const path = `data/drafts/en/${book}.json`;
  if (!existsSync(new URL(path, root))) return [];
  const verses = (read(path) as { disputeCheck?: { verses: string } })
    .disputeCheck?.verses;
  return verses === undefined ? [] : [verses];
};

type Titles = { name: { text: string; source: string }; titles: TitleEntries };

// A book or language dropped from the build leaves no stale package or table.
const out = new URL("dist/tc-mobile/", root);
clearJson(out);
rmSync(new URL("titles/", out), { recursive: true, force: true });
const metaOut = new URL("dist/metadata/", root);
rmSync(metaOut, { recursive: true, force: true });
const glossaryLanguages = readdirSync(new URL("data/glossaries/", root), {
  withFileTypes: true,
})
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

for (const book of STRUCTURE_BOOKS) {
  const id = book.toLowerCase();
  const structure = read(`data/structure/${book}.json`) as Structure;
  const titles = read(`data/titles/en/${book}.json`) as Titles;
  // The book name's own source is credited too when it is not BSB (ULT for
  // Psalms and Song of Songs, #39).
  const used = [
    ...new Set([
      `bsb-${id}`,
      titles.name.source,
      "ufw-vrs",
      `ufw-chunks-${id}`,
      // The ULT a third check read to settle disputed titles (ADR 0005).
      ...disputeVerses(book),
    ]),
  ].map(source);

  const chapters = new Map<number, Structure["segments"]>();
  for (const s of structure.segments) {
    chapters.set(s.start[0], [...(chapters.get(s.start[0]) ?? []), s]);
  }

  const pkg = {
    format: "tc-mobile-template",
    formatVersion: 0,
    id: `bible-passages:${book}`,
    version: VERSION,
    kind: "bible-book",
    bookCode: book,
    title: { en: titles.name.text },
    titleLanguages: ["en"],
    dataLicence: "CC-BY-SA-4.0",
    recordingLicence: "CC-BY-SA-4.0",
    attribution: used.map((s) => s.attribution).join("; "),
    source: {
      url: "https://github.com/unfoldingWord/bible-passages",
      revision: REVISION,
    },
    chapters: [...chapters].map(([number, segments]) => ({
      key: `${book}.${number}`,
      number,
      segments: segments.map((s) => ({
        key: s.key,
        reference: {
          book,
          startChapter: s.start[0],
          startVerse: s.start[1],
          endChapter: s.end[0],
          endVerse: s.end[1],
        },
        thumbnail: null,
      })),
    })),
  };
  await writeJson(new URL(`${book}.json`, out), pkg);
  console.log(
    `dist/tc-mobile/${book}.json: ${structure.segments.length} segments`
  );

  // One title table per language with titles to ship (scripts/lib/title-table.ts).
  const segmentKeys = pkg.chapters.flatMap((c) => c.segments.map((s) => s.key));
  for (const language of pkg.titleLanguages) {
    const path = `data/titles/${language}/${book}.json`;
    if (!existsSync(new URL(path, root))) continue;
    const entries = (read(path) as Titles).titles;
    const table = titleTable(pkg, language, segmentKeys, entries, path);
    if (table === null) continue;
    const count = Object.keys(table.segments).length;
    await writeJson(new URL(`titles/${language}/${book}.json`, out), table);
    console.log(
      `dist/tc-mobile/titles/${language}/${book}.json: ${count} of ${segmentKeys.length} segments titled`
    );
  }

  // Metadata, for a book that has it built (scripts/data/metadata.ts).
  const metaPath = `data/metadata/${book}.json`;
  if (existsSync(new URL(metaPath, root))) {
    const glossaries = glossaryLanguages
      .map((l) => `data/glossaries/${l}/${book}.json`)
      .filter((p) => existsSync(new URL(p, root)))
      .map((p) => read(p) as GlossaryFile);
    const meta = distMetadata(
      pkg,
      structure.segments,
      read(metaPath) as Metadata,
      glossaries
    );
    await writeJson(new URL(`${book}.json`, metaOut), meta);
    console.log(
      `dist/metadata/${book}.json: figures ${meta.figures.status}, key terms in ${meta.keyTerms.languages.length} languages`
    );
  }
}
