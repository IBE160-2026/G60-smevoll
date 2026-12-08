---
title: 'Story 1.2: Session rules in the core reducer'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_revision: 'e23a4820e03b5965b717b06888d3d87f604046d6'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/ARCHITECTURE-SPINE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** Story 1.1 created the contracts (state, events, effects, messages) but no rules. Starting, stopping, completing, choosing, breaking, `markSeen`, `openApp` and `startup` have no implementation, so the shell (Story 1.3) and views have nothing to call, and nothing is unit-tested.

**Approach:** Add the pure reducer `core/reduce.js` implementing the Session Lifecycle, the rejection-reason rule, the AD-13 finishing loop, streak dates and the 45 s sound rule; add `core/time.js`, `core/buildings.js` and the building names in `shared/text.js`; cover everything with `node:test` unit tests using fixed `now` values.

## Boundaries & Constraints

**Always:**
- `reduce(state, event, now) → { state, effects, result }`, `result` `{ ok: true }` or `{ ok: false, reason }` with `reason` from `REASONS`. Never throws for any `event` value (including `null`, non-object, missing/unknown `type`); never mutates `state` or `event`; no `chrome`, `Date.now()`, timers, DOM. `new Date(now)` allowed only for `localDate`.
- Rejected: return the **same** input state object and `effects: []`.
- Reason order: `unknownEvent` → `wrongPhase` → `invalidPayload` → `outOfRange`. `unknownEvent` = type not an own key of `EVENTS`, or one of `abortSession, countdownExpired, pickBuilding, updateSettings, addBlocked, removeBlocked, setDemoMode, resetDemo`.
- Intent payloads are strict: `startSession`, `stopSession`, `chooseBreak`, `openApp` take no fields besides `type`; `markSeen` takes exactly `finishedCount` and `minutes`. Any extra field, missing field or wrong type → `invalidPayload` (after the phase check).
- Read/write only `progress[state.activeMode]` (AD-7). Minute→ms conversion only via `unitMs(state.activeMode === 'demo')`.
- Tick steps implemented now: `lastSeen = now` (every phase), then completion. The gap step (Story 1.8) and warning step (Epic 2) are NOT implemented.
- `core/` imports only `core/`. Core returns no display strings; names live only in `shared/text.js`.

