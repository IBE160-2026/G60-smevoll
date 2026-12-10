---
title: 'Story 2.3: The warning window over a blocked page'
type: 'feature'
created: '2026-12-09'
baseline_revision: 'cd55eb6ed733f0fd36a72e3c1f26f9c75b4e7ac2'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** On a blocked page during a session the overlay from Story 2.2 shows only a plain box with «Økta di pågår» and a number: no modal scrim, no explanation, no stake, no buttons, no keyboard or screen-reader handling. Story 2.3 in `.docs/planning-artifacts/epics.md` (lines 693–716; FR-9, NFR-4, AD-9, AD-11, AD-20, UX-DR12, UX-DR22, UX-DR24) defines the real warning window.

**Approach:** Rebuild `extension/overlay/overlay.js`'s `warning` mode as a modal dialog in its closed shadow root: full-viewport scrim, `alertdialog` with the exact texts from the story, the seconds figure, «Avbryt økt» and a 36px close button that send `abortSession`, focus on the heading, Esc ignored, Tab trapped between the two buttons, and a live region for 10/5/0. Keep everything else in the overlay (guard, one listener, countdown math, `countdownExpired` once, `hide`).

## Boundaries & Constraints

**Always:**
- Overlay-only story: changes go in `extension/overlay/overlay.js`, `tests/overlay.test.js` and `test-setup/manual-test-plan.md`. `overlay.js` still imports nothing, inlines its strings (add `'abortSession'`; `tests/overlay.test.js` checks it equals `INTENTS.abortSession`), never reads `chrome.storage`, uses system fonts and inline SVG only, keeps the `globalThis` guard so a second injection adds no second `onMessage` listener, and keeps one shadow root (`attachShadow({ mode: 'closed' })` on a host appended to `document.documentElement`, host styled `all: initial`).
- Exact UI texts (bokmål, copy verbatim): heading «Økta di pågår»; line «Forlat siden innen 10 sekunder, ellers avbrytes økta.»; stake «+{gainMin} min til {buildingName} hvis du går tilbake» (e.g. «+25 min til naustet hvis du går tilbake»); domain line «{hostname} er på blokkeringslista.» (e.g. «youtube.com er på blokkeringslista.»); quiet button «Avbryt økt»; close button with accessible name «Lukk og avbryt økta» (`aria-label`, inline-SVG X marked `aria-hidden="true"`); live-region texts «10 sekunder igjen.», «5 sekunder igjen.», «0 sekunder igjen.». Values come only from the `showWarning` payload; if `gainMin` is not a finite number or `buildingName` not a non-empty string the stake line is omitted, and if `hostname` is not a non-empty string the domain line is omitted (no `undefined` text ever shown). Set texts with `textContent`, never `innerHTML` with payload data.
- Structure: a full-viewport fixed scrim (`inset: 0`, max `z-index`, Fjord Scrim `rgba(22,50,74,.95)`, receives pointer events so the page behind cannot be clicked) centring a dialog with `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby` → heading (`h2`, `tabindex="-1"`), `aria-describedby` → the line. DOM order like the mock: close button, heading + line, figure + stake + domain line, «Avbryt økt», then a visually hidden live region (`aria-live="assertive"`). The figure element is `aria-hidden="true"` (the live region speaks for it). Basic legible styles only (opaque Fjord Panel `#122a3e`, 1px hairline `#2c5470`, Frost Text `#eef3f6`, Mist Text `#b4c8d6`, gold `#e3b04b` stake, Soft Coral `#f0a090` figure, max-width 440px, 12px radius, 24px padding, system-ui; close button 36×36px top right; visible gold focus outline on both buttons).
- Countdown: figure = `ceil((deadline − Date.now()) / 1000)` clamped 0–10, refreshed by the existing ≤250 ms interval (so it changes once per second and a late window starts below 10); at 0 send `{ type: 'countdownExpired' }` once per deadline and keep showing 0 until the next command. A `showWarning` with the deadline already shown stays a no-op (no re-focus, no re-announce); a different deadline replaces the window. The live region gets «N sekunder igjen.» only when the shown figure becomes 10, 5 or 0, each at most once per deadline (a window shown at 7 announces 5 and 0 only).
- Buttons: a click (or Enter/Space on the focused button) on «Avbryt økt» or the close button sends `{ type: 'abortSession' }` at once through `chrome.runtime.sendMessage`, only while `chrome.runtime?.id` is set, errors and rejections swallowed. No confirmation, no local hide, no countdown change: until Story 2.6 the reply is `unknownEvent` and the countdown goes on. Each click sends once (repeat clicks send again; the reducer decides).
- Keyboard while the window is shown, via one capture-phase `keydown` listener on `globalThis` (added on show, removed on hide): focus moves to the heading on show; Escape → `preventDefault`, nothing else; Tab / Shift+Tab → `preventDefault` and focus moves between «Avbryt økt» and the close button only (from the heading or from anything outside the dialog: Tab → «Avbryt økt», Shift+Tab → close button; from one button → the other, both directions); Enter/Space when focus is not on one of the two buttons → `preventDefault` (so a reflex Enter does nothing). Key events are stopped from reaching the page (`stopImmediatePropagation`) while shown; default button activation still works.
- `hide` removes host, interval and the key listener. Other message types (`showAborted`, `showReminder`, unknown, `null`) are still ignored.
- Manual tests in Norwegian, new section `## Story 2.3: Varselvinduet over en blokkert side` with `### MT-2.3-NN` cases in the existing format (Krav / Steg / Forventet resultat), using sites from `test-setup/test-blocklist.md`; update the Story 2.2 note that calls the box a placeholder until 2.3.

