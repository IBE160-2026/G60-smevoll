---
title: 'Story 1.3: The service worker runs sessions in real time'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_revision: '1dc7a5ea48b09d727859ddbd45348c6bbc3f7718'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/ARCHITECTURE-SPINE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The pure reducer (Story 1.2) exists, but nothing in the service worker runs it: no event queue, no storage load/save, no alarms, no `startup`, no intent messages, no effect runner. A session cannot start, complete on time in the background, or survive the worker stopping.

**Approach:** Add the imperative shell from AD-3/AD-5/AD-19: `shell/queue.js` (one promise chain: load → tick → event → save → arm → effects → reply), `shell/storage.js` (two-area load/save with pure `splitByArea`, schema reset), `shell/timers.js` (alarms + warning `setTimeout` from saved state), the effect runner in `shell/effects.js`, and wire every Chrome listener in `shell/background.js`. Unit-test with stubbed `chrome`; extend the manual test plan.

## Boundaries & Constraints

**Always:**
- Queue order per event, strictly one at a time: `load()` → `reduce(state, {type:'tick'}, now)` → `reduce(tickState, event, now)` → `save(finalState)` → `arm(finalState)` → run `[...tickEffects, ...eventEffects]` in list order → resolve with the event's `result`. `now` taken once per event. The queue receives `load`, `save`, `arm`, `runEffects` (and an optional `now` function) as parameters; it imports only `reduce` and `tick` from `core/`.
- A failure in load/save/arm (or a throw from reduce) is logged with `console.error`, that event's promise rejects, effects of that event are not run, and the next queued event still runs.
- Save: at most one `chrome.storage.local.set` and one `chrome.storage.session.set` per save; `splitByArea(state)` (pure) routes each AD-6 key by `STORAGE_AREA` (`warning` → session, rest → local) and drops keys not in `STORAGE_KEYS`; an area with no keys is not written.
- Load: reads both areas (`get(null)`) and merges them. If `schemaVersion` is missing or `!== SCHEMA_VERSION`, it clears both areas, logs to the console, and returns `initialState()` (the queue then saves it). Otherwise the stored state is returned unchanged.
- Timers after every save: `end` alarm `{ when: session.endsAt }` while `running`; `break` alarm `{ when: breakEndsAt }` while `break`; `warning` alarm `{ when: warning.deadline }` plus one module-level `setTimeout` while `warning` is non-null; `heartbeat` alarm `{ periodInMinutes: 0.5 }` always, created only if `chrome.alarms.get('heartbeat')` finds none. Alarms of the three end-type names not matching state are cleared, and the `setTimeout` is cleared when there is no warning. Each Chrome call failure is caught and logged.
- Every alarm firing (`alarms.onAlarm`, any name) and the warning `setTimeout` enqueue `tick`. `runtime.onStartup`, `runtime.onInstalled` and the top-level worker start each enqueue `startup`.
- `runtime.onMessage`: messages with `target === OFFSCREEN_TARGET` are ignored (listener returns `false`, no reply). A message whose `type` is an own key of `INTENTS` is enqueued and the reply is its `result`; any other message (non-object, missing or unknown `type`, or a core signal like `tick`/`startup`/`pageShown`/`tabRemoved`) replies `{ ok: false, reason: REASONS.unknownEvent }` without enqueueing. The listener returns `true` when it will reply asynchronously. Pages never receive state.
- Effect runner: one handler per `EFFECTS` key (exactly those keys). `focusApp` is the existing `focusApp()`. `overlay`, `hide`, `hideAll`, `checkActiveTab`, `playSound`, `openFullscreen` log (`console.log`) and return. A handler that throws or rejects, or an unknown effect type, is logged with `console.error`; the remaining effects still run.
- All listeners registered synchronously at top level of `background.js`; static imports only. Toolbar click keeps calling `focusApp()` directly (Story 1.1).
- Dependency rules unchanged (`shell/` → `core/`, `shared/`, `shell/`). Only `shell/` writes storage.

