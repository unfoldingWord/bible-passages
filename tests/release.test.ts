import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { STRUCTURE_BOOKS } from "../scripts/lib/books.ts";
import { BOOK_CODES } from "../scripts/lib/gates.ts";
import {
  assetNameProblems,
  checkAssets,
  escapeCommandData,
  isAssetName,
} from "../scripts/lib/release.ts";

// A dist/tc-mobile/ with one package per [file, revision].
function dist(packages: [string, unknown][]): string {
  const dir = mkdtempSync(join(tmpdir(), "release-assets-"));
  for (const [name, revision] of packages) {
    writeFileSync(
      join(dir, name),
      JSON.stringify({ id: name, source: { url: "x", revision } })
    );
  }
  return dir;
}

// A dist/tc-mobile/ with packages TIT and PHP at version 0.1.0, built for
// v0.1.0, and title tables added by table().
function release(): string {
  const dir = mkdtempSync(join(tmpdir(), "release-assets-"));
  for (const book of ["TIT", "PHP"])
    writeFileSync(
      join(dir, `${book}.json`),
      JSON.stringify({
        id: `bible-passages:${book}`,
        version: "0.1.0",
        source: { url: "x", revision: "v0.1.0" },
      })
    );
  return dir;
}

function table(
  dir: string,
  language: string,
  book: string,
  fields: Record<string, unknown> = {}
): void {
  mkdirSync(join(dir, "titles", language), { recursive: true });
  writeFileSync(
    join(dir, "titles", language, `${book}.json`),
    JSON.stringify({
      packageId: `bible-passages:${book}`,
      version: "0.1.0",
      language,
      chapters: {},
      segments: {},
      ...fields,
    })
  );
}

// A dist/metadata/ beside release()'s packages, with one file per book.
function metadata(
  books: [book: string, fields?: Record<string, unknown>][]
): string {
  const dir = mkdtempSync(join(tmpdir(), "release-metadata-"));
  for (const [book, fields = {}] of books)
    writeFileSync(
      join(dir, `${book}.json`),
      JSON.stringify({
        format: "bible-passages-metadata",
        formatVersion: 0,
        figures: {},
        keyTerms: {},
        packageId: `bible-passages:${book}`,
        version: "0.1.0",
        bookCode: book,
        source: { url: "x", revision: "v0.1.0" },
        ...fields,
      })
    );
  return dir;
}

// release() with a bookCode on each package, as dist.ts writes them.
function releaseWithCodes(): string {
  const dir = mkdtempSync(join(tmpdir(), "release-assets-"));
  for (const book of ["TIT", "PHP"])
    writeFileSync(
      join(dir, `${book}.json`),
      JSON.stringify({
        id: `bible-passages:${book}`,
        version: "0.1.0",
        bookCode: book,
        source: { url: "x", revision: "v0.1.0" },
      })
    );
  return dir;
}

