import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FRAME_KEY,
  imageUrl,
  isObsInput,
  keySetProblems,
  OBS,
  OBS_ARTWORK,
  OBS_STORIES,
  obsAttribution,
  obsId,
  obsUrl,
  manifestRights,
  manifestVersion,
  parseObsStory,
  sortedFrames,
  type ObsFile,
} from "../scripts/lib/obs.ts";
import { readSource, sources } from "../scripts/lib/sources.ts";

const img = (key: string, alt = "OBS Image") =>
  `![${alt}](https://cdn.door43.org/obs/jpg/360px/obs-en-${key}.jpg)`;

describe("parseObsStory", () => {
  it("keys frames by image name and keeps title and reference line", () => {
    const md = [
      "# 6. God Provides for Isaac",
      "",
      img("06-01"),
      "",
      "First frame.",
      "",
      img("06-02"),
      "",
      "Second",
      "frame.",
      "",
      "_A Bible story from: Genesis 24:1-25:26_",
      "",
    ].join("\n");
    expect(parseObsStory(md, "06")).toEqual({
      story: "06",
      title: "God Provides for Isaac",
      referenceText: "A Bible story from: Genesis 24:1-25:26",
      frames: [
        { key: "06-01", image: imageUrl("06-01"), text: "First frame." },
        { key: "06-02", image: imageUrl("06-02"), text: "Second frame." },
      ],
    });
  });

  // The Break from #78's 6B: zh_obs v8.3 puts frame N+1's image at the end
  // of frame N's line. Splitting at every image tag keeps every frame.
  it("splits at an image at the end of a text line (the zh_obs shape)", () => {
    const md = [
      "# 6. 上帝供应以撒 #",
      img("06-01", "Image"),
      "第一。 " + img("06-02", "Image"),
      "第二。 " + img("06-03", "Image"),
      "第三。",
      "_本圣经故事来源：创世记24：1-25：26_",
    ].join("\n");
    const s = parseObsStory(md, "06");
    expect(s.title).toBe("上帝供应以撒");
    expect(s.frames.map((f) => [f.key, f.text])).toEqual([
      ["06-01", "第一。"],
      ["06-02", "第二。"],
      ["06-03", "第三。"],
    ]);
  });

  // Format differences measured in the slice 3 releases (22 Dec).
  it("reads an Arabic-Indic story number (ar_obs v1)", () => {
    const md = `# ٢. سقوط\n${img("02-01")}\nنص.\n_ref_`;
    expect(parseObsStory(md, "02").title).toBe("سقوط");
    expect(() =>
      parseObsStory(`# ٣. X\n${img("02-01")}\nA.\n_ref_`, "02")
    ).toThrow("first line");
    // Another script's digits are not read (only the measured case).
    expect(() =>
      parseObsStory(`# २. X\n${img("02-01")}\nA.\n_ref_`, "02")
    ).toThrow("first line");
  });

  it("reads an image URL with a query string (sw_obs v4.2)", () => {
    const md = `# 4. X\n![OBS Image](https://cdn.door43.org/obs/jpg/360px/obs-en-04-01.jpg?direct&)\nA.\n_ref_`;
    expect(parseObsStory(md, "04").frames).toEqual([
      { key: "04-01", image: imageUrl("04-01"), text: "A." },
    ]);
  });

  // zh_obs v8.3's broken tags (33-09, 40-05, 40-06): each is read as text,
  // so its frame is missing and the key-set gate stops the language.
  it.each([
    ["no !", "[Image](https://cdn.door43.org/obs/jpg/360px/obs-en-01-02.jpg)"],
    ["no [", "!Image](https://cdn.door43.org/obs/jpg/360px/obs-en-01-02.jpg)"],
    [
      "wrong host and suffix",
      "![Image](https://cdn.doo43.org/obs/jpg/360px/obs-en-01-02.jpg640x360)",
    ],
  ])("does not read a broken image tag (%s) as a frame", (_name, tag) => {
    const s = parseObsStory(
      `# 1. X\n${img("01-01")}\nA. ${tag}\nB.\n_ref_`,
      "01"
    );
    expect(s.frames.map((f) => f.key)).toEqual(["01-01"]);
    expect(keySetProblems("zh", ["01-01", "01-02"], ["01-01"])).toEqual([
      "zh: no frame 01-02",
    ]);
  });

  it.each([
    ["no title line", `${img("01-01")}\nA.\n_ref_`, "first line"],
    [
      "another story's number",
      `# 2. X\n${img("01-01")}\nA.\n_ref_`,
      "first line",
    ],
    ["no reference line", `# 1. X\n${img("01-01")}\nA.`, "reference"],
    [
      "text before the first image",
      `# 1. X\nStray.\n${img("01-01")}\nA.\n_ref_`,
      "before the first",
    ],
    [
      "a frame of another story",
      `# 1. X\n${img("02-01")}\nA.\n_ref_`,
      "another story",
    ],
    [
      "a key twice",
      `# 1. X\n${img("01-01")}\nA.\n${img("01-01")}\nB.\n_ref_`,
      "twice",
    ],
    [
      "a frame with no text",
      `# 1. X\n${img("01-01")}\n${img("01-02")}\nB.\n_ref_`,
      "no text",
    ],
    ["text and no image", `# 1. X\nA.\n_ref_`, "before the first"],
    ["no frames", `# 1. X\n\n_ref_`, "no frames"],
  ])("throws on %s", (_name, md, message) => {
    expect(() => parseObsStory(md, "01")).toThrow(message);
  });
});

