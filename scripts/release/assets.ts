// Prints the files to attach to release <tag>, one per line as
// "<asset name><TAB><file>", or fails with every problem
// (scripts/lib/release.ts). Called by scripts/release/run.sh, which attaches
// each file under its asset name.
//
//   node scripts/release/assets.ts <tag> [dir] [metadata-dir]
//
// With no dir, dir is dist/tc-mobile and metadata-dir dist/metadata.
import { checkAssets, escapeCommandData } from "../lib/release.ts";

// A dir given without a metadata-dir checks no metadata, so a fixture
// directory is never paired with the repo's own dist/metadata/.
const [tag, given, givenMetadata] = process.argv.slice(2);
const dir = given ?? "dist/tc-mobile";
const metadataDir =
  givenMetadata ?? (given === undefined ? "dist/metadata" : undefined);
if (!tag) {
  console.error(
    "usage: node scripts/release/assets.ts <tag> [dir] [metadata-dir]"
  );
  process.exit(2);
}
const { assets, problems } = checkAssets(dir, tag, metadataDir);
// One "::error::" line per problem, encoded so the runner decodes it back
// to the problem rather than splitting it.
for (const p of problems) console.error(`::error::${escapeCommandData(p)}`);
if (problems.length > 0) process.exit(1);
for (const { name, file } of assets) console.log(`${name}\t${file}`);
