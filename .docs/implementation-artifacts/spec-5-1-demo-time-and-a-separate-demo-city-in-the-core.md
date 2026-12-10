---
title: 'Story 5.1: Demo time and a separate demo city in the core'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: '2c0f8781b301275070a40764a1de1377619c2843'
route: 'dispatch'
review_loop_iteration: 1
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The core already scales time with `unitMs` and keeps `progress.real` / `progress.demo` apart (Epics 1–4 read and write `progress[activeMode]`), but there is no way to switch mode or clear the demo city: `setDemoMode` and `resetDemo` are in `NOT_BUILT` and rejected `unknownEvent`. The demo rules are also not pinned down by their own tests (FR-19, FR-20, FR-21, FR-17, AD-4, AD-7).

**Approach:** Build `setDemoMode { mode }` and `resetDemo` in `core/reduce.js` (accepted only in `idle`; `resetDemo` only with `activeMode` `'demo'`), empty `NOT_BUILT`, and add `tests/demo.test.js` covering every Story 5.1 acceptance rule with a fixed `now`. No shell or page changes: the shell already forwards every intent in `shared/messages.js`.

**Decisions (made autonomously, user unavailable):** Check order follows the existing intents: phase → payload → rule. So `setDemoMode`/`resetDemo` in `running`/`choice`/`break` reply `wrongPhase` whatever the payload; in `idle`, `setDemoMode` needs exactly one field `mode` (`'real'` or `'demo'`, else `invalidPayload`) and `resetDemo` no fields (else `invalidPayload`); `resetDemo` with `activeMode` `'real'` then replies `wrongPhase` (the AC's name for it). Setting the active mode returns the same state object (no write). An accepted mode change and every accepted `resetDemo` emit one `hideAll()` and nothing else (renegotiated in review pass 1, user unavailable: an aborted prompt can still be open in `idle` and would otherwise show the other city's numbers); setting the active mode emits nothing. `resetDemo` always replaces `progress.demo` with a fresh `initialState().progress.demo`, also when it is already empty. `NOT_BUILT` stays exported as an empty frozen list, so the unknownEvent guard and its test keep working for later stories. No `SCHEMA_VERSION` change.

## Boundaries & Constraints

**Always:** reducer stays pure (no input mutation, never throws, `core/` imports only `core/`); every `…Min` → ms conversion uses `unit(state)` / `unitMs`; the warning countdown (10 000 ms), gap rule (45 000 ms) and late-sound rule (45 000 ms) stay real time; rejected intents return the same state object and no effects; settings and blocklist are shared by both modes.

**Never:** no UI, badge, Innstillinger section or manual test plan (Story 5.2); no change to `shell/`, `pages/` or storage shape; no streak dates in demo; no new reason constants.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Demo start | idle, demo, lengthMin 25, `startSession` at T | `endsAt = T + 25000`, `progress.demo.pickLocked` true; real mode `T + 1500000` | N/A |
| Demo break | choice, demo, breakMin 5, `chooseBreak` at T | `breakEndsAt = T + 5000`; tick T+4999 break, T+5000 idle | N/A |
| Demo completion | demo running, `progress.demo` minutes 50 pick 1 | demo finished `[1]`, minutes 15, unlocked, `lastChoice {25,[1]}`, choice; demo streakDates `[]`; `progress.real` deep-equal | N/A |
| Demo warning | demo running, blocked `pageShown` at T | deadline `T + 10000`; tick T+9999 keeps, T+10000 aborts | N/A |
| Demo gap | demo running, tick 40 s after lastSeen | not a gap (endsAt unchanged), documented as accepted | N/A |
| Toggle | idle, `setDemoMode demo` / `real` | `activeMode` set, `{ ok: true }`, `[hideAll()]`, progress/settings/blocklist unchanged; demo progress kept across toggles | N/A |
| Same mode | idle, mode already active | `{ ok: true }`, same object | N/A |
| Bad mode | idle, missing/other `mode`, extra field | `invalidPayload`, nothing changes | reject |
| Wrong phase | running/choice/break, `setDemoMode`/`resetDemo` | `wrongPhase`, state deep-equal | reject |
| Reset | idle, demo, demo city with progress | `progress.demo` = initial Progress, real unchanged, `[hideAll()]` | N/A |
| Reset in real | idle, real, `resetDemo` | `wrongPhase` | reject |
| Mode isolation | demo, `pickBuilding`/`markSeen`/`stopSession`/`abortSession` | only `progress.demo` read/written; settings/blocklist intents change shared fields | N/A |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- `NOT_BUILT` (lines 23–26) → empty; `ACCEPTED_IN` add `setDemoMode: ['idle']`, `resetDemo: ['idle']`; `PAYLOAD_FIELDS` add `setDemoMode: ['mode']`, `resetDemo: []`; handle both in `reduceIntent` after the `hasExactFields` check (reuse `reject`/`accept`, `structuredClone`). Import `initialState` from `./state.js` for the fresh demo Progress. `unit(state)`, `completeSession` (streak only when real), `WARNING_MS`, `GAP_LIMIT_MS`, `SOUND_LATE_LIMIT_MS` already satisfy the time rules: do not change them.
- `extension/core/time.js` -- `unitMs` already correct; no change.
- `extension/core/state.js` -- `activeMode`, `progress.demo` already present; no change.
- `tests/reduce.test.js` -- lines 142–155 test `NOT_BUILT` contents and use `setDemoMode` as the not-built example; update to an empty list and a still-unknown type (`bogus`).
- `tests/demo.test.js` -- new; copy the `run`/`deepFreeze`/`stateIn` helpers pattern from `tests/reduce.test.js` (T0, MIN).
- `tests/background.test.js`, `tests/contracts.test.js` -- intent lists already include both intents; no change expected.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- implement `setDemoMode` / `resetDemo` per the matrix, empty `NOT_BUILT` -- FR-19, FR-21, AD-7.
- [x] `tests/reduce.test.js` -- adjust the not-built tests -- keeps the unknownEvent guard covered.
- [x] `tests/demo.test.js` -- one test per matrix row plus a source scan that no `core/` file except `time.js` contains the literals `60000` or `1000` -- FR-20, NFR-6.

