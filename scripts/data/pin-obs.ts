// Pins the Open Bible Stories files the OBS build reads (#78), writing their
// entries into sources.json. Run by hand when a story or a language is added;
// the build never runs it.
//
//   node scripts/data/pin-obs.ts
//
// For each release in OBS it checks the manifest says CC BY-SA 4.0 and its
// version is the release named, then pins content/<SS>.md for each story in
// OBS_STORIES. OBS pins replace the old ones where they stood, so a re-run
// moves nothing else.
import { createHash } from "node:crypto";
import {
  isObsInput,
  manifestRights,
  manifestVersion,
  OBS,
  OBS_STORIES,
  obsAttribution,
  obsId,
  obsUrl,
} from "../lib/obs.ts";
import { sources, type Source } from "../lib/sources.ts";
import { writeJson } from "../lib/write.ts";

async function get(url: string): Promise<Buffer> {
  const res = await fetch(url, { redirect: "error" });
  if (!res.ok) throw new Error(`GET ${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const pins: Source[] = [];
for (const r of OBS) {
  const manifest = (
    await get(
      `https://git.door43.org/${r.repo}/raw/commit/${r.commit}/manifest.yaml`
    )
  ).toString("utf8");
  const rights = manifestRights(manifest);
  if (rights !== "CC BY-SA 4.0")
    throw new Error(
      `${r.repo}@${r.commit}: rights "${rights}", not CC BY-SA 4.0`
    );
  const version = manifestVersion(manifest);
  const expected = r.manifestVersion ?? r.release.replace(/^v/, "");
  if (version !== expected)
    throw new Error(
      `${r.repo}@${r.commit}: manifest version ${version}, not ${expected}`
    );
  for (const story of OBS_STORIES) {
    const url = obsUrl(r, story);
    pins.push({
      id: obsId(r.language, story),
      url,
      revision: r.commit,
      sha256: createHash("sha256")
        .update(await get(url))
        .digest("hex"),
      licence: "CC-BY-SA-4.0",
      attribution: obsAttribution(r),
    });
  }
}

const before = sources();
const first = before.findIndex((s) => isObsInput(s.id));
const at = first < 0 ? before.length : first;
const rest = (list: Source[]) => list.filter((s) => !isObsInput(s.id));
await writeJson(new URL("../../sources.json", import.meta.url), {
  sources: [...rest(before.slice(0, at)), ...pins, ...rest(before.slice(at))],
});
console.log(`${pins.length} OBS inputs pinned`);
