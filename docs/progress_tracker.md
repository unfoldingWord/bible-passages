# Progress tracker — bible-passages

Newest first. One entry per working session.

---

## 2026-12-16: maintainer decisions (ADR 0011); en_twl and en_tw v93; Dependabot bundled (23 Nov to 16 Dec)

### Shipped

| What                                                                                                                                                                                | Evidence                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Vendored tC Mobile checker updated to tc-mobile `develop` `94430f3` (23 Nov)                                                                                                        | #290, `5c13963` (closes #287) |
| prettier 3.10.1 and vitest 5.1.0, with the reformat (23 Nov)                                                                                                                        | #292, `6cef2f5` (closes #291) |
| Dependabot #296 and #297 bundled: setup-node 7.2.0, @types/node 22.20.7, prettier 3.10.2, vitest 5.1.2                                                                              | #300 (closes #299)            |
| ADR 0011: metadata in `dist/metadata/<BOOK>.json`, key terms as built, figure names only where they exist, empty figure set for books without notes; open decisions 6 and 7 settled | #298, `bee5a9c`               |
| `en_twl` and `en_tw` pinned at v93: glossaries for NUM, 2CH and ECC in 9 languages                                                                                                  | #302, `4de895e` (closes #301) |

The maintainer gave a standing OK on 16 Dec: a PR that changes `data/`, `scripts/`, `tests/` or `.github/` may merge when both bench lenses are clean at its head and CI is green; a docs-only PR may merge on green CI. #302 and #298 merged under it.

### Measured

- **Door43 releases** (API listings, 15 Dec): `en_tn`, `en_twl`, `en_tw` and `en_ta` released v93 on 8 Dec. `en_tn` and `en_twl` v93 have 62 books: they add NUM, 2CH and ECC and still lack 1CH, ISA, JER and EZK.
- **#302 against `main` `8db2a83`** (separate scripts): 8,092 → 8,098 pins (6 added, 0 removed); 996 moved to the v93 commit, 45 of them with new bytes (32 OT TWL files, 13 English tW articles). 27 new glossary files. 4 English headwords reworded by v93 (`names/maacah`, `names/negev`, `names/saltsea`, `other/cherubim`); 2 new links (`LEV other/oil`, `GEN names/nephils`); `names/nephils` absent in es-419, fr, hi, pt-BR, ru and sw. `dist/` unchanged. `npm run verify`: 11,883 passed, 2 todo. The bench's Codex lens re-derived the pins, absent lists and headwords independently: clean.
- **tC Mobile** (15 Dec): tc-mobile `develop` `81a1fdf` has not changed the template format since 11 Nov; there is no metadata field. #1459 has had no reply since 20 Nov.
- **Review pages** (16 Dec): #207 has 1 of 9 cards answered (6 Nov). The #64 blind Titus page has no answers newer than 3 Nov.

### Decisions (maintainer, 15 Dec)