**Never:**
- No change to `core/` rules, `initialState()`, `SCHEMA_VERSION`, `shared/messages.js`, `shared/storageKeys.js`, manifest permissions. No offscreen document or sound (1.7), no overlay/tab listeners or `pageShown` (Epic 2), no gap logic (1.8), no page UI (1.4/1.5). No edits to `sprint-status.yaml`. No new UI text.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Double start | two `startSession` enqueued back to back, idle | replies `{ok:true}` then `{ok:false, reason:'wrongPhase'}`; stored phase `running`, one session (same `startedAt`) | — |
| Rejected intent after tick | `chooseBreak` while running past `endsAt` | tick completes the session (saved, `choice`), then `chooseBreak` is accepted in the same event | — |
| Load fails | `load` rejects | that event rejects, logged; next event processed normally | `console.error` |
| Effect throws | effects `[a(throws), b]` | `b` still runs | logged |
| Split | full state with `warning` | `{ local: {10 keys}, session: { warning } }`; foreign keys dropped | — |
| Schema | stored `schemaVersion` missing / 0 / 2 | both areas cleared, `initialState()` returned and saved | logged |
| Schema ok | stored version 1 | stored state kept | — |
| Timers running | `phase:'running'`, `endsAt` X | `end` at X; `break`, `warning` cleared; heartbeat created if absent | Chrome errors logged |
| Timers break / warning | `break` with Y; warning `{deadline:Z}` | `break` at Y; `warning` alarm at Z + `setTimeout` firing `tick` | — |
| Offscreen msg | `{target:'offscreen', …}` | ignored, returns `false` | — |
| Unknown msg | `{type:'bogus'}`, `{type:'tick'}`, `null` | `{ok:false, reason:'unknownEvent'}`, not enqueued | — |

</intent-contract>

## Code Map

- `extension/shell/background.js` -- today only `action.onClicked → focusApp()`. Becomes the wiring point: builds the queue, registers `onClicked`, `runtime.onMessage`, `runtime.onStartup`, `runtime.onInstalled`, `alarms.onAlarm`, then enqueues `startup()`.
- `extension/shell/effects.js` -- has `APP_PATH`, `focusApp()` (in-flight dedupe, logs errors). Add `HANDLERS` and `runEffects(effects, handlers = HANDLERS)`.
- `extension/core/reduce.js` -- `reduce(state, event, now)`; `startup` already runs tick steps + one `checkActiveTab` in running/choice. Read-only.
- `extension/core/events.js` -- `tick()`, `startup()` constructors; `extension/core/effects.js` -- `EFFECTS` (7 keys); `extension/core/state.js` -- `initialState()`, `SCHEMA_VERSION` (1). Read-only.
- `extension/shared/storageKeys.js` -- `STORAGE_KEYS`, `STORAGE_AREA`; `extension/shared/messages.js` -- `INTENTS`, `REASONS`, `OFFSCREEN_TARGET`. Read-only.
- `tests/background.test.js` -- stubs only `action`, `runtime.getURL`, `tabs`, `windows` and imports the real `background.js`; must be extended with `runtime.onMessage/onStartup/onInstalled/id`, `alarms`, `storage.local/session` stubs because the worker now enqueues `startup` on import.
- `tests/focusApp.test.js` -- existing `focusApp` tests; keep passing.
- `tests/dependencies.test.js` -- enforces import rules for new shell files.
- `test-setup/manual-test-plan.md` -- Norwegian, format `### MT-<story>-NN — title` with **Krav**, **Steg**, **Forventet resultat**.

## Tasks & Acceptance

