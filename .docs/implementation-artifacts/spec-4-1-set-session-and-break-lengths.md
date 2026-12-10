---
title: 'Story 4.1: Set session and break lengths'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: '41b66fbc2520320ed7a4b2718cdec7c277fc4756'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Session and break lengths are fixed at 25/5: the reducer rejects `updateSettings` as not built, and there is no Innstillinger view to change them (FR-2).

**Approach:** Build `updateSettings` in the pure reducer with all-or-nothing validation of all five settings fields, and add a third top-bar tab «Innstillinger» whose view has two whole-minute fields («Øktlengde», «Pauselengde») that send `updateSettings` on `change`, show «Lagret» on success and an inline message on rejection. Byen already reads `settings` from storage, so its button labels follow.

**Decisions (made autonomously, user unavailable):** keep the spec whole although it is above 1600 tokens (one user goal; reducer + view are coupled). Field text is parsed as `''` when empty, else `Number(text with ',' → '.')`. Type errors are checked across the whole payload before ranges, so `{ lengthMin: 5, sound: 'yes' }` is `invalidPayload`. `updateSettings` emits no effects in this story. URL hash for the view is `#innstillinger`. The top bar may wrap between 620 and 1000px if the three tabs and the streak do not fit on one 64px row (safety net, carried-over note from 3.4).

## Boundaries & Constraints

**Always:** reducer pure, never throws, rejected intent returns the same state object; reasons from `REASONS`; view never writes `chrome.storage` (AD-1); copy in bokmål, no exclamation marks; no Save button, no confirmation; boundaries 10, 240, 1, 60 accepted; 2px gold focus ring on inputs.

**Never:** no sound switches or timer-display controls in the view (4.2, 4.3); no `checkActiveTab`/`openFullscreen` effects (4.3, 4.4); no change to running `session` or `breakEndsAt`; no state-shape change (no `SCHEMA_VERSION` bump); `setDemoMode`/`resetDemo` stay `NOT_BUILT`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Accept partial | any phase, `{ lengthMin: 45 }` | only `settings.lengthMin` changes; `{ ok: true }`; no effects | N/A |
| Accept each field | `breakMin: 60`, `timerDisplay: 'hidden'`, `sound: false`, `warningSound: true`, several at once | merged | N/A |
| Out of range | `lengthMin` 5, 300, 12.5, Infinity; `breakMin` 0, 61; `timerDisplay: 'diagonal'` | rejected `outOfRange`, state unchanged | same object |
| Bad payload | `lengthMin: '45'`, `NaN`, `undefined`; `breakMin: ''`; `timerDisplay: 5`; `sound: 'yes'`; `warningSound: 1`; `{ colour: 'red' }`; `{}` | rejected `invalidPayload` | same object |
| All or nothing | `{ lengthMin: 45, breakMin: 0 }` | `outOfRange`, `lengthMin` not stored | same object |
| Running | session `lengthMin` 25, accept `lengthMin: 45` | `session` unchanged; completion adds 25; next `startSession` uses 45 | N/A |
| Break | accept `breakMin: 10` | `breakEndsAt` unchanged; next `chooseBreak` = now + 10 × unitMs | N/A |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- remove `updateSettings` from `NOT_BUILT`; add to `ACCEPTED_IN` (all phases); new `reduceSettings(input, event)` routed from `reduceIntent` before `hasExactFields` (variable payload).
- `extension/shared/messages.js` -- `INTENTS.updateSettings`, `REASONS` already exist; reuse.
- `extension/pages/app/blocklist.js` -- pattern for a view: pure `viewHtml()` + `createXView({ root, doc, send, setTimer, clearTimer, log })` returning `(snapshot) => void`.
- `extension/pages/app/nav.js` -- `viewForHash`/`navigate` know only `#blokkeringsliste`; generalise to a hash table incl. `#innstillinger`.
- `extension/pages/app/app.html`, `app.js` -- add tab link, `<main id="settings" hidden>`, register view and nav link/panel.
- `extension/pages/app/app.css` -- settings page styles reuse `.blocklist-page/.blocklist-panel/.blocklist-field` tokens; `[hidden]` rule; topbar wrap safety in the 1000px query.
- `extension/pages/app/hud.js` -- already reads `settings.lengthMin`/`breakMin` for «+L min til …» and «Ta pause · B min», and `session.lengthMin` while running; do not change, only test.
- `tests/reduce.test.js` (helpers `run`, `assertRejected`, `stateIn`), `tests/nav.test.js`, `tests/appFrame.test.js`, `tests/blocklistView.test.js` + `tests/fakeDom.js` -- extend / mirror.
- `test-setup/manual-test-plan.md` -- Norwegian MT sections per story.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- implement `updateSettings` per the matrix -- FR-2, AD-15.
- [x] `extension/pages/app/settings.js` -- new Innstillinger view: two number inputs (`min`/`max`/`step="1"`, unit «min»), filled from snapshot unless focused, `change` → `updateSettings`, «Lagret» ~2 s in a per-field `role="status"`, inline error (`aria-describedby`, `aria-invalid`) «Velg et helt tall fra 10 til 240.» / «Velg et helt tall fra 1 til 60.», restore last valid value on blur or rejection after blur, error cleared at the next accepted change.
- [x] `extension/pages/app/nav.js`, `app.html`, `app.js`, `app.css` -- third tab «Innstillinger» switching in place.
- [x] `tests/reduce.test.js`, `tests/settingsView.test.js`, `tests/nav.test.js`, `tests/appFrame.test.js`, `tests/hud.test.js` -- matrix, view behaviour, nav, frame, HUD labels follow settings.
- [x] `test-setup/manual-test-plan.md` -- MT-4.1 FR-2 cases (Lagret, out-of-range keeps value, applies from next session, survives restart, top bar fits).