describe("sortedFrames", () => {
  it("puts frames in key order, whatever order the file had", () => {
    const f = (key: string) => ({ key, image: imageUrl(key), text: key });
    const s = {
      story: "06",
      title: "T",
      referenceText: "R",
      frames: [f("06-03"), f("06-01"), f("06-10"), f("06-02")],
    };
    expect(sortedFrames(s).frames.map((x) => x.key)).toEqual([
      "06-01",
      "06-02",
      "06-03",
      "06-10",
    ]);
    expect(s.frames[0]!.key).toBe("06-03"); // the input is not changed
  });
});

// The manifest checks pin-obs.ts runs before pinning (#319). Shaped like
// en_obs v9's manifest.yaml: dublin_core's version at two spaces, a source
// item's version deeper.
describe("manifestRights and manifestVersion", () => {
  const manifest = (rights: string) =>
    [
      "dublin_core:",
      "  identifier: 'obs'",
      `  rights: '${rights}'`,
      "  source:",
      "    -",
      "      identifier: 'obs'",
      "      version: '8'",
      "  version: '9'",
      "checking:",
      "  checking_level: '3'",
    ].join("\n");

  it("reads dublin_core's version, not a source item's", () => {
    expect(manifestVersion(manifest("CC BY-SA 4.0"))).toBe("9");
    expect(manifestRights(manifest("CC BY-SA 4.0"))).toBe("CC BY-SA 4.0");
  });

  it("returns what is there, for pin-obs to refuse", () => {
    expect(manifestRights(manifest("CC BY-ND 4.0"))).toBe("CC BY-ND 4.0");
    expect(manifestRights("dublin_core:\n  identifier: 'obs'")).toBeUndefined();
    expect(manifestVersion("dublin_core:\n    version: '9'")).toBeUndefined();
  });
});

describe("keySetProblems", () => {
  const en = ["06-01", "06-02", "06-03"];
  it("passes en's own key set, in any order", () => {
    expect(keySetProblems("zh", en, ["06-03", "06-01", "06-02"])).toEqual([]);
  });
  it("names every missing and extra key", () => {
    expect(keySetProblems("zh", en, ["06-01", "06-04"])).toEqual([
      "zh: frame 06-04 is not in en",
      "zh: no frame 06-02",
      "zh: no frame 06-03",
    ]);
  });
});

