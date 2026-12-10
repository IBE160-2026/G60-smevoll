---
title: 'Story 2.7: The reminder window after a completed session'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '7cb9a206ff4042ea521ea01d383d656ad29ae62f'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After a completed session (`phase 'choice'`) blocked sites open normally, so a session that ended unnoticed leaves Ida drifting. Also, a session that completes during a countdown just hides the warning. Story 2.7 in `.docs/planning-artifacts/epics.md` (lines 844–891; FR-11–13, NFR-1, AD-4, AD-8–10, AD-19, AD-20, UX-DR9, UX-DR14, UX-DR22) defines a calm reminder.

**Approach:** The reducer emits a `showReminder` overlay for blocked pages in `choice`, and turns the warning into the reminder in place when a session completes during a countdown. The overlay gains a `reminder` mode with «Ny økt» / «Ta pause». Byen's Choice HUD gets a note.

## Boundaries & Constraints

**Always:**
- Reminder command, built by one core helper from state: `{ type:'showReminder', gainMin: lastChoice.gainMin, buildingType, minutes, required, breakMin: settings.breakMin, lengthMin: settings.lengthMin, nextBuildingType: pick }` from `progress[activeMode]`.
  - `finishedTypes` empty → `buildingType = pick`, `minutes = progress.minutes`, `required = requiredMinutes(pick)`.
  - Not empty → `buildingType` = the last finished type, and `minutes = required = requiredMinutes(it)`.
  - `lastChoice` null → `gainMin: settings.lengthMin` (same fallback as the HUD).
- `pageShown` in `choice` (any `via`): a blocked host → `[overlay(tabId, reminder)]`, with no warning stored and no other state change except returning a new object. A non-blocked host → the same object, no effects. Idle and break stay same-object no-ops.
- Completion (`completeSession`):
  - With a warning for tab A (in-countdown tick, or a late tick with `endsAt ≤ deadline`) → effects in order: `playSound` (if due, as today), `hideAll(A)`, `overlay(A, reminder)`. No `checkActiveTab` and no `hide(A)`.
  - Without a warning → `[playSound?, hideAll(), checkActiveTab()]` as today.
  - State changes are unchanged.
- Overlay `showReminder` (texts exactly):
  - Heading «Økta er ferdig».
  - Line «<Name> fikk <gainMin> min og står på <minutes> av <required> min. Velg ny økt eller pause.», or «<Name> fikk <gainMin> min og står ferdig. Velg ny økt eller pause.» when `minutes === required`. With missing data the line is only «Velg ny økt eller pause.».
  - Note «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.».
  - Primary «Ny økt» with sub «+<lengthMin> min til <nextBuildingName>»; the sub is omitted if its data is missing.
  - Secondary «Ta pause · <breakMin> min» («Ta pause» if `breakMin` is missing).
  - Close button «Lukk». Vignette as in the other modes. No countdown, ring, Soft Coral or loss wording.
  - Focus goes to the heading. The live region says «Økta er ferdig.» on the first 250 ms tick.
  - In place over an open window (same host, scrim, dialog, live region), otherwise a fresh frame.
- Reminder mode:
  - `hide` removes it (unlike aborted).
  - A `showReminder` whose payload equals the shown one is a no-op. Any other `show*` replaces it.
  - Esc, close: remove locally, send nothing. Tab cycles «Ny økt» → «Ta pause» → close.
  - «Ny økt» sends `startSession` and «Ta pause» sends `chooseBreak`, each once while waiting. A reply other than `{ok:true}` removes the reminder if it is still the shown window, the same as 2.6's «Start ny økt».
- Overlay imports nothing; inline `'showReminder'` and `'chooseBreak'` (tests compare to `shared/messages.js`). It sends only `abortSession`, `countdownExpired`, `startSession`, `chooseBreak`.
- Byen HUD `choice`: `lead` «Blokkerte sider viser en påminnelse til du har valgt.» (rendered right under the gain note). It is absent in other phases.
- No effect handler awaits `enqueue`. Manual tests in Norwegian, `### MT-2.7-NN` (Krav / Steg / Forventet resultat).

**Never:** No change to `startSession`/`chooseBreak` effects, the shell, `shared/`, timers, manifest or storage schema (no new state fields, no `SCHEMA_VERSION` change). No corner timer (Epic 4), no Building-finished HUD state (3.3), no hardening (2.8). No hostname stored. No `.logs/` writes, no `sprint-status.yaml` change.

## I/O & Edge-Case Matrix