describe("release metadata assets (ADR 0011)", () => {
  it("attaches each metadata file as metadata.<BOOK>.json", () => {
    const dir = releaseWithCodes();
    const meta = metadata([["TIT"], ["PHP"]]);
    expect(checkAssets(dir, "v0.1.0", meta)).toEqual({
      assets: [
        { file: join(dir, "PHP.json"), name: "PHP.json" },
        { file: join(dir, "TIT.json"), name: "TIT.json" },
        { file: join(meta, "PHP.json"), name: "metadata.PHP.json" },
        { file: join(meta, "TIT.json"), name: "metadata.TIT.json" },
      ],
      problems: [],
    });
  });

  it("checks nothing when there is no metadata directory", () => {
    const dir = releaseWithCodes();
    const gone = join(tmpdir(), "release-metadata-absent-xyz");
    expect(checkAssets(dir, "v0.1.0", gone).problems).toEqual([]);
    expect(checkAssets(dir, "v0.1.0").assets).toHaveLength(2);
  });

  it("fails on a metadata file that does not match its package or the tag", () => {
    const dir = releaseWithCodes();
    const meta = metadata([
      [
        "TIT",
        {
          format: "x",
          packageId: "bible-passages:PHP",
          version: "0.0.9",
          bookCode: "PHP",
          source: { url: "x", revision: "unreleased" },
        },
      ],
      ["GEN"],
    ]);
    const { assets, problems } = checkAssets(dir, "v0.1.0", meta);
    expect(assets.map((a) => a.name)).toEqual([
      "PHP.json",
      "TIT.json",
      "metadata.TIT.json",
    ]);
    expect(problems).toEqual([
      "metadata/GEN.json: no package GEN.json in this release",
      'metadata/TIT.json: format is "x", not "bible-passages-metadata"',
      'metadata/TIT.json: source.revision is "unreleased", not "v0.1.0"',
      'metadata/TIT.json: packageId is "bible-passages:PHP", not "bible-passages:TIT" (TIT.json\'s id)',
      'metadata/TIT.json: version is "0.0.9", not "0.1.0" (TIT.json\'s version)',
      'metadata/TIT.json: bookCode is "PHP", not "TIT" (TIT.json\'s bookCode)',
    ]);
  });

  // #308: the release asset holds to the published contract, not just its
  // package and tag.
  it("fails on a metadata file at another formatVersion or without figures or keyTerms", () => {
    const dir = releaseWithCodes();
    const meta = metadata([
      ["TIT", { formatVersion: 1, figures: [], keyTerms: undefined }],
    ]);
    expect(checkAssets(dir, "v0.1.0", meta).problems).toEqual([
      "metadata/TIT.json: formatVersion is 1, not 0",
      "metadata/TIT.json: figures is not an object",
      "metadata/TIT.json: keyTerms is not an object",
    ]);
  });

  it("fails on a metadata file that leaves out formatVersion or figures", () => {
    const dir = releaseWithCodes();
    const meta = metadata([["TIT"]]);
    const file = join(meta, "TIT.json");
    const body = JSON.parse(readFileSync(file, "utf8")) as Record<
      string,
      unknown
    >;
    delete body.formatVersion;
    delete body.figures;
    writeFileSync(file, JSON.stringify(body));
    expect(checkAssets(dir, "v0.1.0", meta).problems).toEqual([
      "metadata/TIT.json: formatVersion is undefined, not 0",
      "metadata/TIT.json: figures is not an object",
    ]);
  });

  it("fails on anything in the metadata directory but <BOOK>.json files", () => {
    const dir = releaseWithCodes();
    const meta = metadata([["TIT"]]);
    writeFileSync(join(meta, "XYZ.json"), "{}");
    writeFileSync(join(meta, "PHP.json"), "not json");
    mkdirSync(join(meta, "en"));
    symlinkSync(join(meta, "TIT.json"), join(meta, "GEN.json"));
    const { assets, problems } = checkAssets(dir, "v0.1.0", meta);
    expect(assets.map((a) => a.name)).toEqual([
      "PHP.json",
      "TIT.json",
      "metadata.TIT.json",
    ]);
    expect(problems).toHaveLength(4);
    expect(problems[0]).toBe(
      '"metadata/GEN.json": symlink is not a regular file'
    );
    expect(problems[1]).toMatch(/^metadata\/PHP\.json: not JSON/);
    expect(problems[2]).toBe('"metadata/XYZ.json": not a metadata <BOOK>.json');
    expect(problems[3]).toBe('"metadata/en": directory is not a regular file');
  });

  it("the CLI attaches dist/metadata beside the packages when given both", () => {
    const dir = releaseWithCodes();
    const meta = metadata([["TIT"]]);
    const run = spawnSync(
      "node",
      ["scripts/release/assets.ts", "v0.1.0", dir, meta],
      { encoding: "utf8" }
    );
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(run.stdout).toBe(
      [
        `PHP.json\t${join(dir, "PHP.json")}`,
        `TIT.json\t${join(dir, "TIT.json")}`,
        `metadata.TIT.json\t${join(meta, "TIT.json")}`,
        "",
      ].join("\n")
    );
  });
});

