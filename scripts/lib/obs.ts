// Open Bible Stories (OBS) as data: stories, frames and frame text, keyed by
// OBS's own image names (#78, O1). Titles (O2) and Bible references are not
// here yet: references wait on the product owner's ruling on their source.
//
// Why not the door43-preview-renderers reader (the 6B's Bend): its frame
// split is the observed Break. It starts a frame only at an image on its own
// line and numbers frames by counting, so zh_obs v8.3, which puts frame N+1's
// image at the end of frame N's line, comes out as 592 mis-keyed frames
// instead of 598 (#78, 6B of 21 Dec). What is left once that is fixed is a
// title line, a split at image tags and a reference line, which does not
// justify a dependency of 294 packages.

/** A Door43 OBS release this build reads. */
export type ObsRepo = {
  language: string;
  /** Door43 owner/name. */
  repo: string;
  release: string;
  commit: string;
};

/** The pinned OBS releases, by language. en is the reference key set. */
export const OBS: readonly ObsRepo[] = [
  {
    language: "en",
    repo: "unfoldingWord/en_obs",
    release: "v9",
    commit: "d39a1dc7a7557ac54e4a8fecc3462147fe7eec3b",
  },
];

/**
 * The stories built, as two-digit numbers: all 50 (#78 slice 2, en). The
 * other languages follow, zh last.
 */
export const OBS_STORIES: readonly string[] = Array.from(
  { length: 50 },
  (_, i) => String(i + 1).padStart(2, "0")
);

/** The sources.json id of a story file. */
export const obsId = (language: string, story: string): string =>
  `obs-${language.toLowerCase()}-${story}`;

/** Whether a sources.json id is an OBS story file. */
export const isObsInput = (id: string): boolean =>
  /^obs-[a-z0-9-]+-\d\d$/.test(id);

export const obsUrl = (r: ObsRepo, story: string): string =>
  `https://git.door43.org/${r.repo}/raw/commit/${r.commit}/content/${story}.md`;

export const obsAttribution = (r: ObsRepo): string =>
  `Open Bible Stories (${r.language}), ${r.repo} ${r.release}, CC BY-SA 4.0`;

/**
 * The artwork the image URLs point to. It is not copied into this dataset;
 * the credit travels with the URLs so a consumer who shows them can comply.
 */
export const OBS_ARTWORK =
  "OBS artwork © Sweet Publishing (www.sweetpublishing.com), CC BY-SA 3.0, linked not included";

/** The frame image a key names, at the Door43 CDN's 360px size. */
export const imageUrl = (key: string): string =>
  `https://cdn.door43.org/obs/jpg/360px/obs-en-${key}.jpg`;

/** A frame key: two-digit story, hyphen, two-digit frame (`06-05`). */
export const FRAME_KEY = /^\d\d-\d\d$/;

export type ObsFrame = { key: string; image: string; text: string };

export type ObsStory = {
  story: string;
  /** The story's title as the release writes it, its number removed. */
  title: string;
  /** The release's own reference line, as display text in its language. */
  referenceText: string;
  frames: ObsFrame[];
};

// Any image tag, wherever it sits on its line: its name is the frame key.
// Deliberately narrow: only Door43 CDN OBS artwork (`obs-en-SS-FF.jpg`, the
// one set of artwork every language uses). A tag with another path is read
// as text, so its frame goes missing and the key-set gate stops the build.
// Do not widen it without a measured case (#319).
const IMAGE =
  /!\[[^\]]*\]\(https:\/\/cdn\.door43\.org\/obs\/jpg\/[^)\s]*?obs-en-(\d\d-\d\d)\.jpg\)/g;

/**
 * One story file: a `# N. Title` line, then for each frame its image and its
 * text, then an italic reference line. A frame is keyed by its image's name,
 * never by counting, and its text runs to the next image tag (on any line) or
 * to the reference line. Throws on anything else: a missing title or
 * reference line, text before the first image, a frame with no text, a key
 * of another story, or a key twice.
 */
export function parseObsStory(md: string, story: string): ObsStory {
  const lines = md.replace(/\r\n?/g, "\n").trim().split("\n");
  const head = /^#\s*(\d+)\.\s*(.+?)[\s#]*$/.exec(lines[0] ?? "");
  if (!head || head[1]!.padStart(2, "0") !== story)
    throw new Error(
      `${story}: first line is not "# ${Number(story)}. <title>"`
    );
  const ref = /^_(.+)_$/.exec(lines[lines.length - 1]!.trim());
  if (lines.length < 3 || !ref)
    throw new Error(`${story}: last line is not an _italic_ reference`);
  const parts = lines.slice(1, -1).join("\n").split(IMAGE);
  if (parts[0]!.trim() !== "")
    throw new Error(`${story}: text before the first frame image`);
  const frames: ObsFrame[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i]!;
    const text = parts[i + 1]!.replace(/\s+/g, " ").trim();
    if (!key.startsWith(`${story}-`))
      throw new Error(`${story}: frame image ${key} is of another story`);
    if (frames.some((f) => f.key === key))
      throw new Error(`${story}: frame ${key} twice`);
    if (text === "") throw new Error(`${story}: frame ${key} has no text`);
    frames.push({ key, image: imageUrl(key), text });
  }
  if (frames.length === 0) throw new Error(`${story}: no frames`);
  return {
    story,
    title: head[2]!,
    referenceText: ref[1]!.trim(),
    frames,
  };
}

/**
 * A story with its frames in key order (#319). The gate compares key sets,
 * so a language whose file orders frames differently would still pass it;
 * written in key order, every language's frames line up by index too.
 */
export const sortedFrames = (s: ObsStory): ObsStory => ({
  ...s,
  frames: [...s.frames].sort((a, b) =>
    a.key < b.key ? -1 : a.key > b.key ? 1 : 0
  ),
});

/** The `rights:` value of a Door43 manifest.yaml, or undefined. */
export const manifestRights = (yaml: string): string | undefined =>
  /^\s*rights:\s*['"]?([^'"\n]+?)['"]?\s*$/m.exec(yaml)?.[1];

/**
 * The resource's own version in a Door43 manifest.yaml: the last
 * `version:` at two spaces of indent (dublin_core's), not a source item's
 * (deeper), or undefined.
 */
export const manifestVersion = (yaml: string): string | undefined =>
  [...yaml.matchAll(/^ {2}version:\s*['"]?([^'"\n]+?)['"]?\s*$/gm)]
    .map((m) => m[1])
    .at(-1);

/**
 * Where a language's frame keys differ from en's (#78, A-32): one message
 * per missing or extra key, sorted. A language whose key set is not en's
 * fails the build; it never ships with frames merged or mis-keyed.
 */
export function keySetProblems(
  language: string,
  en: readonly string[],
  keys: readonly string[]
): string[] {
  const want = new Set(en);
  const have = new Set(keys);
  return [
    ...[...want]
      .filter((k) => !have.has(k))
      .map((k) => `${language}: no frame ${k}`),
    ...[...have]
      .filter((k) => !want.has(k))
      .map((k) => `${language}: frame ${k} is not in en`),
  ].sort();
}

/** data/obs/<lang>.json. */
export type ObsFile = {
  language: string;
  source: { repo: string; release: string; commit: string };
  licence: string;
  attribution: string[];
  /** Bible references: pending the product owner's ruling on their source. */
  references: "pending";
  stories: ObsStory[];
};
