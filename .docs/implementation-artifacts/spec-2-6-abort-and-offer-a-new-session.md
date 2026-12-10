---
title: 'Story 2.6: Abort and offer a new session'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_revision: 'e36837f6f2a8f2ab1cdb58663ffcba2b8928fc6a'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** A deadline abort only hides the warning window, and «Avbryt økt» / the close button send `abortSession`, which the reducer rejects with `unknownEvent`, so staying or aborting gives no neutral follow-up and the buttons do nothing. Story 2.6 in `.docs/planning-artifacts/epics.md` (lines 799–842; FR-11, FR-13, AD-4, AD-10, AD-11, AD-13, AD-19, AD-20, UX-DR13, UX-DR22) defines the abort and the aborted prompt.

**Approach:** In `extension/core/reduce.js`, one shared warned-abort helper replaces 2.2's `hide(A)` with `showAborted` and is used by both tick step 3 and a newly built `abortSession` intent. The overlay gains an `aborted` mode that changes the open window in place and handles «Start ny økt» / «Nei takk» / close / Esc. Add tests and manual cases.

## Boundaries & Constraints

**Always:**
- Warned abort (tick step 3 when `now ≥ deadline` and `endsAt > deadline`, `countdownExpired` the same, and `abortSession` with a warning in `running`): state change identical to Story 2.2 (`phase 'idle'`, `session null`, `warning null`; progress incl. `minutes`, `pickLocked`, `streakDates`, `lastChoice` untouched; no `playSound`). Effects exactly, in order: `hideAll(A)` (i.e. `{ type:'hideAll', exceptTabId: A }`), then `overlay(A, { type:'showAborted', buildingType: pick, minutes, required: requiredMinutes(pick), lengthMin: settings.lengthMin })` from `state.progress[state.activeMode]`.
- `endsAt ≤ deadline` with a late tick past both: completion via step 4 as today (`choice`, `+lengthMin`, no `showAborted`). Unchanged code; test only.
- `abortSession` without a warning in `running`: `idle`, `session null`, effects exactly `[hideAll()]` (no `exceptTabId`). In `idle`/`choice`/`break`: `wrongPhase`, same object. Extra payload fields: `invalidPayload`. Remove `abortSession` from `NOT_BUILT`; add to `ACCEPTED_IN` (`['running']`) and `PAYLOAD_FIELDS` (`[]`).
- Overlay `showAborted` (UI texts exactly): heading «Økta ble avbrutt», line «Vil du starte en ny?», note «<BuildingName capitalized> står som før, med <minutes> av <required> min.» (e.g. «Naustet står som før, med 85 av 120 min.»), primary button «Start ny økt» with second line «+<lengthMin> min til <buildingName>» (e.g. «+25 min til naustet»), secondary «Nei takk»; close button `aria-label`/`title` «Lukk». Vignette as in warning mode when data is valid. Missing data omits the note / second line, never shows `undefined`. No countdown, no ring, no Soft Coral, no loss wording. Focus to heading; live region announces «Økta ble avbrutt.» (filled on the first 250 ms interval tick, like the warning's announcements).
- In place: if a window is open (warning or aborted), keep host, scrim, dialog and live region, replace the dialog contents; the countdown interval stops. No window open → build a fresh one. Same scrim, panel, close position and rise as warning.
- Aborted mode: `hide` is ignored; any new `showWarning`/`showAborted` replaces it (`showWarning` same-deadline no-op applies only while in warning mode). «Nei takk», close button and Esc remove the window locally (host, interval, key listener) and send nothing. Tab/Shift+Tab cycle «Start ny økt» → «Nei takk» → close; Enter/Space only act on a focused button.
- «Start ny økt»: sends `startSession` once (further clicks ignored while waiting). If the reply is not `{ ok: true }` (rejected, `undefined`, send throws/rejects, or no `chrome.runtime.id`), remove the prompt locally — but only if that same prompt is still shown. On `{ ok: true }` keep the prompt; the reducer's `checkActiveTab` → `pageShown recheck` → `showWarning` replaces it.
- Overlay still imports nothing; inline `'startSession'` and `'showAborted'` constants (tests compare to `shared/messages.js`). Overlay sends only `abortSession`, `countdownExpired`, `startSession`.
- Deadlock rule (Story 1.3): no effect handler awaits `enqueue`; this story adds no enqueuing effect (`checkActiveTab` already fire-and-forgets).
- Manual tests in Norwegian, `### MT-2.6-NN` format (Krav / Steg / Forventet resultat).

**Never:** No reminder / `showReminder` / choice-phase handling (2.7), no `hideAll { exceptTabId }` on completion (2.7), no corner timer, no hardening (2.8). No changes to shell, timers, manifest, Byen pages or `shared/` unless a test proves a bug. No new state fields, no `SCHEMA_VERSION` change. No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

Running, pick 1 (Stabbur), `minutes` 15, `settings.lengthMin` 25, warning `{ tabId: 3, deadline: D }`, `endsAt` E.

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| deadline abort | tick or `countdownExpired` at D, E > D | idle; `[hideAll(3), overlay(3,{showAborted, buildingType 1, minutes 15, required 60, lengthMin 25})]` | — |
| late tick, session ended first | tick at max(D,E)+1, E ≤ D | choice, minutes +25, no showAborted | — |
| late tick, deadline first | tick at E+1, D < E | idle abort with showAborted, no minutes | — |
| abortSession warned | `abortSession` at now < D | same as deadline abort | — |
| abortSession no warning | running, warning null | idle, `[hideAll()]` | — |
| abortSession other phase | idle / choice / break | same object, no effects | `wrongPhase` |
| abortSession extra field | `{type,x:1}` in running | same object | `invalidPayload` |
| overlay hide while aborted | `hide` | window stays | — |
| «Start ny økt» rejected | reply `{ok:false,reason:'wrongPhase'}` | prompt removed | quiet |
| «Start ny økt» ok | reply `{ok:true}`, later `showWarning` | prompt stays, then warning replaces | — |

</intent-contract>

## Code Map

- `extension/core/reduce.js` -- `NOT_BUILT` (l.23), `ACCEPTED_IN` (l.42), `PAYLOAD_FIELDS` (l.54); `runTickSteps` step 3 (l.137–152) currently pushes `hideAll(tabId), hide(tabId)` — move into a helper `abortWarned(state, effects)`; `reduceIntent` (l.161–230) add `abortSession` branch next to `stopSession`. Imports `overlay`, `COMMANDS`, `requiredMinutes` already present; `hide` stays used by `reducePageShown`.
- `extension/core/effects.js` -- `hideAll(exceptTabId)`, `overlay(tabId, command)`, `COMMANDS.showAborted`. Read-only.
- `extension/shell/effects.js` -- `overlayMessage` already adds `buildingName` (definite) for `showAborted`; `hideAllTabs` honours `exceptTabId`; `showOverlay` re-injects (guarded) then sends. Read-only.
- `extension/shell/background.js` -- `runtime.onMessage` replies with the reducer result (`{ok}` / `{ok:false,reason}`; `undefined` on queue failure). Read-only.
- `extension/overlay/overlay.js` -- `showWarning` (l.480–557) builds host/shadow/scrim/dialog; `remove()` (l.443); `onKey` (l.424) hard-codes the abort/close pair; `send` (l.390) fire-and-forget; `onMessage` (l.559). Refactor into a shared frame builder + per-mode body; add `showAborted`, mode-aware `onKey` and `hide`, `.note`/`.actions`/`.btn-primary`(gold `#e3b04b`, ink `#16324a`, hover `#ecc068`, `.sub` 13px/500)/`.btn-secondary` (transparent, text `#eef3f6`, border `#2c5470`, hover border `#b4c8d6` bg `#183650`) styles per mock `ux-designs/ux-FocusApp-2026-11-16/mockups/varselvindu.html` l.75–85, gold focus ring.
- `tests/reduce.test.js` -- helpers `run`, `assertRejected`, `stateIn`, `warned(tabId, deadline)`, `T0`, `MIN`, `PHASES`. Update `NOT_BUILT` list test (~l.142), `unknownEvent beats…` (~l.153, use another not-built intent), deadline-abort tests (~l.474–540) to the new effects.
- `tests/overlay.test.js` -- fake page `load()` (sendMessage currently always rejects: make the reply configurable), helpers `showFull`, `key`, `buttons`, `live`, `run250`; test `hide removes the window; other types are ignored…` (~l.511) sends a bare `showAborted` and expects nothing — rewrite; constant test (~l.160).
- `tests/background.test.js` -- `countdownExpired … wrongPhase` (~l.303) expects only `hide` to tab 3; becomes inject + `showAborted` to tab 3. Add a wiring test: `abortSession` message with a warning → reply `{ok:true}`, idle, `tabs.sendMessage(3, showAborted with buildingName)`.
- `tests/timers.test.js` -- existing "after a deadline abort" test (~l.127) stays valid.
- `test-setup/manual-test-plan.md` -- notes in Story 2.3 intro (l.484) and MT-2.3-05 (l.533) say «Fram til Story 2.6 …»; MT-2.2-05 expects the box to disappear. Update; append `## Story 2.6: Avbryt og tilby en ny økt`.

## Tasks & Acceptance

**Execution:**
- `extension/core/reduce.js` -- shared warned-abort helper, `abortSession` intent per Always.
- `extension/overlay/overlay.js` -- aborted mode, in-place change, mode-aware keys/hide, «Start ny økt» reply handling.
- `tests/reduce.test.js` -- every reducer matrix row with fixed `now` (also demo mode for deadline abort; serialized state holds no hostname); progress deep-equal before/after abort.
- `tests/overlay.test.js` -- texts exactly; close named «Lukk»; in place from a warning (same host, no interval left, live region reused, announces «Økta ble avbrutt.»); fresh show; no `.figure`/`.drain`; ignores `hide`; replaced by `showWarning` and by a new `showAborted`; «Nei takk»/close/Esc remove and send nothing, page keys free again; Tab cycle; «Start ny økt» sends `startSession` once, removes on `{ok:false}`/reject/`undefined`, stays on `{ok:true}`, does not remove a newer window; missing data omits lines; inlined constants match `shared/messages.js`; stylesheet has no red in aborted rules.
- `tests/background.test.js` -- update the countdownExpired test; add the abortSession wiring test.
- `test-setup/manual-test-plan.md` -- update the 2.2/2.3 notes; add MT-2.6-01 stay 10 s (window changes in place to the prompt; Byen Idle with unchanged minutes, nothing marking the abort), -02 «Avbryt økt», -03 close button, -04 «Nei takk» (page usable), -05 Esc, -06 «Start ny økt» on a blocked page (new window with 10 within 1 s), -07 «Start ny økt» after starting a session from Byen first (prompt closes), -08 screen reader / keyboard (focus on heading, «Økta ble avbrutt.» announced, Tab cycle).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a warning on a blocked page in Chrome, when Ida stays 10 s, clicks «Avbryt økt» or the close button, then the same window changes in place to «Økta ble avbrutt» with the texts above, and Byen shows Idle with the building's minutes unchanged.
- Given the aborted prompt on a blocked page, when Ida clicks «Start ny økt», then a session starts and a new warning with 10 replaces the prompt within 1 second; when the start is rejected, the prompt closes.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| BH-1 / ECH-2: on `{ok:true}` the prompt stays if no `showWarning` follows | low | rejected | The click puts the tab active in the last-focused window, so the `checkActiveTab` recheck finds this blocked tab and sends `showWarning`. A miss needs the tab to change within milliseconds. Design Notes accept this; the fix would change the agreed in-place flow. |
| BH-2 / ECH-3: `hide` is ignored, so stale aborted prompts can stay in other tabs | low | rejected | The prompt only lives on a blocked page that is still shown. In a running session `pageShown` on that tab sends `showWarning`, which replaces it. In idle the offer is intended. The only harm is a stale minutes note if a whole session passes without visiting the tab: unlikely, and the fix contradicts the Always rule. |
| ECH-1: `abortSession` from a stale overlay in another tab aborts the current warning | low | rejected | This needs a warning window that survived a missed `hide`, which no shown path produces. The fix adds a sender-tab payload and a guard. |
| ECH-4: deadline abort while tab A navigates away puts the prompt on the new page | low | rejected | This is a race of milliseconds between navigation and a tick. The prompt's statement is still true (the session was aborted). The fix adds a URL re-check in the shell. |
| ECH-5: removed `hide(A)`, so a failed injection leaves a frozen warning | low | rejected | `executeScript` fails only for a closed or non-scriptable tab, where no warning window can exist. A live overlay re-runs its guarded script. |
| BH-3: no pending state on «Start ny økt» while waiting | low | rejected | The reply is a local message round-trip of a few milliseconds. Adding a busy UI state is complexity the spec does not ask for. |
| BH-4: the one-shot announcement uses `setInterval` in the shared `timer` slot | low | rejected | `update()` returns early outside warning mode, and `stopTimer` clears the slot on every render and removal. No caller diverges, so there is no named harm. |
| BH-5: the reduced-motion `.btn { transition: none; }` is untested | low | patch | The stylesheet test only covered the base rules; an assertion on the reduced-motion media block was added. MT-2.4-05 expected result now mentions the prompt. |
| BH-6: no shell test for `abortSession` without a warning | low | rejected | The reducer pins `[hideAll()]` exactly, and the shell's `hideAll` handler is already covered. The missing test is only a duplicate. |
| BH-7: `abortWarned` does not guard a missing `pick` | false | rejected | `pick` defaults to 1 in `core/state.js` and is never null while running. |
| BH-8: MT-2.3-06 expected result lacks the new announcement and focus | low | patch | Expected result now states the prompt, focus on its heading and «Økta ble avbrutt.». |
| BH-9: MT-2.3-04 / Story 2.4 tests still read as if the window disappears | false | rejected | They refer to MT-2.2-05, which now describes the aborted prompt. MT-2.4-05's «som vanlig» line was clarified under BH-5. |
| BH-10: no manual screen-reader check of the in-place swap via «Avbryt økt» | low | patch | Step 5 has been added to MT-2.6-08. |
| BH-11: the review diff omits the spec | false | rejected | This is by design: only the edge-case layer reads the spec. |
| BH-12: the no-red check misses shared rules | false | rejected | Coral `#f0a090` appears only in `.drain` and `.figure`, which aborted mode never renders (asserted). The shared `.close`, `.heading`, `.scrim` and `.dialog` rules use no red. |
| Pre-review: `tests/overlay.test.js` failed to parse (literal backspace for `\b`, raw newline in a string) | high | patch | Found before review when `npm test` failed. Both escapes were repaired, and the CRLF-safe body delimiter uses `/\r?\n  \}\r?\n/`. |

## Design Notes

- The live region is filled on the first interval tick (not synchronously) so a freshly mounted region has been seen by the screen reader first; in place it is the same element.
- On `{ ok: true }` the prompt stays until `showWarning` arrives. If the recheck finds no blocked page (rare: tab changed meanwhile), the prompt stays until dismissed — accepted.
- Guard for late replies: each render bumps a counter; the reply handler removes only if the counter still matches the prompt that sent.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.6-01..08 in `test-setup/manual-test-plan.md` (run by the group in Chrome).
