---
title: 'Story 5.4: Ready to hand in'
type: 'chore'
created: '2026-12-10'
status: 'done'
baseline_commit: '8c79dd908960adde3c82d3a73ec0e767ea3fcbcb'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The examiner must be able to install, test and check every requirement alone (NFR-6, NFR-7, NFR-8), but the README is a short stub, the manual test plan has no coverage tables, packed-build demo-timing case, SM-1 results section, SM-3 case or SM-C1 checklist, the test blocklist misses domains the plan uses, `manifest.version` is `0.1.0`, and no release procedure exists.

**Approach:** Rewrite the Focus App part of `README.md` in bokmål (all epic-AC topics plus a release procedure), complete `test-setup/test-blocklist.md` and `test-setup/manual-test-plan.md`, set `manifest.version` to `1.0.0`, and add `tests/handIn.test.js` that keeps these documents consistent with the code (tables, case IDs, test files, version).

**Decisions (made autonomously, user unavailable):** No release actions: the agent does not create or push the `v1.0.0` tag, merge to `main`, run the plan in Chrome or try the README on a fresh PC; these are listed as open items with exact commands. `manifest.version` is set to `1.0.0` now (reversible, and the hand-in test needs it). The README keeps the group header and replaces the Focus App section; the release procedure is a README section («Slik leveres v1.0.0»), not a separate file. New cases go in a «Story 5.4» section: MT-5.4-01 packed-build demo timing (not passed without a measured time; records the fallback if Chrome refuses the packed build), MT-5.4-02 SM-3 two clicks plus a finished demo building, MT-5.4-03 SM-C1 checklist, MT-5.4-04 README on a fresh Chrome profile. The plan gains, before the story sections: how to use it, clean state, the manual FR coverage table (FR-1, FR-2, FR-3, FR-5, FR-8 to FR-13, built from each case's «Krav» line), and the unit-test FR table (FR-4, FR-6, FR-7, FR-14 to FR-22 → `tests/` files); after them: the SM-1 results table with one row per case (Bestått/Feilet, dato, Chrome-versjon, tester) left blank for the group. Every unit-test FR already has tests, so no new `node:test` rule test is needed. The test blocklist gains a «Midlertidige oppføringer» table for entries the plan adds and removes (`aftenposten.no`, `wikipedia.org` in MT-2.1-02, `chromewebstore.google.com`, `w3.org`).

## Boundaries & Constraints

**Always:** all user-facing docs in bokmål, exact UI strings as in `shared/text.js`; `npm test` stays green with no new dependencies; the hand-in test reads files only (no Chrome).

**Never:** no extension behaviour change, no `SCHEMA_VERSION` change, no git tag, push, merge or release; no change to other stories' cases except listing them in the new tables.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Manual coverage | plan's FR table | each of FR-1,2,3,5,8–13 has ≥1 case; every listed case exists and its «Krav» names that FR | test fails naming the FR/case |
| Unit coverage | plan's unit table | each of FR-4,6,7,14–22 lists ≥1 existing `tests/*.test.js` | test fails naming the file |
| SM-1 table | case headings vs result rows | same set of IDs, same order | test fails listing the difference |
| Version | `manifest.version` | `1.0.0`; README names tag `v1.0.0` | N/A |
| Blocklist | domains in plan | each appears in `test-blocklist.md` | test fails naming the domain |

</frozen-after-approval>

## Code Map

- `README.md` -- 30-line stub; replace from «## Focus App» down, keep group header and «Medlemmer».
- `extension/manifest.json` -- `"version": "0.1.0"` → `"1.0.0"`; nothing else.
- `test-setup/test-blocklist.md` -- table of 7 sites; add temporary entries and a link back to the plan's clean-state section.
- `test-setup/manual-test-plan.md` -- 140 `### MT-x.y-nn — title` cases, each with `- **Krav:**` (FR ids; beware `NFR-4` matching `FR-4`). MT-5.2-01 is Flow 5; edge cases already exist (MT-2.8-03/04 pages without overlays, MT-2.8-05 reload, MT-1.8-01 Chrome closed, MT-2.5-07 SPA route).
- `tests/contracts.test.js` -- reads the manifest (line 72); pattern for file-reading tests.
- `extension/shared/text.js` -- source of UI strings («Start økt», «Demomodus», «For presentasjon»).
- Unit FR tests: `reduce.test.js` (4, 6, 7, 15, 16, 17, 22), `demo.test.js` (19–21), `time.test.js` (20), `streak.test.js` (17), `streakView.test.js` (18), `islandView.test.js`/`island.test.js` (14), `buildings.test.js` (15, 16), `hud.test.js` (6, 22), `timers.test.js`/`background.test.js` (7).

## Tasks & Acceptance

**Execution:**
- [x] `extension/manifest.json` -- version `1.0.0` -- hand-in tag is `v` + version.
- [x] `README.md` -- bokmål sections: about, requirements, install, incognito, tests, demo mode, test plan and blocklist, privacy/no keys, «Slik leveres v1.0.0» (procedure + AD-6/`SCHEMA_VERSION` reminder) -- NFR-8.
- [x] `test-setup/test-blocklist.md` -- temporary entries, clean state -- epic AC.
- [x] `test-setup/manual-test-plan.md` -- intro, clean state, two coverage tables, Story 5.4 cases, SM-1 table -- NFR-6, SM-1, SM-3, SM-C1.
- [x] `tests/handIn.test.js` -- matrix rows.

**Acceptance Criteria:**
- Given the repo, when `npm test` runs, then all tests pass including `tests/handIn.test.js`.
- Given README, when read, then it covers every topic listed in the epic AC for Story 5.4.

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1–5.3. Spec kept whole (one user goal).
- `extension/manifest.json`: version `1.0.0`. `README.md`: Focus App section rewritten (about, requirements, install with «Load unpacked» and pinning, incognito, privacy, `npm test`, demo mode, plan and blocklist, clean state, «Slik leveres v1.0.0» with exact tag commands and the AD-6/`SCHEMA_VERSION` reminder).
- `test-setup/test-blocklist.md`: «Midlertidige oppføringer» table (wikipedia.org, no.wikipedia.org, aftenposten.no, chromewebstore.google.com, w3.org); clean-state heading.
- `test-setup/manual-test-plan.md`: «Slik brukes planen», clean state, edge-case pointers, manual FR table (generated from each case's «Krav» line, `NFR-n` excluded), unit FR table, Story 5.4 section (MT-5.4-01..04), «Resultater (SM-1)» with one blank row per case (144 cases).
- MT-5.4-01 measures with a `storage.onChanged` listener in the service worker console (phase timestamps), so the result is a number, not a stopwatch guess.
- `.gitignore`: `*.crx`, `*.pem` (Pack extension writes them next to `extension/`; the `.pem` is a private key). Not in the Code Map; added for MT-5.4-01.
- `tests/handIn.test.js` (new, 7 tests): case structure, both coverage tables, SM-1 rows, version/tag, blocklist domains, README topics.
- No new rule tests: every unit-tested FR already had tests (table lists them).
- `npm test` 764/764 (baseline 757).
- Review pass 1 patches (see Review Triage Log): plan MT-5.4-01/03 wording, README clone URL, demo timing and release checks, blocklist wikipedia note, FR-20 row; `handIn.test.js` hardened (section-bounded blocks, SCHEMA_VERSION, table-only blocklist parsing, temporary-entry test). `npm test` 765/765.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap). No intent_gap or bad_spec; no loopback.

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | Spec `in-review` vs sprint-status `in-progress` (blind) | false | reviewed mid-run; step 5 sets both to review |
| 2 | Spec names `shared/text.js` as the UI-string source; it holds only building names (blind) | low | rejected: fix edits this spec; the quoted strings were checked against `hud.js`, `settings.js`, `demoBadge.js`, `overlay.js` |
| 3 | MT-5.4-03 reads only `storage.local`; `warning` lives in `storage.session` (blind) | low | patch: step 4 also reads `storage.session` |
| 4 | README «stabbur … omtrent ett minutt» vs three 25 s sessions (blind) | low | patch: «etter tre slike økter, litt over ett minutt» |
| 5 | Unit table only checked for file existence; `demoBadge.test.js` (FR-20) missing from the FR-20 row (blind, verif) | low | patch: added to FR-20; per-file FR mention rejected (matrix asks existence; many files don't name FRs) |
| 6 | README `SCHEMA_VERSION 1` hard-coded and untested (blind, edge) | low | patch: test compares both README mentions with `SCHEMA_VERSION` from `core/state.js` |
| 7 | Blocklist test misses domains with other TLDs; prose domains counted as listed; temp-table case IDs unchecked (blind, edge, verif) | low | patch: TLD list widened, listed = table first cells only, new test that temp entries name existing cases using that domain; mutation (`example.io`) fails as expected. Bare prose domains remain unchecked (plan writes domains in backticks or URLs) |
| 8 | README clone step has no address (blind) | low | patch: real repo URL and GitHub ZIP path |
| 9 | Release steps don't require all «Bestått», no branch, no tag-exists check (blind) | low | patch: added |
| 10 | MT-5.4-01 step 2 wipes stored state without warning (blind) | low | patch: warning in Forutsetning, run last |
| 11 | Packed-build refusal is likely, not an exception (blind) | low | patch: «Merk» line says it is a normal outcome |
| 12 | `wikipedia.org` in both tables with opposite rules (blind) | low | patch: temp row says it is the exception to «Nei, aldri» |
| 13 | Case block slice crosses `##` boundaries (edge) | low | patch: split on `##`/`###` |
| 14 | Stray Krav after a non-case heading overwrites the previous case (edge) | low | patch: any heading resets `current` |
| 15 | Fallback has no extension installed for steps 3–7 (edge) | low | patch: reload `extension/` with «Load unpacked» first |
| 16 | Old `extension.pem` blocks packing on a rerun (edge) | low | patch: delete old files first |
| 17 | No instruction when packed timing is outside the limits (edge) | low | patch: record both times, mark «Feilet», group decides PRD §8 Q5 |
| 18 | MT-5.4-03 step 3 needs a running session to trigger a warning (edge) | low | patch: start a new session and reopen youtube.com |
| 19 | Tag hard-coded `v1.0.0` though «always v + version» (edge) | false | the story is the v1.0.0 hand-in; the rule is stated in README and the test derives the tag from `manifest.version` |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass (baseline 757; 765 after this story).

**Manual checks (if no CLI):**
- README and plan read as bokmål with exact UI strings; done by the group when they run the plan.