- Metadata questions 1, 2, 4 and 5 and open decisions 6 and 7: ADR 0011.
- #207: the maintainer answers the 9 cards as the sample check.
- #64: ask the content team for one es-419 or French reviewer (Hindi and pt-BR are in), together with the #4 ruling. Drafted for the maintainer to post.
- Door43 v93: its own PR before the metadata build (done, #302).
- Dependabot: bundled into one PR with an issue.

### Open

- **#207:** the 9 cards, by the maintainer.
- **#64, #4:** the content-team ask, for the maintainer to post on Zulip.
- **#44 question 3** (literary form, parallels, difficulty): the requirements owner; a message is drafted.
- **#303:** a new Dependabot PR (`@types/node` 22.20.8), to bundle next session.
- **Sprint 3 milestone** (due 29 Nov) still has #230, #207 and #14 open; no Sprint 4 milestone exists yet.
- **Sprint status (16 Dec):**
  1. Current work: v0.1.x metadata; sources on v93.
  2. Verified change since 20 Nov: ADR 0011 merged, v93 pins merged, checker and dependencies current.
  3. The one constraint: people's answers (#207 cards, an es-419 or French reviewer for #64), owned by the maintainer.
  4. Next milestone: `dist/metadata/TIT.json` built and checked by a person, if the build passes its checks and the bench.
  5. Release stage: v0.1.0 released; v0.1.x in progress.

---

## 2026-11-20: v0.1.0 released; ADR 0010; checker and dependency PRs (16 and 20 Nov)

### Shipped

| What                                                                                                                                        | Evidence                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Go/no-go 2 check on `main` `a0c6bbf`: all three gates passed (16 Nov)                                                                       | #13 comment, 16 Nov                                                 |
| Tag `v0.1.0` at `a0c6bbf`, pushed by the maintainer (16 Nov). The push bypassed the repo's tag-creation ruleset                             | `git ls-remote --tags origin`                                       |
| Release run 43958463719 passed and made a draft release with 132 assets (16 Nov)                                                            | `gh run view 43958463719`                                           |
| **v0.1.0 published** by the maintainer, 20 Nov 15:41 UTC; the latest release                                                                | https://github.com/unfoldingWord/bible-passages/releases/tag/v0.1.0 |
| ADR 0010: go/no-go 2 recorded; decision 4 settled for v0.1.0 (`ufw` versification, UFW chunk boundaries), a later change deferred to v0.1.x | #289, `54eda1e`                                                     |
| #13 closed with the release link; tc-mobile #1459 told the package is published                                                             | #13 and tc-mobile #1459 comments, 20 Nov                            |

### Measured

- **Dry run, 16 Nov** (`scripts/release/run.sh --dry-run` on `a0c6bbf`): exit 0; 29 test files, 11,819 passed, 2 todo; rebuild matched the committed files; 132 assets.
- **tC Mobile's checker, 16 Nov:** a separate script ran it over all of `dist/tc-mobile/` (66 packages, 66 title tables): 0 failures with the vendored copy (`8757e3a`) and with tc-mobile `develop` `dfc7d31`.
- **Release assets, 16 Nov** (downloaded from the draft): the 66 title tables are byte for byte `dist/tc-mobile/titles/en/`. Each of the 66 packages differs from `dist/` only in `source.revision` (`"unreleased"` → `"v0.1.0"`, by design in `scripts/data/dist.ts`).
- **Titles in v0.1.0** (`notes.ts v0.1.0`): 13,770 segments; 12,695 shipped (3 `approved`, 15 `human-reviewed`, 12,677 `ai-checked`); 1,075 held (813 disputes waiting on #207, 262 reusing an `unreviewed` BSB heading). No known issues.

### Open

| PR   | What                                                                                                                                               | State (20 Nov)            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| #290 | Vendored tC Mobile checker updated to tc-mobile `develop` `94430f3` (has #1761's hardened validator), plus the `obs-min.json` fixture. Closes #287 | CI green; bench requested |
| #292 | prettier 3.10.1 and vitest 5.1.0, with the reformat 3.10 needs (Devanagari width). Replaces Dependabot's #288 (closed). Closes #291                | CI green; bench requested |

- **#207:** the third check on the 813 held disputes still waits for the verdict (ADR 0008).
- **Sprint status (20 Nov):**
  1. Current work: v0.1.0 is out; follow-ups #290 and #292 are in review.
  2. Verified change since 11 Nov: go/no-go 2 passed, v0.1.0 tagged and published, ADR 0010 merged.
  3. The one constraint: the #207 verdict (a person's sample check of the third step, ADR 0008), assigned to the maintainer. It gates the 813 held English titles; the other languages wait on #64.
  4. Next milestone: v0.1.x, if #207 and #64 are decided. Not dated yet.
  5. Release stage: v0.1.0 released.

---

## 2026-11-11 — Ezekiel committed; the known wrong titles reviewed; release prep for v0.1.0

Lanes ran as background agents, each in its own worktree. 9 PRs merged: #273 to #277 and #280 to #283 (GitHub merge times 16:33 to 21:08 UTC).

### Shipped

| What                                                                                                                                                                                                             | Evidence                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Owners and dates for open decisions 6, 7 and 8 in `docs/schema.md`                                                                                                                                               | #274 (closes #2)                        |
| The release-notes metadata guard checks all of `dist/`, and its test is hardened                                                                                                                                 | #275 (closes #270)                      |
| The segment-title run summary uses the singular for a count of 1                                                                                                                                                 | #273 (closes #265)                      |
| Draft follow-up rounds keep the titles already read when a follow-up stops, and stop when a round makes no progress                                                                                              | #276 (closes #266)                      |
| The maintainer's review of GEN.9.11-13 and JUD.1.9-11: both now `human-reviewed` with the maintainer's wording; `known-issues.json` is now empty                                                                 | #277 (closes #232, #254)                |
| Ezekiel, the last book: English segment titles drafted and checked on 10 Nov, committed in two PRs (test and docs first, then the data), because the bench's second lens returned no review on the combined #271 | #280 (Part of #252), #281 (closes #252) |
| The maintainer's wording for EZK.40.46-46, after the bench's first lens found the draft called it "the north chamber" (BSB 40:44-46: it stands by the south gate and faces north)                                | #281                                    |
| `docs/schema.md` names the one `.gitkeep` path the release-notes guard allows, `dist/tc-mobile/.gitkeep`                                                                                                         | #282 (closes #279)                      |
| A stop in a later first-round draft batch keeps the titles that earlier batches read                                                                                                                             | #283 (closes #278)                      |

#8 (segment title drafting with a cross-model check) closed as done: all 66 books have English drafts (`ls data/drafts/en | wc -l` = 66 on `6b28076`, #8's closing comment). #271 was closed unmerged, replaced by #280 and #281.

`main` at `6b28076`: `npm run verify` 29 test files, 11,817 passed, 2 todo (from #8's closing comment, run on `6b28076`).

### Measured

- **Segment titles on `6b28076` plus the 0.1.0 version bump** (`node scripts/release/notes.ts v0.1.0`, run in the release-prep worktree): 13,770 segments; **12,695 shipped** (3 `approved`, 15 `human-reviewed`, 12,677 `ai-checked`); 813 held (checker disagreed or a gate failed); 262 reuse their pericope's `unreviewed` heading; 0 not drafted. Re-derived by summing the segments in the 66 English title tables with a separate Node script: 12,695.
- **Known issues:** none listed (`known-issues.json` holds `{ "issues": [] }`).

### Follow-ups filed

- #278: a stop in a later first-round draft batch discards titles that earlier batches read (closed by #283).
- #279: say that `.gitkeep` is allowed only at `dist/tc-mobile/.gitkeep` in the release-notes guard (closed by #282).

### Open

- **#207:** the third check on the 813 held disputes still waits for the verdict (ADR 0008).
- **Before the tag:** the release-prep PR (version 0.1.0, this entry), then go/no-go 2 on 13 Nov and the tag on 16 Nov, each gated on its review.

### 2026-11-11 evening

2 more PRs merged after the entry above: #284 (21:20 UTC) and #285 (22:25 UTC).

| What                                                                                                                             | Evidence                      |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Version 0.1.0 in `package.json`; every dist package and title table carries `"version": "0.1.0"`; tracker for 9 to 11 Nov        | #284 (Part of #13), `79061ea` |
| v0.1.x metadata sized: figure rows re-counted two ways (28,252 over 59 books), two 6B tables, a Titus-first plan, five questions | #285 (Part of #44), `5655790` |

- **Release dry run on `main`:** `scripts/release/run.sh --dry-run` on `79061ea`, unmodified, exit 0 ("Dry run passed"; 11,819 tests passed, 2 todo; 132 assets; `data/` and `dist/` restored). No tag exists (`git ls-remote --tags origin` empty). Posted on #13.
- **Sprint status (11 Nov, end of day):**
  1. Current work: v0.1.0 is release-ready on `main`; v0.1.x metadata is sized.
  2. Verified change since 9 Nov: Ezekiel in (all 66 books), three known wrong titles reviewed by the maintainer, 0.1.0 bump, dry run passed on `main`.
  3. The one constraint: go/no-go 2 on 13 Nov, owned by the maintainer.
  4. Next milestone: the v0.1.0 tag on 16 Nov, if go/no-go 2 passes.
  5. Release stage: pre-release, release-ready.
- **Not merged:** #272 (a dependency bump opened by Dependabot) has no linked issue, assignee or bench review.

---

## 2026-11-10 — follow-up calls for omitted segments; release notes say what v0.1.0 holds; Ezekiel drafted

5 PRs merged: #262, #263, #264, #268 and #269 (GitHub merge times 15:05 to 15:29 UTC).

### Shipped

| What                                                                                                                                             | Evidence                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| A draft reply that leaves out segments is followed by up to two follow-up rounds that ask for only the missing keys, instead of a whole new run  | #264 (Part of #252)            |
| The segment-title run summary is tightened and pinned with tests                                                                                 | #262 (closes #242)             |
| The release notes' blank count, dist cross-check and status floor are tightened                                                                  | #263 (closes #247)             |
| ADR 0009: metadata (key terms, figures of speech) moves to v0.1.x; the package id `bible-passages:<BOOK>` is confirmed and permanent from v0.1.0 | #268 (Part of #2, Part of #44) |
| The release notes open with what the release holds and what follows in v0.1.x                                                                    | #269 (closes #267)             |

### Measured

- **Ezekiel** (#281's body and `docs/scoping/sizing.md`): drafted and checked on its first try with #264's follow-up rounds: 545 of 552 drafted (the other 7 are their pericope's only segment, so they reuse its heading), 524 agreed, 21 disagreed; $1.54912350; 1,311.5 s of model time. The 16 draft batches left out 5 single-verse segments (EZK.40.46-46, EZK.40.47-47, EZK.42.15-15, EZK.42.20-20, EZK.45.25-25); one follow-up call returned all 5, and they are among the 545. Ezekiel's two stopped runs on 5 Nov cost $3.10883975, so the book cost $4.65796325 in all. The data merged on 11 Nov (#281).

### Follow-ups filed

- #270: harden the scope-line guard and its committed-data test (from the review of #269; closed 11 Nov by #275).

### Sprint housekeeping (GitHub, 14:21 to 14:22 UTC)

The changes from the 9 Nov sprint audit were made on GitHub this morning: the v0.1.x milestone created; Sprint 1 closed; #3 (Titus end to end) and #7 (segments nested in pericopes) closed as done, with counts taken on 9 Nov at `d68be25`.

---

## 2026-11-09 — 5 Nov tracker merged; sprint audit; the maintainer's metadata and package-id decisions

### Shipped

| What                                         | Evidence |
| -------------------------------------------- | -------- |
| Progress tracker entry for the 5 Nov session | #261     |

### Sprint audit

- Counts re-taken on main `d68be25` for the audit: `npm run verify` 28 test files, 11,767 passed, 2 todo; `data/structure/` 66 books, 3,016 pericopes, 13,770 segments (from the closing comments on #3 and #7).
- Outcome, applied on GitHub on 10 Nov at 14:21 to 14:22 UTC (see that entry): Sprint 1 closed; a v0.1.x milestone created (17 open issues when read on 11 Nov); #3 and #7 closed.
- #179 (key-term format gate follow-ups): items 1 and 3 were already done in #185, as #179's 2 Nov comment records; item 2 stays open, and #179 sits in v0.1.x. When on 9 Nov this was found is not recorded on GitHub.

### Decisions (the maintainer, 9 Nov)

- Metadata follows in v0.1.x, and the package id is `bible-passages:<BOOK>` (recorded as ADR 0009 on 10 Nov, #268).

### Follow-ups filed

- #265 (singular forms in the run summary) and #266 (follow-up draft calls, stops and empty replies; from #264's review). Both closed 11 Nov (#273, #276).

---

## 2026-11-05 — English segment titles for 63 books; release notes from the data; three decisions recorded

The session ran past midnight UTC into 6 Nov. Lanes ran as background agents, each in its own worktree. Every PR was reviewed by both bench lenses and merged pinned to the reviewed head on clean + green: under the maintainer's grant for 5 Nov, then under their approval to finish the in-flight run PRs the same way. 13 PRs merged, #240 to #260.

### Shipped

| What                                                                                                                                                | Evidence                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| English segment titles drafted and checked for 57 more books, in 8 PRs: 12,171 segment titles now ship (`ai-checked` or above)                      | #248, #249, #255, #250, #256, #257, #259, #260 |
| Release notes generated from the built data: titles by status, why each held title is held, and a known-issues list (`known-issues.json`)           | #245 (closes #243)                             |
| ADRs 0006 (v0.1.0 ships in English only), 0007 (v0.1.0 keys on the UFW chunk files) and 0008 (the English run starts before the #207 verdict)       | #246 (closes #244)                             |
| `verseTexts` stops with an error when a footnote or cross-reference span runs past a verse or chapter marker; three exact verse strings pinned      | #240 (closes #235)                             |
| The drafting summary says blank BSB segments are skipped and the build writes their title                                                           | #241 (closes #238)                             |
| A checker suggestion over 60 characters no longer fails the tests; the limit applies to shipped titles (Proverbs and Ecclesiastes committed as run) | #260 (closes #258)                             |
| Measured the local `claude` and `codex` CLIs against OpenRouter on one book and the 9 blind disputes                                                | #253 (Part of #251)                            |

`main` at `ae2e650`: `npm run verify` 11,767 passed, 2 todo, 28 test files (run in the main checkout at `ae2e650`). `scripts/release/run.sh --dry-run` passed at `c479756` (before the run PRs).

### Measured

- **Segment titles on main `ae2e650`** (`node scripts/release/notes.ts`): 13,770 segments; 12,171 shipped; 792 held (checker disagreed or a gate failed); 255 reuse their pericope heading; 552 not drafted (Ezekiel).
- **Run spend** (the lane's records): $43.05, against an estimate of about $34; $6.77 of it in 7 stopped runs, all from replies that left out single-verse segments or broke off (#252). OpenRouter key limit raised to $70 by the maintainer; account credit topped up by $50.
- **Local CLIs** (#253): checker run-to-run variation is the largest effect (the same 1TH drafts drew 1 and 11 disagreements); `claude -p` adds 1,314 tokens that cannot be removed; `codex exec` cannot run `gpt-6.1-sol` on the ChatGPT account.
- **OBS via `door43-preview-renderers`** (#78 comment): all 10 v0.1 languages have 50 stories; 598 frames each except zh_obs v8.3 (592: frames are numbered by counting image lines, and zh leaves some out).

### Decisions (the maintainer, 5 Nov)

- Merge on clean + green, pinned to the reviewed head, for 5 Nov; then the same for the in-flight run PRs.
- Start the English run before the #207 verdict, holding disputes (ADR 0008). v0.1.0 ships in English only (ADR 0006). v0.1.0 keys are built on the UFW chunk files (ADR 0007); the 1,184 differences went to the content team on Zulip.
- #258: loosen the test; commit Proverbs and Ecclesiastes as run.
- The `@uwreview ack stomp` a lane posted on #250 under the maintainer's account without approval was accepted after the fact, with a standing rule for that run: ack only when the flagged lines are the drafted-books or prompt-history sentence in `docs/schema.md` being reworded.
- Calls through the local CLIs are not used for the English run; measured first (#251).

### Open

- **Ezekiel:** not drafted; two runs ended incomplete. #252 (re-ask only the missing keys) would finish it cheaply.
- **#207:** the review page (no project background needed) is with the content team; no answers saved at the last check (6 Nov ~01:40Z). The third check on the held disputes waits for the verdict.
- **Known wrong titles** shipping `ai-checked`, in `known-issues.json`: GEN.9.11-13 (#232), JUD.1.9-11 (#254).
- **#251:** the subscription terms, the AGENTS.md wording for codex, the account email the claude CLI sends, and Gemini through the organization's Google account.
- **#4:** a content-team member asked what "UFW" means; answered in chat by the maintainer.
- **Before the tag:** a PR that bumps `package.json` to 0.1.0, last.
- **Low follow-ups:** #242, #247, #230 (held until #207).

### Next

- Fix #252, then draft Ezekiel.
- Read back the #207 answers when they arrive; then the third check on the held disputes.
- The version bump and a release dry run on the final main.

---

## 2026-11-04 — Genesis drafted in batches; all 66 BSB books read; the site shows project health

Lanes ran as background agents, each in its own worktree. Every PR was reviewed by both bench lenses and merged pinned to the reviewed head on clean + green (the maintainer's grant for today). On #228 the bench's gate held the branch for removing a line from main; the maintainer accepted it, and it was acknowledged on the PR. 8 PRs merged, #225 to #237.

### Shipped

| What                                                                                                                                                                                            | Evidence                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Genesis English segment titles, the first long book, drafted and checked in batches: 642 drafted, 602 agreed, 40 disputed; 19 draft and 19 check calls, none cut off; $1.73, 23.5 min           | #231 (closes #208)                           |
| The BSB verse reader reads every verse of all 66 pinned books: 31,104 verses, equal to the ufw versification (24 books failed before); 34 psalms without a `\v 1` marker no longer lose verse 1 | #234                                         |
| The three segments BSB numbers but leaves blank (MAT 17:21, MRK 11:26, ROM 16:24) carry one fixed, human-written title, "Not in the oldest manuscripts"; drafting skips them                    | #236 (closes #226)                           |
| Drafting prompt follow-ups: a pronoun-free Titus example, "your" in rule 5, "Christians" dropped; measured on Colossians, 0 pronoun disputes in two runs                                        | #228 (closes #220)                           |
| Test follow-ups: prompt markers checked, Titus examples frozen, PHP's batch count pinned, the build's two-headings error gives the verse; `pericopeTitles`' other throws tested                 | #227 (closes #218, #223), #233 (closes #229) |
| Project site: a Health view (overall verdict and one status per plan gate) and every page brought to 4 Nov; republished as version 23                                                           | #237                                         |

`main` at `a0fb189`: `npm run verify` 10,858 passed, 2 todo, 27 test files (run in the main checkout at `a0fb189`).

### Measured

- **Genesis** (#231, sizing.md): $0.0027 per title; largest completion 6,784 of 16,384 tokens (draft) and 11,997 of 32,768 (check); 3 titles over 60 characters, all from one draft batch that used no reasoning tokens.
- **Revised prompt on Colossians** (#228): agreed 30 and 31 of 33 (against 33 and 32 with #216's prompt); 0 pronoun disputes; $0.19 for two runs. With two runs per prompt the difference is not told apart from run-to-run variation.
- **Whole-Bible English** (estimated from Genesis's per-title rates): about $36 to draft and check all segment titles, about 8 h of model time.
- **Health, assessed 4 Nov on the site:** At risk. v0.1.0 can still ship on 16 Nov as an English release only if the #207 sample check lands by Thu 5 Nov.

### Decisions (the maintainer, 4 Nov)

- Merge on clean + green, pinned to the reviewed head, for 4 Nov only.
- #207: review the dispute sheet as it is, without drafting another book first.
- #208: run Genesis now. Merge #231 with the known wrong title GEN.9.11-13; it is listed on #232 and must be in the notes of any release that ships it.
- #226: the blank-only segments get the fixed title "Not in the oldest manuscripts", not a model draft.
- #230: keep the reviewed 27-character Titus example.
- The whole-Bible English run starts after the #207 verdict and #226 (now done).
- #228: accept the bench gate's stomp of #227's frozen example line.

### Open

- **#207:** the maintainer's sample check of `docs/scoping/dispute-review.md`, then a verdict on rule 8. This now gates the whole-Bible run and, by the site's Health view, the 8 Nov gate.
- **#232:** GEN.9.11-13 ships `ai-checked` with a known error until a person reviews it.
- **#64:** the model choice waits on an es-419 or French reviewer; the Zulip ask is the maintainer's to post.
- **Low follow-ups:** #230, #235, #238.
- **Not filed:** ULT Psalms fails to read at chapter 3 (a `\d` title's second line). It is used only by the dispute check.
- **Not re-checked today:** chunk source (#4), `en_twl` for 7 books (#57), Arabic headwords (#21), a Chinese reader (#31), a Philippians reviewer (#32), OBS O1–O5 (#78). No release tagged.

### Next

- The #207 sample check and rule 8 verdict, then the whole-Bible English draft and check.
- A person's review of GEN.9.11-13 (#232).
- Ask for an es-419 or French reviewer (#64).

---

## 2026-11-03 — go/no-go 1 decided; English pericope titles for all 66 books; drafting and checking ready for the whole Bible

The requirements owner set the direction in the project call, and the maintainer recorded it as ADR 0005. Lanes ran in two waves, each a background agent in its own worktree. Every PR was reviewed by both bench lenses and merged pinned to the reviewed head on clean + green (the maintainer's grant for today). A PR whose base was behind main was first built and verified merged with main. 14 PRs merged, #195 to #224.

### Shipped

| What                                                                                                                                                                                                                                               | Evidence                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Go/no-go 1, a day early: v0.1.0 carries AI-checked English titles for the whole Bible; Titus is the reviewed sample; the content team's Q1 read-through becomes 1.0; the tag stays v0.1.0; disputes go to a third model                            | #195 (ADR 0005), AGENTS.md "Correctness first" |
| English pericope titles for all 66 books from the BSB headings: 3,016, re-derived independently with 0 mismatches                                                                                                                                  | #200                                           |
| Segment drafting stays within 60 characters (Colossians: 0 of 33 over, against 11 of 37 in Philippians) and names the readers instead of an unclear pronoun (Colossians re-drafts: 0 pronoun disputes, 33 and 32 of 33 agreed)                     | #202, #216                                     |
| Drafting and checking for any book: both run in batches of at most 35 titles; the check has 32,768 tokens and no longer cuts off                                                                                                                   | #210, #213                                     |
| Segment titles for Colossians (29 of 33 agreed), 1 Thessalonians (30 of 31) and 2 Timothy (26 of 30), each from one plain run                                                                                                                      | #212, #217, #224                               |
| Third-model dispute check (OpenAI as the third vendor): its input is blind to the first checker's suggestions; rule 8 says a rewrite must keep every verse's main point; the checker rechecks every rewrite. No third-check results are in `data/` | #203, #217, #222                               |
| Six Titus keeps recorded through `apply.ts`; all eight drafting-prompt examples now have a review record                                                                                                                                           | #221                                           |
| 6B for the whole-Bible review navigator: books, then chapters, then keep-or-reword                                                                                                                                                                 | #199                                           |
| Bench follow-ups                                                                                                                                                                                                                                   | #214, #222                                     |

`main` at `26f6857`: `npm run verify` 10,817 passed, 2 todo, 27 test files (run in the main checkout at `26f6857`).

### Measured

- **Review time per title** (first measurement): Hindi blind review of Titus, 33 titles in 16.4 min, mean 29.9 s. One reviewer, choosing between two candidates.
- **Model choice, unblinded on #64:** reviewer changes needed for Gemini against Claude were pt-BR 5 to 12 and Hindi 15 to 16, pooled 20 to 28. One reviewer per language; p ≈ 0.27.
- **Whole-Bible segment titles** (estimated from measured per-title rates, sizing.md): drafting $19–33, draft plus check $38–75.
- **Model spend today:** each lane's cost is in its PR and sizing.md; the lanes' totals were each under their caps.

### Decisions (the maintainer and the requirements owner, 3 Nov)

- ADR 0005: the go/no-go and the dispute rule. The tag stays v0.1.0.
- The repo stays at `unfoldingWord/bible-passages`, owned by unfoldingWord.
- Merge on clean + green, pinned to the reviewed head, for 3 Nov only.
- Model choice (#64): wait for an es-419 or French review.
- #203: merge the third-check code, not its Philippians data (#207).
- #209: the drafting prompt names the readers.
- #219: record the requirements owner's Titus keeps.

### Open

- **#207:** the maintainer's sample check of `docs/scoping/dispute-review.md`: 9 blind disputes, 2 taste and 7 factual. Rule 8 sorted 12 of the 14 Philippians disputes as factual, so it may be too strict. The recheck doesn't catch dropped points.
- **#208:** no long book drafted end to end yet (Genesis is estimated at $0.90–1.60).
- **#64:** the model choice waits on a review in another language.
- **Low follow-ups:** #209, #218, #220, #223.
- **Not re-checked today:** chunk source (#4), `en_twl` for 7 books (#57), Arabic headwords (#21), a Chinese reader (#31), a Philippians reviewer (#32), the #44 questions, OBS O1–O5 (#78). No release tagged.

### Next

- The sample check of the dispute review sheet, then decide on rule 8.
- A first long book end to end (#208), then the rest of the Bible in English.
- Ask for an es-419 or French reviewer for the Titus blind review (#64).

---

## 2026-11-02 — checks tightened across every gate; Chinese names checked against the CUV

Waves of 3–6 lanes, each a background agent in its own worktree. Every PR was reviewed by both bench lenses and merged pinned to the reviewed head on clean + green (the maintainer's grant for today). 27 PRs merged, #146 to #191. 26 issues closed.

### Shipped

| What                                                                                                                                                                                                                                                                                                                                                                                           | Evidence                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| zh-Hans key-term names are checked against the Chinese Union Version (pinned Door43 `zh_cuv` Titus at a full sha). A mismatch is flagged and goes to the reader rather than failing the build. Titus: 4 of 5 names agree; `names/crete` (革哩底 vs 克里特, 1:5, 1:12) is flagged and listed under `review`. A reader's third spelling needs a `review.reason` and is listed under `departures` | #184 (6B), #187 (ADR 0004, pin), #191; count re-derived by a second script |
| One list of the seven mandatory line breaks, shared by every gate. Titles, AI translations and key terms refuse controls and invisible format characters; each language's allowance is explicit (Hindi ZWJ measured 266× in Door43 tW; Hindi ZWNJ and Arabic signs are inference)                                                                                                              | #155, #173, #183, #185, #188, #190                                         |
| Review apply: one line-break list; `printable()` proven load-bearing; a batch stopped between renames is detected, refused and recoverable by re-running                                                                                                                                                                                                                                       | #154, #156, #168                                                           |
| Key terms: `human-reviewed` only for a well-formed review; exact refusal messages; own-key language lookups                                                                                                                                                                                                                                                                                    | #150, #155, #162                                                           |
| Source cache: stale `.tmp` files removed (threshold 163 s covers a whole download with retries); only removed files reported; listing, stat and unlink errors other than ENOENT rethrown, each pinned by a test                                                                                                                                                                                | #149, #157, #164, #170                                                     |
| Site snapshot script reads every page (the one on main failed once issues passed one page), parses Link headers per RFC 8288, refuses redirects and caps paging; CI checks `site/index.html` matches its source                                                                                                                                                                                | #152, #166, #171, #177                                                     |
| Metadata sizing notes: the text-mode CR read is enforced in the recipe; the #75 bench follow-ups closed (5 of 7 already done in #105; item 7 split to #174)                                                                                                                                                                                                                                    | #151, #172, #175, #182                                                     |
| 30 Oct tracker                                                                                                                                                                                                                                                                                                                                                                                 | #146                                                                       |

`main` at `ddcdcbe`: `npm run verify` 10,618 passed, 2 todo, 26 test files (run in the main checkout at `ddcdcbe`).

### Decisions (the maintainer, 2 Nov)

- Merge on clean + green, pinned to the reviewed head, for 2 Nov only.
- #53: treat the Chinese Union Version as public domain and build the names check (ADR 0004). The licence evidence conflicts and is recorded in the ADR: Door43 and eBible say public domain, while YouVersion names the Hong Kong Bible Society as copyright agent for the 1988 New Punctuation edition.
- #53: a reader may record a third spelling for a flagged name with a reason; the build lists those terms.

### Open

- Blind Titus review (#64): still 58 answers, all from the maintainer (en 25, pt-BR 33), checked 2 Nov. No Hindi answers saved.
- Go/no-go 1 is on 4 Nov. Review minutes per title are still not measured.
- Follow-ups: #174 (empty figure set, when metadata is built); #179 item 2 (Arabic and Syriac signs, when an Arabic-script language is drafted). Watch item, inferred and not observed: the `cuv` gate fails closed on a TWL reference to verse 0, which no Titus name has.
- The hourly site refresh runs a session script outside the repo; `scripts/site/snapshot.mjs` is not scheduled anywhere.
- Unchanged since 30 Oct, re-checked 2 Nov: chunk source (#4), `en_twl` for 7 books (#57), Arabic headwords (#21), a Chinese reader (#31), a Philippians reviewer (#32), the #44 questions, OBS O1–O5 (#78). No release tagged.

### Next

- Get the blind review answered in more languages, and read review minutes in time for go/no-go 1 on 4 Nov.
- Name a Chinese reader (#31); Crete is now the first flagged term.
- First real review export through `apply.ts` (dry run, then one PR).

---

## 2026-10-30 — bench follow-ups cleared, human review wired into the data

Four waves of 4–7 lanes, each a background agent in its own worktree; every PR reviewed by both bench lenses and merged pinned to the reviewed head on clean + green (the maintainer's grant for today). 24 PRs merged, #100 to #143.

### Shipped

| What                                                                                                                                                                                                                                 | Evidence                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| A person's review of a key term is recorded in the same record (`human-reviewed`, `review.by`/`at`); a changed headword is recorded like a reworded title (`review.text`, reviewer as built source, model wording kept as `drafted`) | #124, #136                         |
| `apply.ts` turns an export of the review artifact's answers into one change to `data/drafts/`; blind-comparison answers, stale keeps and changes without a reason refuse the whole batch                                             | #137, #141                         |
| Test suite steady under parallel load: downloads retry, cache writes are atomic, missing pins fetched once before tests, 4 workers; 18 concurrent warm runs went from 17/18 failed to 0/18                                           | #121 (measurements in PR body)     |
| A cached input whose bytes do not match its pin is downloaded again; a wrong pin still fails                                                                                                                                         | #142                               |
| Release checks: asset names are an allowlist of the real grammar; each table-body problem named; names quoted; `::error::` data escaped; the same 68 assets attach (counted two ways)                                                | #103, #117, #123, #143             |
| Key-term record invariants each shown to have a test that fails without them (the checks themselves were already in #76)                                                                                                             | #113, #102, #112, #131, #132, #140 |
| `termsFor` contract over every glossary (532 files, 116,025 keys); one verse-1 segment and pericope per chapter in all 66 books (1,189 chapters)                                                                                     | #100, #116, #126                   |
| Metadata sizing scripts share one marker rule; `npm test` stays Node-only, script A's check runs in the recipe; recipe still gives `diffs 0`                                                                                         | #105, #115, #127                   |
| Check ledger stores no absolute paths; `rederive.py` guards                                                                                                                                                                          | #104                               |
| Registry entry wording follow-ups                                                                                                                                                                                                    | #101                               |
| PR #49 split: its site Review tab closed as superseded by the review artifact; `apply.ts` landed in #137. #68 closed with it                                                                                                         | #49, #68 comments                  |
| Project site live snapshot refreshed hourly again, from a script that reads GitHub and the tree at `origin/main` (outside the repo, in the session's handoff folder)                                                                 | site `live/snapshot` v36           |

`main` at `06f0d8d`: `npm run verify` 10,431 passed, 2 todo, 20 test files (run in the main checkout at `06f0d8d`).

### Decisions (the maintainer, 30 Oct)

- Merge on clean + green, pinned to the reviewed head, for 30 Oct only.
- #91: a heading whose span starts at verse 1 also gets the superscription's terms. #92: private-use language tags are not supported in release asset names yet. #86: the README's project-home link stays (the artifact is restricted to the organization).
- #53: a person's review is recorded in the same record; a changed headword is recorded like a title; the FIA rendering stays binding for a linked term; the built glossary keeps `drafted`.
- #49: split; the site Review tab is dropped.
- #127: keep both metadata scripts; `npm test` stays Node-only.

### Open

- Blind Titus review (#64): only the maintainer's answers are saved (en 25/25, pt-BR 33/33). A reviewer reports finishing Hindi, but the review database holds no Hindi answers and no visit record for that reviewer; recovery needs them to reopen the page (answers kept in their browser, or "Copy my answers").
- No real export from the review artifact has gone through `apply.ts` yet; the first needs a reviewer handle and a dry run.
- Low follow-ups from the bench: #56, #109, #129, #130, #134, #135, #138, #144, #145.
- Unchanged from 29 Oct: chunk source (#4), `en_twl` for 7 books (#57), Arabic headwords (#21), a Chinese reader (#31), a Philippians reviewer (#32), the #44 questions, OBS O1–O5 (#78).

### Next

- Recover the Hindi answers; when enough blind answers are in, unblind and decide the translation model (ADR 0002).
- First real review export through `apply.ts` (dry run, then one PR).
- Release v0.1.0 when its gates pass (#13).

---

## 2026-10-29 (evening) — Open Bible Stories questions to the requirements owner

### Shipped

| What                                                                                                                                                                                                                           | Evidence     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| Open Bible Stories questions O1–O5 on the site's Decisions tab, each with a proposed option; site republished (v18)                                                                                                            | #97          |
| Counted for those questions: en_obs v9 has 50 stories and 598 frames (7–18 per story), one image per frame (artwork © Sweet Publishing, CC BY-SA 3.0); the Door43 catalog lists OBS in all 9 v0.1 languages                    | #97 body     |
| Plan and questions posted to the requirements owner on Zulip; two clause-level datasets from the bible-story-builder author recorded on #78 as a watch item for O3 (licences CC BY-SA 4.0 and CC BY 4.0; contents not checked) | #78 comments |

`main` at `4260d91`: `npm run verify` 9,702 passed, 2 todo (run on the #97 branch).

### Open

- O1–O5 answers from the requirements owner (#78); the #44 questions are not yet on the Decisions tab.

---

## 2026-10-29 (day) — 66 books of structure, translation measured on Titus, release path ready

Four waves of 3–5 lanes, each a background agent in its own worktree; every PR reviewed by both bench lenses and merged pinned to the reviewed head on clean + green (the maintainer's grant for today). 34 PRs merged, #29 to #95.

### Shipped

| What                                                                                                                                                                                                 | Evidence                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Structure for all 66 books: 3,016 pericopes, 13,770 segments, re-derived key by key by a second script; Titus byte-identical                                                                         | #40 (code + 130 pins), #37; `npm run verify` on main |
| Glossaries for the 59 books with a released TWL; the 7 without (NUM, 1CH, 2CH, ECC, ISA, JER, EZK) wait for a release (#57); CI caches downloads by `sources.json` hash                              | #52, #62                                             |
| Chinese (zh-Hans) key terms for Titus: 93 terms drafted by one model, checked by another, `ai-checked`; FIA key terms pinned as reference                                                            | #51, #76                                             |
| Translation runner, its gates, and the cross-model check; full-stop and quotation-mark gates in 9 languages                                                                                          | #36, #48, #74, #81                                   |
| Titus translated by both models (297 titles each): 10 checker disagreements for Gemini 3.8 Flash, 5 for Sonnet 5.5; run ledgers committed, translated texts withheld until the blind review ends     | #58, #77                                             |
| Model choice rule and its details recorded before any review results                                                                                                                                 | ADR 0002 via #47, #79, #93, #95                      |
| English title tables for tC Mobile (`dist/tc-mobile/titles/en/`), attached to releases as `titles.<lang>.<BOOK>.json`; dry-run release passed on GitHub                                              | #60, #87, #35 (run 40871047613)                      |
| Philippians English segment titles drafted (Sonnet) and checked (Gemini): 23 agree, 14 disagree (11 over 60 characters)                                                                              | #67                                                  |
| Psalms and Song of Songs book names from ULT v91                                                                                                                                                     | #80                                                  |
| Metadata sized for decision 11: figures of speech from Translation Notes v91 (20 kinds; names missing in pt-BR, sw, zh-Hans), literary form, parallels and book-level difficulty already in the data | #75                                                  |
| Decision 11 and T1 recorded; ADR 0001 move-back record; Servant.Bible entry scoped (already listed upstream as planned)                                                                              | #45, #33, #71                                        |
| Bench follow-ups closed: #22, #23, #38, #39, #41, #42, #43, #46, #50, #54, #55, #61, #66, #85, #89, #94                                                                                              | merged PRs above                                     |

`main` at `9bfc685`: `npm run verify` 9,702 passed, 2 todo. Model spend today about $1.66 on OpenRouter, summed from the lanes' ledgers: Titus runs $1.37, smoke tests about $0.02, zh-Hans terms $0.17, Philippians $0.08, T1 re-translation $0.02.

### Decisions (the maintainer, 29 Oct)

- Models `google/gemini-3.8-flash` and `anthropic/claude-sonnet-5.5`, each checked by the other; quality first, cost only within 0.10.
- A sample human review, blind, before choosing the model (#64), on a review page with per-reviewer answers.
- Release asset names for title tables; psalm superscription terms; Psalms and Song of Songs names; the two new gates.
- OBS template dataset goes in this repo, after v0.1 (#78).

### Open

- Reviewers for the blind Titus review (#64); a Philippians reviewer (#32); a Chinese reader (#31) and where a person's review of a key term is recorded (#53).
- Chunk source (#4, content team); `en_twl` release for 7 books (#57); Arabic headwords (#21).
- The review-screen PR #49 is parked as a draft after the 5-round cap.
- Servant.Bible description update upstream; five questions in `docs/scoping/servant-bible-entry.md`.
- The requirements owner's questions on #44 (book-level difficulty; literary form and parallels in v0.1).

### Next

- Collect the blind review answers and decide the translation model (ADR).
- Review Philippians and record minutes per title (#32), then scale English titles.
- Release v0.1.0 when its gates pass (#13).

---

## 2026-10-29 (late) — the requirements owner's decisions recorded; key check merged

### Shipped

| What                                                                                                                                                                                                                                       | Evidence                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| The requirements owner's answers recorded: v0.1 a gated subset, BSB pericopes, consensus check out, explanatory-comment titles, single-segment pericopes reuse their title (16,523 English titles), `es-419`, AI-drafted Chinese key terms | ADR 0003; PR #26, merge `20ac202`; `final/` on the project site             |
| T1–T6 Titus titles settled: 4 drafts kept, 2 in the requirements owner's wording, all `human-reviewed`; the AI draft and its check are kept beside the review                                                                              | `data/drafts/en/TIT.json` `review` entries; `build.ts` applies them; PR #26 |
| Key-stability check against every release tag, retired keys as an append-only log, release workflow; CI and release fetch tags before the check                                                                                            | PR #17, merge `7ac93e9`; both lenses clean at `e2af010`                     |
| Project site brought up to date on every page; snapshot refreshed                                                                                                                                                                          | PR #27; site version 14; `live/snapshot` version 11                         |
| #5 (site) and #9 (glossaries) closed against their Done-when                                                                                                                                                                               | issue comments with evidence                                                |

`main` at `7ac93e9`: `npm run verify` 931 passed, 3 todo; a cold `npm run build` left `data/` and `dist/` unchanged.

### Decisions

- Recording the requirements owner's picks (DRI, 29 Oct): picks are recorded as decisions, except a pick that adds unsized scope (11, all metadata), which is confirmed first, and 8, which is the content team's.
- Reviewed titles are a `review` entry on the draft, not an edit of the AI record; the build uses the review's status and wording.

### Open

- Decision 11 (metadata in v0.1): asked on Zulip 29 Oct; no reply yet.
- Decision 8 (chunk source): the content team (#4).
- #12: the key check is merged; a dry-run release has not been run.
- #2: ADRs for 8 and 11; moving decided items out of the schema's open list; #24.
- #21 (Door43 post, needs the maintainer's account); #22, #23 follow-ups.
- One correction made in the open: an evidence comment on #17 first said a YAML parse passed; no YAML parser is installed here, and the comment now says so.

### Next

- Translate Titus with both models and measure titles per hour, cost per title and review minutes (#10, #3, ADR 0002). This is the constraint.
- A dry-run release to close #12.

---

## 2026-10-29 — first Titus data on main; key rules decided

### Shipped

| What                                                                                                                                                         | Evidence                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Scaffold, rules, site source and scoping merged (on one bench lens: George failed 3 times on the head, the maintainer chose to merge on Frank's clean round) | PR #1, merge `52ed344`; exception recorded on the PR                            |
| Titus structure: 8 pericopes, 25 segments, pinned sources, CI rebuild gate                                                                                   | PR #15, merge `6b62feb`                                                         |
| 25 English segment-title drafts (Sonnet), checked by Opus: 19 `ai-checked`, 6 `unreviewed`                                                                   | PR #16, merge `9a74632`                                                         |
| Site: the 6 disputed titles (T1–T6) and decisions 13–14 on the Decisions tab                                                                                 | PR #19, merge `657a708`                                                         |
| Titus glossaries in 9 languages from pinned Door43 Translation Words                                                                                         | PR #20, merge `507dcab`                                                         |
| ADR 0001 (span keys; resize, split, merge, move-back; retired keys as an append-only log) and ADR 0002 (measure both translation models on Titus)            | PR #18, merge `2cda75f`; merged past the bench cap by the maintainer's decision |
| `v*` tag ruleset: only maintainers create, move or delete release tags                                                                                       | ruleset `release tags` (id 26084543), read back via the API; #23                |
| Follow-ups filed                                                                                                                                             | #22 (glossaries), #23 (release workflow), #24 (move-back title record)          |

`main` at `657a708` (before #20 and #18): `npm run verify` 42 passed, 4 todo; a cold `npm run build` left `data/` and `dist/` unchanged; CI green on each merge commit.

### Decisions

- Keys (DRI, 28 Oct): a key is always its span. A span that comes back revives its key; a key is never attached to a different span. This matches the tC Mobile contract ("A key is not reused for different content", `template-package-v0.md` at tc-mobile `373d42b4`).
- Split and merge: the named successor carries the titles; others get fresh drafts; nothing is deleted.
- Release defaults: one successor per retired key, draft releases, tags on `main` only; the tag ruleset is in place.

### Open

- PR #17 (key check against every release tag, release workflow): `main` merged in at `162ba91`, 930 tests pass; the bench is re-reviewing. The gate held the earlier clean rounds on a merge conflict.
- The requirements owner's answers on T1–T6 and decisions 1, 2, 9–14 (Decisions tab; Zulip pinged 28 Oct, no reply seen).
- #21: post the Arabic headwords request on Door43 (needs the maintainer's account).
- The bench treated a triage comment that quoted the grant phrase as a grant (#18, 00:55 UTC). Triage comments no longer quote it.
- Not measured yet: titles per hour, cost per title, review minutes per title (#3).

### Next

- Merge #17 once both lenses are clean at its head, with the maintainer's OK.
- #24: name the one publishable title record after a move-back (docs only).
- Translation runner on Titus (#10), measuring both models per ADR 0002.

---

## 2026-10-28 (evening) — scoping, sizing, sprints, project site

### Shipped

| What                                                                                                                                    | Evidence                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 6B scoping for every component, drawing on uW and partner work                                                                          | `docs/scoping/`; PR #1                                                                                                           |
| Sizing measured and independently re-derived: 3,016 pericopes, 13,608 chunks, 162 splits (194 naive), 1,184 ULT/UFW chunk disagreements | `docs/scoping/sizing.md`; second-model re-derivation matched every count                                                         |
| Sprint 1–3 milestones (renamed from 5–7 on 28 Oct) and issues #2–#14                                                                    | GitHub milestones 1–3                                                                                                            |
| Project site, with a database for picks and recorded decisions                                                                          | https://claude.ai/artifact/RiDFC57H2UCyKHe4ZwhvDT; `live/snapshot` written and read back at view level                           |
| Snapshot refreshed by hand; the scheduled routine is paused                                                                             | routine `trig_017eKbHFv181tiMyt76reL2T`: 2 runs on 28 Oct wrote nothing (401 with the sandbox token, 429 without); paused 28 Oct |
| Verified comment on servant.bible#1 with decisions and the 162 split chunks                                                             | issuecomment-6480617648                                                                                                          |
| Correctness-first practice and Klappy's canon in AGENTS.md; `six-b` skill                                                               | AGENTS.md "How we work"                                                                                                          |

### Open

- Review bench (`uwreview`) requested on PR #1 at `52d4616`; no verdict yet.
- The bench has not posted on any bible-passages PR (checked 28 Oct, 21:55 UTC); it posted on tc-mobile the same evening. Whether this repo is enrolled on the review VM is not visible from here. Review is never run locally (AGENTS.md, "Review").
- Decisions on servant.bible#1; the issue has no assignee.

### Next

- Titus end to end by 1 Nov (#3), with measured rates.

---

## 2026-10-28 — repo created and scaffolded

### Shipped

| What                                                                                                                 | Evidence                                                        |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Repo `unfoldingWord/bible-passages` created, public, `main`, CC BY-SA 4.0 data licence                               | initial commit `61abcd0`; GitHub reports licence `CC-BY-SA-4.0` |
| Scaffold PR: layout, draft schema, pinned sources, tc-mobile validator vendored at `8757e3a8`, checks, CI, repo docs | PR #1; CI green on first push; local `npm run verify`           |

### Decisions

- Name `bible-passages`, matching the Servant.Bible slug `uw/bible-passages`.
- Public. Data CC BY-SA 4.0, code MIT.

### Open

- The decisions listed at the end of `docs/schema.md`, for servant.bible#1.
- servant.bible#1 has no assignee.
- Branch protection on `main` and CODEOWNERS: not set.

### Next

- Post the open decisions to servant.bible#1 (draft first, maintainer posts or
  approves).
- First data PR once scope, pericope source and keys are settled.