**Never:** No ring, vignette, rise/pulse animation, narrow layout or reduced-motion rules (Story 2.4); no `showAborted`/reducer acceptance of `abortSession` (2.6); no leave rules (2.5); no reminder (2.7); no `chrome.runtime?.id` self-removal or other hardening (2.8); no warning sound. No changes to core, shell, manifest or `shared/`. No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| show | `showWarning {deadline: now+10000, hostname:'youtube.com', gainMin:25, buildingName:'naustet'}` | scrim + alertdialog (aria-modal, labelled by heading) with all five texts, figure 10, heading focused, live «10 sekunder igjen.» | — |
| late show | deadline now+6500 | figure 7; no «10» announcement; later 5 and 0 announced | — |
| tick | advance 1 s steps | 9, 8 …; live text changes only at 5 and 0 | — |
| expiry | reach 0, keep advancing | one `countdownExpired`; figure stays 0 | — |
| same deadline | second identical `showWarning` | same host, no new interval, focus/announce unchanged | — |
| missing data | no `gainMin`/`buildingName`/`hostname` | stake/domain lines omitted; heading, line, figure, buttons shown | — |
| abort click | click «Avbryt økt» or close | `{type:'abortSession'}` sent each click; window and countdown unchanged | rejection swallowed; no send if `runtime.id` gone |
| Esc | keydown Escape | `preventDefault`, window stays, nothing sent | — |
| Enter on heading | keydown Enter, focus on heading | `preventDefault`, nothing sent | — |
| Tab cycle | Tab from heading, Tab, Tab, Shift+Tab | «Avbryt økt» → close → «Avbryt økt» → close | — |
| hide | `hide` | host, interval and key listener removed; keys reach page again | — |
| other types | `showAborted`, `showReminder`, `null` | ignored | — |

</intent-contract>

## Code Map

- `extension/overlay/overlay.js` -- current minimal overlay (Story 2.2): `GUARD` on `globalThis`, inlined `SHOW_WARNING`/`HIDE`/`COUNTDOWN_EXPIRED`, `secondsLeft`, `sendExpired` (pattern for the abort send), `update` (250 ms interval), `remove`, `showWarning(deadline)` (needs the whole message now), one `onMessage` listener. Rewrite in place; keep its header comment style.
- `tests/overlay.test.js` -- fake DOM/chrome/clock harness `load()` that runs the source via `new Function('globalThis','document','chrome','setInterval','clearInterval','Date', SOURCE)`; helpers `message`, `advance`, `host`, `texts`. Extend the fake `element` with `addEventListener`/`dispatchEvent`-style click, `focus()` (track an `activeElement` on the shadow root and/or document), `removeAttribute` if needed; give the fake `globalThis` `addEventListener`/`removeEventListener` for the key listener. Existing assertions using `texts()` equal to `['Økta di pågår','10']` must be updated to the new text set. Keep the `import`/inlined-strings test and add `abortSession`.
- `tests/fakeDom.js` -- separate fake used by page tests; may be reused but not required.
- `extension/shell/effects.js:62-90` -- `overlayMessage` already adds `buildingName` (definite) to `showWarning`; payload also has `deadline`, `hostname` (matched entry), `gainMin`, `buildingType`, `minutes`, `required`. Read-only.
- `extension/shell/background.js:40-52` -- `onMessage` accepts any `INTENTS` type from content scripts and replies via the queue; `abortSession` is in `extension/core/reduce.js:23` `NOT_BUILT` → reply `unknownEvent`. Read-only.
- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/varselvindu.html:127-140,197-216,256-270` -- reference markup (close first, heading `tabindex=-1`, `aria-describedby` line, sr-only assertive live region, focus trap). Reference only.
- `test-setup/manual-test-plan.md:428-480` -- Story 2.2 section (note at :432 to update); append 2.3 section after it. `test-setup/test-blocklist.md` -- sites.

## Tasks & Acceptance

**Execution:**
- `extension/overlay/overlay.js` -- replace the plain box with the warning window per Always (texts, scrim, dialog semantics, buttons sending `abortSession`, focus, key handling, live region, cleanup on hide).
- `tests/overlay.test.js` -- extend the fake harness and cover every matrix row, plus: no `import`, `abortSession` string matches `INTENTS`, closed shadow root on `documentElement`, one listener after re-injection, scrim present and before the dialog, payload text never via `innerHTML`, no `chrome.storage` access in the source.
- `test-setup/manual-test-plan.md` -- update the Story 2.2 placeholder note; add `## Story 2.3: Varselvinduet over en blokkert side` with MT-2.3-01 window appears within 1 second of opening a blocked site with all texts (NFR-4), -02 the page behind cannot be clicked, -03 focus is on the heading and Enter does nothing, -04 Esc is ignored, -05 Tab/Shift+Tab cycle only between «Avbryt økt» and the close button, -06 a screen reader hears 10, 5 and 0 seconds only; note that «Avbryt økt»/close do nothing visible until Story 2.6 (reply `unknownEvent`, countdown goes on).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a running session in Chrome, when Ida opens `youtube.com` in the active tab, then within one second the dimmed page shows the dialog with «Økta di pågår», «Forlat siden innen 10 sekunder, ellers avbrytes økta.», the seconds figure, «+25 min til stabburet hvis du går tilbake» (for the building being built) and «youtube.com er på blokkeringslista.», and the page behind cannot be clicked.
- Given the window is shown, when Ida presses Enter, Esc or clicks «Avbryt økt»/close, then the countdown keeps running (abort arrives in Story 2.6) and at 0 the session ends as in Story 2.2.

