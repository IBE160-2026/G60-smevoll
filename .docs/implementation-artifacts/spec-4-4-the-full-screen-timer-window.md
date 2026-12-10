---
title: 'Story 4.4: The full-screen timer window'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: 'f6852ef93f3ac47d18cb0681f2e67e98ebb9f9c9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** «Fullskjerm» in «Tidtaker under økta» only hides the corner timer (Story 4.3): the reducer never emits `openFullscreen`, the shell handler only logs, and `pages/fullscreen/` is empty (FR-3, AD-15, AD-19).

**Approach:** The reducer emits `openFullscreen` on an accepted `startSession` with display `'fullscreen'` and on a real change to `'fullscreen'` while running. The shell finds the window by URL or creates one popup with `focused: false`. A new read-only page `pages/fullscreen/` draws the island with `pages/shared/island.js` and a HUD (countdown, ring and bar with a pending arc that grows live per elapsed whole minute), with one control «Lukk».

**Decisions (made autonomously, user unavailable):** headlines: running «‹Bygg› under bygging» + «‹m:ss› igjen»; choice «Økta er ferdig», «+‹gainMin› min», «‹minutes› / ‹required› min» and «Velg ny økt eller pause i Focus App-fanen.»; break «Pause» + «‹m:ss› igjen» (no bar, like Byen); idle «‹Bygg› under bygging» + «‹minutes› / ‹required› min». Seen baseline (no visits, no markSeen): everything is "seen" except in `choice`, where the gold segment is the `lastChoice` gain and the buildings in `finishedTypes` get the gold outline. Live growth: elapsed = `lengthMin − ceil(remaining / unitMs)`, clamped to `0..lengthMin`; the pending arc is the elapsed minutes and the built height is `(minutes + pending on this building) / required`, capped at full height, still drawn under construction. Animations: the lift once per page load and the gold gain once on entering `choice`, both off with reduced motion. The title is the static «Focus App · Tidtaker». The window gets no size or position (Chrome default); an existing window is left as is (no update, no focus). `formatClock` moves to `pages/shared/clock.js` (re-exported from `hud.js`). The page links `../app/app.css` for the shared HUD, bar and island rules plus its own `fullscreen.css`.

## Boundaries & Constraints

**Always:** reducer pure; one fullscreen window at most (concurrent `openFullscreen` share one in-flight promise); `focused: false` on create; failures caught and logged with fixed text and the error name only; the page reads storage only (`subscribe`), sends no intents and never `markSeen`; imports only `shared/`, `pages/shared/`, its own folder and pure core helpers; «Lukk» closes only the window; keyboard-reachable with the gold focus ring at any window size.

