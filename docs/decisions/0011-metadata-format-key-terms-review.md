# 0011: v0.1.x metadata format, key-term consistency and the review viewer

- **Status:** accepted
- **Date:** 2026-12-15
- **Decided by:** the maintainer, answering the questions in
  `../scoping/metadata.md` ("Questions for the maintainer", 1, 2, 4 and 5)
  and open decisions 6 and 7 in [`../schema.md`](../schema.md). Settles
  decisions 6 and 7. Question 3 (literary form, parallel passages,
  difficulty) is the requirements owner's and stays open on #44.

## Decision

1. **Metadata ships in its own file per book,** `dist/metadata/<BOOK>.json`,
   keyed by package id (`bible-passages:<BOOK>`) and span keys, and attached
   to the release beside the tC Mobile packages. It is not put inside the
   packages.
2. **Key terms ship as built.** The glossaries in `data/glossaries/` go into
   that file for the ten languages built (zh-Hans for Titus only). Terms a
   language's checks dropped stay out, as they are now.
3. **Figure-of-speech names ship only where they already exist.** Every
   figure ships its id; a name is given only where that language's
   Translation Academy has one. The missing names are not written: that
   would be new writing, which ADR [0003](0003-v0.1-scope-and-titles.md)
   decision 11 leaves out.
4. **A book with no Translation Notes in the pinned `en_tn` ships an
   explicit empty figure set,** listed in the release notes, rather than
   being left out or built from an unreleased commit. It is filled in when
   `en_tn` releases that book (#174).
5. **Key-term consistency (open decision 6).** The checking model keeps
   getting each title's key terms from its book's glossary, as now. A build
   check is added: for each language, every Translation Words article has
   one headword across all books. It fails if two books' glossaries
   disagree.
6. **Review viewer (open decision 7).** Review stays on review pages, one
   per review task, that keep each reviewer's answers separately.
   `scripts/review/apply.ts` turns a reviewer's export into one PR, never a
   push to `main`. To be revisited with the content team when the Q1 2027
   read-through is planned.

## Evidence

- **tC Mobile has no field for metadata.** Observed 15 Dec 2026 at
  tc-mobile `develop` `81a1fdf` (11 Dec): no commit has touched
  `src/types/template.ts`, `src/lib/templates/validate.ts` or
  `docs/contracts/template-package-v0.md` since 11 Nov. `template.ts` has
  no metadata, figure or term field.
- **Door43 tW headwords are one list per language,** so glossaries built
  from them agree across books by construction. Only the AI-drafted zh-Hans
  glossaries (`data/glossary-drafts/zh-Hans/`) are drafted per book and
  could disagree. That is what the build check in item 5 catches.
- **Translation Notes releases.** `en_tn` v93 (8 Dec 2026) has 62 books.
  It adds NUM, 2CH and ECC to v91's 59, and still lacks 1CH, ISA, JER and
  EZK. `en_twl` v93 has the same 62 books. (Door43 API listings, 15 Dec
  2026.) This repo still pins v91; moving to v93 is a separate change,
  measured in its own PR.
- **The review path exists:** the review pages and `apply.ts` (#137, #141).
  See `../schema.md`, "Review exports".

## Why

- A separate file needs nothing from tC Mobile and keeps the packages
  exactly what their contract says. The app, or anyone else, can read
  metadata when it wants it.
- Shipping only what is built and named keeps decision 11's rule: no new
  writing in v0.1.x metadata.
- An empty figure set says "none yet" in the data itself. A missing book
  would leave a reader unable to tell "no figures" from "not built".
- The headword check is cheap and deterministic. It covers the only place
  disagreement can come from today.
- The review pages and `apply.ts` already work end to end. A new viewer
  should be scoped against what the content team needs for the read-through,
  not guessed now.

## Rejected

- **Ask tC Mobile for a metadata field first.** It would make metadata wait
  on another team's contract change.
- **Write the missing figure names.** It is new writing, against decision 11.
- **Build the seven books from an unreleased `en_tn` commit.** No unpinned
  or unreleased inputs, as `sources.json` requires.
- **Model check only, with no cross-book check.** It would leave zh-Hans
  per-book drafts free to disagree between books.
- **Scope a standalone viewer, or reviewing in another uW tool, now.** That
  can be measured later, against the read-through's needs.

## Consequences

- The metadata build (#174) writes `dist/metadata/<BOOK>.json`. The release
  assets, `docs/schema.md` and the release-notes guard change in the same
  PR.
- `../schema.md` lists decisions 6 and 7 as decided.
- The headword check is built as its own change, tracked in its own
  issue.