## Spec Change Log

## Review Triage Log

### 2026-12-09 — Review pass
- verdicts: 33 findings — high 0, medium 4, low 19, false 9, maybe-false 1
- findings:
  - `[low]` `[patch]` (verification-gap) Enter/Space on the close button and Space on «Avbryt økt» are not pinned as unprevented — test extended for both buttons and both keys.
  - `[medium]` `[patch]` (verification-gap) live region is inserted already holding «10 sekunder igjen.», so screen readers may skip it — live region now mounted empty; announcements only from the interval tick; tests updated.
  - `[low]` `[reject]` (verification-gap) only keydown is stopped; keyup/keypress reach the page — page shortcuts on keyup are rare and the page is covered; spec prescribes one keydown listener.
  - `[low]` `[reject]` (edge) keyup/keypress not captured — same as above.
  - `[low]` `[reject]` (edge) page capture listeners registered on window before injection still run first — no guard possible from a content script injected later.
  - `[low]` `[patch]` (edge) wheel/touch scroll passes through the scrim — wheel and touchmove on the scrim now preventDefault (passive: false); test added.
  - `[low]` `[reject]` (edge) page fullscreen/top layer hides the window — needs fullscreen within the 10 s; top-layer handling belongs to 2.4/2.8 hardening.
  - `[low]` `[reject]` (edge) page removing the host leaves an invisible key trap — rare; overlay self-healing is Story 2.8.
  - `[medium]` `[patch]` (edge) first «10» announcement dropped — same root cause as the live-region row; same fix.
  - `[false]` `[reject]` (edge) throttled timer skips 5 — the window is only in the active tab, where the 250 ms interval is not throttled past one step per second.
  - `[false]` `[reject]` (edge) negative/fractional gainMin — gainMin is the validated session length (integer 10–240) from core.
  - `[false]` `[reject]` (edge) whitespace-only buildingName/hostname — names come from shared/text.js and hostname from the matched blocklist entry, which normalize forbids spaces.
  - `[low]` `[reject]` (edge) claim that key events are fully kept from the page — same root as keyup/earlier-listener rows.
  - `[false]` `[reject]` (edge) hide then same deadline re-announces — after hide the window is gone; a new window announcing again is correct.
  - `[low]` `[reject]` (blind) earlier page capture listeners see keys first — same as edge row; not guardable.
  - `[low]` `[reject]` (blind) keyup/keypress not intercepted — same as above.
  - `[low]` `[reject]` (blind) arrows/PageDown still scroll the page behind the 95% scrim — invisible, harmless; spec fixes which keys are prevented.
  - `[low]` `[patch]` (blind) wheel scroll passes through — same fix as edge row.
  - `[medium]` `[patch]` (blind) «10 sekunder igjen.» probably missed — same fix as live-region row.
  - `[low]` `[reject]` (blind) no recovery when page removes the host — Story 2.8.
  - `[false]` `[reject]` (blind) keys bypass the trap when focus is in an iframe — showing the window calls heading.focus(), which moves focus into the top document; the scrim blocks clicks back into iframes.
  - `[low]` `[reject]` (blind) focus not restored on hide — not in the story; after hide the user has stopped or left; extra state for little gain.
  - `[false]` `[reject]` (blind) fixed «10 sekunder» line wrong for a late window — the story mandates this exact text.
  - `[low]` `[patch]` (blind) manual plan gaps (MT-2.3-01 wikipedia step missing, MT-2.3-06 step 4 no expectation, 2.2 intro/«å lukke» wording) — steps and expectations added, wording fixed.
  - `[low]` `[reject]` (blind) fake DOM cannot prove native button activation, Spacebar branch, innerHTML on rendered DOM — test-harness limits; manual MT-2.3-05 covers activation.
  - `[low]` `[patch]` (blind) `:focus` shows the ring on mouse clicks — changed to `:focus-visible`.
  - `[low]` `[patch]` (intent) pointer blocking vs wheel scroll divergence — same fix as wheel rows.
  - `[maybe-false]` `[reject]` (intent) focus/keyboard in real Chrome only checked by manual tests — the story assigns these to MT-2.3-03/05; settle by running them.
  - `[medium]` `[patch]` (intent) live region F1 vs F2 — same fix as live-region row.
  - `[low]` `[reject]` (intent) NFR-4 timing only manual — the story assigns it to MT-2.3-01.
  - `[false]` `[reject]` (intent) Esc handling broader than plainest reading — consistent with the story and EXPERIENCE.md (page not interactive).
  - `[false]` `[reject]` (intent) texts only checked via fixture — producer payload is pinned by Story 2.2 tests (tests/effects.test.js, tests/reduce.test.js).
  - `[false]` `[reject]` (intent) deadlock note untested here — no effect handler changed; overlay messages go through onMessage, not an effect.