**Never:** no `closeFullscreen`, no reopen on ticks or startup, no stored window id, no state-shape change, no new permission, no `openFullscreen` outside the two triggers, no overlay in the window, no change to signals (popup focus is already ignored, AD-18).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Start, fullscreen | `startSession` accepted from idle/break/choice, display `fullscreen` | effects as before + `openFullscreen` last | N/A |
| Start, other display / rejected | display corner/hidden, or rejected | no `openFullscreen` | N/A |
| Switch while running | `updateSettings` changes to `fullscreen` | `[checkActiveTab, openFullscreen]`; to corner/hidden `[checkActiveTab]` | N/A |
| Switch elsewhere / unchanged | other phases, or same value | `[]` | N/A |
| Shell, window exists | a tab whose `url`/`pendingUrl` starts with the fullscreen URL | no create, no focus | N/A |
| Shell, none | no such tab | `windows.create({ type: 'popup', url, focused: false })` once | query/create failure logged |
| Page, running | 25 min session, 6:30 elapsed | «18:30 igjen» (ticking), pending arc 6 min, built height (minutes+6)/required | missing state: empty HUD, «Lukk» stays |
| Page, choice | `lastChoice { gainMin: 25, finishedTypes }` | «Økta er ferdig», «+25 min», gold gain, new buildings outlined | N/A |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- import `openFullscreen`; `startSession` branch pushes it after `checkActiveTab` when `state.settings.timerDisplay === 'fullscreen'`; `reduceSettings` appends it when running, changed and the new value is `'fullscreen'`. Update the 4.3 comment.
- `extension/shell/effects.js` -- `FULLSCREEN_PATH = 'pages/fullscreen/fullscreen.html'`, exported `openFullscreen()` with an in-flight promise like `focusApp`; replace `notBuilt` in the handler table; drop the "logs until 4.4" comment and the now unused `notBuilt`.
- `extension/pages/shared/island.js` -- `islandSvg` gains `growPending` (default false): built `frac = min(1, (minutes + pendingOn) / req)`. Byen unchanged.
- `extension/pages/shared/clock.js` (new) -- `formatClock` moved from `pages/app/hud.js`, which imports and re-exports it (tests import it from `hud.js`, the overlay copy test compares against it).
- `extension/pages/fullscreen/fullscreen.html`, `fullscreen.css`, `fullscreen.js` (entry: `subscribe`, `everySecond`, reduced-motion query, resize redraw, «Lukk» → `window.close()`), `fullscreenView.js` (pure `elapsedMinutes`, `fullscreenSeen`, `fullscreenModel(snapshot, now)`, `fullscreenHudHtml`, binder `createFullscreenView({ islandRoot, hudRoot, doc, reducedMotion })`). Remove `.gitkeep`.
- Tests: `tests/reduce.test.js` (Story 4.3 test at ~2321 expects `[checkActiveTab]` for `fullscreen`: update; new 4.4 tests), `tests/effects.test.js` (replace the "only logs" test at ~32), `tests/island.test.js` (`growPending`), new `tests/fullscreen.test.js` (model, view, html links, no intents in source).
- `test-setup/manual-test-plan.md` -- section «Story 4.4: Fullskjermvinduet», MT-4.4-xx; fix the 4.3 intro and MT-4.3-04 notes that say the window comes in 4.4.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- two `openFullscreen` triggers -- FR-3, AD-15.
- [x] `extension/shell/effects.js` -- find-or-create handler -- AD-19.
- [x] `extension/pages/shared/island.js`, `pages/shared/clock.js`, `pages/app/hud.js` -- `growPending`, shared clock -- AD-13.
- [x] `extension/pages/fullscreen/*` -- the page -- UX-DR4/6/7/17/24.
- [x] tests per the matrix and the files above.
- [x] `test-setup/manual-test-plan.md` -- MT-4.4 cases (opens at start and on switch, only one window, live growth, «Lukk» keeps the session, «Økta er ferdig», focusing it during a warning does not keep the session, «Skjult» shows no timer anywhere, narrow/short and reduced motion).

