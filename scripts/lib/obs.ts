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
  /**
   * The version the release's manifest.yaml states, when it is not the
   * release tag without its "v" (measured, not assumed).
   */
  manifestVersion?: string;
};

/** The pinned OBS releases, by language. en is the reference key set. */
export const OBS: readonly ObsRepo[] = [
  {
    language: "en",
    repo: "unfoldingWord/en_obs",
    release: "v9",
    commit: "d39a1dc7a7557ac54e4a8fecc3462147fe7eec3b",
  },
  // The other v0.1 languages, each at its latest Door43 catalog release
  // (re-measured 22 Dec; unchanged since 5 Nov). Not here: sw_obs v4.2
  // (story 36's file is titled "# 37.") and zh_obs v8.3 (three broken
  // image tags in stories 33 and 40). Both fail the key-set gate; they wait
  // on a content decision (#78), not a special case.
  {
    language: "ar",
    repo: "OBS-Aquifer/ar_obs",
    release: "v1",
    commit: "f79256ee26484b0610a908d7aef618a94dcaceb8",
  },
  {
    language: "es-419",
    repo: "es-419_gl/es-419_obs",
    release: "v2",
    commit: "4a239590d543df59f77d5ee624d475a7488b5fc3",
  },
  {
    language: "fr",
    repo: "unfoldingWord/fr_obs",
    release: "v5.3",
    commit: "8c2dd95d0586da83b1608eded0aed673ab79bb5d",
  },
  {
    language: "hi",
    repo: "Door43-Catalog/hi_obs",
    release: "v8.3",
    commit: "1bd7f9c74476567bf6938bf3186b9366f718dec1",
  },
  {
    language: "id",
    repo: "bahtraku/id_obs",
    release: "v6",
    commit: "61cdd346f906ebaf9c6125d1662dddc0c21a3ae1",
    // The v6 release's manifest says version '5' (observed 22 Dec).
    manifestVersion: "5",
  },
  {
    language: "pt-BR",
    repo: "Door43-Catalog/pt-br_obs",
    release: "v3.2.3",
    commit: "44ddf5c5086838472d123912c5a2e601fc0fdf2f",
  },
  {
    language: "ru",
    repo: "ru_gl/ru_obs",
    release: "v9",
    commit: "0c64b2b167882760cf68143fc252637cba5e3e05",
  },
];

/**
 * The stories built, as two-digit numbers: all 50, in every language in
 * OBS (#78 slices 2 and 3).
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
// A query string after `.jpg` is allowed: sw_obs v4.2 writes
// `obs-en-04-01.jpg?direct&` (measured 22 Dec, #78 slice 3).
const IMAGE =
  /!\[[^\]]*\]\(https:\/\/cdn\.door43\.org\/obs\/jpg\/[^)\s]*?obs-en-(\d\d-\d\d)\.jpg(?:\?[^)\s]*)?\)/g;

// The story number in a title line may be in Arabic-Indic digits: ar_obs v1
// writes `# ٢. …` (U+0660..U+0669, measured 22 Dec). Only that measured
// case is read; another script's digits fail the title check.
const asciiDigits = (n: string): string =>
  n.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660));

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
  const head = /^#\s*([0-9\u0660-\u0669]+)\.\s*(.+?)[\s#]*$/.exec(
    lines[0] ?? ""
  );
  if (!head || asciiDigits(head[1]!).padStart(2, "0") !== story)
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
