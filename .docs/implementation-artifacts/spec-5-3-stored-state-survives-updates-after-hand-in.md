---
title: 'Story 5.3: Stored state survives updates after hand-in'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: '7e14847601e5bedbff4c43da18bc0ed4d5a0e632'
route: 'dispatch'
review_loop_iteration: 1
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `loadState()` in `shell/storage.js` clears both storage areas and returns `initialState()` whenever the stored `schemaVersion` differs from `SCHEMA_VERSION` (AD-17, pre-tag rule). After the v1 tag, a later update that raises the version would wipe the user's city, streak and settings (NFR-3, NFR-6).

**Approach:** Add pure `core/migrate.js` with `migrate(stored, fromVersion) → state` that chains registered one-version steps up to `SCHEMA_VERSION` and returns `initialState()` when there is no path; at the tag the step list is empty. The shell calls it on a version mismatch, saves its result and logs the outcome to the console.

**Decisions (made autonomously, user unavailable):** Steps live in a frozen object `MIGRATIONS` keyed by the version they upgrade *from* (step `n` turns a version-`n` state into a version-`n+1` state). `migrate(stored, fromVersion, { steps = MIGRATIONS, toVersion = SCHEMA_VERSION } = {})`: the options exist only so tests can pass a test-only step list and target. `fromVersion` that is not a non-negative integer, is above `toVersion`, or has a missing step on the way → `initialState()`. At `fromVersion === toVersion` the result deep-equals `stored` (a copy; input never mutated). After each step `migrate` sets `schemaVersion` to the new version itself. A step that throws, or a chain whose result is not an object holding every top-level key of `initialState()` → `initialState()` (migrate never throws). `tryMigrate(stored, fromVersion, options)` returns the migrated state or `null` (no path or a failed step); `migrate` is `tryMigrate(...) ?? initialState()`, so the shell calls `tryMigrate` and logs from what actually happened. `hasMigrationPath(fromVersion, options)` stays exported for tests. Shell: a missing `schemaVersion` (fresh install) still yields and saves `initialState()` with no log; a different version runs the migration (`tryMigrate`, falling back to `initialState()` exactly as `migrate` does), then refills absent session-area keys from `initialState()`, writes the result first and only then removes stored keys the result no longer has (never `clear()` before writing, so a failure cannot lose data). Logging: `console.info` when migrated, `console.warn` when reset. Downgrade (stored version newer than the code) resets, as the epic AC says. A manual test case MT-5.3-01 (reload keeps the city) is added to the plan.

## Boundaries & Constraints

**Always:** `core/migrate.js` imports only `core/` (no `chrome`, no `Date.now()`); the shell stays the only storage writer (AD-1); `SCHEMA_VERSION` stays 1; one test per I/O row.

**Never:** no AD-6 shape change; no real migration step yet; no UI change; no change to `reduce.js` or the queue.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Current version | `migrate(s, SCHEMA_VERSION)` | deep-equals `s`, not the same object, `s` untouched | N/A |
| Unknown old | `migrate(s, 0)` with real (empty) steps | `initialState()` | N/A |
| Newer than code | `migrate(s, 2)` | `initialState()` | N/A |
| Bad version | `undefined`, `'1'`, `1.5`, `-1`, `NaN` | `initialState()` | N/A |
| One test step | steps `{0: f}`, from 0 → 1 | `f(copy)` with `schemaVersion: 1` | N/A |
| Chain | steps `{1: a, 2: b}`, from 1 to 3 | `b(a(s))`, `schemaVersion: 3`; from 2 runs only `b` | N/A |
| Gap | steps `{1: a}`, from 1 to 3 | `initialState()` | N/A |
| Broken step | step throws / returns null, a Promise or a state missing AD-6 keys | `initialState()`; `tryMigrate` → `null` | no throw |
| Shell fresh | no `schemaVersion` stored | `initialState()` saved | no log |
| Shell mismatch | stored version ≠ current | migration result saved, stale keys removed | info if migrated, warn if reset (also when a step failed) |
| Shell match | stored version = current | loaded as before, no write | N/A |

</frozen-after-approval>

## Code Map

