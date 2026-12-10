---
title: 'Story 4.3: The corner timer'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: 'c074d463382b725258067175d391d7eb96c0eff1'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** While a session runs, Ida sees the remaining time only in Byen and the tab title. `timerDisplay` is stored and validated (Story 4.1), but Innstillinger has no control for it, the reducer never emits `showCornerTimer`, and the overlay ignores it (FR-3, AD-9, AD-15, AD-20).

**Approach:** Add the radio group «Tidtaker under økta» to Innstillinger; make the reducer emit `showCornerTimer { endsAt, buildingType }` (or `hide`) for non-blocked pages while running, and `checkActiveTab` on a real `timerDisplay` change or a gap; the shell adds the display name; the overlay renders a small focusable plate bottom-right that counts down and sends `openApp`.

**Decisions (made autonomously, user unavailable):** the radio group is its own `fieldset` with the legend «Tidtaker under økta» and one shared «Lagret», between «Lengde» and «Lyd»; like the switches it is disabled until the first snapshot and restores the stored value on failure. `'fullscreen'` behaves like `'hidden'` for the corner (`hide`); `openFullscreen` is Story 4.4. A gap while running always emits `checkActiveTab` (not only with display corner), so the active page gets a fresh command. A `showCornerTimer` injection failure (chrome://, Web Store, PDF viewer, the Focus App tab) is not logged, since it is expected; the overlay also ignores `showCornerTimer` on `chrome-extension:` pages as a guard for the Focus App tab. The plate is a native `<button>`; it does not trap keys and has no motion. A repeat `showCornerTimer` with the same `endsAt` and name is a no-op.

## Boundaries & Constraints

**Always:** reducer pure; one overlay mode at a time (a later `show*` replaces the plate, `hide` removes it); the overlay renders only its payload and never reads storage; time format as the HUD (`m:ss`, `h:mm:ss` from one hour, seconds rounded up); system fonts only; 2px gold focus ring; view never writes storage.

**Never:** no new reducer validation; no `openFullscreen` (4.4); no corner timer in `idle`, `choice`, `break` or on blocklisted hosts; no state-shape change; no URL or hostname in logs.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Corner, normal page | running, no warning, corner, non-blocked `pageShown` (any via) | `[overlay(tab, showCornerTimer { endsAt, buildingType: pick })]`, state unchanged | N/A |
| Hidden / fullscreen | same, display `hidden` or `fullscreen` | `[hide(tab)]` | N/A |
| Leave warned tab in place | warned A, A shows non-blocked host | warning cleared; corner: `[overlay(A, corner)]`; else `[hide(A)]` | N/A |
| Leave by activating B | warned A, activate non-blocked B | corner: `[hide(A), overlay(B, corner)]`; else `[hide(A)]` | N/A |
| Blocked / other phases | blocked host, or idle/choice/break | as before (warning, reminder, no-op); never a corner timer | N/A |
| Display change | running, `updateSettings` changes `timerDisplay` | `[checkActiveTab]`; unchanged value or other phases: `[]` | N/A |
| Gap | running, tick after > 45 s gap | `endsAt` moved, `checkActiveTab` emitted (with a warning also `hideAll` as before) | N/A |
| openApp | any phase | `[focusApp]` | N/A |
| Shell | `showCornerTimer { buildingType: 2 }` | message gains `buildingName: 'Naust'` | injection failure quiet |
| Overlay | `showCornerTimer` with finite `endsAt` in the future | plate with time and name; updates; removed at 0:00 | bad `endsAt` ignored |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- `reducePageShown`: the no-warning non-blocked branch, the same-tab leave branch and the activate-other-tab leave branch; add a `cornerOrHide(state, tabId)` helper. `reduceSettings`: emit `checkActiveTab` when running and `timerDisplay` actually changes. `runTickSteps` step 1: push `checkActiveTab` on a gap without a warning. `COMMANDS.showCornerTimer` and `hide` already exist in `core/effects.js`.
- `extension/shell/effects.js` -- `overlayMessage`: add `buildingName(type, 'display')` for `showCornerTimer`; `showOverlay`: quiet injection failure for `showCornerTimer`.
- `extension/overlay/overlay.js` -- add `SHOW_CORNER_TIMER`, `OPEN_APP`, a `formatClock` copy, a corner style block, `showCornerTimer(message)` building its own host (no scrim, no key listener, heartbeat on), `mount()` must drop a corner host before building a dialog. `send(OPEN_APP)` on click.
- `extension/pages/app/settings.js`, `app.css` -- `TIMER_DISPLAYS` and a radio `fieldset` between the groups, same `send`/`savedIndicator`/`log` pattern as the switches.
- Tests: `tests/reduce.test.js` (update Epic 2 expectations at ~298–325, 400, 1668, 1749; gap tests), `tests/effects.test.js`, `tests/overlay.test.js` (send-list test at ~1316 must add `OPEN_APP`; the `showCornerTimer` ignore test at ~586), `tests/settingsView.test.js`.
- `test-setup/manual-test-plan.md` -- section «Story 4.3: Hjørnetidtakeren», MT-4.3-xx.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- corner/hide effects, display-change and gap `checkActiveTab` -- FR-3, AD-15.
- [x] `extension/shell/effects.js` -- display name, quiet corner injection failure -- AD-20, AD-9.
- [x] `extension/overlay/overlay.js` -- corner plate mode -- UX-DR16, AD-9.
- [x] `extension/pages/app/settings.js`, `app.css` -- radio group -- FR-2, UX-DR19/24.
- [x] tests per the matrix and the files above.
- [x] `test-setup/manual-test-plan.md` -- MT-4.3 cases (tab switch shows it, counts down, hidden under the warning, «Skjult» mid-session hides it, click opens the app, absent on `chrome://extensions`).

**Acceptance Criteria:**
- Given Innstillinger, when it renders, then «Tidtaker under økta» with «Hjørne», «Fullskjerm», «Skjult» comes after «Lengde» and before «Lyd», the stored value is checked, and choosing one sends `updateSettings { timerDisplay }` and shows «Lagret» on `{ ok: true }`.
- Given the plate is shown, when Ida clicks it or presses Enter/Space on it, then the overlay sends `openApp`; its accessible name is «Åpne Focus App, ‹tid› igjen».
- Given the plate is shown, when a warning, reminder or aborted prompt arrives, then the plate is gone and only that window shows.

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1 and 4.2. Reducer: `cornerOrHide(state, tabId)` in `core/reduce.js`, used in the no-warning non-blocked branch (same state object, one effect), the same-tab leave branch (replaces `hide(A)`) and, for display corner only, after `hide(A)` on an activate-leave to a non-blocked tab. `reduceSettings` emits `checkActiveTab` when running and the merged `timerDisplay` differs. `runTickSteps` sets `recheck` on a gap without a warning and pushes `checkActiveTab` after step 4 only if still running, so a gap plus completion keeps one recheck; startup already dedups.
- Shell: `overlayMessage` adds `buildingName(type, 'display')` for `showCornerTimer`; `showOverlay` skips the injection-failure log for it.
- Overlay: `showCornerTimer` builds its own host (closed shadow root, the shared stylesheet, one `<button class="corner">`), no scrim, no key listener, no focus call; heartbeat and a 250 ms update like the warning. `formatClock` is copied from `pages/app/hud.js`; a test extracts the copy and compares both. `leaveCountdown` removes a corner plate before the aborted prompt or reminder builds a fresh dialog; `showWarning` already calls `remove()`. Guard: ignored on `chrome-extension:` pages.
- View: `TIMER_DISPLAYS` and a `fieldset.settings-radios` with a legend and one shared «Lagret»; radios are bound by their known value (not `input.value`), disabled until the first snapshot, skip snapshots while pending, restore and log once on failure.
- Updated Epic 2 tests (non-blocked `pageShown`, leaving the warned tab, the privacy walk) and the gap tests; `updateSettings` matrix test now expects `checkActiveTab` only for a real display change while running. Manual: MT-4.3-01..06. Review patches: print rule, detached-host test, fixed gap test, MT-4.3-04 rewritten. `npm test` 673/673.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap; resumed after a rate-limit stop):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | A `timerDisplay` change rechecks only the active tab of the last-focused window; plates in other windows stay. With Innstillinger in its own window, MT-4.3-04 step 1 could not pass as written (blind, edge x2, gap) | medium | patch: MT-4.3-04 rewritten (the plate goes when its window gets focus). The code follows the epic AC ("other tabs update when they are activated") and the frozen matrix row `[checkActiveTab]`; hiding every tab on a change is deferred |
| 2 | A gap moves `endsAt`, but plates in non-active tabs keep the old end and remove themselves early (edge) | low | defer (same root as #1): a fresh command arrives when that tab is activated |
| 3 | During a warning, activating a non-blocked B with display hidden/fullscreen sends no `hide` to B (blind, edge) | false | the AC says with hidden/fullscreen "the effects stay those of Story 2.5"; B only has a stale plate if it was never activated after the change, which is #1 |
| 4 | Every tab visited keeps an overlay with a 250 ms update and a heartbeat (blind) | low | rejected: AD-9 injection by design; background tab timers are throttled by Chrome; all plates go with `hideAll` or at 0:00 |
| 5 | hidden/fullscreen now send `hide` on every page view and may log on chrome:// (blind) | false | `hideTab` in `shell/effects.js` swallows a missing receiver quietly; it never injects |
| 6 | Quiet corner injection failures also hide real failures (blind) | low | rejected: decision in the frozen block; the windows still log |
| 7 | «Fullskjerm» only hides the plate until Story 4.4 (blind) | low | rejected: Story 4.4 adds the window; recorded in the manual plan |
| 8 | The accessible name leaves out the building name; long names are cut off (blind) | false | the name is fixed by the epic AC («Åpne Focus App, ‹mm:ss› igjen»); the longest name «Våningshus» fits in 160px |
| 9 | The plate prints with the page and cannot be dismissed (blind) | low | patch: `@media print` hides it; no dismiss control (the AC allows one element only) |
| 10 | `onExtensionPage()` is dead code (blind) | low | rejected: a cheap guard in case Chrome ever lets the injection through; the quiet failure stays the main path |
| 11 | The gap recheck runs with hidden/fullscreen too and may start a warning on a blocked active tab (blind) | false | the recheck with hidden only sends `hide`; a blocked active tab without a warning starting one is the existing recheck rule (startup does the same) |
| 12 | Radio restore leaves an unsaved choice if the stored value is unknown (blind, edge) | false | `timerDisplay` in storage is always one of the three (validated by the reducer since 4.1, defaults in `initialState`) |
| 13 | A send that never settles leaves the group pending (edge) | low | rejected: the same pattern as the 4.2 switches; the shell always replies or rejects |
| 14 | `showCornerTimer` replaces the aborted prompt, which ignores `hide` (edge) | false | after an abort the phase is `idle`, so no corner command is emitted until a new session starts, when replacing the prompt is right |
| 15 | Spec says "a gap always emits checkActiveTab", but completion skips it (edge) | false | completion has its own recheck; the Implementation Notes describe it |
| 16 | No test for the corner timer after the page detached its host (gap) | medium | patch: identical repeat rebuilds one connected plate; heartbeat drops a detached plate and the overlay still listens |
| 17 | The "no second recheck" test did not have a gap (`seenAt` is 30 s) (gap) | low | patch: the test now uses a real gap that ends in completion |
| 18 | Missing multi-window, video fullscreen and diff-without-spec items (blind) | low | rejected: manual cases; the spec is the claims file by design |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass.

**Manual checks (if no CLI):**
- MT-4.3 cases in `test-setup/manual-test-plan.md` (Chrome, unpacked).
