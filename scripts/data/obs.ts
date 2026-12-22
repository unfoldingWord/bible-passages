// Builds data/obs/<lang>.json from the pinned Open Bible Stories files
// (#78, O1): each story's title and reference line as the release writes
// them, and its frames keyed by image name (SS-FF) with their text. Every
// language's frame keys must be exactly en's (A-32), or the build stops.
// Bible references are pending the product owner's ruling on their source.
//
//   node scripts/data/obs.ts
import { mkdirSync } from "node:fs";
import {
  isObsInput,
  keySetProblems,
  OBS,
  OBS_ARTWORK,
  OBS_STORIES,
  obsId,
  parseObsStory,
  sortedFrames,
  type ObsFile,
} from "../lib/obs.ts";
import { readSource, source, sources } from "../lib/sources.ts";
import { clearJson, writeJson } from "../lib/write.ts";

const out = new URL("../../data/obs/", import.meta.url);

// Every pinned OBS input is read: a pin for a story or language the build
// does not cover is an error, not a silent extra.
const wanted = new Set(
  OBS.flatMap((r) => OBS_STORIES.map((s) => obsId(r.language, s)))
);
const stray = sources()
  .map((s) => s.id)
  .filter((id) => isObsInput(id) && !wanted.has(id));
if (stray.length > 0)
  throw new Error(`pinned but not built: ${stray.join(", ")}`);

const files: ObsFile[] = [];
for (const r of OBS) {
  const stories = [];
  for (const story of OBS_STORIES) {
    const id = obsId(r.language, story);
    stories.push(sortedFrames(parseObsStory(await readSource(id), story)));
  }
  const pin = source(obsId(r.language, OBS_STORIES[0]!));
  files.push({
    language: r.language,
    source: { repo: r.repo, release: r.release, commit: r.commit },
    licence: pin.licence,
    attribution: [pin.attribution, OBS_ARTWORK],
    references: "pending",
    stories,
  });
}

const keys = (f: ObsFile) =>
  f.stories.flatMap((s) => s.frames.map((x) => x.key));
const en = files.find((f) => f.language === "en");
if (!en) throw new Error("OBS: no en release");
const problems = files.flatMap((f) =>
  keySetProblems(f.language, keys(en), keys(f))
);
if (problems.length > 0)
  throw new Error(`OBS frame keys differ from en:\n${problems.join("\n")}`);

mkdirSync(out, { recursive: true });
clearJson(out);
for (const f of files) {
  await writeJson(new URL(`${f.language}.json`, out), f);
  console.log(
    `obs ${f.language}: ${f.stories.length} stories, ${keys(f).length} frames`
  );
}