**Execution:**
- `extension/shell/storage.js` -- export `splitByArea(state)`, `loadState()`, `saveState(state)` per Boundaries -- AD-3/AD-6/AD-17.
- `extension/shell/timers.js` -- export `ALARMS` (`end`, `break`, `warning`, `heartbeat`), pure `alarmPlan(state)` → `{ end, break, warning }` (ms or `null`), and `armTimers(state, onWarningTimeout)` -- AD-5.
- `extension/shell/queue.js` -- export `createQueue({ load, save, arm, runEffects, now = Date.now })` → `enqueue(event) → Promise<result>` -- AD-3.
- `extension/shell/effects.js` -- add `HANDLERS` (frozen, one per `EFFECTS` key) and `runEffects` -- AD-19.
- `extension/shell/background.js` -- wire listeners and queue per Boundaries -- AD-1/AD-5/AD-11/AD-18.
- `tests/queue.test.js` -- in-memory load/save: double `startSession` (ok, wrongPhase, one session saved); order load→save→arm→effects; tick effects run before event effects; failure in load/save isolates the event; `now` read once and passed to both reduces.
- `tests/storage.test.js` -- `splitByArea` (routing, foreign keys dropped, no mutation); `saveState` one `set` per area, skips empty area; `loadState` merge, schema reset (missing/0/2 → clear both + `initialState()`), version 1 kept.
- `tests/timers.test.js` -- `alarmPlan` per phase; `armTimers` creates/clears the right alarms, heartbeat only when absent, warning `setTimeout` fires the callback and is cleared when the warning is gone; a failing Chrome call is logged.
- `tests/effects.test.js` -- `HANDLERS` keys equal `EFFECTS` keys; `runEffects` continues after a throwing/rejecting handler and after an unknown type.
- `tests/background.test.js` -- extend stub; assert listeners registered once each, `startup` saves `initialState()` on empty storage and arms `heartbeat`; intent message reply; offscreen message ignored; unknown/`tick` message → `unknownEvent`; an alarm enqueues tick that completes an expired session (progress.real.minutes +25, phase `choice`).
- `tests/storageWrites.test.js` -- no `storage.(local|session|sync).(set|remove|clear)` in any file under `extension/pages/` or `extension/overlay/`.
- `test-setup/manual-test-plan.md` -- add `## Story 1.3` with MT-1.3-01..04 (Norwegian): completion with the tab closed, break ending to `idle`, state surviving a Chrome restart in `idle`, worker stopped from `chrome://serviceworker-internals` mid-session. Steps use the Focus App tab DevTools console (`chrome.runtime.sendMessage`) and the service-worker console (`chrome.storage.local.get(null)`) since the HUD arrives in Story 1.5.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass, including the dependency test.
- Given the extension loaded unpacked, when a default session is started with the Focus App tab closed and 25 minutes pass with Chrome open, then within a few seconds of `endsAt` `chrome.storage.local` shows `phase: 'choice'` and `progress.real.minutes` grown by 25 (manual test MT-1.3-01).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 31 findings — high 0, medium 4, low 14, false 12, maybe-false 1
- findings:
  - `[low]` `[reject]` (edge) empty `sendResponse()` on a queue failure instead of `{ok:false, reason}` — real, but `REASONS` has no fitting value and the spec forbids changing `shared/messages.js`; only a failing `chrome.storage` call reaches it, and the sender is not left waiting.
  - `[false]` `[reject]` (edge) `sendResponse` throwing in the `then` handler causes an unhandled rejection — calling `sendResponse` after the port closed is a no-op in Chrome, not a throw.
  - `[low]` `[reject]` (edge) top-level `startup` plus `onStartup`/`onInstalled` gives two startups per launch — real; the second is a cheap no-op apart from a duplicate log-only `checkActiveTab`; the story requires all three triggers, and dedupe adds a guard for no user-visible harm.
  - `[low]` `[reject]` (edge) pre-tick + `startup` emit `checkActiveTab` twice — accepted in Design Notes; handler is log-only until Epic 2, which owns its idempotence.
  - `[low]` `[reject]` (edge) local `set` succeeds and session `set` rejects → saved but no arm/effects/reply — needs a `chrome.storage` failure, which is rare; fixing it adds commit/rollback branches.
  - `[medium]` `[patch]` (edge) schemaVersion 1 with emptied session storage leaves `warning` undefined — grouped with the blind row below; `loadState` now refills missing session-area keys from `initialState()`, with a test.
  - `[false]` `[reject]` (edge) `endsAt`/`deadline` undefined or NaN in timers — the reducer never writes such values and foreign shapes are reset by the schema check.
  - `[false]` `[reject]` (edge) `setTimeout` overflow past 2^31 ms — a warning deadline is always `now + 10 000` (AD-10).
  - `[false]` `[reject]` (edge) stale heartbeat period from an older version — this is the first version to create the alarm; no other period exists.
  - `[medium]` `[patch]` (blind) `loadState` returns an incomplete state after a Chrome restart — same root cause as the edge row; patched there.
  - `[false]` `[reject]` (blind) failed `arm` rejects an already-saved event — `armTimers` catches every Chrome call and never rejects, so the path is unreachable with the real arm.
  - `[low]` `[reject]` (blind) empty reply on queue failure breaks AD-11 — same as the edge row; rejected for the same reason.
  - `[false]` `[reject]` (blind) sender never checked — without `externally_connectable`, `runtime.onMessage` only receives messages from this extension's own contexts; the stub fields are harmless.
  - `[maybe-false]` `[reject]` (blind) queue has no timeout if a Chrome call never settles — would need evidence that `chrome.storage`/`alarms` promises can hang; even if true it is a rare low-grade freeze cleared by the worker restart.
  - `[low]` `[reject]` (blind) storage-write guard scans only `pages/`/`overlay/` and line-by-line — matches the story's criterion; `core/` is already barred from `chrome` by the Story 1.2 purity scan; widening it adds parsing complexity.
  - `[low]` `[patch]` (blind) MT-1.3-04 does not isolate the stopped-worker case — rewritten: worker stopped ~1 min before `endsAt`, no message, only the alarm wakes it; double-start check moved to step 1.
  - `[medium]` `[patch]` (blind) MT-1.3-01 "se lastSeen" cannot show completion time — replaced with a `chrome.storage.onChanged` logger in the service-worker console before `endsAt`.
  - `[low]` `[reject]` (blind) no manual case for a Chrome restart mid-session — Story 1.8 owns that behaviour and its manual cases; the story lists exactly the four cases added.
  - `[low]` `[reject]` (blind) duplicate startups per launch — same as the edge row; rejected.
  - `[low]` `[reject]` (blind) timing/order-dependent tests and silenced console — 20 ms/60 ms margin is wide for local runs; the order dependence is deliberate in one file; console restore was patched as part of the background test changes.
  - `[low]` `[patch]` (blind) `onStartup`/`onInstalled` never fired in tests — added tests that fire each and check a startup was processed.
  - `[false]` `[reject]` (blind) diff omits the spec — intentional: the spec is passed separately as the claims file.
  - `[medium]` `[patch]` (verification-gap) `HANDLERS.focusApp` / `openApp` never exercised — added a background test: `openApp` with no app tab replies `{ok:true}` and creates the tab.
  - `[low]` `[patch]` (verification-gap) failing-queue reply untested — added a background test: storage `get` rejects once, listener returns `true`, `sendResponse(undefined)`, one error logged.
  - `[low]` `[reject]` (intent) real-Chrome behaviour verified only by stubs and an unrun manual plan — inherent to a browser extension; the manual plan MT-1.3-01..04 is the story's required verification and is listed for the group to run.
  - `[low]` `[reject]` (intent) empty reply on failure — same as the edge row.
  - `[false]` `[reject]` (intent) schema check in `loadState` rather than only `startup` — deliberate (Design Notes); `startup` is always the first event, so the observable behaviour matches.
  - `[false]` `[reject]` (intent) saved state after reset has `lastSeen` ≠ 0 — expected: the tick sets `lastSeen = now` (AD-4 step 2).
  - `[false]` `[reject]` (intent) `tick`/`startup` messages reply `unknownEvent` — deliberate per AD-18 (signals come from Chrome); pinned by a test.
  - `[false]` `[reject]` (intent) tick effects included in the run list — required: the tick's state is saved, so its effects must run (AD-3/AD-19).
  - `[false]` `[reject]` (intent) heartbeat not re-set on every arm — "a heartbeat alarm always" holds; re-creating it would postpone it indefinitely.