**Never:**
- No shell queue, storage, timers or effect handlers (Story 1.3). No gap/`resumed` logic, warnings, `pickBuilding`, settings, blocklist, demo intents. No `outOfRange` producer yet (constant stays, nothing in 1.2 returns it).
- No new state keys; no change to `initialState()`, `shared/messages.js`, `core/events.js`, `core/effects.js`. Do not edit `sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Start from idle/break | `startSession` | `running`, `session {startedAt: now, lengthMin, endsAt, resumed: false}`, `breakEndsAt`/`lastChoice` null, `pickLocked` true; effects `[checkActiveTab]` | — |
| Start from choice | `startSession` | same state; effects `[hideAll, checkActiveTab]` | — |
| Start while running | `startSession` (even with extra field) | unchanged | `wrongPhase` |
| Stop | `stopSession` in running | `idle`, `session` null, progress untouched, `lastChoice` untouched; `[hideAll]` | other phases `wrongPhase` |
| Completion | running, lengthMin 25, minutes 50, pick 1, tick at `now ≥ endsAt` | minutes 15, finished `[1]`, pickLocked false, pick 1, `lastChoice {gainMin:25, finishedTypes:[1]}`, `choice`; effects `[playSound end?, hideAll, checkActiveTab]` | — |
| Completion, short | minutes 0 + 25 on pick 1 | minutes 25, finished/pickLocked(true) unchanged, `finishedTypes: []` | — |
| Completion, multi | minutes 50 + 240 on pick 1 | finished `[1,1,1,1]`, minutes 50 | — |
| Very late | tick long after `endsAt` | adds exactly `lengthMin`; no `playSound` if `now − endsAt > 45000` | — |
| Streak | real: date added once per local day; demo: none | — | — |
| Break | `chooseBreak` in choice | `break`, `breakEndsAt = now + breakMin×unit`, `lastChoice` null, `[hideAll]` | other phases `wrongPhase` |
| Break ends | tick at `now ≥ breakEndsAt` | `idle`, `breakEndsAt` null, `playSound end` only if sound on and ≤ 45 000 ms late | — |
| markSeen | any phase | stores into `progress[activeMode].seen` only | non-integer/negative/missing/extra/ahead → `invalidPayload` |
| openApp | any phase | state unchanged, `[focusApp]` | extra field → `invalidPayload` |
| startup | any phase | tick steps; then `checkActiveTab` if phase `running`/`choice` (only once even if completion already emitted it); `{ok:true}` | — |
| pageShown/tabRemoved | any | `{ok:true}`, same input state object, no effects | — |
| Unknown / not built | `{type:'bogus'}`, `null`, `{}`, `abortSession` … | unchanged, `[]` | `unknownEvent` |

</intent-contract>

## Code Map

- `extension/core/events.js` -- `EVENTS` (17 own keys, frozen). Use `Object.hasOwn(EVENTS, type)` for the known-type check.
- `extension/core/effects.js` -- constructors `hideAll()`, `checkActiveTab()`, `playSound('end')`, `focusApp()`; call `hideAll()` with no argument (yields `{ type: 'hideAll' }`).
- `extension/core/state.js` -- `initialState()` gives a fresh, valid state for tests; shape per AD-6.
- `extension/shared/messages.js` -- `REASONS` (4). Core cannot import it: define reason strings locally in `reduce.js`; a test checks every returned reason is a value in `REASONS`.
- `tests/dependencies.test.js` -- enforces the dependency table; new core files must import only `./*.js` core files; `shared/text.js` imports nothing.
- `tests/contracts.test.js` -- existing pattern for name-map/frozen assertions.
- `package.json` -- test glob `tests/**/*.test.js`, TZ Europe/Oslo via `tests/setup.js`.
- Spine: AD-4 (tick order), AD-12 (45 s), AD-13 (loop), AD-16 (dates), AD-19 (effect emission), Session Lifecycle table.

## Tasks & Acceptance

**Execution:**
- `extension/core/time.js` -- export `unitMs(demo)` (`demo ? 1000 : 60000`) and `localDate(now)` (local `YYYY-MM-DD` from `new Date(now)`, zero-padded).
- `extension/core/buildings.js` -- export frozen `REQUIRED_MINUTES` `{1:60,2:120,3:180,4:240,5:300,6:360}`, `requiredMinutes(type)`, `availableTypes(progress)` → `[1,2,3,4,5,6]` (fresh array), `totalMinutes(finished, minutes)`.
- `extension/shared/text.js` -- export frozen `BUILDING_NAMES` keyed 1–6, each `{ display, indefinite, definite }` with exactly the story's Norwegian forms, plus `buildingName(type, form)` lookup.
- `extension/core/reduce.js` -- export `reduce` (and locally `REASONS`, `NOT_BUILT`). Clone the state (`structuredClone`) only on accepted paths. Implement the matrix above; completion and break-end shared by `tick` and `startup`.
- `tests/time.test.js` -- `unitMs`; `localDate` with fixed instants incl. just before/after Oslo midnight and a DST date.
- `tests/buildings.test.js` -- table, `requiredMinutes`, `availableTypes`, `totalMinutes` (`[]`,`[1,2]`+15), all 18 name forms in `shared/text.js`.
- `tests/reduce.test.js` -- every accepted and rejected transition of the Session Lifecycle table (each built intent × each phase), rejection order (e.g. unknown beats phase; `startSession` with extra field while running → `wrongPhase`, while idle → `invalidPayload`), not-built intents → `unknownEvent`, `markSeen` limits (equal accepted, one ahead rejected, negative/float/string/NaN/null/missing/extra rejected), `startup` in each phase with/without `checkActiveTab` and completing an expired session/break, finishing loop with carry-over and several finishes, 45 s rule (exactly 45 000 plays, 45 001 not, sound off none) for session and break, streak (real only, no duplicates), demo mode uses 1000 ms units and `progress.demo`, `lastSeen` on every tick, input immutability (deep-frozen input state and event), every returned reason ∈ `REASONS`.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass and the dependency test still passes.
- Given `core/reduce.js`, when searched, then it contains no `chrome`, `Date.now`, `setTimeout`, `setInterval`, `document` or `window` reference (asserted by a test).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 27 findings — high 0, medium 2, low 9, false 16, maybe-false 0
- findings:
  - `[low]` `[patch]` (blind) streak test name says "day the session ends" and never separates `now` from `endsAt` — grouped with the verification-gap streak entry; added a cross-midnight test (`now`-day per AD-16) and renamed the old test.
  - `[low]` `[patch]` (blind) malformed-event loop called `reduce()` directly, skipping same-object/no-effects/no-mutation checks — every bad input now goes through `assertRejected`/`run`.
  - `[false]` `[reject]` (blind) invalid `progress.pick` silently never finishes — `pick` is 1–6 by AD-6 and `initialState()`; no built path writes another value (`pickBuilding` is not built and will validate with `outOfRange`).
  - `[false]` `[reject]` (blind) `requiredMinutes` lacks an own-key guard / `totalMinutes` NaN for unknown types — all callers pass types from state (`pick`, `finished`), which only ever hold 1–6.
  - `[low]` `[patch]` (blind) purity scan covered only `reduce.js` by substring — now scans every `core/*.js` with whole-word regexes after stripping comments, and asserts `new Date` appears only in `time.js`.
  - `[false]` `[reject]` (blind) `type` read through prototype / symbol-keyed extra fields — events arrive via `chrome.runtime` messages (JSON-serialisable, own string keys only) or shell constructors; prototype or symbol fields cannot reach the reducer.
  - `[low]` `[patch]` (blind) leniency of `tick`/`startup`/`pageShown`/`tabRemoved` toward payload fields untested — added a test pinning that they are accepted.
  - `[false]` `[reject]` (blind) effect order `[playSound, hideAll, checkActiveTab]` conflicts with AD-19 list order — the story fixes exactly this order for completion; AD-19 "run in list order" means the returned array order, and the `EFFECTS` key order comment refers to the constant only.
  - `[low]` `[patch]` (blind) demo break end untested — added a demo break-end test (5 000 ms break, idle, `playSound end`).
  - `[low]` `[patch]` (blind) unused `...patch` in `stateIn`, silent deep-freeze in `run()` — parameter removed, comment added on `run()`.
  - `[false]` `[reject]` (edge) non-finite `now` makes `endsAt` NaN — the shell always passes `Date.now()`; no caller can supply NaN.
  - `[false]` `[reject]` (edge) non-finite `now` stores `'NaN-NaN-NaN'` streak date — same refutation as above.
  - `[false]` `[reject]` (edge) a new `EVENTS` key absent from `NOT_BUILT` and `ACCEPTED_IN` throws — every one of the 13 intents is in one of the two lists today; it can only occur if a later story edits the lists inconsistently, and the Session Lifecycle test would then fail loudly.
  - `[false]` `[reject]` (edge) throwing `type` getter — messages are structured-cloned data; getters cannot arrive.
  - `[false]` `[reject]` (edge) `pick` outside 1–6 — same refutation as the blind row on invalid pick.
  - `[false]` `[reject]` (edge) `running` with `session: null` or `break` with `breakEndsAt: null` stuck — the reducer never produces those combinations; stored state is reset to `initialState()` on schema mismatch (AD-17).
  - `[false]` `[reject]` (edge) `settings.lengthMin` 0/negative — settings are 25 by default and validated 10–240 by `updateSettings` (Epic 4), which is not built; no path writes another value.
  - `[false]` `[reject]` (edge) `markSeen` with an older `finishedCount` accepts huge `minutes` — the story defines the full set of `markSeen` limits; only Byen sends it with drawn values. Extra limits would deviate from the story.
  - `[low]` `[patch]` (edge) signals accepted with missing/extra fields — same root cause as the blind leniency row; pinned by the same test.
  - `[false]` `[reject]` (edge) `totalMinutes` NaN for unknown type — same refutation as the blind `requiredMinutes` row.
  - `[medium]` `[patch]` (verification-gap) `chooseBreak` use of `settings.breakMin` not pinned — added a test with `breakMin` 10 in real and demo units.
  - `[medium]` `[patch]` (verification-gap) streak date source (`now` vs `endsAt`) not pinned — added a test with a session ending 23:50 Oslo completed at 00:30 → `['2026-03-11']`, by both `tick` and `startup`.
  - `[low]` `[patch]` (verification-gap, other) misleading streak test name — renamed (same group as above).
  - `[false]` `[reject]` (intent) `outOfRange` and two `wrongPhase` sub-rules not reachable — the story itself lists `pickBuilding`/`resetDemo`/`updateSettings` as not built yet (`unknownEvent`).
  - `[false]` `[reject]` (intent) lifecycle test hand-copies the table — the auditor confirmed it matches the spine for all built intents; no divergence.
  - `[low]` `[patch]` (intent) payload leniency of signals is a choice, not stated — pinned by the leniency test (same group as the blind row).
  - `[false]` `[reject]` (intent) date tests depend on TZ — `npm test` loads `tests/setup.js` which sets Europe/Oslo, as the story requires; `time.test.js` asserts it.

## Design Notes

`startup` and `tick` share one `runTickSteps(state, now, effects)` helper; `startup` then pushes `checkActiveTab` only if phase is `running`/`choice` and no `checkActiveTab` is already in `effects`, so a startup that completes a session yields `[playSound?, hideAll, checkActiveTab]`, not a duplicate. `pageShown`/`tabRemoved` return the input state unchanged (accepted no-op). `markSeen` "ahead" check: reject if `finishedCount > finished.length`, or `finishedCount === finished.length && minutes > progress.minutes`.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

## Auto Run Result

Status: done

**Summary:** Added the pure core reducer `reduce(state, event, now)` implementing the Session Lifecycle (start, stop, completion with the AD-13 finishing loop and carry-over, choice, break, break end), the rejection-reason rule (`unknownEvent` → `wrongPhase` → `invalidPayload`; not-built intents → `unknownEvent`), streak dates (real mode, local day of detection, no duplicates), the 45 s end-sound rule, `markSeen` limits, `openApp → [focusApp]`, `startup` (tick steps + one `checkActiveTab` in running/choice) and accepted no-op `pageShown`/`tabRemoved`. Added `core/time.js`, `core/buildings.js` and the 18 Norwegian building name forms in `shared/text.js`, exactly as written in the story.

**Files changed:**
- `extension/core/reduce.js` -- the pure reducer.
- `extension/core/time.js` -- `unitMs(demo)`, `localDate(now)`.
- `extension/core/buildings.js` -- `REQUIRED_MINUTES` table, `requiredMinutes`, `availableTypes`, `totalMinutes`.
- `extension/shared/text.js` -- `BUILDING_NAMES` (display, indefinite, definite for types 1–6) and `buildingName(type, form)`.
- `tests/reduce.test.js`, `tests/time.test.js`, `tests/buildings.test.js` -- unit tests with fixed `now`, TZ Europe/Oslo.

**Review findings:** 27 findings (high 0, medium 2, low 9, false 16). Patched (tests only, no production change): 2 medium (breakMin pinned; streak date source pinned) and 9 low entries (malformed-event checks via `run`, core-wide purity scan with `new Date` rule, signal leniency pinned, demo break end, helper cleanup, streak test rename). Deferred: none. Rejected: 16 false, each refuted in the triage log (unreachable inputs such as NaN `now`, invalid `pick`, prototype/getter events, inconsistent states; effect order fixed by the story; unreachable `outOfRange` by the story's own not-built list).

**Follow-up review recommended: false** -- two medium entries were patched (counts patched: high 0, medium 2, low 9), but both were test-only additions that pin existing, correct behaviour; no specific unverified risk can be named.

**Verification:** `npm test` -- 87 pass, 0 fail (Node 26.7.0), including the existing dependency and contract tests. Matrix audit: every I/O matrix row is covered by a passing test in `tests/reduce.test.js`.

**Residual risks:** the reducer assumes a valid AD-6 state; a malformed stored state (outside the reducer's own outputs) could still throw. `outOfRange` has no producer until Epics 3–4. No manual test cases were needed (no browser behaviour in this story).
