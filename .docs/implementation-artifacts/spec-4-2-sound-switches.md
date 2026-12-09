---
title: 'Story 4.2: Sound switches'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: '2b55feab09aba99f1bad685f96eb2642860540a0'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ida cannot turn the end sound off or the warning sound on: `settings.sound`/`warningSound` exist and are validated (Story 4.1), but Innstillinger has no switches, the reducer never emits `playSound { sound: 'warning' }`, and the offscreen document plays only `end` (FR-5, FR-6, AD-12).

**Approach:** Add two `role="switch"` checkboxes to Innstillinger that send `updateSettings`; make the reducer emit `playSound('warning')` when `warningSound` is on and a new warning countdown starts; extend the offscreen document with a short, soft, neutral warning tone.

**Decisions (made autonomously, user unavailable):** the switches sit in their own group «Lyd» after the length group (the timer display group of 4.3 goes between them). The warning sound effect comes right after its `showWarning` overlay effect (AD-19 list order: overlay before playSound). A switch whose send fails or is rejected returns to the stored value; no inline error text (a boolean cannot be out of range). Warning tone: one sine at 392 Hz, peak gain 0.12, ~0.35 s, lower and quieter than the 587 Hz end tone. The offscreen justification text now covers both tones.

## Boundaries & Constraints

**Always:** reducer pure; end sound rules unchanged (already gated by `settings.sound` and the 45 s limit); the view never writes storage; «Lagret» ~2 s per switch on `{ ok: true }`; native checkbox (click and Space), 2px gold focus ring; no audio files; sound is never the only signal.

**Never:** no new reducer validation; no timer-display controls (4.3); no warning sound for a resent `showWarning` (same deadline), reminder, aborted prompt, idle/break pages; no audio played outside the offscreen document; no state-shape change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Default | `initialState()` | `sound: true`, `warningSound: false` | N/A |
| New warning, on | running, no warning, `warningSound: true`, blocked `pageShown` | `[overlay(showWarning), playSound('warning')]` | N/A |
| New warning, off | same, `warningSound: false` | `[overlay(showWarning)]` only | N/A |
| Existing warning | warned tab A, blocked `pageShown` on A (load/history/recheck) | resend showWarning, no sound | N/A |
| Tab flip | warned A, `activate` blocked tab B | `[hide(A), overlay(B, showWarning), playSound('warning')]` | N/A |
| Other tab | warned A, blocked B via load | no-op | same object |
| Choice / abort / idle / break | reminder, deadline abort, idle or break pageShown | no warning sound | N/A |
| Sound off at end | `sound: false`, session or break ends within 45 s | no `playSound`, phase/title change as before | N/A |
| Toggle | `updateSettings { sound: true }` while running, then end | `playSound('end')` at that end | N/A |
| Offscreen | `{ target: 'offscreen', type: 'playSound', sound: 'warning' }` | warning tone, `{ ok: true }`; unknown sound `{ ok: false }` | logged |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- `reducePageShown`: the two places that set a new `state.warning` (no warning + blocked; `activate` another blocked tab). Add `playSound('warning')` after the overlay when `state.settings.warningSound`. Never in the same-tab resend branch. `playSound` is already imported from `effects.js`.
- `extension/pages/offscreen/offscreen.js` -- `playEndTone`; add `playWarningTone` and accept `sound: 'end' | 'warning'`.
- `extension/shell/sound.js` -- `JUSTIFICATION` text only; `playSound(sound)` and `shell/effects.js` already pass any sound through.
- `extension/pages/app/settings.js` -- `viewHtml`, `createSettingsView`; add `SOUND_SWITCHES` and switch bindings next to the length bindings (same `send`, `setTimer`, `log`).
- `extension/pages/app/app.css` -- `.settings-*` rules; add switch row styles. Global `:focus-visible` in `pages/shared/theme.css` already gives the gold ring.
- `tests/reduce.test.js` (`stateIn`, `warned`, `blocked`, `run`), `tests/offscreen.test.js` (`assertCalmTone`, `send`; the `sound: 'warning'` → `{ ok: false }` case must change), `tests/settingsView.test.js` (`setup`), `tests/fakeDom.js` (add a `checked` property).
- `test-setup/manual-test-plan.md` -- new Norwegian section «Story 4.2: Lydbrytere», MT-4.2-xx.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- emit the warning sound per the matrix -- FR-6, AD-12.
- [x] `extension/pages/offscreen/offscreen.js`, `extension/shell/sound.js` -- warning tone, justification -- SM-C1.
- [x] `extension/pages/app/settings.js`, `app.css` -- two switches «Lyd når økta eller pausen er ferdig», «Lyd når varselvinduet vises» -- FR-5, UX-DR19/24.
- [x] `tests/reduce.test.js`, `tests/offscreen.test.js`, `tests/settingsView.test.js`, `tests/fakeDom.js` -- matrix, tone, switches.
- [x] `test-setup/manual-test-plan.md` -- MT-4.2 cases (end sound off then on; sound off + timer hidden → only tab title; warning sound off by default; on plays once within 1 s; SM-C1 neutral).