**Acceptance Criteria:**
- Given Innstillinger is open, when Ida sets «Øktlengde» to 45 and leaves the field, then the view sends `updateSettings { lengthMin: 45 }` and «Lagret» shows next to it for about 2 s; the view never writes storage.
- Given she types 5, 300, 12,5 or nothing, when `change` fires, then the inline message shows, no «Lagret», storage unchanged, and on blur the last valid value returns.
- Given Byen is idle or in choice and `lengthMin`/`breakMin` change elsewhere, when `storage.onChanged` fires, then «+45 min til ‹bygget›» and «Ta pause · N min» show the new values; a running HUD is unchanged.
- Given the top bar, then «Innstillinger» is the third tab, `aria-current="page"` with gold fill when current, `#innstillinger` opens it on load.

## Implementation Notes

- Implemented directly (no implementation subagent). Reducer: `reduceSettings` in `core/reduce.js` with a `SETTINGS_RULES` table (type check across the whole payload first, then range); `updateSettings` removed from `NOT_BUILT`. No effects.
- View: new `pages/app/settings.js` (pure `viewHtml`, `parseMinutes`, `errorText`, binder `createSettingsView`). Added a short note «Endringer gjelder fra neste økt eller pause.» under a «Lengde» group heading (copy decision, from the experience rule that a changed length applies from the next session).
- Field rules: filled from the snapshot unless focused; `change` and Enter commit (deduplicated per text); on blur the stored value returns (after a rejection, a failed send, or a change from another tab while focused), except a just-accepted value whose snapshot is still on the way. A failed send (no reply, unknown reason) shows nothing and allows a retry of the same text.
- `parseMinutes` accepts only plain digits with an optional `.`/`,` decimal; anything else becomes `''` (→ `invalidPayload`).
- Nav: `nav.js` generalised to a hash table (`#blokkeringsliste`, `#innstillinger`). Top bar: in the ≤1000px query it now has `height: auto; min-height: 64px; flex-wrap: wrap`, so with three tabs and the streak the streak wraps to its own row instead of overflowing between 620 and 1000px; when everything fits it stays one 64px row. Not checked in a real browser (manual MT-4.1-05).
- Tests: `tests/reduce.test.js` (matrix), new `tests/settingsView.test.js`, `tests/nav.test.js`, `tests/appFrame.test.js`, `tests/app.test.js` (real `app.js` wiring), `tests/hud.test.js`. Manual: MT-4.1-01..05.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | app.js settings wiring (view, tab, panel) not exercised by app.test.js | medium | patch: added two app.test.js cases with a `#settings` root and `#innstillinger` tab |
| 2 | Failed send while focused: `committed` blocks retry, unsaved value stays shown on blur | medium | patch: reset `committed` on non-validation failure; blur restores the stored value |
| 3 | Snapshot skipped while focused never applied on blur (stale value) | medium | patch: blur restores unless a just-accepted value's snapshot is pending; tests added |
| 4 | Focused-failure case has no test | medium | patch: test added (same root cause as 2) |
| 5 | Inline error not announced (no live region) | medium | patch: `aria-live="polite"` on the message |
| 6 | Clear-then-set «Lagret» in one task does not re-announce | low | patch: removed the no-op clear and corrected the comment |
| 7 | `parseMinutes` accepts `1e2`, `0x1e`, `+45` | low | patch: plain-number regex, else `''` |
| 8 | restore before first snapshot blanks the field | low | patch: guard `latest === null` (one line) |
| 9 | appFrame later-story guard weakened (`/Demomodus/` redundant with `/demo/i`) | low | patch: guard now checks `Tidtaker`, `Lyd når` |
| 10 | MT-4.1-03 expected «Ta pause · 10 min» under the wrong step | low | patch: moved to step 5 |
| 11 | Wrap test picks `topbars[1]` by order | low | rejected: same pattern as the existing `.streak` test; fix adds helper complexity |
| 12 | `reduceSettings` throws if `settings` missing | false | stored state is always `initialState()` shape (AD-17 reset on version mismatch); `startSession` already reads `settings` the same way |
| 13 | `timerDisplay`/sound accepted without effects | false | by design: Story 4.1 validates all five fields; effects belong to 4.2–4.4 (epic context, frozen Never) |
| 14 | No HUD test for a break after `breakMin` change | low | rejected: break HUD reads `breakEndsAt`, which the reducer test proves unchanged |
| 15 | Spec/epic context not in the diff; sprint status `in-progress` | false | the spec is passed to the edge-case layer as claims by design; status moves to review at step 5 |
| 16 | Spinner clicks send one `updateSettings` each | low | rejected: each is a valid committed change and shows «Lagret»; no harm |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass, including new reducer, settings view, nav and frame tests.

**Manual checks (if no CLI):**
- MT-4.1 cases in `test-setup/manual-test-plan.md` (Chrome, unpacked).