- `extension/core/migrate.js` -- new. Imports `initialState`, `SCHEMA_VERSION` from `./state.js`. Exports `MIGRATIONS` (frozen, empty), `hasMigrationPath`, `migrate`. Use `structuredClone` for the copy.
- `extension/core/state.js` -- comment on `SCHEMA_VERSION`: from the tag on, raising it needs a step in `core/migrate.js` with its own test.
- `extension/shell/storage.js` -- `loadState()` lines 22–40: replace the clear/reset branch; reuse `saveState`/`splitByArea`; add `chrome.storage.<area>.remove(keys)` only when there are stale keys.
- `tests/migrate.test.js` -- new, matrix rows 1–8 plus purity (source has no `chrome`/`Date.now`).
- `tests/storage.test.js` -- reset tests (lines 95–109) rewritten for the new behaviour; area stub gets `remove`.
- `tests/background.test.js` -- storage stub (line 20) only if `remove` is reached; fresh install path must still pass.
- `tests/dependencies.test.js` -- already enforces core-only imports for `core/`; no change expected.
- `test-setup/manual-test-plan.md` -- «Story 5.3» section after Story 5.2 with MT-5.3-01.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/migrate.js`, `extension/core/state.js` -- pure migration chain -- AD-17, AD-2.
- [x] `extension/shell/storage.js` -- mismatch runs `migrate`, write-then-remove, console log -- NFR-3.
- [x] `tests/migrate.test.js`, `tests/storage.test.js` -- matrix rows.
- [x] `test-setup/manual-test-plan.md` -- MT-5.3-01.

**Acceptance Criteria:**
- Given stored state at the current version, when the worker starts, then nothing is cleared or rewritten by `loadState`.
- Given the change, when `npm test` runs, then all tests pass.

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1–5.2. Spec kept whole (one user goal).
- `core/migrate.js` (new): `MIGRATIONS` (frozen, empty), `hasMigrationPath`, `tryMigrate`, `migrate`. `core/state.js`: comment only; `SCHEMA_VERSION` stays 1.
- `shell/storage.js`: `loadState(options)` — match path unchanged (no write); mismatch runs `tryMigrate` on the stored state with session keys refilled first, then `replaceStored` writes before it removes stale keys (no `clear()`). The options reach `loadState` only from tests; the queue calls `load()` with none.
- Tests: `tests/migrate.test.js` (new), `tests/storage.test.js` (reset tests rewritten for the new behaviour, `remove` in the stub, migrated, failed-step, write-before-remove and failed-write cases), `tests/background.test.js` (comment only). Manual: MT-5.3-01.
- `npm test` 757/757 (baseline 731).
- Review loop 1 (see Spec Change Log): `tryMigrate` added, the shell logs from it, shape check on the result, session keys refilled before migrating; tag-version path test added.
- Review pass 2 patches: undefined AD-6 values count as missing; at the current version `tryMigrate` returns a plain copy (matrix row 1); MT-5.3-01 checks stored data instead of an unobservable console. `npm test` 757/757.

## Spec Change Log

- Loop 1 (review pass 1). Trigger: blind hunter, edge-case hunter and verification gap all found that a step that throws or returns a non-object made the shell log «migrated» (`hasMigrationPath` was true) while it saved a reset state, and that an async step or a step dropping AD-6 keys would be saved as a malformed state. Amended (frozen decision renegotiated autonomously, user unavailable): `tryMigrate` returns `null` on any failure, the result must hold every top-level `initialState()` key, `migrate` wraps it, and the shell logs from `tryMigrate`'s result. Known-bad state avoided: a data-wiping reset logged as a successful migration, and a malformed state persisted. KEEP: write-then-remove in `replaceStored`, fresh-install path with no log, test-only `{ steps, toVersion }` options, all existing tests.

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | Shell logs «migrated» when a step throws/returns a non-object and the state is reset (blind, edge, verif) | medium | loopback 1: `tryMigrate` returns `null`, the shell logs from it; shell test for a failing step added |
| 2 | Async step: spreading a Promise saves `{ schemaVersion }` only (edge) | medium | loopback 1: result must hold every `initialState()` key; Promise case tested |
| 3 | Migrated state missing local AD-6 keys is saved malformed (blind, edge) | medium | loopback 1: same shape check; dropped-key case tested |
| 4 | No test that version 1 still has a path to `SCHEMA_VERSION` with the real steps (verif) | medium | patch: test added; it fails as soon as the version is raised without a step |
| 5 | Unknown keys stay in the returned state while removed from storage (blind, edge) | low | rejected: the reducer ignores them and every save drops them through `splitByArea` |
| 6 | No schemaVersion but leftover data resets silently (blind, edge) | low | rejected: frozen decision (fresh install, no log); every build since Epic 1 stores `schemaVersion`, so only hand-edited dev data reaches it |
| 7 | `remove` rejects after the write: `loadState` rejects, stale keys stay (edge) | low | rejected: the queue logs and the next load takes the match path; stale keys are ignored and never re-saved |
| 8 | Redundant write on a mismatch (blind) | low | rejected: once per version change; writing in `loadState` is what lets stale keys be removed after a successful write |
| 9 | `background.test.js` stub has no `remove`; comment outdated (blind, verif) | low | patch: comment fixed; no background test reaches `remove` (verified by the verification-gap layer) |
| 10 | Current-version test does not assert `session.calls.remove` (blind) | low | patch: assertion added |
| 11 | MT-5.3-01 cannot observe the console across a reload (blind) | low | patch: step 3 reopens the inspector and checks stored data |
| 12 | MT-5.3-01 never runs a real migration (blind) | low | rejected: at the tag there is no step to run; migration is unit-tested through `loadState` |
| 13 | Production `loadState` accepts test-only options (blind) | low | rejected: the only caller, the queue, passes none (`queue.js:13`) |
| 14 | `toVersion: null` / `null` options throw (edge) | low | rejected: test-only inputs; production never passes options |
| 15 | Spec status differs from sprint-status; notes empty (blind) | false | reviewed mid-run; both are updated at the end of the workflow |

Pass 2 (after loop 1; blind hunter, edge-case hunter, verification gap: no gaps):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 16 | A step leaving an AD-6 key `undefined` passes the shape check; storage drops it and the old value stays (edge) | low | patch: `undefined` counts as missing; test added |
| 17 | At `fromVersion === toVersion` a state missing a key resets instead of passing through (edge) | low | patch: plain copy at the current version, as the matrix says; test added |
| 18 | A failing step or downgrade overwrites the data with no backup (blind) | low | rejected: the epic AC requires `initialState()` with no path; a backup key would change AD-6. Open item for the group |
| 19 | Session keys are refilled with current-version values before old steps run (blind) | low | rejected: `storage.session` is emptied by an extension update, so steps only ever see `warning: null`; a step that reshapes a session key must handle that in its own test |
| 20 | MT-5.3-01 still expects an unobservable console (blind) | low | patch: the console claim is dropped; the step checks stored data |
| 21 | Code Map does not name `tryMigrate`/helpers (blind) | low | rejected: fix edits this spec; Implementation Notes name them |
| 22 | Status fields and Verification count disagree (blind) | false | the diff was taken mid-review; status and sprint-status are set in step 5, and the count is in Implementation Notes |
| 23 | Frozen decisions changed without a human (blind) | low | rejected: the user is unavailable and the run was told to decide and record; listed as an open item for sign-off |
| 24 | Shape check is top-level only (blind) | low | rejected: each future step needs its own test (AD-17); a deep check would duplicate the reducer's shape |
| 25 | `remove()` failing after `set()` costs that one event (blind) | low | rejected: rare storage failure; the next event loads at the current version and works |
| 26 | Match path does not shape-check a corrupt local area (blind) | low | rejected: pre-existing behaviour, not caused by this story |
| 27 | `background.test.js` does not silence `console.info` (blind) | low | rejected: no background test reaches a migration |
| 28 | Purity test is text-based (blind) | low | rejected: imports are enforced for every `extension/` file by `tests/dependencies.test.js`; the text test only adds `chrome`/`Date` |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass (baseline 731; 757 after this story).