describe("release assets", () => {
  it("lists every top-level package when each carries the tag", () => {
    const dir = dist([
      ["TIT.json", "v0.1.0"],
      ["GEN.json", "v0.1.0"],
    ]);
    expect(checkAssets(dir, "v0.1.0")).toEqual({
      assets: [
        { file: join(dir, "GEN.json"), name: "GEN.json" },
        { file: join(dir, "TIT.json"), name: "TIT.json" },
      ],
      problems: [],
    });
  });

  it("fails when a file has the wrong revision", () => {
    const dir = dist([
      ["GEN.json", "v0.1.0"],
      ["TIT.json", "unreleased"],
      ["RUT.json", "v0.0.9"],
    ]);
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      'RUT.json: source.revision is "v0.0.9", not "v0.1.0"',
      'TIT.json: source.revision is "unreleased", not "v0.1.0"',
    ]);
  });

  it("fails when a file has no revision or is not JSON", () => {
    const dir = dist([["GEN.json", undefined]]);
    writeFileSync(join(dir, "TIT.json"), "{");
    const { problems } = checkAssets(dir, "v0.1.0");
    expect(problems).toHaveLength(2);
    expect(problems[0]).toBe(
      'GEN.json: source.revision is undefined, not "v0.1.0"'
    );
    expect(problems[1]).toMatch(/^TIT\.json: not JSON/);
  });

  it("fails on a top-level file that is not a package, but keeps .gitkeep", () => {
    const dir = dist([["TIT.json", "v0.1.0"]]);
    writeFileSync(join(dir, ".gitkeep"), "");
    writeFileSync(join(dir, "README.txt"), "x");
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      '"README.txt": top-level file is not a package <BOOK>.json',
    ]);
  });

  // Neither is a regular file, so neither would be checked or attached.
  it("fails on a top-level symlink or directory named .json", () => {
    const dir = dist([["TIT.json", "v0.1.0"]]);
    symlinkSync(join(dir, "TIT.json"), join(dir, "link.json"));
    mkdirSync(join(dir, "x.json"));
    symlinkSync(join(dir, "TIT.json"), join(dir, "link"));
    expect(checkAssets(dir, "v0.1.0")).toEqual({
      assets: [{ file: join(dir, "TIT.json"), name: "TIT.json" }],
      problems: [
        '"link": top-level symlink is not a regular file',
        '"link.json": top-level symlink is not a regular file',
        '"x.json": top-level directory is not a regular file',
      ],
    });
  });

  // Not attached and not revision-checked, so it must not pass silently.
  it("fails on a nested symlink", () => {
    const dir = dist([["TIT.json", "v0.1.0"]]);
    mkdirSync(join(dir, "titles/en"), { recursive: true });
    symlinkSync(join(dir, "TIT.json"), join(dir, "titles/en/TIT.json"));
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      '"titles/en/TIT.json": nested symlink is not a regular file',
    ]);
  });

  // Every name in a message is JSON-quoted: a name may hold a tab, CR or LF,
  // which would split the "::error::" line the CLI prints (#120).
  it("quotes the name of every entry that is not attached (#120)", () => {
    const dir = dist([["TIT.json", "v0.1.0"]]);
    mkdirSync(join(dir, "a\nb.json"));
    symlinkSync(join(dir, "TIT.json"), join(dir, "l\tk"));
    mkdirSync(join(dir, "titles/en"), { recursive: true });
    writeFileSync(join(dir, "titles/en/T\rT.json"), "{}");
    symlinkSync(join(dir, "TIT.json"), join(dir, "titles/en/x\ny.json"));
    const { assets, problems } = checkAssets(dir, "v0.1.0");
    expect(problems).toEqual([
      '"titles/en/T\\rT.json": nested file has no release asset name',
      '"titles/en/x\\ny.json": nested symlink is not a regular file',
      '"a\\nb.json": top-level directory is not a regular file',
      '"l\\tk": top-level symlink is not a regular file',
    ]);
    for (const p of problems) expect(p).not.toMatch(/[\t\r\n]/);
    expect(assets.map((a) => a.name)).toEqual(["TIT.json"]);
  });

  // The directory is the caller's argument, quoted like every other name
  // (#128).
  it("fails on no packages", () => {
    const dir = dist([]);
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      `${JSON.stringify(dir)} has no packages`,
    ]);
    const odd = join(dir, "a\nb");
    mkdirSync(odd);
    expect(checkAssets(odd, "v0.1.0").problems).toEqual([
      `${JSON.stringify(odd)} has no packages`,
    ]);
  });

  it("attaches each title table as titles.<lang>.<BOOK>.json (#61)", () => {
    const dir = release();
    table(dir, "en", "TIT");
    table(dir, "es-419", "TIT");
    table(dir, "en", "PHP");
    expect(checkAssets(dir, "v0.1.0")).toEqual({
      assets: [
        { file: join(dir, "PHP.json"), name: "PHP.json" },
        { file: join(dir, "TIT.json"), name: "TIT.json" },
        { file: join(dir, "titles/en/PHP.json"), name: "titles.en.PHP.json" },
        { file: join(dir, "titles/en/TIT.json"), name: "titles.en.TIT.json" },
        {
          file: join(dir, "titles/es-419/TIT.json"),
          name: "titles.es-419.TIT.json",
        },
      ],
      problems: [],
    });
  });

  // A table carries no source.revision; it is tied to the release through
  // the package it names, whose revision is checked.
  it("fails on a title table that does not match its package", () => {
    const dir = release();
    table(dir, "en", "TIT", { packageId: "bible-passages:PHP" });
    table(dir, "fr", "TIT", { version: "0.0.9" });
    table(dir, "es-419", "TIT", { language: "es" });
    table(dir, "en", "PHP", { version: undefined });
    table(dir, "en", "GEN");
    mkdirSync(join(dir, "titles/hi"), { recursive: true });
    writeFileSync(join(dir, "titles/hi/TIT.json"), "[1]");
    // In asset-name order: titles.en.GEN, .en.PHP, .en.TIT, .es-419.TIT, ...
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      "titles/en/GEN.json: no package GEN.json in this release",
      'titles/en/PHP.json: version is undefined, not "0.1.0" (PHP.json\'s version)',
      'titles/en/TIT.json: packageId is "bible-passages:PHP", not "bible-passages:TIT" (TIT.json\'s id)',
      'titles/es-419/TIT.json: language is "es", not "es-419"',
      'titles/fr/TIT.json: version is "0.0.9", not "0.1.0" (TIT.json\'s version)',
      "titles/hi/TIT.json: not a JSON object",
    ]);
  });

  it("fails on any other nested file", () => {
    const dir = release();
    const bad = [
      "titles/TIT.json",
      "titles/en/x/TIT.json",
      "titles/en/tit.json",
      "titles/en/TITUS.json",
      "titles/en/README.txt",
      "titles/EN/TIT.json",
      "other/en/TIT.json",
      "en/TIT.json",
      // Private-use tags are not supported yet (#92, docs/schema.md).
      "titles/el-x-koine/TIT.json",
    ];
    for (const f of bad) {
      mkdirSync(join(dir, f, ".."), { recursive: true });
      writeFileSync(join(dir, f), "{}");
    }
    const { assets, problems } = checkAssets(dir, "v0.1.0");
    expect(problems).toEqual(
      bad
        .map(
          (f) => `${JSON.stringify(f)}: nested file has no release asset name`
        )
        .sort()
    );
    expect(assets.map((a) => a.name)).toEqual(["PHP.json", "TIT.json"]);
  });

  // Asset names are an allowlist (#108): a package is <BOOK>.json with a
  // known book code, a table titles.<lang>.<BOOK>.json. Anything else at the
  // top level stops the release; it is neither read nor attached. That
  // covers run.sh's TAB-split lines and gh's "file#label" (#92), and a
  // top-level file named like a table's asset.
  it("fails on a top-level .json file not named <BOOK>.json (#108)", () => {
    const names = [
      "ab.json",
      "a#b.json",
      "a\tb.json",
      "a\nb.json",
      "a\rb.json",
      "XYZ.json",
      "tit.json",
      "TITUS.json",
      "TIT.JSON",
      "titles.en.TIT.json",
    ];
    const dir = release();
    table(dir, "en", "TIT");
    for (const n of names)
      writeFileSync(
        join(dir, n),
        JSON.stringify({ source: { revision: "v0.1.0" } })
      );
    const { assets, problems } = checkAssets(dir, "v0.1.0");
    expect(problems).toEqual(
      [...names]
        .sort()
        .map(
          (n) =>
            `${JSON.stringify(n)}: top-level file is not a package <BOOK>.json`
        )
    );
    expect(assets.map((a) => a.name)).toEqual([
      "PHP.json",
      "TIT.json",
      "titles.en.TIT.json",
    ]);
  });

  it("allows only <BOOK>.json, titles.<lang>.<BOOK>.json and metadata.<BOOK>.json (#108)", () => {
    for (const n of [
      "TIT.json",
      "1CO.json",
      "titles.en.TIT.json",
      "titles.es-419.PHP.json",
      "metadata.TIT.json",
    ])
      expect(isAssetName(n), n).toBe(true);
    for (const n of [
      "ab.json",
      "a#b.json",
      "a\tb.json",
      "a\rb.json",
      "a\nb.json",
      "XYZ.json",
      "TIT.json\n",
      "TIT#x.json",
      "titles.en.XYZ.json",
      "titles.EN.TIT.json",
      "titles.en.TIT#x.json",
      "titles.e\tn.TIT.json",
      "titles.el-x-koine.TIT.json",
      "titles..TIT.json",
      "titles.en.TIT",
      "titles/en/TIT.json",
      "metadata.XYZ.json",
      "metadata.en.TIT.json",
      "metadata.TIT",
      "metadata/TIT.json",
    ])
      expect(isAssetName(n), JSON.stringify(n)).toBe(false);
  });

  // The asset grammar's safety (no tab, CR, LF or "#") rests on the book-code
  // alphabet, so pin it, and pin books.ts to the second list in gates.ts (#120).
  it("every book code is [0-9A-Z]{3}, a package name, and in BOOK_CODES (#120)", () => {
    expect(STRUCTURE_BOOKS).toHaveLength(66);
    for (const code of STRUCTURE_BOOKS) {
      expect(code).toMatch(/^[0-9A-Z]{3}$/);
      expect(isAssetName(`${code}.json`), code).toBe(true);
    }
    expect(new Set(STRUCTURE_BOOKS)).toEqual(new Set(BOOK_CODES));
    expect(new Set(STRUCTURE_BOOKS).size).toBe(STRUCTURE_BOOKS.length);
    expect(new Set(BOOK_CODES).size).toBe(BOOK_CODES.length);
  });

  // The last guard before run.sh, which copies each file to <stage>/<name>:
  // a repeated name would overwrite the first copy and attach one file
  // silently. checkAssets cannot build such a list today, so the guard is
  // tested here on lists directly (#120).
  it("names every bad or repeated asset name, each once (#120)", () => {
    expect(
      assetNameProblems(["PHP.json", "TIT.json", "titles.en.TIT.json"])
    ).toEqual([]);
    expect(
      assetNameProblems([
        "TIT.json",
        "a\tb.json",
        "titles.en.TIT.json",
        "TIT.json",
        "a\tb.json",
        "XYZ.json",
      ])
    ).toEqual([
      '"TIT.json": 2 files share this asset name',
      '"XYZ.json": not a release asset name',
      '"a\\tb.json": not a release asset name',
      '"a\\tb.json": 2 files share this asset name',
    ]);
  });

  // The message states how many files share the name (#128).
  it("says how many files share an asset name (#128)", () => {
    expect(
      assetNameProblems([
        "TIT.json",
        "PHP.json",
        "TIT.json",
        "titles.en.TIT.json",
        "TIT.json",
        "PHP.json",
      ])
    ).toEqual([
      '"PHP.json": 2 files share this asset name',
      '"TIT.json": 3 files share this asset name',
    ]);
  });

  // GitHub decodes %25, %0D and %0A in a workflow command's message, so
  // the CLI encodes %, CR and LF as the runner expects (#128).
  it("escapes %, CR and LF in a workflow command's message (#128)", () => {
    expect(escapeCommandData("plain")).toBe("plain");
    expect(escapeCommandData("a%0Ab")).toBe("a%250Ab");
    expect(escapeCommandData("100%")).toBe("100%25");
    expect(escapeCommandData("a\rb\nc\r\n")).toBe("a%0Db%0Ac%0D%0A");
    expect(escapeCommandData("%\n")).toBe("%25%0A");
  });

  it("fails on a title table for an unknown book code (#108)", () => {
    const dir = release();
    table(dir, "en", "XYZ");
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      '"titles/en/XYZ.json": nested file has no release asset name',
    ]);
  });

  // The package's own problem is reported; the table must not claim the
  // package is missing when it is present but unreadable.
  it("says a table's package failed validation, not that it is missing (#92)", () => {
    const dir = release();
    writeFileSync(join(dir, "TIT.json"), "{");
    writeFileSync(join(dir, "PHP.json"), "[1]");
    table(dir, "en", "TIT");
    table(dir, "en", "PHP");
    const { problems } = checkAssets(dir, "v0.1.0");
    expect(problems).toHaveLength(4);
    expect(problems[0]).toBe("PHP.json: not a JSON object");
    expect(problems[1]).toMatch(/^TIT\.json: not JSON/);
    expect(problems.slice(2)).toEqual([
      "titles/en/PHP.json: package PHP.json failed validation",
      "titles/en/TIT.json: package TIT.json failed validation",
    ]);
  });

  // The table body tc-mobile reads (scripts/lib/title-table.ts, TitleTable).
  // Each failing limb is its own problem (#108).
  it("names each way a title table's body is not chapters and segments (#108)", () => {
    const dir = release();
    table(dir, "en", "TIT", { chapters: [] });
    table(dir, "es", "TIT", { segments: null });
    table(dir, "fr", "TIT", { chapters: undefined });
    table(dir, "hi", "TIT", { source: { revision: "v0.1.0" } });
    table(dir, "en", "PHP", { segments: "x" });
    table(dir, "id", "TIT", {
      chapters: undefined,
      segments: 1,
      source: null,
    });
    table(dir, "ru", "TIT");
    expect(checkAssets(dir, "v0.1.0").problems).toEqual([
      'titles/en/PHP.json: segments is "x", not an object',
      "titles/en/TIT.json: chapters is [], not an object",
      "titles/es/TIT.json: segments is null, not an object",
      "titles/fr/TIT.json: chapters is undefined, not an object",
      "titles/hi/TIT.json: has a source block; a title table has none",
      "titles/id/TIT.json: chapters is undefined, not an object",
      "titles/id/TIT.json: segments is 1, not an object",
      "titles/id/TIT.json: has a source block; a title table has none",
    ]);
  });

  // One pass lists every reason: the body is checked even when the table's
  // package is missing or unreadable (#108).
  it("checks a table's body when its package is missing or unreadable (#108)", () => {
    const dir = release();
    writeFileSync(join(dir, "PHP.json"), "{");
    table(dir, "en", "PHP", { chapters: [] });
    table(dir, "en", "GEN", { source: {} });
    const { problems } = checkAssets(dir, "v0.1.0");
    expect(problems[0]).toMatch(/^PHP\.json: not JSON/);
    expect(problems.slice(1)).toEqual([
      "titles/en/GEN.json: has a source block; a title table has none",
      "titles/en/GEN.json: no package GEN.json in this release",
      "titles/en/PHP.json: chapters is [], not an object",
      "titles/en/PHP.json: package PHP.json failed validation",
    ]);
  });

  // run.sh reads "<asset name><TAB><file>" and attaches a copy under the name.
  it("the CLI prints each asset name and its file", () => {
    const dir = release();
    table(dir, "en", "TIT");
    const run = spawnSync(
      "node",
      ["scripts/release/assets.ts", "v0.1.0", dir],
      { encoding: "utf8" }
    );
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(run.stdout).toBe(
      [
        `PHP.json\t${join(dir, "PHP.json")}`,
        `TIT.json\t${join(dir, "TIT.json")}`,
        `titles.en.TIT.json\t${join(dir, "titles/en/TIT.json")}`,
        "",
      ].join("\n")
    );
  });

  // The command the release script runs: a wrong revision stops it with a
  // non-zero exit and prints no file to attach.
  it("the CLI exits non-zero on a wrong revision", () => {
    const dir = dist([["TIT.json", "unreleased"]]);
    const run = spawnSync(
      "node",
      ["scripts/release/assets.ts", "v0.1.0", dir],
      { encoding: "utf8" }
    );
    expect(run.status).toBe(1);
    expect(run.stdout).toBe("");
    expect(run.stderr).toMatch(
      /source\.revision is "unreleased", not "v0\.1\.0"/
    );
  });

  // Each problem is one "::error::" line: a literal "%0A" in a name, or a
  // raw LF in a JSON.parse message, must not split it (#128).
  it("the CLI escapes %, CR and LF in each ::error:: line (#128)", () => {
    const dir = release();
    writeFileSync(join(dir, "a%0Ab.json"), "{}");
    writeFileSync(join(dir, "TIT.json"), "x\r\ny%");
    const run = spawnSync(
      "node",
      ["scripts/release/assets.ts", "v0.1.0", dir],
      { encoding: "utf8" }
    );
    expect(run.status).toBe(1);
    expect(run.stdout).toBe("");
    const lines = run.stderr.split("\n");
    expect(lines.pop()).toBe("");
    expect(lines).toEqual([
      '::error::"a%250Ab.json": top-level file is not a package <BOOK>.json',
      expect.stringMatching(
        /^::error::TIT\.json: not JSON \(SyntaxError: .*x%0D%0Ay%25.*\)$/
      ),
    ]);
    for (const line of lines) expect(line).not.toMatch(/[\r\n]/);
  });

  // The build overwrites data/, so a dry run must stop before it rather than
  // replace an uncommitted title edit and report success.
  it("a dry run refuses to start over an uncommitted data/ edit", () => {
    const repo = mkdtempSync(join(tmpdir(), "release-dirty-"));
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: repo, stdio: "pipe" });
    writeFileSync(join(repo, "package.json"), '{"version":"0.0.0"}');
    mkdirSync(join(repo, "data"));
    writeFileSync(join(repo, "data/t.json"), '"committed"');
    git("init", "-q");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "t");
    writeFileSync(join(repo, "data/t.json"), '"local edit"');
    const script = join(process.cwd(), "scripts/release/run.sh");
    let out = "";
    expect(() => {
      try {
        execFileSync("bash", [script, "--dry-run"], {
          cwd: repo,
          stdio: "pipe",
        });
      } catch (e) {
        out = String((e as { stdout: Buffer }).stdout);
        throw e;
      }
    }).toThrow();
    expect(out).toMatch(/data\/ or dist\/ has uncommitted changes/);
    expect(readFileSync(join(repo, "data/t.json"), "utf8")).toBe(
      '"local edit"'
    );
  });
});