## Design Notes

- Schema check lives in `loadState()` rather than only in `startup`: `startup` is always the first event of a worker start, so in practice the reset happens there, and no event can ever reduce a foreign-shaped state.
- Only intents are accepted from messages: core signals (`tick`, `startup`, `pageShown`, `tabRemoved`) come from Chrome per AD-18, so a page cannot fake them. They reply `unknownEvent` like any unknown type.
- A `startup` whose pre-tick completed a session may emit `checkActiveTab` twice (tick + startup). Harmless: the handler is a log until Epic 2, which will make it idempotent.
- The end-type alarms are re-created on each arm (same name replaces); heartbeat is only created when absent so frequent events cannot keep postponing it.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.3-01..04 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Added the service-worker shell that runs sessions in real time (AD-3, AD-5, AD-11, AD-17–AD-19). One promise-chain queue handles each event as load → tick → event → save → arm timers → effects → reply. Storage is loaded from and saved to two areas (one `set` per area via a pure `splitByArea`), and a missing or different `schemaVersion` resets to `initialState()`. The `end`, `break` and `warning` alarms (plus the warning `setTimeout`) and a 30-second `heartbeat` alarm are armed from saved state. `startup` runs on `onStartup`, `onInstalled` and every worker start. Intent messages get `{ ok }` replies, offscreen-targeted messages are ignored, and everything else replies `unknownEvent`. The effect runner has one handler per effect: `focusApp` is real, the rest log. The story has no UI texts, so no user-facing text was added.