Choice, pick 2 (Naust, 120 min), `minutes` 110, `lastChoice {gainMin 25, finishedTypes []}`, `breakMin` 5, `lengthMin` 25.

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| reminder | `pageShown(7,'www.youtube.com',load)` | `[overlay(7,{showReminder, gainMin 25, buildingType 2, minutes 110, required 120, breakMin 5, lengthMin 25, nextBuildingType 2})]`, `warning` null | — |
| finished type | `finishedTypes [1]`, pick 2, minutes 5 | buildingType 1, minutes 60, required 60, nextBuildingType 2 | — |
| not blocked | `pageShown` wikipedia.org in choice | same object, `[]` | — |
| idle / break | blocked `pageShown` | same object, `[]` | — |
| completion in countdown | running, warning `{3, D}`, tick at E < D | choice, `[hideAll(3), overlay(3, reminder)]` (+ sound first if on) | — |
| late tick, ended first | tick past both, E ≤ D | same as above | — |
| completion, no warning | tick at E | `[hideAll(), checkActiveTab()]` | — |
| overlay same payload | identical `showReminder` twice | second is no-op (focus kept) | — |
| «Ta pause» rejected | reply `{ok:false}` | reminder removed | quiet |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js`
  - `completeSession` (l.88–116) pushes `hideAll(), checkActiveTab()`. Branch on `state.warning` before nulling it.
  - Add a `reminderCommand(state)` helper next to `abortWarned` (l.129). It uses `overlay`, `COMMANDS.showReminder` and `requiredMinutes`, which are already imported.
  - `reducePageShown` (l.284): add a `choice` branch before the running guard, using `matchingEntry`.
  - Tick step 3/4 order (l.147–175) already routes `endsAt ≤ deadline` to `completeSession`.
- `extension/shell/effects.js` -- `overlayMessage` already adds `buildingName` and `nextBuildingName` for `showReminder`. Read-only.
- `extension/shell/signals.js` -- `WATCHED_PHASES = ['running','choice']`, so `pageShown` already flows in `choice`. Read-only.
- `extension/overlay/overlay.js`
  - Reuse `mount`/`buildFrame`, `headBlock`, `closeButton`, `capitalize`, `request`, `renderSeq`, `.note`/`.actions`/`.btn*` styles and the 2.6 reply handling (factor a shared helper rather than copying).
  - `onMessage` (end of file): add `SHOW_REMINDER`. `hide` is ignored only when `mode === 'aborted'`.
  - Update the header comment.
- `extension/pages/app/hud.js` -- the `case 'choice'` model (l.164–175) gets a `lead`. `hudHtml` already renders `lead` after `gainNote`.
- Tests:
  - `tests/reduce.test.js`: change l.185 (choice no longer a no-op) and l.522 / l.636 (completion during warning now `hideAll(A)` + reminder). Add the helper, `pageShown` choice tests and the matrix rows, with fixed `now`.
  - `tests/overlay.test.js`: `load()` has configurable replies (from 2.6). Update the constants test and l.1223 "sends only".
  - `tests/hud.test.js`: update l.183/195.
  - `tests/background.test.js`: the l.194 completion test; add a wiring test where a tick completes during a warning → `tabs.sendMessage(3, showReminder with buildingName, nextBuildingName)` and no `hide` to tab 3.
- `test-setup/manual-test-plan.md`: append `## Story 2.7: Påminnelsen etter en fullført økt`. Update any 2.2–2.6 note saying the window just disappears at completion.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- reminder helper, `choice` `pageShown`, warned completion -- per Always.
- [x] `extension/overlay/overlay.js` -- reminder mode, in place, same-payload no-op, buttons/keys/hide -- per Always.
- [x] `extension/pages/app/hud.js` -- Choice note -- UX-DR9.
- [x] `tests/reduce.test.js` -- every matrix row, demo mode payload, `finishedTypes` cases, warning stays null in `choice`, serialized state holds no hostname.
- [x] `tests/overlay.test.js`:
  - texts exactly and both line variants, missing-data fallbacks (never `undefined`);
  - in place from a warning (same host, no interval, live region announces);
  - fresh show; `hide` removes; same payload no-op;
  - replaced by `showWarning`/`showAborted`;
  - Esc/close remove and send nothing; Tab cycle;
  - «Ny økt»/«Ta pause» send once, and remove on not-ok / reject / `undefined` but not a newer window;
  - no red in the reminder rules.