describe("isObsInput", () => {
  it.each(["obs-en-01", "obs-es-419-50", "obs-zh-06"])("claims %s", (id) =>
    expect(isObsInput(id)).toBe(true)
  );
  it.each(["obs-en", "obs-en-1", "obs-en-001", "bsb-tit", "tw-en-kt-god"])(
    "leaves %s",
    (id) => expect(isObsInput(id)).toBe(false)
  );
});

describe("the OBS pins and data/obs/", () => {
  const pins = sources().filter((s) => isObsInput(s.id));

  it("pins exactly each story of each release, at its release commit", () => {
    const want = OBS.flatMap((r) =>
      OBS_STORIES.map((s) => ({
        id: obsId(r.language, s),
        url: obsUrl(r, s),
        revision: r.commit,
        licence: "CC-BY-SA-4.0",
        attribution: obsAttribution(r),
      }))
    );
    expect(pins.map(({ sha256: _, ...p }) => p)).toEqual(want);
  });

  // One test per language, its 50 files read at once: 400 files read one
  // after another took 12 s on CI, past the 5 s limit (#321).
  it.each(OBS.map((r) => [r.language, r] as const))(
    "matches a fresh parse of the pinned files (%s)",
    async (_language, r) => {
      const file = JSON.parse(
        readFileSync(
          new URL(`../data/obs/${r.language}.json`, import.meta.url),
          "utf8"
        )
      ) as ObsFile;
      const stories = await Promise.all(
        OBS_STORIES.map(async (s) =>
          sortedFrames(parseObsStory(await readSource(obsId(r.language, s)), s))
        )
      );
      expect(file).toEqual({
        language: r.language,
        source: { repo: r.repo, release: r.release, commit: r.commit },
        licence: "CC-BY-SA-4.0",
        attribution: [obsAttribution(r), OBS_ARTWORK],
        references: "pending",
        stories,
      });
    }
  );

  // Re-derived from the release itself, not from the parser: en_obs v9
  // story 1 has 16 frames, 01-01 to 01-16 (16 image lines in content/01.md,
  // and the same 16 from door43-preview-renderers 1.7.0, compared on 22 Dec).
  it("gives every language exactly en's frame keys, in the same order", () => {
    const read = (l: string) =>
      JSON.parse(
        readFileSync(new URL(`../data/obs/${l}.json`, import.meta.url), "utf8")
      ) as ObsFile;
    const keys = (f: ObsFile) =>
      f.stories.flatMap((s) => s.frames.map((x) => x.key));
    const en = keys(read("en"));
    expect(OBS.map((r) => r.language)).toEqual([
      "en",
      "ar",
      "es-419",
      "fr",
      "hi",
      "id",
      "pt-BR",
      "ru",
    ]);
    for (const r of OBS) expect(keys(read(r.language)), r.language).toEqual(en);
  });

  // Re-derived from the release, not from the parser: en_obs v9 has 50
  // story files and 598 frame images (content/*.md, counted on 22 Dec; the
  // door43-preview-renderers 1.7.0 output agreed on every key, text, title
  // and reference line). Story 1 has 16, 01-01 to 01-16.
  it("has all 50 stories in en, 598 frames, each story's keys in order", () => {
    const en = JSON.parse(
      readFileSync(new URL("../data/obs/en.json", import.meta.url), "utf8")
    ) as ObsFile;
    expect(en.stories.map((s) => s.story)).toEqual(OBS_STORIES);
    expect(OBS_STORIES).toHaveLength(50);
    expect(en.stories.flatMap((s) => s.frames)).toHaveLength(598);
    for (const s of en.stories) {
      const keys = s.frames.map((f) => f.key);
      expect(keys, s.story).toEqual(
        Array.from(
          { length: keys.length },
          (_, i) => `${s.story}-${String(i + 1).padStart(2, "0")}`
        )
      );
      for (const k of keys) expect(k).toMatch(FRAME_KEY);
    }
    expect(en.stories[0]!.frames).toHaveLength(16);
    expect(en.stories[0]!.title).toBe("The Creation");
  });
});
