---
title: 'Story 5.2: Demo mode in the app'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: 'a036221da01858a1f3e953d656d0f1accc7c1446'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 5.1 built `setDemoMode { mode }` and `resetDemo` in the core, but no page sends them: there is no «For presentasjon» section in Innstillinger and no demo badge in the top bar, so the examiner cannot turn demo mode on (FR-19, FR-21, UX-DR3, UX-DR20, SM-3). Every Byen view, the streak, the overlays and the full-screen window already draw `progress[activeMode]`, and every timer already counts real time from the stored end time.

**Approach:** Add «For presentasjon» as the last group of Innstillinger (explanatory text, «Demomodus» switch, «Nullstill demobyen» button, lock reason) in `pages/app/settings.js`; add a top-bar badge view; add the Flow 5 manual test cases. Pages only send intents and read storage (AD-1, AD-11).

**Decisions (made autonomously, user unavailable):** Text above the switch is the epic's suggested wording verbatim. The switch is a native checkbox with `role="switch"`, like the sound switches; disabled until the first snapshot and whenever `phase` is not `idle`. Space toggles natively; Enter on the focused switch toggles it too (one send). «Nullstill demobyen» is a `btn btn-secondary`, carries the `hidden` attribute (not rendered) while `activeMode` is not `'demo'`, and is disabled with the switch. The lock reason «Kan endres når ingen økt eller pause pågår.» is one element below the switch whose text is filled only while locked (empty and not shown in `idle`); both controls name it in `aria-describedby`. No «Lagret» for these controls: the badge and the city change are the feedback. A reply that is not `{ ok: true }` (including `wrongPhase` from a stale click) or a failed send shows the stored mode again with no dialog; only replies other than `wrongPhase` are logged. While a mode change is pending a snapshot does not move the switch. The badge «Demomodus · 1 sek = 1 min» is a `<p class="demo-badge" id="demo-badge">` in the top bar before the streak, filled while `activeMode === 'demo'` and empty (not shown) otherwise; it shows on all three in-tab views because the top bar is shared. The full-screen window has no top bar and gets no badge. The break tab title keeps UX-DR21's whole real minutes («Pause · 1 min igjen» for a 5 s demo break). No core, shell or storage change.

## Boundaries & Constraints

**Always:** pages never write storage; bokmål, *du*, no exclamation marks; 2px gold focus ring (global), controls ≥ 24×24 px; demo shown by text, not colour alone; settings view order stays lengths → timer display → sound → «For presentasjon».

**Never:** no confirmation dialogs; no new intents, reasons or storage keys; no change to `core/`, `shell/` or overlay code; no badge in the full-screen window.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Turn on | idle, real; switch click/Space/Enter | sends `{ type: 'setDemoMode', mode: 'demo' }` once | N/A |
| Turn off | idle, demo; toggle | sends `mode: 'real'` | N/A |
| Snapshot | `activeMode` demo / real / missing | switch checked / unchecked / unchecked; reset button shown / hidden / hidden | N/A |
| Locked | phase running, choice or break | switch and reset disabled, reason text shown; back to idle → enabled, reason empty | N/A |
| Stale click | reply `{ ok:false, reason:'wrongPhase' }` | switch shows stored mode, nothing logged | no dialog |
| Failure | send throws / undefined / other reason | stored mode shown, logged once | no dialog |
| Reset | idle, demo, click «Nullstill demobyen» | sends `{ type: 'resetDemo' }` once | failed reply only logged |
| Badge | `activeMode` demo / real | badge text «Demomodus · 1 sek = 1 min» / empty | N/A |

</frozen-after-approval>

## Code Map

- `extension/pages/app/settings.js` -- `viewHtml()` appends the «For presentasjon» group after the «Lyd» group; `createSettingsView` gets a demo binding modelled on the sound `switches` (seq/pending/restore), plus a reset button handler. Use attributes (`disabled`, `hidden`) as the existing code does (fakeDom supports attributes, `hidden`, `checked`, `dispatch`).
- `extension/pages/app/demoBadge.js` -- new: `badgeText(snapshot)` and `createDemoBadgeView({ root })`, writes `textContent` only on change.
- `extension/pages/app/app.js` -- register the badge view on `#demo-badge` (like the streak view).
- `extension/pages/app/app.html` -- `<p class="demo-badge" id="demo-badge"></p>` between `</nav>` and the streak.
- `extension/pages/app/app.css` -- `.demo-badge` (transparent, gold text, 1px gold border as in the mockup, pill radius, 4px 12px, 13px/600, nowrap, `margin-left:auto`), `.demo-badge:empty{display:none}`, `.demo-badge:not(:empty) + .streak{margin-left:0}`; narrow (620px) rule: badge `margin-left:0`. Demo group: reason note `:empty{display:none}`, reset button `align-self:flex-start`.
- `tests/appFrame.test.js` -- the streak-slot regex and the "no later-story content" test (`/demo/i`) must be updated for the badge slot.
- `tests/app.test.js` -- `getElementById` map: add `'demo-badge'`.
- `tests/settingsView.test.js`, `tests/demoBadge.test.js` (new) -- matrix rows.
- `test-setup/manual-test-plan.md` -- new «Story 5.2: Demomodus i appen» section after Story 4.4.
- Already correct, do not change: `hud.js`, `islandView.js`, `streak.js` (demo streak is 0 because demo never stores dates), `visit.js` (per-mode baselines), `fullscreenView.js` (`unitMs`), `core/reduce.js`.