**Acceptance Criteria:**
- Given the window is open, when it renders in any phase, then it shows the island and HUD for that phase from storage only, re-renders on `storage.onChanged` and every second, and never sends a message.
- Given «Lukk», when activated by mouse or keyboard, then the window closes and session, timers and state are unchanged.
- Given reduced motion, when the window renders, then there is no lift or arc animation and the final state shows at once.

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1–4.3. Token count of the spec is above 1600; kept as one spec (user unavailable, single goal).
- Reducer: `startSession` pushes `openFullscreen` after `checkActiveTab` with display fullscreen; `reduceSettings` returns `[checkActiveTab, openFullscreen]` for a real change to fullscreen while running. The 4.3 `updateSettings` matrix test and the 4.3 display-change test now expect `openFullscreen` for `fullscreen`.
- Shell: `openFullscreen()` / `runOpenFullscreen()` in `shell/effects.js` mirror `focusApp` (in-flight promise, URL-prefix match on `url || pendingUrl`); an open window gets no call at all. `notBuilt` removed.
- Page: `fullscreenView.js` holds the pure parts (`elapsedMinutes`, `fullscreenSeen`, `fullscreenModel`, `fullscreenHudHtml`) and the binder. The bar segments are always in the markup and placed through CSSOM, so the HUD markup (a polite live region) changes only with the phase or stored values, not every minute. The island redraws when its data key changes (once per elapsed minute while running). `fullscreen.js` wires `subscribe`, `everySecond`, the reduced-motion query, a debounced resize redraw and «Lukk» → `window.close()`.
- `islandSvg` `growPending` adds `pendingOn` (already capped at `req − minutes`) to the built height. `formatClock` moved to `pages/shared/clock.js`; `hud.js` re-exports it.
- Tests: `tests/fullscreen.test.js` (new), 4.4 tests in `reduce.test.js`, `effects.test.js` (4 openFullscreen tests replace the "only logs" test), `island.test.js`. Manual: MT-4.4-01..07; the 4.3 intro and MT-4.3-04 now point at 4.4. Review patches: the choice gain text without fallback, `lastPhase` kept over an empty read, binder tests for animations and clip height, MT-4.4-02/04/07 clarified. `npm test` 695/695.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | Binder animation rules (lift once, gain once on entering choice, none with reduced motion) not tested; the fake svg returned null (gap, blind) | medium | patch: the fake island root records `animateIsland` writes; two new binder tests |
| 2 | Entry glue `fullscreen.js` is not run by any test (gap) | low | rejected: same as `pages/app/app.js`, which is also only covered manually (MT-4.4-01/03/07); testing it needs an injectable entry |
| 3 | Choice prints «+‹lengthMin› min» from the settings fallback while nothing is gold (blind, edge) | low | patch: no fallback; no `lastChoice.gainMin` → no gain text. `completeSession` always sets it, so this only hits broken state |
| 4 | Sprint status `in-progress` vs spec `in-review`; empty log sections (blind) | false | step 5 moves the story to `review`; the sections fill during review |
| 5 | Code Map gives the binder a `doc` parameter it does not take (blind) | low | rejected: the fix is a spec edit; the Implementation Notes describe the real wiring |
| 6 | Window stays open after switching away from «Fullskjerm» (two timers with «Hjørne», a timer with «Skjult») (blind) | medium | patch (manual plan states it) + defer: the frozen intent and AD-19 say the extension never closes the window |
| 7 | No window after a Chrome restart mid-session (blind) | low | patch: MT-4.4-04 states it is expected (no reopen on startup by design) |
| 8 | A minimized window is "found" and stays minimized (blind) | low | rejected: frozen decision "left as is"; an unfocused restore is a new branch |
| 9 | Default popup size, not full screen (blind) | low | rejected: frozen decision (no size or position) |
| 10 | Binder test comment claims clip height but asserts only the arc (blind) | low | patch: the test compares the clip with `islandSvg` at 21 of 60 minutes |
| 11 | An empty read in choice resets `lastPhase`, so the gold gain replays (blind, edge) | low | patch: `lastPhase` is kept when the model is null; covered by the new binder test |
| 12 | `aria-valuenow` excludes elapsed minutes; label repeats the headline (blind) | low | rejected: a changing value would re-announce the polite region every minute; Byen uses stored minutes too |
| 13 | openFullscreen tests never restore `globalThis.chrome` (blind) | false | `afterEach` in `tests/effects.test.js` deletes `globalThis.chrome` after every test |
| 14 | Hard-coded sizes in `fullscreen.css` (blind) | low | rejected: the same literals as `.btn-stop` / `.btn-quiet` in theme.css |
| 15 | MT-4.4-07 says "no growing arc" and misses the 1000 px / 520 px breakpoints (blind) | low | patch: wording and sizes match the CSS |
| 16 | After sleep the page may show 0:00 and a full building until the worker's gap shift lands (edge) | low | rejected: the Byen HUD and the corner timer behave the same until the next snapshot (seconds); a guard would need `lastSeen` logic in the view |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass.

**Manual checks (if no CLI):**
- MT-4.4 cases in `test-setup/manual-test-plan.md` (Chrome, unpacked).