- [x] `tests/hud.test.js`, `tests/background.test.js` -- as in the Code Map.
- [x] `test-setup/manual-test-plan.md` -- MT-2.7-01 reminder after completion (Byen note visible), -02 «Ny økt» gives a warning with 10, -03 «Ta pause» (all tabs, page usable, Byen note gone), -04 returns after close (switch tab, route change), -05 completion during a countdown (in place, no gap, not aborted), -06 nothing in a break or idle, -07 screen reader/keyboard, -08 narrow.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a completed session in Chrome, when Ida opens a blocked site, then the reminder shows with the exact texts, and Byen shows the Choice note until she chooses.
- Given a countdown running when the session time ends, when the tick arrives, then the same window turns into «Økta er ferdig» without disappearing first, and the minutes are added.

## Implementation Notes

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| ECH-1: a tab that misses `hideAll` (bfcache, discarded) keeps a stale reminder into break/idle; «Ny økt» there starts a session | maybe-false | defer | `hideAll` messages every tab and a live page drops the reminder on `hide`. Whether a bfcache-restored or discarded tab keeps the overlay DOM is unverified; this needs a Chrome test (MT). It is the same path as the 2.3 warning and fits 2.8 hardening. |
| BH-1: «Ny økt» and «Ta pause» have separate `waiting` flags, so both can be sent | low | rejected | The reducer accepts the first command; the second is rejected in the new phase, and the reply or the following `hide` removes the reminder. A fast double click on two different buttons is unlikely, and a shared lock adds state. The spec says "each once", which holds. |
| BH-2: «Ny økt» rebuilds the warning instead of changing the reminder in place | low | rejected | Intent: Never changes `startSession` effects. Design Notes accept the brief gap. |
| BH-3: the line gives the whole session gain to the last finished building («Stabburet fikk 25 min og står ferdig» when only 10 went to it) | low | rejected | The texts and payload are frozen in Intent (Always: reminder command and line wording); the fix edits this build's spec. Worth raising with the group for a later wording change. |
| BH-4: `structuredClone` on every blocked `pageShown` in choice | low | rejected | Intent requires a new state object. The state is small and is saved on every event anyway. The fix edits the spec. |
| BH-5: the reminder keeps `role="alertdialog"`, and the heading focus plus the live text may read «Økta er ferdig» twice | low | rejected | In-place frame reuse, focus to the heading and the live announcement are all frozen in Always, the same as the accepted 2.6 aborted prompt. |
| BH-6: the background test does not check that `chooseBreak` sends `hide` to the reminder tab | low | patch | A one-line assertion; MT-2.7-03 relies on it. |
| BH-7: no test runs «Ny økt» from the reminder through to a warning | false | rejected | `startSession` from choice → `[hideAll, checkActiveTab]` is covered (tests/reduce.test.js "startSession from choice"), the recheck → `showWarning` path is covered by the 2.3 tests, and the overlay test covers `showWarning` replacing the reminder. Nothing in that chain changed. |
| BH-8: the HUD note shows even with an empty blocklist | low | rejected | The default blocklist has four entries and emptying it is rare; the fix adds a branch and a snapshot field. |
| BH-9: the abort-effects comment is detached from `abortedEffects` in tests/reduce.test.js | low | patch | A direct move. |
| BH-10: the privacy check looks for `secret` and misses a bare `youtube.com` | false | rejected | `secret` is in the test's tab URL (`YT_TAB`), and `youtube.com` is legitimately stored as a default blocklist entry (extension/core/state.js:28), so a bare-hostname regex would always fail. |
| BH-11: no test that `hideAll(exceptTabId)` skips the warned tab in the shell | false | rejected | tests/effects.test.js:141 "hideAll sends hide to every tab except exceptTabId" covers it, and the new background test asserts that no `hide` reaches tab 3. |
| BH-12: the spec and sprint-status are not in the reviewed diff | false | rejected | By design: the spec is the claims file, given only to the edge-case layer. Sprint status is workflow bookkeeping. |
| BH-13: no manual step for «Ta pause» chosen in Byen while a reminder is open in another tab | low | patch | Adds one step to MT-2.7-03. |
| VG: no verification gaps | — | — | The verification-gap layer reported none. |

## Design Notes

- In the warned-completion case, `checkActiveTab` is dropped. The warned tab is the active tab and gets the reminder directly. A recheck would send a second `showReminder` and re-focus the heading.
- The same-payload no-op compares the command fields, so route changes and rechecks on an open reminder do not rebuild it or steal focus.
- «Ny økt» from the reminder tab gives `hideAll()` then `showWarning`. The reminder is removed and a fresh warning is built (accepted brief gap; the reducer's `startSession` is unchanged).

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.7-01..08 in `test-setup/manual-test-plan.md` (run by the group in Chrome).