**Acceptance Criteria:**
- Given Innstillinger, when it renders, then after the length fields come the two switches in that order, each a checkbox with `role="switch"` and `checked` from `settings`.
- Given a switch, when Ida toggles it, then the view sends `updateSettings { sound }` / `{ warningSound }` with the boolean and shows «Lagret» next to it on `{ ok: true }`; on a failure the switch shows the stored value again.
- Given another tab changes a sound setting, when `storage.onChanged` fires, then the switch follows unless its own change is pending.

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1. Reducer: `warningSound(state)` helper in `core/reduce.js`, spread after `showWarning` at the two places in `reducePageShown` that set a new `warning`. Resend on the warned tab, reminder, aborts and idle/break paths are untouched, so they never play it. End-sound gating was already in place (`completeSession`, `endBreak`); tests added.
- Offscreen: `playTone(ctx, tone)` shared by `playEndTone` (unchanged values, exported as `END_TONE`) and `playWarningTone` (`WARNING_TONE`: 392 Hz sine, peak 0.12, decay 0.30 s, stop 0.35 s). Dispatch through a `TONES` table checked with `Object.hasOwn`, so `toString` and unknown sounds reply `{ ok: false }`. `shell/sound.js` only changes its justification text.
- View: `SOUND_SWITCHES` and `switchHtml` in `pages/app/settings.js`, a «Lyd» group after «Lengde». The «Lagret» timer logic of 4.1 moved into a shared `savedIndicator` used by fields and switches (behaviour unchanged, 4.1 tests pass). Switches are rendered `disabled` until the first snapshot, take `checked` from a boolean in the snapshot, skip snapshots while their own change is pending, and on a failure restore the stored value and log once. Switch is the plain native checkbox with `accent-color` gold (epic: native controls); no custom toggle styling.
- `tests/fakeDom.js` gained a `checked` property. Manual: MT-4.2-01..05.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | Switches show unchecked and can be toggled before the first snapshot; a failed send then keeps the unsaved value (blind, edge x4) | medium | patch: switches start `disabled`, enabled at the first snapshot; test added |
| 2 | A snapshot missing the key forces the switch off | low | patch: only a boolean moves `checked`; test added |
| 3 | A thrown send is logged twice | low | patch: `failed` flag; test asserts exactly one log |
| 4 | Failure test had a dead success half | low | patch: removed |
| 5 | Offscreen test's AudioContext reuse check too weak | low | patch: exact count and identity |
| 6 | Switch not linked to its «Lagret» status | low | patch: `aria-describedby` to the status span id |
| 7 | «Lagret» pushed to the far right by a growing label | low | patch: label `flex: 0 1 auto` |
| 8 | File header describes only length fields | low | patch: comment updated |
| 9 | Snapshot skipped while pending is never applied after ok | false | every accepted write that changes storage fires a later `onChanged`, which renders once not pending; equal values need no update |
| 10 | Accepted change then rejected superseding change briefly restores a stale snapshot | low | rejected: transient until the first write's snapshot arrives; fix needs extra per-switch state |
| 11 | Control looks like a tick box, not a switch | false | by design: epic context requires native checkboxes with `role="switch"`; recorded in Implementation Notes |
| 12 | Space/label click only tested manually | low | rejected: native checkbox behaviour; MT-4.2-01 covers it |
| 13 | No unit test that `startSession` itself leads to the warning sound; no demo tab-flip sound test | low | rejected: `startSession` → `checkActiveTab` is covered by Epic 2 tests and the recheck `pageShown` is tested; new-warning test runs both modes |
| 14 | sprint-status `last_updated` goes backwards; status `in-progress` vs spec `in-review` | false | the old value (23:30) was ahead of the real clock; real time is used as instructed; status moves to `review` at step 5 |
| 15 | Spec Implementation Notes / triage log empty | false | filled at review time by design |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass.

**Manual checks (if no CLI):**
- MT-4.2 cases in `test-setup/manual-test-plan.md` (Chrome, unpacked).
