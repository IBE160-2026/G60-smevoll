---
title: 'Story 2.2: Blocked sites are detected during a session'
type: 'feature'
created: '2026-12-08'
baseline_revision: '4fea4e04a0dc8b2df702f3c553136e7a9010c3a3'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      Navigation listeners filter on frameId 0, which may miss main-frame commits from the back/forward cache or prerender activation.
    evidence: |-
      Chrome webNavigation docs say prerendered and bfcache-restored main frames can report a non-zero frameId and suggest frameType === 'outermost_frame' with documentLifecycle === 'active'. The story AC prescribes frameId 0. Settle by manual test: press Back to youtube.com during a session, and open a prerendered omnibox result for a blocked site.
    location: >-
      extension/shell/signals.js (navigation)
    severity: medium (unverified)
  - summary: >-
      The overlay's double-injection guard on globalThis may survive an extension reload and make a new injection return early, so no box shows but the session still aborts.
    evidence: |-
      Whether an orphaned content script's isolated-world globals persist across an unpacked reload (same extension id) is unverified. Story 2.8 owns the chrome.runtime?.id self-removal and the double-injection rules. Settle by reloading the extension during a session and opening a blocked site.
    location: >-
      extension/overlay/overlay.js (GUARD)
    severity: medium (unverified)
---

<intent-contract>

## Intent

**Problem:** During a session nothing notices a blocklisted site: the reducer treats `pageShown`/`tabRemoved` as no-ops, `countdownExpired` is `unknownEvent`, the tick has no warning step (AD-4 step 3), no Chrome navigation listeners exist, and the `overlay`/`hide`/`hideAll`/`checkActiveTab` handlers only log. Story 2.2 in `.docs/planning-artifacts/epics.md` (lines 631–691) defines it (FR-9, FR-11 deadline abort, FR-13, FR-22, NFR-1).

**Approach:** Teach the reducer to start a warning on `pageShown`, abort on the deadline tick, accept `countdownExpired` as a tick, and clear the warning on stop/completion. Add phase-gated Chrome listeners in the shell, make the four effect handlers real, and ship a minimal `overlay/overlay.js` that shows «Økta di pågår» with the seconds left.

## Boundaries & Constraints