## Design Notes

- Key handling sits on `globalThis` in capture phase because events inside a closed shadow root are retargeted to the host; a listener there sees every key first and can keep page shortcuts (YouTube «k», Space-scroll) and Esc away from the page while the modal is up. `preventDefault` is applied only to Tab, Escape and non-button Enter/Space, so native button activation still fires `click`.
- The focus trap computes the next target itself instead of relying on DOM tab order, so focus that escaped to the page (a click on the scrim) is pulled back by the next Tab.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.3-01..06 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** The Story 2.2 placeholder box is replaced by the real warning window. It is a full-viewport Fjord Scrim that blocks clicks and wheel/touch scrolling, with an `alertdialog` (`aria-modal`, labelled by «Økta di pågår», described by «Forlat siden innen 10 sekunder, ellers avbrytes økta.»). The dialog shows the seconds figure, the stake «+{gainMin} min til {buildingName} hvis du går tilbake», the line «{hostname} er på blokkeringslista.», «Avbryt økt» and a 36px close button named «Lukk og avbryt økta». Both buttons send `abortSession` (reply `unknownEvent` until Story 2.6). Focus goes to the heading, Esc is ignored, a reflex Enter does nothing, and Tab/Shift+Tab cycle between the two buttons. A live region announces 10, 5 and 0 only. Countdown, `countdownExpired`-once and `hide` behave as before. No core, shell or manifest changes.

**Files changed:**
- `extension/overlay/overlay.js` -- warning window (scrim, dialog, texts, buttons, key trap, live region, scroll block).
- `tests/overlay.test.js` -- extended fake DOM; covers every matrix row and the review fixes.
- `test-setup/manual-test-plan.md` -- Story 2.3 section MT-2.3-01..06; Story 2.2 intro and note updated.

**Review findings:** 33 (high 0, medium 4, low 19, false 9, maybe-false 1) from four layers.
- **Patched (5 entries; medium 1, low 4):** live region mounted empty and announced from the tick; wheel/touchmove blocked on the scrim; `:focus-visible` ring; Enter/Space default-activation tests for both buttons; manual-plan gaps and wording.
- **Deferred:** none.
- **Rejected:** keyup/keypress and earlier page capture listeners (rare, not fully guardable); arrow-key scroll behind the scrim (harmless); fullscreen top layer and host removal (Story 2.8); focus restore on hide (not in story); fake-DOM limits and manual-only checks (story assigns these to the manual plan). False: throttled skip of 5, invalid gainMin/whitespace names (unreachable), re-announce after hide, iframe bypass, fixed «10 sekunder» line (mandated text), Esc breadth, fixture-only texts, deadlock note.

**Follow-up review recommended: false** -- patched entries: high 0, medium 1, low 4.

**Verification:** `npm test` -- 404 pass, 0 fail (403 before review fixes, 388 before this story). Matrix audit: every I/O row is covered by passing tests in `tests/overlay.test.js`.

**Residual risks:**
- MT-2.3-01..06 have not been run in Chrome (real focus in a closed shadow root, screen-reader announcements, 1 s appearance).
- Keyup/keypress and page listeners registered before the overlay can still see keys.
- «Avbryt økt» and the close button have no visible effect until Story 2.6.