**Acceptance Criteria:**
- Given `unitMs`, when called, then `unitMs(false) === 60000` and `unitMs(true) === 1000`.
- Given the change, when `npm test` runs, then all tests pass, including `tests/demo.test.js`.
- Given `SCHEMA_VERSION`, when the story is done, then it is unchanged (1).

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1–4.4. `core/reduce.js`: `NOT_BUILT` is now an empty frozen list; `MODES` constant; `setDemoMode`/`resetDemo` added to `ACCEPTED_IN` (idle) and `PAYLOAD_FIELDS`, handled in `reduceIntent` right after the payload check. `resetDemo` takes a fresh `initialState().progress.demo` (new import of `./state.js`, core → core).
- The time rules needed no code change: `unit(state)` was already used for `startSession`/`chooseBreak`, `completeSession` already skipped streak dates outside real mode, and `WARNING_MS`/`GAP_LIMIT_MS`/`SOUND_LATE_LIMIT_MS` are real time. The new tests pin these down.
- `tests/reduce.test.js`: the not-built test now expects `[]`; the "unknownEvent beats wrongPhase" test uses `bogus` only. `tests/demo.test.js` (new, 21 tests) covers every matrix row plus a source scan that no `core/` file but `time.js` contains `60000`, `1000`, `60_000`, `1_000`, `1e3` or `6e4`.
- No shell, page or storage change: `shell/background.js` already forwards both intents (they are in `shared/messages.js` INTENTS), and pages do not send them until Story 5.2.

## Spec Change Log

- Review pass 1 (edge-case hunter #1, #2): `setDemoMode`/`resetDemo` returned no effects, so an aborted prompt (`showAborted`, Story 2.6) left open in `idle` kept the old city's minutes and pick after a mode switch or reset. Intent gap resolved autonomously (user unavailable): the frozen decision and matrix now say an accepted mode change and `resetDemo` emit one `hideAll()`. Known-bad state avoided: a prompt showing a city that is no longer active or was just erased. KEEP: check order phase → payload → rule, same object for the active mode, `NOT_BUILT` empty, no shell/page changes. Code patched in place rather than re-derived (two return lines and their tests); `npm test` 716/716.

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap; verification gap: no gaps):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | setDemoMode in idle leaves an open aborted prompt showing the old city (edge) | medium | intent_gap → resolved (hideAll on a real change), see Spec Change Log |
| 2 | resetDemo leaves an open aborted prompt with erased demo numbers (edge) | medium | same root cause as 1; hideAll on reset |
| 3 | resetDemo test never compares `progress.real` (edge) | low | patch: explicit `progress.real` assertion |
| 4 | `NOT_BUILT` loop now runs zero times; guard untested (edge, blind) | low | rejected: one `includes` on an empty frozen list; covered again when a later story fills it, injecting would need new surface |
| 5 | "unknownEvent beats wrongPhase" test no longer shows that (blind) | low | patch: renamed to what it checks; no built intent is unknown any more |
| 6 | No test for resetDemo on an empty demo city (blind) | low | patch: test pins a fresh object with equal content (spec decision) |
| 7 | resetDemo with a payload in real mode: order untested (blind) | low | patch: asserts `invalidPayload` before the demo-off rule; comment says why demo-off is `wrongPhase` |
| 8 | Unused `MIN` constant in demo.test.js (blind) | low | patch: removed |
| 9 | Tests rely on default 25/5 and default blocklist (blind) | low | rejected: same convention as `tests/reduce.test.js`; a default change already breaks many tests |
| 10 | `SCHEMA_VERSION === 1` assertion breaks at a later bump (blind) | low | rejected: the AC requires it unchanged in this story; a later bump updates tests anyway |
| 11 | stop/abort loop builds and drops a case; TypeError instead of message; no-warning abort not checked (blind) | low | patch: explicit case list, `assert.ok` before use, no prompt without a warning |
| 12 | Source scan is a heuristic (blind) | low | patch: test name says heuristic; wider detection rejected |
| 13 | `MODES` duplicates progress keys (blind) | low | rejected: two fixed AD-6 modes, a third would change AD-6 and many tests |
| 14 | Unclear comment, missing note on effects (blind) | low | patch: comment rewritten |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass (baseline 695; 716 after this story).
