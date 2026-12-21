// Builds data/metadata/<BOOK>.json for each book in METADATA_BOOKS: the
// figures of speech per segment from the pinned Translation Notes, with each
// figure's name in every language whose pinned Translation Academy has it
// (ADR 0011 decisions 3 and 4; scripts/lib/metadata.ts). A book the pinned
// notes release lacks gets an explicit empty set. Reads only pinned sources
// and committed files; never calls a model.
//
//   node scripts/data/metadata.ts
import { readFileSync } from "node:fs";
import {
  figureArticles,
  figureSets,
  isMetadataInput,
  METADATA_BOOKS,
  parseTn,
  TA,
  taAttribution,
  taId,
  titleOf,
  tnAttribution,
  tnId,
  TN_UNRELEASED,
  TOC_ID,
  type Metadata,
} from "../lib/metadata.ts";
import { readSource, sources, type Source } from "../lib/sources.ts";
import type { Structure } from "../lib/structure.ts";
import { clearJson, writeJson } from "../lib/write.ts";

const root = new URL("../../", import.meta.url);
const out = new URL("data/metadata/", root);
const pins = new Map(sources().map((s) => [s.id, s]));
const pinOf = (id: string): Source => {
  const p = pins.get(id);
  if (!p) throw new Error(`${id} is not pinned in sources.json`);
  return p;
};
const read = (id: string) => readSource(id, { pin: pinOf(id) });

const figures = figureArticles(await read(TOC_ID));

// Every file is built before anything is deleted, so a failed fetch or a
// bad pin leaves the committed data/metadata/ untouched.
const built: Metadata[] = [];
for (const book of METADATA_BOOKS) {
  const structure = JSON.parse(
    readFileSync(new URL(`data/structure/${book}.json`, root), "utf8")
  ) as Structure;
  if (TN_UNRELEASED.includes(book)) {
    built.push({
      book,
      figures: "no-notes",
      notes: null,
      segments: Object.fromEntries(structure.segments.map((s) => [s.key, []])),
      names: {},
      licence: "CC-BY-SA-4.0",
      attribution: [],
    });
    continue;
  }
  const segments = figureSets(
    parseTn(await read(tnId(book)), book),
    structure.segments,
    figures,
    book
  );
  const used = [...new Set(Object.values(segments).flat())].sort();
  const names: Metadata["names"] = {};
  const credited = new Set<string>();
  for (const figure of used) {
    names[figure] = {};
    for (const repo of TA) {
      const id = taId(repo.language, figure);
      if (!pins.has(id)) {
        if (repo.language === "en") throw new Error(`${id} is not pinned`);
        continue;
      }
      names[figure]![repo.language] = titleOf(await read(id), id);
      credited.add(repo.language);
    }
  }
  built.push({
    book,
    figures: "built",
    notes: tnId(book),
    segments,
    names,
    licence: "CC-BY-SA-4.0",
    attribution: [
      tnAttribution(),
      ...TA.filter((r) => credited.has(r.language)).map(taAttribution),
    ],
  });
}

// An input pinned for a book or language the build no longer reads would be
// a pin nobody uses: say so rather than carry it silently.
const read_ = new Set([
  TOC_ID,
  ...built.flatMap((m) =>
    m.notes === null
      ? []
      : [
          m.notes,
          ...Object.entries(m.names).flatMap(([f, byLang]) =>
            Object.keys(byLang).map((l) => taId(l, f))
          ),
        ]
  ),
]);
const unused = [...pins.keys()].filter(
  (id) => isMetadataInput(id) && !read_.has(id)
);
if (unused.length > 0)
  throw new Error(`pinned but not read: ${unused.join(", ")}`);

clearJson(out);
for (const m of built) {
  await writeJson(new URL(`${m.book}.json`, out), m);
  const n = Object.values(m.segments).filter((s) => s.length > 0).length;
  console.log(
    `data/metadata/${m.book}.json: ${m.figures}, ${n} of ${Object.keys(m.segments).length} segments with a figure`
  );
}
