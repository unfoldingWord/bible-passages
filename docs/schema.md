# Schema (draft)

Status: proposal for review on
[servant.bible#1](https://github.com/unfoldingWord/servant.bible/issues/1).
Nothing here is decided until that issue says so. Decisions still open are
listed at the end.

## What the dataset holds

For every book of the Bible:

- **Pericopes**: passages a reader would recognise as one story or argument,
  each with a title.
- **Segments** (chunks): the smaller units a translator records or drafts one
  at a time. Each one sits inside a single pericope.
- **Titles** for both, in each language, each with a review status and where it
  came from.

tC Mobile reads segments only. Its template format has book, chapter and
segment, with no slot for pericopes (tc-mobile
`docs/contracts/template-package-v0.md`). Pericopes stay in the dataset because
other tools use them (tc-study's Sections mode, Servant.Bible), and because
segment titles are written within a pericope.

## Layout

```
sources.json                 every input, pinned
data/
  structure/<BOOK>.json      pericopes and segments: keys and spans, no text
  titles/<lang>/<BOOK>.json  titles per key, with status and source
  versification/ufw.json     last verse of each chapter, from ufw.vrs
  glossaries/<lang>/<BOOK>.json  key terms a book links, with headwords per language
  glossary-drafts/<lang>/<BOOK>.json  committed AI key-term records (zh-Hans)
  retired-keys.json          append-only log of retired keys, each with its successor
  metadata/<BOOK>.json       figures of speech per segment, with names per language (Titus so far, #174)
dist/tc-mobile/              generated, never edited by hand
  <BOOK>.json                one template package per book
  titles/<lang>/<BOOK>.json  one title table per package per language
dist/metadata/<BOOK>.json    generated: figures and key terms per segment (decisions/0011)
scripts/                     the build
tests/                       the checks
vendor/tc-mobile/            tc-mobile's checker, copied by commit
```

`<BOOK>` is the USFM book code (`TIT`, `3JN`). `<lang>` is a BCP-47 tag (`en`,
`es-419`).

Structure, titles and app output are kept apart on purpose:

- Structure is checked against the versification once and reused by every
  language.
- Each language moves through review on its own.
- tC Mobile reads only `dist/tc-mobile/`, so `data/` can grow without breaking
  the app.

## Keys

Keys name a span and nothing else. A key never changes meaning and is never
reused (tc-mobile contract, "Keys"). The proposed form follows tc-mobile's own
Bible fixture (`MRK.1.1-8`):

| Unit     | Form                       | Example        |
| -------- | -------------------------- | -------------- |
| Chapter  | `<BOOK>.<c>`               | `TIT.1`        |
| Segment  | `<BOOK>.<c>.<v>-<v>`       | `TIT.1.1-4`    |
| Pericope | `<BOOK>.P.<span as above>` | `TIT.P.1.1-16` |

No pericope or segment in this dataset crosses a chapter: BSB opens every one of its 1,189 chapters with a heading at verse 1, and the chunk files are per chapter. So every key is single-chapter. (tc-mobile's format allows cross-chapter spans; this dataset never needs them.)

A one-verse span repeats its verse (`TIT.1.4-4`, not `TIT.1.4`), so every
key has the same shape and a chapter key is never confused with a verse; 9 of
Titus's 25 segments are one verse (measured, `data/structure/TIT.json`).

Because the span is in the key, moving a boundary gives the new span its own
key: a new one, or the same span's earlier key, revived. That is the contract's
rule ("give the new passage a new key") enforced by the form of the key rather
than by memory. The old key is retired by appending a row to
`data/retired-keys.json`. While a key is absent from the live structure, its
latest row there is in force; while it is live, all its rows are history only,
and reviving it appends nothing. A key is never attached to a different span
([decisions/0001](decisions/0001-span-keys.md)).

The record is `data/retired-keys.json`, written by hand, never by the build:

```json
{ "retired": [{ "key": "TIT.1.1-4", "successor": "TIT.1.1-3" }] }
```

A successor is a current key, or a key retired later whose own successor
chain ends in one. Entries are only ever added: a release may not remove or
change one that an earlier release shipped. When a key splits in two, the
successor is the one its titles carry forward to.

This replaces the order-based IDs in the pilot (`TIT.P02`), where inserting one
pericope renumbers every later one.

Every key fits tc-mobile's key rule (`validate.ts`: a letter or digit, then
letters, digits and `. _ : -`, at most 64 characters).

## `data/structure/<BOOK>.json`

```json
{
  "book": "TIT",
  "versification": "ufw",
  "pericopes": [{ "key": "TIT.P.1.1-4", "start": [1, 1], "end": [1, 4] }],
  "segments": [
    {
      "key": "TIT.1.1-4",
      "pericope": "TIT.P.1.1-4",
      "start": [1, 1],
      "end": [1, 4]
    }
  ]
}
```

- `start` and `end` are `[chapter, verse]`, inclusive.
- Pericopes, and the segments within each, are listed in reading order.
- `versification` names the scheme every span is checked against: `ufw` in
  v0.1.0 ([decisions/0010](decisions/0010-go-no-go-2-tag-v0.1.0.md)).

## `data/titles/<lang>/<BOOK>.json`

```json
{
  "language": "en",
  "book": "TIT",
  "name": { "text": "Titus", "status": "unreviewed", "source": "bsb-tit" },
  "titles": {
    "TIT.P.1.1-4": {
      "text": "Paul Greets Titus",
      "status": "ai-checked",
      "source": "bsb-headings"
    }
  }
}
```

- `status`, in order: `unreviewed`, `ai-checked`, `human-reviewed`,
  `approved`. A release says what status it ships at; v0.1 could honestly ship
  marked `ai-checked`.
- `source` is a `sources.json` id, `ai:<model id>` or `reviewer:<handle>`, a
  handle the reviewer chose or the maintainer assigned, never a display name.
- `name` is the book's name in this language; it becomes the package
  `title`. In English it is BSB's `\h` (`bsb-<book>`, `unreviewed`), except
  for two books whose BSB name reads wrong ("Psalm", "Song"): Psalms and
  Song of Songs take ULT's `\toc2` (`ult-psa`, `ult-sng`: unfoldingWord/en_ult
  v91), as the maintainer decided on #39. Those two are `approved`, because a
  person chose the exact words; the build stops if the pinned ULT `\toc2` is
  not that text (`NAME_OVERRIDES` in `scripts/data/build.ts`). A package
  whose name is not from BSB credits its source in `attribution` too.
- A key with no title is allowed. A title for a key that is not in the
  structure file is an error.
- Every book with structure has a table, because its package takes `name`
  as its title. A book whose titles are not built yet (all but Philippians
  and Titus so far, `BOOKS` in `scripts/lib/books.ts`) has `name` and an
  empty `titles`.
- A segment that is its pericope's only segment has the pericope's title,
  `text`, `status` and `source` alike, unless a draft gives it its own
  (decision 12, [decisions/0003](decisions/0003-v0.1-scope-and-titles.md);
  Titus 3:9–11 was drafted before that decision). The build fills it in.
- A segment whose every verse BSB numbers but leaves blank (`MAT.17.21-21`,
  `MRK.11.26-26`, `ROM.16.24-24`) has one fixed English title, "Not in the
  oldest manuscripts", written by a person and never drafted, as the
  maintainer decided on #226: `approved` (a person chose the exact words,
  as for the decided book names) with `source` `reviewer:maintainer` (the
  maintainer's role). The build writes it in every book, its other segment
  titles built or not (`BLANK_TITLE` and `BLANK_SEGMENTS` in
  `scripts/lib/segment-titles.ts`), refuses a draft for such a key, and
  stops if the pinned BSB has a blank segment not in that list or a listed
  one is no longer blank, so either goes to a person. The drafting run
  skips these segments, before decision 12's reuse; a verse the text does
  not have at all still fails it.

## `data/drafts/<lang>/<BOOK>.json`

A committed input, not generated: AI-drafted titles, `titles` keyed by segment
key with `text`, `source` (`ai:<model id>`) and `status`. The build merges them
into `data/titles/<lang>/<BOOK>.json` and never clears this directory, so a
rebuild cannot wipe a draft. A draft for a key that is not a segment in the
structure fails the build. The instructions that produced them are in
`prompts/`. English Genesis to 2 Samuel, 1 Kings to Job, Psalms to Malachi, Matthew, Mark, Luke, John, Acts, Romans, 1 and 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 and 2 Thessalonians, 1 and 2 Timothy, Titus, Philemon and Hebrews to Revelation exist so far. A pericope's only
segment has no draft (decision 12): it takes the pericope title in the build.

Titus was drafted by an agent following `prompts/segment-titles.md`, before a
script existed. From Philippians on, the file is a recorded AI output:
`scripts/translate/segment-titles.ts` writes it under `.cache/` and it is
copied here unchanged, as `data/glossary-drafts/` records are. The build
never calls a model. Such a record also has:

- `bible`: the `sources.json` id of the BSB text both models were given.
- `prompt`: the instructions file and its SHA-256; a test holds it equal to
  the committed `prompts/segment-titles.md` or to an earlier version of it
  kept byte for byte as
  `prompts/history/segment-titles-<first 12 hex of its SHA-256>.md`
  (Philippians was made with `f132f2195f80`; the prompt changed after it,
  #197. Colossians was made with `cc76a816652a`; the prompt changed after
  it, #209. 2 Timothy and Genesis were made with `838516080c8f`; the prompt changed after
  it, #220. Matthew, Mark, Luke, John, Acts, Romans, 1 and 2 Corinthians,
  Galatians, Ephesians, 2 Thessalonians, 1 Timothy and Philemon were made
  with the current prompt, `e3e08e032d32`, as were Exodus to 2 Samuel,
  and Hebrews to Revelation, and 1 Kings to Job, and Daniel to Malachi,
  and Psalms, Song of Songs, Isaiah, Jeremiah and Lamentations, and
  Proverbs and Ecclesiastes, and Ezekiel, #244).
- `calls`: the draft calls (one before #208; one per batch of at most 35
  segments since, then any follow-up calls for segments a reply left out,
  #252), then the check calls (one before #201; one per batch of
  at most 35 titles since), each with its OpenRouter generation id, model,
  tokens and cost in US dollars. Each title's `source` names the model that
  answered its own draft call.
- per title, `gates`: the mechanical rules it breaks (`length` over 60
  characters, `full-stop`, `quotes`, `straight-apostrophe`, `line-break`
  (any mandatory line break), `format` (any other control or invisible
  format character, as for key terms below; English allows none),
  `markup`), absent when it breaks none. A gated title stays `unreviewed`
  even when the checker agreed.

An English check's `criteria` are `accurate`, `covers`, `plain` and `style`.
The 60-character limit is on the titles that ship: every title in a tC
Mobile title table is at most 60 characters (a test checks it). A checker's
`suggestion` is not held to it. The check prompt asks for at most 60, but a
suggestion is never shipped or shown to the third model, and a record is
kept as the model wrote it (#258).
A person's review is `review`: `by` (`reviewer:<handle>`), `at` (a date),
`status`, and `text` only when their wording differs from the draft's, with
`why` when they gave a reason and `saved`, the time the applied record was
saved. A later review replaces the whole entry, its reason included. The
build takes the review's status, and its wording with the reviewer as
`source`. Reviews come from the review artifact through
`scripts/review/apply.ts` (below, "Review exports";
[scoping/review-apply.md](scoping/review-apply.md)).

A translated draft (`<lang>` other than `en`) has the same record, keyed by
every titled key in the English table (pericopes and segments), plus `from`,
the English title it translates, and `gates`, any machine gate problems. Its
`check` is by a model of another family than the translator's
(`prompts/check-translations.md`; criteria `accurate`, `terms`, `names`,
`plain`, `style`), and it is `ai-checked` only when the checker agreed and
every gate passed. None is committed yet: the DRI chooses the model from the
Titus measurement first ([decisions/0002](decisions/0002-measure-translation-models.md),
[scoping/translation-check.md](scoping/translation-check.md)).

Each draft carries `check`: a different model's verdict (`by`, `verdict`, and
for a disagreement `criteria`, `why` and a `suggestion`). A draft is
`ai-checked` only when the checker agreed (and, for a translation, every
gate passed); anything else stays `unreviewed` and goes to a person first. The check's details stay here; the built table
gets `text`, `status` and `source`.

An English title the checker disagreed with goes to a third check (ADR
[0005](decisions/0005-go-no-go-1-ai-checked-english.md) item 6;
`scripts/translate/dispute-titles.ts`, `prompts/dispute-titles.md`;
[scoping/dispute-check.md](scoping/dispute-check.md)). A model of a third
family reads the segment in ULT and answers with `dispute`, added beside
the draft as a person's `review` is: `text`, `source`, `status`, `gates`
and `check` stay the drafting and checking models' own.

- `dispute`: `by` (`ai:<model>`, of a family other than the drafting and
  the checking model's), `kind` (`taste` or `factual`), `text` (the third
  model's title: the replacement for `taste`, the proposed fix for
  `factual`), `why`, `status`, `gates` (the gate problems of its `text`,
  absent when none) and `recheck` (#207): the checker's verdict on `text`,
  in the shape of `check`, by a model of the checking model's family
  (so neither the third nor the drafting model's). A run whose recheck
  fails for any title writes no record, so every committed dispute has one. `status` is
  `ai-checked` only for a `taste` title that passes every gate and that
  the recheck agreed with; anything else is `unreviewed`. No AI title is
  above `ai-checked`.
- The record also has `disputeCheck`: the instructions file and its
  SHA-256 (`prompt`), the `sources.json` id of the ULT text read
  (`verses`, credited in the book's package attribution), and the Titus
  record whose titles set the voice, with its SHA-256 at the run
  (`voice`), and `recheck`: the segment-title prompt file whose check part
  judged the third model's titles (the one the drafts were checked with,
  by SHA-256) and the BSB `bible` it read; and two more calls in `calls`,
  `role: "dispute"` and `role: "recheck"`. The third model is never sent
  the checker's `suggestion` or any review.
- The build takes a person's `review` first, else the `dispute` (its
  `text`, `status`, and `by` as `source`), else the draft. A review that
  keeps the third model's wording carries no `text`, and the title keeps
  `by` as its source. The build refuses a `dispute` that breaks any rule
  above (`disputeProblems` in `scripts/lib/dispute-titles.ts`).
- `npm run disputes` lists the ones left `unreviewed` (every `factual`
  one, and a `taste` one the recheck did not agree with or that failed a
  gate), for the content team and the release notes (`--all` lists every
  dispute).
- No committed record has a `dispute` yet: results are written only once
  rewrites keep each verse's main point and agreement is measured blind
  (#207).

### Review exports

The review artifact (a claude.ai page with its own database, not in this
repo) keeps one answer document per reviewer and title, at
`reviews/<uid>/answers/<lang>~<key>`. A work session that can read the
artifact's database exports one reviewer's answers to a file outside the
repo:

```json
{
  "schema": "bp.review-export",
  "v": 2,
  "reviewer": "reviewer:reader-7",
  "records": [
    {
      "at": "2026-10-29T23:53:12.331Z",
      "changed": false,
      "key": "TIT.1.1-3",
      "lang": "en",
      "ms": 5826,
      "note": "",
      "pick": "keep",
      "shown": [],
      "text": "Paul introduces himself as God’s servant and apostle",
      "v": 1
    }
  ]
}
```

- `reviewer`: `reviewer:` and a handle the session assigns (lower-case
  letters, digits and inner hyphens, at most 39 characters). The `<uid>` in
  the document path is an account identifier: it stays out of the export and
  the repo. One reviewer per file; `apply.ts` takes several files as one
  batch.
- `records`: the answer documents, unchanged, with exactly the fields above.
  `v` is 1; `at` is an ISO 8601 UTC time; `ms` the milliseconds spent;
  `shown` is empty.
- `pick` is `keep` or `change`, and `changed` is true exactly for `change`.
  For a keep, `text` is the wording the reviewer was shown, and a keep whose
  `text` is no longer the title is stale. For a change, `text` is the
  reviewer's wording and `note` (required) the reason. A change does not
  record the wording it replaced, so it is applied only while the title is
  still the draft's own wording; a title a person has already reworded is
  refused.
- The artifact's blind-comparison tabs write answers whose `pick` is a
  candidate id or `both`, with `shown` listing candidates. They are not title
  reviews: an export holding one is refused whole.

`node scripts/review/apply.ts <export.json>... [--dry-run]` checks every
record before writing anything: an unknown language, book or key, a stale
keep, a change without a reason, wording that fails the gates any title
passes, a record more than an hour in the future or two records from one
reviewer for one title stop the whole batch. A translated title's wording is
gated against the English title: its English draft, else the built
`data/titles/en/` table. Records apply oldest first, each against the
wording the ones before it left, so a second reviewer's keep of a first
one's change applies, and a second change to one title is refused (above).
A keep never lowers a status, and a change is `human-reviewed`. Each review
replaces the title's `review` whole: a keep of an `approved` title stays
`approved`, but `by` becomes the reviewer who kept it. A record saved no later than a title's `review.saved`
was applied before (or overtaken) and is passed over, so the same export
can be run again. It prints the table for the PR body.

## `data/glossaries/<lang>/<BOOK>.json`

The key terms Translation Word Links link from a book, each with its
headword in the language's Translation Words, the verses that link it, and
the `sources.json` id it was read from. Linked terms with no headword in the
language are listed under `gaps`. Shape, sources and gaps:
[scoping/glossaries.md](scoping/glossaries.md). Not shipped in `dist/`;
translation reads it.

For zh-Hans, which has no Translation Words, the file is built from
`data/glossary-drafts/zh-Hans/<BOOK>.json` (below) instead: each term also
carries `source` (`ai:<model>`, or the reviewer's `reviewer:<…>` once a
person has changed its headword), `status`, the check and, once a person has
reviewed it, the term's `review` (below); a term whose headword a person
changed also carries `drafted` (the model's headword) and no `gates`. The
file names both models under `models`, and the file's own `review` lists the
terms that are `unreviewed` (the checker disagreed or a gate failed), and
its `departures` lists the names whose reader's headword departs from the
Chinese Union Version with a recorded reason (below). Title
translation uses a term with a `status` only once it is `human-reviewed` or
`approved`.

## `data/glossary-drafts/<lang>/<BOOK>.json`

A committed input, not generated: a recorded AI output, the key terms one
model drafted for a language without Translation Words and a second model
checked (decision 14, [decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
`scripts/translate/key-terms.ts` writes it under `.cache/`; it is copied here
unchanged. The build never calls a model: it reads this file and the pinned
TWL and English tW, refuses a record that no longer matches them, and writes
`data/glossaries/<lang>/<BOOK>.json`. A new draft is a new run and a new
commit, not a rebuild.

- `prompt`: the instructions file and its SHA-256; a test holds it equal to
  the committed `prompts/key-terms.md`.
- `reference`: the `sources.json` id of the term list both models were given
  (FIA Key Terms, `fia-kt-zhs`).
- `calls`: the draft and the check call, each with its OpenRouter generation
  id, model, tokens and cost in US dollars.
- `terms`, per linked article: `en` (the English headword it was drafted
  from), `headword`, `source`, `status`, and where they apply `reference`
  (the reference term it follows), `note` (for the reader), `gates` and
  `check` (`by`, `verdict`, and for a disagreement `why` and `suggestion`).
  The gates are `script` (not mostly in the language's script),
  `latin-letters`, `line-break` (any line break: LF, CR, VT, FF, NEL, and
  the line and paragraph separators U+2028 and U+2029), `format` (an
  invisible character: a format character, `\p{Cf}`, such as a zero-width
  space or a bidi control; a default-ignorable one,
  `\p{Default_Ignorable_Code_Point}`, such as the combining grapheme joiner
  or a variation selector; or another control, `\p{Cc}`; all left in place
  by trimming and NFC; except the characters the language's
  `formatAllowed` lists, such as Persian's ZWNJ, none for zh-Hans; one
  per-language list, `FORMAT_ALLOWED` in `scripts/lib/format.ts`, shared
  with the English and translation title gates),
  `reference` (does not use the rendering of the reference term it names)
  and `cuv` (a `names/*` term with no `reference` whose headword the
  Chinese Union Version does not write at one of its TWL verses: none of its
  renderings, split on 、, in that verse's plain text, read from the pinned
  `zh-cuv-<book>` by `scripts/lib/cuv.ts`; ADR
  [0004](decisions/0004-cuv-names-check.md)). A book with a record and no
  `zh-cuv-<book>` pin, or a name whose verse the pinned text lacks, stops the
  build.
  A term is `ai-checked` only when the checker agreed and every gate passed.

A reader's review is recorded in this same file, by hand, as the maintainer
decided on #53: the term's `status` is raised to `human-reviewed` and the term
gains `review`, with `by`, `at` and, when the reader changed the headword,
`text`, named as a title's review is in `data/drafts/`. An illustration (no
review is recorded yet; the committed Titus term is `ai-checked`):

```json
"other/elder": {
  "en": "elder",
  "headword": "长老",
  "source": "ai:google/gemini-3.8-flash",
  "status": "human-reviewed",
  "reference": "elder",
  "check": { "by": "ai:anthropic/claude-sonnet-5.5", "verdict": "agree" },
  "review": { "by": "reviewer:zh-hans-reader", "at": "2026-10-30" }
}
```

- `by`: `reviewer:<role>` (letters, digits and hyphens), or
  `reviewer:<github-handle>` for a contributor who chose to be named. No
  personal names (AGENTS.md, "Privacy").
- `at`: the date of the review, `YYYY-MM-DD`.
- Without `text`, the reviewer accepts the headword as drafted. Its built
  term keeps the model's `gates` (a kept `cuv`-flagged name still shows
  `cuv`), and it is not listed under `departures`, which lists only a
  reader's own spelling accepted with a `reason`; `status` and `review`
  say the reader decided.
- `text`: the reader's headword, when they changed it, as the maintainer
  decided on #53 (30 Oct). Recorded as a reworded title is in `data/drafts/`
  (`review.text`): the term's `headword` and `source` in this file stay the
  model's, and the built term in `data/glossaries/` takes `text` as its
  `headword`, with `review.by` as its `source`. For the illustration above
  with the checker's 长老 replacing a drafted 长者, the record keeps
  `"headword": "长者"` and `"source": "ai:<model>"`, and adds
  `"text": "长老"` to `review`; the built term has `"headword": "长老"`,
  `"source": "reviewer:zh-hans-reader"` and `"drafted": "长者"`.
- `reason`, only beside `text`: why the reader's headword is a spelling the
  `cuv` gate flags, as the maintainer decided on #53 (2 Nov). With a
  non-empty reason the gate accepts that spelling, and the built file lists
  the term under `departures`; without one it is refused. A reader may also
  keep a flagged headword as drafted, with no `text` and no reason.
- Everything the models recorded stays as it was: `headword`, `source`
  (`ai:<model>`), `check` and `gates`. AI output is never relabelled.
- Git keeps the history: the commit that adds the review is the record of
  the change.

Where this differs from a title's review, and why: a title's `review` also
carries its own `status`; a term's status is the term's `status`, raised to
`human-reviewed` (decided on #53), so `review` has none. A changed headword
must differ from the drafted one (the same headword under the reviewer's name
would relabel AI output) and pass every gate the drafted one was put through
(`script`, `latin-letters`, `line-break`, `format`, `reference`, `cuv`;
`cuv` alone may be answered by a `reason`), so it
cannot differ from the drafted one only by an invisible character; a title
review's `text` is held to non-empty and trimmed by tests/drafts.test.ts,
and a term's `text` is also held to NFC, as a drafted headword is. The built
term carries
no `gates` once its headword is the reader's (they described the model's).
It keeps `check`, and gains `drafted`, the model's headword: `check` does not
record the headword it judged, and on a changed term that is `drafted`, not
`headword`. `drafted` is present only on a changed term.

The build refuses `human-reviewed` without a `review`; a `review` without a
`by` and `at` in those forms, with any field but `by`, `at`, `text` and
`reason`, with a `text` that is not a trimmed, non-empty NFC string, or with
a `reason` that is not a trimmed, non-empty NFC string, has no `text`, or
sits beside a `text` the `cuv` gate does not flag; a `review` on a
term whose status is not `human-reviewed`; a `text` equal to the drafted
headword or failing a gate (but `cuv` with a `reason`); a term whose `source` in this file is not the
drafting model; and any status above `human-reviewed`. Without a review,
nothing is above `ai-checked`. The built term keeps its `status` and `review`,
so title translation can use it.

## `dist/tc-mobile/`

Generated from `data/` by `scripts/`. Never edited by hand. Each package is a
tc-mobile template package v0:

- `id`: `bible-passages:<BOOK>`
  ([decisions/0009](decisions/0009-metadata-to-v0.1.x-package-id.md));
  permanent from the v0.1.0 tag.
- `kind`: `bible-book`. `bookCode`: the USFM code.
- `version`: the release tag without the `v`, from `package.json` (for
  example `0.1.0` for v0.1.0, the first release). Title tables carry the same
  version, so every release ships its own tables even when titles did not
  change.
- `dataLicence`: `CC-BY-SA-4.0`. `recordingLicence`: `CC-BY-SA-4.0` (the only
  value v0 allows).
- `source.url`: this repo. `source.revision`: the release tag (`unreleased`
  until the first release).
- `attribution`: built from the `sources.json` entries the book used.

### `dist/tc-mobile/titles/<lang>/<BOOK>.json`

A tc-mobile v0 title table, one per package per language in its
`titleLanguages` whose `data/titles/<lang>/<BOOK>.json` has a title to ship.
Built by `scripts/lib/title-table.ts`. Today that is English, for all 66
books.

```json
{
  "packageId": "bible-passages:TIT",
  "version": "0.1.0",
  "language": "en",
  "chapters": {},
  "segments": {
    "TIT.1.1-3": "Paul introduces himself as God’s servant and apostle"
  }
}
```

- `packageId`, `version` and `language` equal the package's `id`, `version`
  and one of its `titleLanguages`.
- `chapters` is `{}`: the dataset has no chapter titles.
- `segments` holds the package's segment keys only, in package order, each
  with its title as a plain string. Pericope keys (`<BOOK>.P.…`) are left out,
  since tC Mobile refuses a key its package lacks.
- A segment with no title is left out; the app then shows no label, which the
  contract allows. A book with no title to ship gets no table.
- **Status floor: `ai-checked`.** Titles at `ai-checked`, `human-reviewed` and
  `approved` are shipped; `unreviewed` titles are left out. The maintainer may
  change this floor.
- **Known limitation: status is dropped.** v0 tables hold plain strings, so a
  phone cannot tell an `ai-checked` title from a `human-reviewed` one. Carrying
  status needs a tc-mobile `formatVersion` change (tc-mobile#1450, open
  question O4).
- An unknown status, or an empty or whitespace-padded title, for a package
  segment key stops the build. The build does not read the entries for other
  keys (pericope keys); `npm run verify` holds every entry in
  `data/titles/<lang>/<BOOK>.json`, pericope keys included, to the same rule
  (`tests/structure.test.ts`).

## `data/metadata/<BOOK>.json`

Figures of speech per segment, built by `scripts/data/metadata.ts` from the
pinned Translation Notes (`tn-en-<book>`, `en_tn` v93) and Translation Academy
(`scripts/lib/metadata.ts`). Titus only until a person has checked it
(`METADATA_BOOKS`, #174).

```json
{
  "book": "TIT",
  "figures": "built",
  "notes": "tn-en-tit",
  "segments": { "TIT.1.1-3": ["figs-metaphor"], "TIT.1.5-5": [] },
  "names": { "figs-metaphor": { "en": "Metaphor", "hi": "रूपक" } },
  "licence": "CC-BY-SA-4.0",
  "attribution": ["unfoldingWord Translation Notes, …"]
}
```

- A **figure** is one of the 32 articles under "Figures of Speech" and
  "Biblical Imagery" in Translation Academy's pinned `translate/toc.yaml`
  (`ta-en-toc`), without each section's introduction. The `figs-` prefix is
  not used: it also covers grammar notes ([scoping/metadata.md](scoping/metadata.md)).
- A note row is on the verses its `Reference` names: `c:v` that verse; `c:v-v`
  and a list `c:v,v` each of their verses; `c:front` the chapter's verse 1;
  `c:intro` and `front:intro` are skipped. Any other form stops the build.
- `segments` lists every segment key in order, each with the distinct figure
  ids of the rows on any of its verses, sorted; `[]` when none.
- `names` gives each figure used its article's `title.md` in each language
  whose pinned Translation Academy has it (`ta-<lang>-<article>`): English,
  Arabic, Latin American Spanish, French, Hindi, Indonesian and Russian.
  No name is written where a Translation Academy lacks one
  ([decisions/0011](decisions/0011-metadata-format-key-terms-review.md)
  decision 3).
- `figures` is `"no-notes"`, with `notes: null`, every segment `[]` and no
  names, for a book the pinned `en_tn` release has no notes for
  (`TN_UNRELEASED`: 1CH, ISA, JER, EZK at v93). It is filled in when a release
  that has the book is pinned (decision 4).
- `scripts/data/pin-metadata.ts` writes the inputs into `sources.json`: run by
  hand when a book or a release is added. The build fails on an input pinned
  but not read.

## `dist/metadata/<BOOK>.json`

A book's metadata for any reader, beside the tC Mobile packages, not inside
them ([decisions/0011](decisions/0011-metadata-format-key-terms-review.md)
decision 1). Written by `scripts/data/dist.ts` (`distMetadata`) for each book
with `data/metadata/<BOOK>.json`.

```json
{
  "format": "bible-passages-metadata",
  "formatVersion": 0,
  "packageId": "bible-passages:TIT",
  "version": "0.1.0",
  "bookCode": "TIT",
  "source": {
    "url": "https://github.com/unfoldingWord/bible-passages",
    "revision": "v0.1.1"
  },
  "dataLicence": "CC-BY-SA-4.0",
  "attribution": "unfoldingWord Translation Notes, …; …",
  "figures": {
    "status": "built",
    "names": { "figs-metaphor": { "en": "Metaphor" } },
    "segments": { "TIT.1.1-3": ["figs-metaphor"] }
  },
  "keyTerms": {
    "languages": ["ar", "en", "zh-Hans"],
    "terms": {
      "kt/apostle": {
        "en": {
          "headword": "apostle, apostleship",
          "source": "tw-en-kt-apostle"
        },
        "zh-Hans": {
          "headword": "使徒、使徒职分",
          "source": "ai:<model>",
          "status": "ai-checked"
        }
      }
    },
    "segments": { "TIT.1.1-3": ["kt/apostle"] }
  }
}
```

- `packageId`, `version`, `bookCode` and `source` equal the package's `id`,
  `version`, `bookCode` and `source`, so `source.revision` is the release tag
  in a release.
- `figures` is `data/metadata/<BOOK>.json`'s figures, unchanged.
- `keyTerms` is the book's glossaries as built (decision 2): every language
  with `data/glossaries/<lang>/<BOOK>.json`. A term a language's checks
  dropped (its `gaps`) has no entry for that language, and an AI-drafted term
  still `unreviewed` is held, as an `unreviewed` title is held from the title
  tables. An AI-drafted headword keeps its `source` (`ai:<model>`) and
  `status`. A term is on a segment if any of its refs, in any language, falls
  in it (`c:front` is the chapter's verse 1).
- Both `segments` maps list every package segment key, in package order, with
  `[]` when a segment has nothing. Pericope keys are left out.
- Format and field names are a contract once released, like keys.

## `sources.json`

Every input the build reads, pinned so a build can be repeated:

```json
{
  "sources": [
    {
      "id": "biblelib-pericopes-bsb",
      "url": "https://github.com/Clear-Bible/biblelib/...",
      "revision": "<commit>",
      "sha256": "<hash of the file as read>",
      "licence": "CC-BY-4.0",
      "attribution": "Clear Bible, biblelib, CC BY 4.0"
    }
  ]
}
```

`scripts/lib/sources.ts` downloads each input once into `.cache/sources/`
(not committed) and refuses it if its SHA-256 does not match the pin.

## Releases

A release is a git tag `vX.Y.Z` with the files in `dist/tc-mobile/` attached,
and from v0.1.x the files in `dist/metadata/`, which is what the tc-mobile contract assumes under "What 'published' means".
Version numbers follow the contract's (assumed) rules: patch for no key
changes, minor for keys added, major for keys dropped. The workflow does not
check the bump yet.

`.github/workflows/release.yml` runs on a pushed `v*` tag. Its steps are in
`scripts/release/run.sh`:

1. The tag must be `vX.Y.Z`, equal `v` + `package.json`'s `version`, and point
   at a commit on `main`. The committed `dist/` already carries the version,
   so the bump is a reviewed PR and the tag follows its merge.
2. `npm run verify`, with the key-stability check run against every release
   tag except the one being released. Only a tag that passes step 1's rules
   (on `main`, naming its commit's `package.json` version) counts as a
   release there.
3. `data/` and `dist/` rebuilt from the pinned sources must match the tagged
   files exactly, as in CI. On a mismatch the step prints `git diff HEAD` of
   both before it stops, so a dry run's output keeps the difference to a
   tracked file after the files are restored; an untracked file is named,
   not shown.
4. `dist/` is regenerated with `source.revision` set to the tag. The release
   stops unless every top-level package in `dist/tc-mobile/` has
   `"revision": "<tag>"` (`scripts/lib/release.ts`). A package is a regular
   file `<BOOK>.json` whose `<BOOK>` is one of the 66 book codes in
   `scripts/lib/books.ts`. The empty `.gitkeep` that keeps the directory in
   git is exempt and is not attached. Any other top-level entry stops the
   release unless it is a directory whose name does not end in `.json` (a
   symlink, or a file such as `ab.json`, stops it).
   Title tables `dist/tc-mobile/titles/<lang>/<BOOK>.json` are checked too.
   A table has no `source` block, so it carries no revision; it is tied to
   the release through its package instead: its `packageId` and `version`
   must equal the `id` and `version` of `<BOOK>.json` in the same release
   (whose revision was just checked), its `language` must be the `<lang>`
   it sits under, and its body must be a table's: `chapters` and `segments`
   are objects and there is no `source`. Each of those that fails is
   reported on its own, and the body is checked even when the package is
   missing or unreadable, so one run lists every reason. A table whose
   package is present but unreadable (it does not parse as JSON, or is not a
   JSON object) is reported as its package failing validation, not as a
   missing package. Any other nested file, or a nested entry that is
   not a regular file, stops the release. Asset names are an allowlist,
   `<BOOK>.json` and `titles.<lang>.<BOOK>.json` with a known book code, so
   no name holds a tab, CR, LF or `#`, which the release script's
   `<name><TAB><file>` lines or `gh release create`'s `file#label` would
   misread. The release also stops if two or more files would share an
   asset name (the message says how many), since the script copies each
   file under its name and a later copy would replace the first. A name in
   a problem message, and the directory checked, is JSON-quoted, and each
   problem is printed as one `::error::` line with `%`, CR and LF encoded
   as `%25`, `%0D` and `%0A`, the workflow-command encoding the Actions
   runner decodes.
   Metadata files `dist/metadata/<BOOK>.json` are checked the same way
   (`checkAssets`' `metadataDir`, which `scripts/release/assets.ts` passes
   when run with no directory): each must be a regular file with a known
   book code, `format` must be `bible-passages-metadata`, its own
   `source.revision` must be the tag, and its `packageId`, `version` and
   `bookCode` must equal its package's `id`, `version` and `bookCode`.
5. The release notes are generated from the built `data/`
   (`scripts/release/notes.ts`, `scripts/lib/release-notes.ts`), not
   written by hand. They open with what the release holds and what
   follows: the number of books with structure; the languages with a title
   in a title table (so v0.1.0 says English only, ADR 0006); the v0.1
   languages still to follow in v0.1.x; and which books carry metadata,
   which of those have no figures because the pinned notes lack them, and
   that the rest follow (or, with no `dist/metadata/`, that metadata follows
   in v0.1.x, ADR 0009). The release stops if `dist/` holds,
   at any depth, anything but the directories `dist/tc-mobile/`,
   `dist/tc-mobile/titles/`, `dist/tc-mobile/titles/<lang>/` and
   `dist/metadata/`, and the
   regular files `dist/tc-mobile/<BOOK>.json` (a package),
   `dist/tc-mobile/titles/<lang>/<BOOK>.json` (a title table),
   `dist/tc-mobile/.gitkeep` and `dist/metadata/<BOOK>.json`, where `<BOOK>` is one of the 66 book codes
   and `<lang>` a language tag as `scripts/lib/release.ts` defines them
   (`distProblems` in `scripts/lib/release-notes.ts`). `.gitkeep` is
   allowed at that one path only: anywhere else it stops the release, as
   does a stray `.DS_Store` or a symlink. Per language and in total they count segments, titled
   segments and segment titles by status (every status above, at 0 too);
   how many ship (`ai-checked` or above); why the rest do not (held back
   because a third model's answer, the checker or a gate, or a person's
   review left the title `unreviewed`, or because the segment reuses its
   pericope's `unreviewed` heading; or no title was drafted); how many
   `approved` titles are the fixed title of a segment BSB leaves blank;
   and pericope titles by status the same way. The shipped count of each
   book must equal the segments in its title table, or the release stops,
   as it does on a title it cannot account for. A "Known issues" section
   follows, read from the committed `known-issues.json` (not from open
   GitHub issues, so the notes are reproducible at the tag): each entry
   has `issue` (its number here) and `text` (one line), and, when it is
   about a title, `key` and `language`, which must name a built title; the
   notes then show that title and its status as built. A known error
   ships only when it is listed there (AGENTS.md).
6. The packages and title tables are attached to a **draft** release,
   with those notes, published by hand. Release assets are flat and a table shares its
   package's file name, so each table is attached as
   `titles.<lang>.<BOOK>.json` (for example `titles.en.TIT.json`,
   `titles.es-419.TIT.json`); a package keeps its own name (`TIT.json`), and
   a metadata file is attached as `metadata.<BOOK>.json`.
   `<lang>` must match `^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$`: a 2–3 letter
   primary subtag and subtags of 2–8 letters or digits. Private-use tags
   (an `x-` subtag, such as `el-x-koine`) are not supported in release asset
   names yet; such a table stops the release, and allowing them needs a
   decision first (#92).
   The script copies each file under its asset name into a temporary
   directory and attaches the copies.

**A failed release.** A tag that passes step 1 and then fails a later step
stays in the key check's baseline for every later release (step 2), and its
version cannot be tagged again while it exists.
The recovery is to delete the tag, fix on `main`, and tag again. Deleting a
`v*` tag is a maintainer action: a repository ruleset lets only maintainers
and admins create, move or delete `v*` tags.

**Dry run.** `scripts/release/run.sh --dry-run` runs steps 1 to 5 at `HEAD`
for the tag `v` + `package.json`'s version (or a tag given after
`--dry-run`), prints the release notes (step 5) and the `gh release
create` it would run, and restores
`data/` and `dist/`, passed or failed. It refuses to start while `data/` or
`dist/` has uncommitted changes, since the build overwrites them. It creates
no tag and no release and needs no token. Run by hand
from the Actions tab (`workflow_dispatch`), the release workflow does the
same, with a read-only token:
`gh workflow run release.yml --repo unfoldingWord/bible-passages --ref main`.
Step 1 still applies, so the commit must be on `main`.

## Checks

Run on every PR (`npm test`):

| Check                                                                            | Status    |
| -------------------------------------------------------------------------------- | --------- |
| Vendored tc-mobile files match their pinned hashes                               | built     |
| Every package in `dist/tc-mobile/` passes tc-mobile's checker                    | built     |
| Every title table passes against its package and version                         | built     |
| Every `sources.json` entry is pinned (URL, revision, hash, licence, attribution) | built     |
| Every verse in exactly one pericope and one segment                              | built     |
| Every span valid against the versification                                       | built     |
| Every key unique, in the key format and naming its own span                      | built     |
| Every segment inside the pericope it names                                       | built     |
| `dist/` segment keys are the same as `data/`'s                                   | built     |
| `data/` and `dist/` match a fresh build from the pinned sources (CI)             | built     |
| No released key missing, moved or reused (against every `vX.Y.Z` release tag)    | built     |
| Every key titled in every language marked complete                               | not built |
| Title length and script                                                          | not built |

The unbuilt checks are listed as `it.todo` in `tests/`, so they show up in
every test run until they exist.

## Open decisions

1. **v0.1 scope**: decided: a gated subset
   ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)). v0.1.0 is
   English only; the other languages follow in v0.1.x
   ([decisions/0006](decisions/0006-v0.1.0-english-only.md)).
2. **Pericope source**: decided: BSB `\s1` headings
   ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
3. **Keys**: decided: span keys. See
   [decisions/0001](decisions/0001-span-keys.md).
4. **Versification and UTN release**: settled for v0.1.0: spans are checked
   against `ufw`, and segment boundaries come from the UFW chunk files, not
   a UTN release ([decisions/0010](decisions/0010-go-no-go-2-tag-v0.1.0.md)).
   Still open: whether a later release moves to another scheme or to UTN
   boundaries. Owner: the maintainer.
5. **Package id**: decided: `bible-passages:<BOOK>`, permanent from the
   v0.1.0 tag ([decisions/0009](decisions/0009-metadata-to-v0.1.x-package-id.md)).
6. **Translation**: the selection procedure, the two model IDs and the
   choice rule are decided: measure Gemini and Claude on Titus, then choose
   quality first ([decisions/0002](decisions/0002-measure-translation-models.md)).
   Key-term consistency: decided: the checking model gets each title's key
   terms from its book's glossary, and a build check requires one headword
   per Translation Words article per language across all books
   ([decisions/0011](decisions/0011-metadata-format-key-terms-review.md)).
7. **Review viewer**: decided: review pages, one per review task, with
   `scripts/review/apply.ts` turning each reviewer's export into one PR,
   never a push to `main`. To be revisited with the content team for the
   Q1 2027 read-through
   ([decisions/0011](decisions/0011-metadata-format-key-terms-review.md)).
8. **Authoritative chunk source**: decided for v0.1.0: the UFW chunk files
   ([decisions/0007](decisions/0007-v0.1.0-keys-on-ufw-chunks.md)). Still
   open: the content team's ruling on the 1,184 places where they and ULT's
   `\ts\*` markers disagree ([scoping/ts-vs-ufw.tsv](scoping/ts-vs-ufw.tsv),
   #4). A ruling for ULT at a place gives it new keys and retires the old
   ones ([decisions/0001](decisions/0001-span-keys.md)). Owner: the content
   team. Decide by: 29 Nov 2026 (end of Sprint 3).
9. **Consensus check in v0.1**: decided: out
   ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
10. **Segment title style**: decided: explanatory comment
    ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
11. **Metadata in v0.1**: decided: key terms and figures of speech, plus any
    other metadata already in the pinned inputs that needs no new writing
    ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)). It ships in
    v0.1.x, not v0.1.0
    ([decisions/0009](decisions/0009-metadata-to-v0.1.x-package-id.md)), in
    its own file per book, `dist/metadata/<BOOK>.json`
    ([decisions/0011](decisions/0011-metadata-format-key-terms-review.md)).
12. **Single-segment pericopes**: decided: reuse the pericope title, 16,523
    English titles ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
13. **Spanish language tag**: decided: `es-419`
    ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)).
14. **Chinese key terms**: decided: AI-drafted, checked by a second model,
    reviewed by a Chinese reader
    ([decisions/0003](decisions/0003-v0.1-scope-and-titles.md)). Titus
    drafted and checked (`data/glossary-drafts/zh-Hans/TIT.json`); the
    reader is still to be named on #31.