## Tasks & Acceptance

**Execution:**
- [x] `extension/pages/app/settings.js` -- «For presentasjon» group and its binder -- FR-19, FR-21, UX-DR20.
- [x] `extension/pages/app/demoBadge.js`, `app.js`, `app.html`, `app.css` -- top-bar badge and demo group styles -- UX-DR3, UX-DR24.
- [x] `tests/settingsView.test.js`, `tests/demoBadge.test.js`, `tests/appFrame.test.js`, `tests/app.test.js` -- one test per matrix row plus markup/order/CSS checks.
- [x] `test-setup/manual-test-plan.md` -- Flow 5 case, failure path, reset, restart, keyboard/zoom.

**Acceptance Criteria:**
- Given Innstillinger, when rendered, then «For presentasjon» is the last group, with the explanatory text above the «Demomodus» switch and the reset button below it.
- Given the change, when `npm test` runs, then all tests pass.
- Given the manual test plan, when read, then a tester can run Flow 5 alone, including the locked path and «Nullstill demobyen».

## Implementation Notes

- Implemented directly (no implementation subagent), like 4.1–5.1. Spec is about 1 700 tokens, slightly over the 1 600 guide; kept whole (one user goal, user unavailable).
- `settings.js`: `DEMO_TEXT`, `DEMO_LOCKED` exported; the demo binder mirrors the sound switches (seq/pending/restore) and adds an Enter handler that toggles and sends once (Space is native). The reset handler also checks `disabled` itself so a stale click on a fake/disabled button sends nothing.
- `demoBadge.js` (new) writes `textContent` only; `.demo-badge:empty` hides it, `.demo-badge:not(:empty) + .streak` keeps the streak right after it.
- Existing tests changed only where they pinned "no Epic 5 yet": `appFrame.test.js` (badge slot, `/demo/i` scan), `settingsView.test.js` (no-button check, allowed intents).
- No core, shell, overlay or full-screen change was needed: HUD, island, streak, visit and full-screen already read `progress[activeMode]`, and timers count from stored end times. `npm test` 731/731 (baseline 716).
- Review pass 1 patches: ignore auto-repeat Enter, drop `aria-live` on the reason, header comment, two sturdier tests, narrow top-bar step in MT-5.2-05. `npm test` 731/731.

## Spec Change Log

## Review Triage Log

Pass 1 (blind hunter, edge-case hunter, verification gap; verification gap: no gaps):

| # | Finding | Verdict | Route / evidence |
|---|---------|---------|------------------|
| 1 | Held Enter auto-repeats and flips the mode on every repeat (edge, blind) | low | patch: `event.repeat` ignored; test added |
| 2 | Disabling the focused switch/reset when a session starts elsewhere drops focus to body (edge, blind) | low | rejected: needs a session started from another tab while focus sits on the control; fix needs new focus-management code. Noted as open item |
| 3 | Reset clicked while a mode change is pending (edge) | low | rejected: the shell queue runs intents in order; the later one is `wrongPhase` (not logged) or resets the demo city the user asked to reset |
| 4 | Double-click on reset sends two `resetDemo` (edge, blind) | low | rejected: the second reset of an empty demo city is harmless (one more `hideAll`) |
| 5 | 620–1000 px: in demo mode a wrapped streak sits left, not right (edge) | low | rejected: cosmetic in a narrow band; a fix needs a wrap-aware layout. Manual check added to MT-5.2-05 (see 12) |
| 6 | «Kan endres når ingen økt eller pause pågår.» does not name the choice (blind) | false | the wording is fixed by the epic AC and UX memlog; the code locks choice as required |
| 7 | A send that never settles leaves the switch pending (blind) | low | rejected: `chrome.runtime.sendMessage` rejects when there is no receiver; same pattern as the sound switches |
| 8 | `aria-live` on a `display:none`-when-empty reason may not announce (blind) | low | patch: `aria-live` removed; the reason reaches screen readers through `aria-describedby` as the AC requires |
| 9 | No «Lagret» for demo controls conflicts with the settings.js header (blind) | low | patch: header comment now says the demo controls show no «Lagret» (frozen decision) |
| 10 | Failed reset gives no visible sign (blind) | low | rejected: frozen decision (no dialog; failures logged); the city visibly stays as it was |
| 11 | Badge change is not announced (no `role="status"`) (blind) | low | rejected: the switch itself announces its state; announcing every snapshot-driven change is not asked for |
| 12 | Narrow top-bar layout with the badge is untested (blind) | low | patch: MT-5.2-05 step 4 checks the top bar under 1000 and 620 px |
| 13 | appFrame `/demo/gi` count is brittle (blind) | low | patch: exact badge-slot match instead |
| 14 | "nothing after the group" test is weak (blind) | low | patch: asserts the panel ends with the reset button and the group close |
| 15 | Spec not in the diff; HUD/title behaviour untested here (blind) | false | the spec was untracked at diff time; HUD clock and tab title are unchanged code covered by `tests/hud.test.js` |

## Verification

**Commands:**
- `npm test` -- expected: all tests pass (baseline 716).