**Always:**
- Reducer `pageShown { tabId, hostname, via }`: stays lenient (malformed or extra fields → accepted no-op, same state object). Only when `phase === 'running'`, `warning === null`, `tabId` is a non-negative integer, `hostname` a string and `entry = matchingEntry(hostname, state.blocklist)` is non-null: set `warning = { tabId, deadline: now + 10000 }` (real ms also in demo) and emit exactly `[overlay(tabId, { type: 'showWarning', deadline, hostname: entry, gainMin: session.lengthMin, buildingType: pick, minutes: progress.minutes, required: requiredMinutes(pick) })]` (progress = `progress[activeMode]`). Every other case (idle/break/choice, warning exists for any tab, host not matched) → same state, no effects. Never `playSound` here. The blocklist is read from the state at each `pageShown`.
- `tabRemoved` stays an accepted no-op in this story (leaving is Story 2.5).
- Tick step 3 (between "last seen" and completion): if `phase === 'running'`, `warning !== null`, `now >= warning.deadline` and `session.endsAt > warning.deadline` → abort: `phase = 'idle'`, `session = null`, `warning = null`; `progress`, `lastChoice`, `streakDates`, `pickLocked` untouched; effects push `hideAll(A)` then `hide(A)`; no `playSound`. When `session.endsAt <= deadline`, step 4 completes as before.
- `completeSession` and `stopSession` set `warning = null`; stop and completion keep emitting plain `hideAll()` (no `exceptTabId`, no `showAborted`).
- `countdownExpired`: removed from `NOT_BUILT`; accepted only in `running` (else `wrongPhase`), payload exactly `{ type }` (else `invalidPayload`), reduced by running the same tick steps on a clone and returning their effects. `abortSession` stays in `NOT_BUILT`.
- `core/blocklist.js` gains `matchingEntry(hostname, blocklist) → entry | null` (first list entry that matches); `matches` is defined through it, behaviour unchanged.
- Command type strings in core: add a `COMMANDS` copy to `core/effects.js` (core may not import shared/); `tests/contracts.test.js` checks it equals `shared/messages.js` `COMMANDS`.
- Shell listeners, registered synchronously at top level of `shell/background.js` (handlers built in a new `shell/signals.js`, testable with an injected `chrome`): `webNavigation.onCommitted` and `onHistoryStateUpdated` (ignore `frameId !== 0`; via `load`/`history`), `tabs.onActivated` (via `activate`), `windows.onFocusChanged` (ignore `chrome.windows.WINDOW_ID_NONE` before anything else; ignore windows whose `type !== 'normal'`; via `activate` for that window's active tab), `tabs.onRemoved` (→ `tabRemoved(tabId)`). Each first reads `phase` with `chrome.storage.local.get('phase')`; unless `running` or `choice` it returns without calling `chrome.tabs`, `chrome.windows`, `chrome.scripting` or enqueueing anything. For load/history/activate, `pageShown` is enqueued only if the event's tab is the active tab of the last-focused normal window (`chrome.windows.getLastFocused({ windowTypes: ['normal'] })` + `chrome.tabs.query({ active: true, windowId })`).
- Hostname = `new URL(url).hostname` (`details.url` for navigation, `tab.url || tab.pendingUrl` for tabs); unparsable/missing → `''`. URLs and hostnames are never stored, logged or put in error messages; shell logs use fixed text plus `tabId` only, never the error object for tab/scripting failures.
- Signals are enqueued fire-and-forget (`enqueue(event).catch(() => {})`), never awaited inside an effect: `checkActiveTab` finds the active tab of the last-focused normal window and enqueues `pageShown(tab.id, host, 'recheck')` without awaiting (Story 1.3 deadlock note).
- Effect handlers in `shell/effects.js`: built by `createHandlers({ enqueueSignal })` (frozen, one per `EFFECTS` key); `background.js` passes its handlers to `runEffects`. `overlay`: copy the command, add `buildingName` = `buildingName(buildingType, 'definite')` and `nextBuildingName` for `nextBuildingType` on `showWarning`/`showAborted`/`showReminder` (numbers kept), then `await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true })`, then `await chrome.tabs.sendMessage(tabId, command)`; any failure caught and logged (no send after a failed injection). `hide`: `chrome.tabs.sendMessage(tabId, { type: 'hide' })`, errors caught (quiet). `hideAll`: `chrome.tabs.query({})`, send `{ type: 'hide' }` to every tab id except `exceptTabId` in parallel, errors ignored; never injects.
- `overlay/overlay.js` (minimal): imports nothing, inlines its message type strings; guard flag on `globalThis` so a second injection returns at once (one `onMessage` listener). On `showWarning`: show a plain fixed box in a closed shadow root with heading text «Økta di pågår» and the seconds left `ceil((deadline − Date.now())/1000)` clamped 0–10, updated at least every 250 ms; a `showWarning` with the deadline already shown is a no-op; at 0 it sends `{ type: 'countdownExpired' }` once per deadline (only while `chrome.runtime?.id` is set, errors swallowed). On `hide`: remove the box and its timer. Other types ignored. No other visible text.
- Manual tests in Norwegian, existing `### MT-2.2-NN` format, using sites from `test-setup/test-blocklist.md`.

**Never:** No leave/resend rules (`tabRemoved`, non-blocked host on the warned tab, `activate` elsewhere — Story 2.5), no `showAborted`/`abortSession` (2.6), no `showReminder`/choice handling (2.7), no real warning window styling (2.3/2.4), no warning sound (4.2), no corner timer. No new state fields, no `SCHEMA_VERSION` change, no manifest `content_scripts`. No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| blocked | running, no warning, demo or real; `pageShown {tabId:3, hostname:'www.youtube.com', via:'load'}` at `now` | `warning {tabId:3, deadline: now+10000}`; one `overlay` effect with `showWarning`, `hostname:'youtube.com'`, `gainMin:25`, `buildingType:1`, `minutes`, `required:60` | — |
| not blocked | running, `hostname:'wikipedia.org'` | same state object, `[]` | — |
| idle/break/choice | blocked host | same state object, `[]` | — |
| second tab | warning for tab 3; `pageShown` tab 4 blocked via load/history/recheck | same state object, `[]` | — |
| list read live | `addBlocked 'example.com'` then `pageShown 'example.com'` while running | warning set | — |
| start | `startSession` | effects end with `checkActiveTab` | — |
| stop warned | running + warning, `stopSession` | idle, `warning: null`, `[hideAll]` | — |
| deadline abort | warning `{3, D}`, `endsAt > D`, tick at `D` | idle, session/warning null, progress/lastChoice/streak unchanged, `[hideAll{exceptTabId:3}, hide{3}]` | — |
| before deadline | tick at `D-1` | warning unchanged | — |
| completion wins | `endsAt <= D`, tick at `≥ D` and `≥ endsAt` | `choice`, minutes added, `warning:null`, plain `hideAll` + `checkActiveTab` | — |
| countdownExpired | running, `now ≥ D` / `now < D` / after abort (idle) / extra field | aborts / no change ok / `wrongPhase` / `invalidPayload` | — |
| first tick wins | abort, then tick and `countdownExpired` | tick no-op; `countdownExpired` `wrongPhase` | — |
| timers after abort | aborted state | no `warning` alarm, `setTimeout` cleared | — |
| listener gated | phase idle/break, any signal | no `chrome.tabs`/`windows`/`scripting` call, nothing enqueued | — |
| focus other program | `onFocusChanged(WINDOW_ID_NONE)` or popup window | nothing enqueued | — |
| background tab load | `onCommitted` for a non-active tab or `frameId:1` | nothing enqueued | — |
| inject fails | `executeScript` rejects | logged (no URL), no send, later effects run | caught |

</intent-contract>

## Code Map

- `extension/core/reduce.js:23-30` `NOT_BUILT` (drop `countdownExpired`); `:40-59` `ACCEPTED_IN`/`PAYLOAD_FIELDS` (add `countdownExpired: ['running']`/`[]`); `:83-110` `completeSession` (clear warning); `:121-139` `runTickSteps` (add step 3 between step 2 and step 4; gap step already clears warnings); `:183-195` start/stop; `:211` replace the `pageShown`/`tabRemoved` no-op. `reduceIntent` clones with `structuredClone` before mutating; rejected/no-op paths return the input object.
- `extension/core/effects.js` -- `overlay`, `hide`, `hideAll(exceptTabId)` builders already exist; add `COMMANDS` copy.
- `extension/core/blocklist.js:43-51` -- `matches`; add `matchingEntry`.
- `extension/core/events.js` -- `pageShown(tabId, hostname, via)`, `tabRemoved`, `PAGE_SHOWN_VIA` builders for the shell.
- `extension/core/buildings.js` -- `requiredMinutes`.
- `extension/shared/text.js` -- `buildingName(type, 'definite')`.
- `extension/shared/messages.js:23-29` -- `COMMANDS` (source of truth for overlay strings).
- `extension/shell/effects.js:44-56` -- `notBuilt` stubs and frozen `HANDLERS`; `runEffects(effects, handlers = HANDLERS)`. Replace with `createHandlers`; keep a default export path so `runEffects` still works for tests.
- `extension/shell/background.js` -- `createQueue({ load, save, arm, runEffects })`, `enqueueSignal`; register new listeners at top level here.
- `extension/shell/queue.js` -- effects run before the reply; an effect awaiting `enqueue` deadlocks. Read-only.
- `extension/shell/timers.js:17-62` -- already arms/clears the `warning` alarm and `setTimeout` from `state.warning`; no change expected (test it).
- `extension/manifest.json` -- already has `tabs`, `scripting`, `webNavigation`, `<all_urls>`. Read-only.
- `extension/overlay/.gitkeep` -- replace with `overlay.js`.
- `tests/reduce.test.js:112-171` -- lenient-payload test (keep passing), `NOT_BUILT` list test, `pageShown` no-op test (rewrite for running); helpers `run`, `assertRejected`, `stateIn(phase)`, `T0`, `MIN`; `:644-672` gap-with-warning tests.
- `tests/effects.test.js:24-35` -- asserts `HANDLERS` keys and "log-only handlers" (rewrite for real handlers with a stubbed `chrome`).
- `tests/background.test.js:1-60` -- stubbed `chrome` for importing `background.js`; must gain `webNavigation`, `tabs.onActivated/onRemoved`, `windows.onFocusChanged`, `WINDOW_ID_NONE`, `getLastFocused`, `scripting`, `tabs.sendMessage` stubs.
- `tests/timers.test.js` -- `alarmPlan`, `armTimers` stub pattern.
- `tests/contracts.test.js`, `tests/dependencies.test.js` -- contract copies; `overlay/` may import nothing.
- `test-setup/manual-test-plan.md` (last section Story 2.1), `test-setup/test-blocklist.md` (sites).

## Tasks & Acceptance

**Execution:**
- `extension/core/blocklist.js` -- add `matchingEntry`; `matches` via it.
- `extension/core/effects.js` -- add `COMMANDS` copy.
- `extension/core/reduce.js` -- `pageShown` warning start, tick step 3 abort, `countdownExpired`, warning cleared on stop/completion, per Always.
- `extension/shell/signals.js` (new) -- listener handlers, phase gate, active-tab resolution, hostname reduction.
- `extension/shell/effects.js` -- `createHandlers({ enqueueSignal })` with real `overlay`, `hide`, `hideAll`, `checkActiveTab` (shared active-tab helper from `signals.js` or a small `shell/tabs.js`).
- `extension/shell/background.js` -- register the five listeners at top level; pass handlers to `runEffects`.
- `extension/overlay/overlay.js` (new; delete `.gitkeep`) -- minimal overlay per Always.
- `tests/reduce.test.js`, `tests/blocklist.test.js`, `tests/contracts.test.js`, `tests/timers.test.js` -- every matrix row for the reducer, `matchingEntry`, `COMMANDS` copy, no warning alarm/timeout after an abort.
- `tests/signals.test.js` (new), `tests/effects.test.js`, `tests/background.test.js`, `tests/overlay.test.js` (new) -- gating (no chrome.tabs/windows/scripting call in idle/break), frameId, WINDOW_ID_NONE, non-normal window, inactive tab, hostname-only payload; overlay inject-then-send order, name resolution, failure logged without URL, hideAll except, checkActiveTab enqueues `recheck` and returns without awaiting the enqueue; listeners registered at import; overlay: no imports, guard, «Økta di pågår», countdownExpired sent once, hide removes.
- `test-setup/manual-test-plan.md` -- `## Story 2.2: Blokkerte sider oppdages under en økt`: MT-2.2-01 blocked site during a session shows the warning, -02 a blocked tab opened before the session triggers only when switched to, -03 switching to another program shows nothing, -04 nothing in idle or during a break, -05 staying 10 seconds ends the session and the warning disappears.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a running session in Chrome, when Ida opens `youtube.com` in the active tab, then within one second a box with «Økta di pågår» counts down from 10, and staying ends the session (Byen shows Idle) and the box disappears.
- Given `phase` idle or break, when Ida browses blocklisted sites, then no overlay appears and nothing is enqueued.

## Spec Change Log

## Review Triage Log

### 2026-12-09 — Review pass
- verdicts: 26 findings — high 0, medium 1, low 18, false 3, maybe-false 4
- findings:
  - `[medium]` `[patch]` (verification-gap) no test drives the registered tab listeners in background.js to a warning; mis-wiring would pass — added a background test that fires committed, activated and focus listeners from a no-warning running state and asserts warning on tab 3 plus a showWarning send.
  - `[maybe-false]` `[defer]` (blind) frameId 0 filter may miss bfcache/prerender main-frame commits — story AC prescribes frameId 0; settle by manual Back/prerender test; deferred (medium, unverified).
  - `[low]` `[reject]` (blind) a failed injection still aborts with no box — documented known limitation (AD-9, epic context; Story 2.8 records it in the manual plan).
  - `[low]` `[reject]` (blind) race: tab may navigate before the overlay effect runs — leave/resend rules belong to Story 2.5; sub-second window.
  - `[maybe-false]` `[defer]` (blind) globalThis guard may block re-injection after an extension reload — unverified isolated-world persistence; Story 2.8 owns it; deferred (medium, unverified).
  - `[low]` `[reject]` (blind) page CSS could hide the shadow host — rare site rules; the real window comes in Story 2.3/2.4.
  - `[low]` `[reject]` (blind) placeholder box lacks accessible name, focus and live region — story allows a minimal box; Story 2.3 builds the accessible dialog.
  - `[false]` `[reject]` (blind) countdownExpired abort branch never runs through the queue — the AC requires it reduced as a tick with first-wins and late wrongPhase; behaviour matches the AC.
  - `[low]` `[patch]` (blind) timers abort test uses a 30 ms real timeout and can flake — deadline moved to now + 5000.
  - `[low]` `[reject]` (blind) background tests depend on order and fixed settle loops — existing file style; the new wiring test sets up its own state.
  - `[low]` `[patch]` (blind) openFullscreen test claims to check logging but cannot — test now captures console.log and asserts one line.
  - `[low]` `[patch]` (blind) manual plan does not say what 2.2 knowingly leaves to 2.5/2.3 — Norwegian known-limitations note added at the top of the Story 2.2 section.
  - `[low]` `[reject]` (blind) missing tests for small branches (non-finite deadline, focus window with no tab, url vs pendingUrl, unknown building type) — trivial guard branches; low value.
  - `[low]` `[reject]` (edge) failed injection aborts without a box — same as the blind row; documented limitation.
  - `[low]` `[reject]` (edge) recheck/activate on a loading tab can inject into the outgoing document — rare timing; Story 2.5's resend on the same tab restores the box.
  - `[low]` `[reject]` (edge) reload/navigation of the warned tab loses the box yet aborts — resend on the warned tab is Story 2.5 (noted in the manual plan).
  - `[low]` `[reject]` (edge) leaving the blocked tab still aborts — leave rules are Story 2.5 (noted in the manual plan).
  - `[maybe-false]` `[defer]` (edge) guard persists after extension reload — same root cause as the blind guard row; deferred together.
  - `[low]` `[reject]` (edge) element-fullscreen video covers the box — needs fullscreen within 10 s; top-layer handling belongs to the real window (Stories 2.3/2.4).
  - `[low]` `[reject]` (edge) interval keeps running at 0 if hide never arrives — only when the hide send fails; Story 2.8 hardens overlay cleanup.
  - `[low]` `[patch]` (edge) windows.get rejection (e.g. DevTools window) logs an error on every focus — onFocusChanged now returns quietly; test added.
  - `[low]` `[reject]` (edge) tabHostname prefers url over pendingUrl during navigation — onCommitted carries the committed URL; rare mismatch.
  - `[low]` `[patch]` (edge) timers test flake — same fix as the blind row.
  - `[maybe-false]` `[reject]` (intent) browser-level outcomes are only covered by manual cases — the story assigns browser behaviour to the manual plan (MT-2.2-01..05); not run here.
  - `[false]` `[reject]` (intent) countdownExpired always gets wrongPhase through the queue — the end state matches the AC's first-wins/late-wrongPhase rule.
  - `[false]` `[reject]` (intent) listeners also pass in choice — the AC and AD-8 gate only idle/break; choice is a watched phase (reminder in Story 2.7).

## Design Notes

- Listener gating reads `phase` from `storage.local` (not tabs), so the privacy rule holds even right after a worker restart; the reducer still makes every decision.
- `countdownExpired` usually arrives after the queue's own pre-tick already aborted, so its reply is `wrongPhase`; this is the AC's "late" case and harmless (the overlay ignores the reply).
- While a warning exists, every `pageShown` is a no-op in this story; Story 2.5 adds resend on the same tab and the leave rules.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.2-01..05 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** During a running session a blocklisted host in the active tab of the last-focused normal window now starts a 10 s warning (`warning = { tabId, deadline }` in `storage.session`) and injects a minimal overlay showing «Økta di pågår» and the seconds left. Staying past the deadline aborts the session (tick step 3: idle, no minutes, no streak date, `pickLocked` kept, no sound; effects `hideAll{exceptTabId}` + `hide`), unless the session ended first, in which case it completes. `countdownExpired` is accepted in `running` as a tick. Stop and completion clear the warning. Shell listeners are phase-gated (nothing touched in idle/break), reduce URLs to hostnames in memory and never log them. `overlay`, `hide`, `hideAll` and `checkActiveTab` do real work; `checkActiveTab` enqueues `pageShown` via `recheck` without awaiting the queue.

**Files changed:**
- `extension/core/blocklist.js` -- `matchingEntry`; `matches` via it.
- `extension/core/effects.js` -- `COMMANDS` copy.
- `extension/core/reduce.js` -- `pageShown` warning, tick step 3 abort, `countdownExpired`, warning cleared on stop/completion.
- `extension/shell/signals.js` -- new: phase-gated tab/window listeners, active-tab lookup, hostname reduction.
- `extension/shell/effects.js` -- `createHandlers` with real overlay/hide/hideAll/checkActiveTab, building names.
- `extension/shell/background.js` -- five listeners registered at top level; handlers wired into the queue.
- `extension/overlay/overlay.js` -- new minimal overlay (replaces `.gitkeep`).
- `tests/reduce.test.js`, `tests/blocklist.test.js`, `tests/contracts.test.js`, `tests/timers.test.js`, `tests/effects.test.js`, `tests/background.test.js`, new `tests/signals.test.js`, `tests/overlay.test.js` -- unit and wiring tests.
- `test-setup/manual-test-plan.md` -- MT-2.2-01..05 and a known-limitations note.

**Review findings:** 26 (high 0, medium 1, low 18, false 3, maybe-false 4) from four layers.
- **Patched (5 entries; medium 1, low 4):** background test driving the real listeners to a warning; timers test made non-flaky; openFullscreen test now checks its log; `onFocusChanged` quiet on `windows.get` rejection; manual-plan note on 2.3/2.5 limitations.
- **Deferred (2):** frameId-0 filter vs bfcache/prerender (medium, unverified); overlay guard after extension reload (medium, unverified, Story 2.8).
- **Rejected:** failed-injection abort (documented AD-9 limitation); navigation race, reload/leave behaviour (Story 2.5); CSS hiding, accessibility, fullscreen top layer (real window in 2.3/2.4); interval at 0 without hide (2.8); test-order style; small missing branch tests; url vs pendingUrl; manual-only browser coverage (story assigns it to the manual plan). False: countdownExpired via queue gets wrongPhase (matches AC); choice gating (allowed by AC/AD-8).

**Follow-up review recommended: false** -- patched entries: high 0, medium 1, low 4; only one medium patch, and it is a test addition.

**Verification:** `npm test` -- 388 pass, 0 fail (332 before this story). Matrix audit: every I/O row is covered by passing tests in `tests/reduce.test.js`, `tests/signals.test.js`, `tests/effects.test.js`, `tests/timers.test.js` and `tests/background.test.js`.

**Residual risks:**
- MT-2.2-01..05 have not been run in Chrome (real listener ordering, `windows.getLastFocused({ windowTypes })`, the 1 s appearance).
- Until Story 2.5, closing/reloading/leaving the warned tab does not clear the warning; until 2.3 the box is a placeholder.
- The two deferred items above.
