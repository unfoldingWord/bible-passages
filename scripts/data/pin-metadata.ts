// Pins the Translation Notes and Translation Academy files the metadata
// build reads, writing their entries into sources.json. Run by hand when a
// book or a release is added; the build never runs it.
//
//   node scripts/data/pin-metadata.ts
//
// For each book in METADATA_BOOKS it pins `tn_<BOOK>.tsv` from the TN
// release, which must have it; then `translate/toc.yaml` from the English
// Translation Academy; then, for every figure those notes name, its
// `title.md` from each Translation Academy in TA that has one (a language
// without it gets no name: ADR 0011 decision 3). Each repo's manifest must
// say CC BY-SA 4.0.
import { createHash } from "node:crypto";
import {
  figureArticles,
  isMetadataInput,
  METADATA_BOOKS,
  parseTn,
  TA,
  taAttribution,
  taId,
  taUrl,
  TN,
  tnAttribution,
  tnId,
  tnUrl,
  TOC_ID,
  tocUrl,
} from "../lib/metadata.ts";
import { sources, type Source } from "../lib/sources.ts";
import { writeJson } from "../lib/write.ts";

const API = "https://git.door43.org/api/v1/repos";

async function get(url: string): Promise<Buffer> {
  const res = await fetch(url, { redirect: "error" });
  if (!res.ok) throw new Error(`GET ${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
const sha256 = (bytes: Buffer) =>
  createHash("sha256").update(bytes).digest("hex");

async function checkLicence(repo: string, commit: string): Promise<void> {
  const manifest = (
    await get(
      `https://git.door43.org/${repo}/raw/commit/${commit}/manifest.yaml`
    )
  ).toString("utf8");
  const rights = /^\s*rights:\s*['"]?([^'"\n]+?)['"]?\s*$/m.exec(manifest)?.[1];
  if (rights !== "CC BY-SA 4.0") {
    throw new Error(`${repo}@${commit}: rights "${rights}", not CC BY-SA 4.0`);
  }
}

async function files(repo: string, commit: string): Promise<Set<string>> {
  const tree = JSON.parse(
    (
      await get(`${API}/${repo}/git/trees/${commit}?recursive=1&per_page=99999`)
    ).toString("utf8")
  ) as { truncated: boolean; tree: { path: string }[] };
  if (tree.truncated) throw new Error(`${repo}@${commit}: tree truncated`);
  return new Set(tree.tree.map((t) => t.path));
}

const pin = (
  id: string,
  url: string,
  commit: string,
  attribution: string,
  bytes: Buffer
): Source => ({
  id,
  url,
  revision: commit,
  sha256: sha256(bytes),
  licence: "CC-BY-SA-4.0",
  attribution,
});

await checkLicence(TN.repo, TN.commit);
for (const repo of TA) await checkLicence(repo.repo, repo.commit);

const pins: Source[] = [];
const toc = await get(tocUrl());
const figures = new Set(figureArticles(toc.toString("utf8")));
const used = new Set<string>();
for (const book of METADATA_BOOKS) {
  const tsv = await get(tnUrl(book));
  pins.push(pin(tnId(book), tnUrl(book), TN.commit, tnAttribution(), tsv));
  for (const v of parseTn(tsv.toString("utf8"), book))
    if (figures.has(v.article)) used.add(v.article);
}
pins.push(pin(TOC_ID, tocUrl(), TA[0]!.commit, taAttribution(TA[0]!), toc));

for (const repo of TA) {
  const have = await files(repo.repo, repo.commit);
  const missing: string[] = [];
  for (const figure of [...used].sort()) {
    if (!have.has(`translate/${figure}/title.md`)) {
      missing.push(figure);
      continue;
    }
    const url = taUrl(repo, figure);
    pins.push(
      pin(
        taId(repo.language, figure),
        url,
        repo.commit,
        taAttribution(repo),
        await get(url)
      )
    );
  }
  if (repo.language === "en" && missing.length > 0)
    throw new Error(`en_ta lacks ${missing.join(", ")}`);
  console.log(
    `${repo.language}: ${used.size - missing.length} of ${used.size} figure names${missing.length ? ` (none for ${missing.join(", ")})` : ""}`
  );
}

// Keep every other input; replace the metadata inputs wholesale, where the
// first of them stood (or at the end), so a re-run moves nothing else.
const before = sources();
const first = before.findIndex((s) => isMetadataInput(s.id));
const at = first < 0 ? before.length : first;
const rest = (list: Source[]) => list.filter((s) => !isMetadataInput(s.id));
const kept = new Set(pins.map((p) => p.id));
for (const s of before)
  if (isMetadataInput(s.id) && !kept.has(s.id)) console.log(`removed ${s.id}`);
await writeJson(new URL("../../sources.json", import.meta.url), {
  sources: [...rest(before.slice(0, at)), ...pins, ...rest(before.slice(at))],
});
console.log(`${pins.length} metadata inputs pinned`);