**Files changed:**
- `extension/shell/queue.js` -- `createQueue({ load, save, arm, runEffects, now })`, one event at a time.
- `extension/shell/storage.js` -- `splitByArea`, `loadState` (schema reset, refill of emptied session-area keys), `saveState`.
- `extension/shell/timers.js` -- `ALARMS`, pure `alarmPlan`, `armTimers`.
- `extension/shell/effects.js` -- `HANDLERS` (one per `EFFECTS` key) and `runEffects`.
- `extension/shell/background.js` -- top-level listeners (`onClicked`, `onMessage`, `onStartup`, `onInstalled`, `onAlarm`) and `startup` on worker start.
- `tests/queue.test.js`, `tests/storage.test.js`, `tests/timers.test.js`, `tests/effects.test.js`, `tests/storageWrites.test.js` -- new unit tests.
- `tests/background.test.js` -- real entry against a stubbed `chrome`; `tests/contracts.test.js` -- import/listener check loosened to the new import line.
- `test-setup/manual-test-plan.md` -- MT-1.3-01..04 (Norwegian).

**Review findings:** 31 findings (high 0, medium 4, low 14, false 12, maybe-false 1).
- **Patched:** 3 medium entries and 3 low entries.
  - Medium: `warning` refilled after session storage is emptied; the `openApp`/`focusApp` handler is now tested; MT-1.3-01 uses an `onChanged` logger to time completion.
  - Low: MT-1.3-04 now isolates the stopped worker; `onStartup`/`onInstalled` are fired in tests; the failing-queue reply is tested.
- **Deferred:** none.
- **Rejected:** the rest, each with its reason in the triage log.
  - Low, not worth the complexity: the empty reply on a queue failure (no fitting reason exists and `messages.js` is frozen for this story), duplicate startup/`checkActiveTab`, the partial-write window, the scope of the storage-write scan, a mid-session restart case (Story 1.8), and test timing.
  - False or unreachable: NaN or overflowing times, a stale heartbeat, `arm` rejecting, the sender check, and the intent-reading divergences that were deliberate design choices.

**Follow-up review recommended: true** -- 3 medium entries were patched (high 0, medium 3, low 3). Specific unverified risk: the rewritten manual cases MT-1.3-01 and MT-1.3-04 and the session-key refill in `loadState` were not re-reviewed, and the real-Chrome behaviour has not been run yet. That behaviour is alarm-driven completion with the tab closed, and completion after the worker was stopped.

**Verification:** `npm test` -- 129 pass, 0 fail (Node 26.7.0), including the dependency and contract tests. Matrix audit: every I/O matrix row is covered by a passing test (`queue`, `storage`, `timers`, `effects`, `background` tests).

**Residual risks:**
- When a queue step fails, the intent reply is `undefined`, not `{ ok: false, reason }`.
- One worker start can run `startup` twice (top level plus `onStartup`/`onInstalled`). Today that is harmless.
- Effects finish before the reply is sent. A future handler that awaits an event it enqueued itself would deadlock, so Epic 2's `checkActiveTab` must enqueue without awaiting.
- MT-1.3-01..04 must be run in Chrome by the group.
