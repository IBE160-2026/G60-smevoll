---
title: 'Story 1.5: Byen HUD: start, stop and choose'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_revision: '85f4439576a3a03a6de11095ceffdb6be7657cd3'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/DESIGN.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The Byen tab has an empty `#hud` slot: Ida cannot start, stop or choose after a session, and the tab title never shows the session state. Story 1.5 in `.docs/planning-artifacts/epics.md` (lines 375–423) defines the HUD and the titles.

**Approach:** Add a HUD view (`extension/pages/app/hud.js`) with pure helpers (state → view model, HTML, clock format, tab title, domain list) and a small DOM binder that renders from each storage snapshot, ticks the countdown and title once per second, and sends intents with `chrome.runtime.sendMessage`. Register it in `app.js`, style it in `app.css`, unit-test the pure parts, extend the manual test plan.

## Boundaries & Constraints

**Always:**
- UI texts exactly as in the story (Norwegian, *du*, no exclamation marks). Per phase (`p = progress[activeMode]`, `req = requiredMinutes(p.pick)`, `def = buildingName(p.pick,'definite')`, `disp = buildingName(p.pick,'display')`, `L = settings.lengthMin`):
  - **first use** (`phase` `idle`, `p.finished` empty, `p.minutes` 0): headline «Øya di»; figure «0» unit «/ 60 min» (`req`); bar; lead «Hver fullførte økt gir fokusminutter. Når bygget er ferdig, står det på øya.»; primary «Start økt» / «+L min til def»; note «Ingen oppsett trengs. D blokkeres under økta. Du kan endre lista senere.» with D = `blocklist` joined (`a`, `a og b`, `a, b og c`). Empty blocklist: the middle sentence is left out.
  - **idle** (otherwise): headline «disp under bygging»; figure `p.minutes` unit «/ req min»; bar; primary «Start økt» / «+L min til def».
  - **running**: headline «Økt pågår»; figure clock of `session.endsAt − now` unit «igjen»; lead «Når tiden er ute, får def S min. Blokkerte sider gir et varsel med 10 sekunder til å snu.» (S = `session.lengthMin`); no primary; «Stopp økt» (`.btn-stop`).
  - **choice**: headline «Økta er ferdig»; figure `p.minutes` unit «/ req min»; bar; gold note «+G min til def» (G = `lastChoice.gainMin`, fallback `L`); primary «Ny økt» / «+L min til def»; secondary «Ta pause · B min» (B = `settings.breakMin`).
  - **break**: headline «Pause»; figure clock of `breakEndsAt − now` unit «igjen»; lead «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.»; primary «Start økt nå» / «+L min til def».
- Clock: `s = ceil(ms/1000)`, `m:ss` below 3600 s, else `h:mm:ss`; never negative (`remainingMs`).
- Tab title (`document.title`): «Focus App · Byen» in idle/first use/unknown; running «N min igjen · Focus App» with `N = ceil(ms/60000)` while `ms ≥ 60000`, else «N sek igjen · Focus App» with `N = ceil(ms/1000)`; choice «Økta er ferdig · Focus App»; break «Pause · N min igjen · Focus App» with `N = ceil(ms/60000)`.
- Buttons are `<button type="button" data-intent="…">`; one delegated click listener on `#hud` sends `{ type }` (`startSession`, `stopSession`, `chooseBreak`) via `chrome.runtime.sendMessage`. Any reply (incl. `{ ok:false }`) is ignored; a thrown/rejected send is `console.error`-logged only. No confirmation, no optimistic UI change.
- Bar: `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="req" aria-valuenow="p.minutes" aria-labelledby="hud-title">` with one `.bar-fill` at `min(100, minutes/req·100)%` width (House White), shown in first use, idle and choice. Headline is `<h1 id="hud-title" class="t-headline">`.
- The ticking figure lives in an element with `aria-live="off"` so the polite HUD does not announce every second. The HUD's markup is only replaced when it changes apart from the clock text; the per-second tick updates just the clock text and the title, so keyboard focus survives heartbeat snapshots.
- Primary and secondary buttons full-width in the HUD (`.hud .actions` column, 10px gap). DOM order: headline, figure, bar, gain note, lead, actions, note, stop. All text escaped before insertion.
- Pages import only `shared/`, `pages/shared/`, own folder and `core/buildings.js` (dependency test). No storage writes from pages.

**Never:**
- No «+N min siden sist» note, three-part bar colours, ring, island, `markSeen` or summary plate (Story 1.6). No sound (1.7), resume note «Fortsatte etter pause i Chrome» (1.8), picker/streak (Epic 3), corner-timer or blocking notes (Epic 2). No icon badge, popup or notification. No changes to `core/`, `shell/`, `shared/`, manifest or `sprint-status.yaml`. No inline scripts/styles. No focus moves.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First use | `initialState()` | first-use model, note lists the four default domains as «youtube.com, tiktok.com, instagram.com og reddit.com» | — |
| Edited list | blocklist `['a.no']` / `['a.no','b.no']` / `[]` | «a.no blokkeres» / «a.no og b.no blokkeres» / middle sentence omitted | — |
| Idle progress | minutes 35, finished [] | «Stabbur under bygging», «35», «/ 60 min» | — |
| Idle after finish | minutes 0, finished [1] | idle (not first use), «0» | — |
| Running | `endsAt = now + 1 500 000` | figure «25:00», title «25 min igjen · Focus App», only Stopp økt button | — |
| Last minute | remaining 59 001 ms / 60 000 ms | title «60 sek igjen» / «1 min igjen» | — |
| Long session | remaining 3 600 000 ms | «1:00:00» | — |
| Past end | `endsAt < now` | «0:00», «0 sek igjen · Focus App» until next snapshot | clamped |
| Choice | minutes 25, gainMin 25, breakMin 5 | «Økta er ferdig», «+25 min til stabburet», «Ny økt», «Ta pause · 5 min» | `lastChoice` null → `lengthMin` |
| Break | `breakEndsAt = now + 192 000` | «3:12», title «Pause · 4 min igjen · Focus App», «Start økt nå» | — |
| Missing state | snapshot without `phase`/`progress` | HUD emptied (hidden), title «Focus App · Byen» | — |
| Rejected intent | reply `{ok:false,reason:'wrongPhase'}` | nothing shown, HUD unchanged | ignored |
| Send fails | `sendMessage` rejects | nothing shown | `console.error` |
| Escaping | domain `<b>x</b>` | rendered as text | escaped |

</intent-contract>

## Code Map

- `extension/pages/app/app.html` -- frame from 1.4; `#hud` is `section.panel.hud[aria-live=polite]`, empty → hidden by `.hud:empty`. Keep unchanged (title tag stays «Focus App · Byen»; `tests/contracts.test.js` and `tests/appFrame.test.js` assert it).
- `extension/pages/app/app.js` -- `views` array, each view called per snapshot in try/catch. Add the HUD view.
- `extension/pages/shared/snapshot.js` -- `subscribe`, `remainingMs(endAt, now)`, `everySecond(cb)` (returns stop) -- reuse.
- `extension/shared/text.js` -- `buildingName(type, form)`; `extension/core/buildings.js` -- `requiredMinutes(type)` (allowed page import).
- `extension/shared/messages.js` -- `INTENTS` names to send.
- `extension/core/reduce.js:146-163` -- read-only evidence: `session = { startedAt, lengthMin, endsAt, resumed }`, `lastChoice = { gainMin, finishedTypes }`, `breakEndsAt` ms; stop returns to idle with progress unchanged; rejections reply `{ ok:false, reason }`.
- `extension/shell/background.js` -- `runtime.onMessage` takes `{ type }` intents, replies via queue.
- `extension/pages/shared/theme.css` -- `.t-headline`, `.t-figure`, `.btn*`, `.btn-sub` exist; `extension/pages/app/app.css` -- `.hud` flex column, 16px gap, 360px; add HUD internals here.
- Mockup `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/hovedvisning.html` lines 51–72, 340–370 -- reference CSS/markup (figure unit 17px/500 muted, bar 8px hairline track 4px radius, `.note` 14px muted, gain note gold 600). Story texts win over mockup texts.
- `tests/dependencies.test.js`, `tests/storageWrites.test.js` -- must keep passing.
- `test-setup/manual-test-plan.md` -- Norwegian, `### MT-<story>-NN — title` with **Krav**, **Steg**, **Forventet resultat**.

## Tasks & Acceptance

**Execution:**
- `extension/pages/app/hud.js` -- export pure `joinDomains(list)`, `formatClock(ms)`, `tabTitle(snapshot, now)`, `hudModel(snapshot, now)` (null when state missing), `hudHtml(model, clockText)`; export `createHudView({ root, doc, send, everySecond })` returning `(snapshot) => void` that keeps the latest snapshot reference, rebuilds markup only on change, ticks clock + title each second, and binds one delegated click listener -- the HUD.
- `extension/pages/app/app.js` -- create the HUD view with `document.getElementById('hud')`, `document`, a `send` wrapping `chrome.runtime.sendMessage` with logged catch, and `everySecond`; push it into `views`.
- `extension/pages/app/app.css` -- `.figure` (baseline flex, 8px gap) + `.figure-unit`, `.bar`/`.bar-fill`, `.lead` (muted), `.note` (14px muted), `.gain-note` (label 600 gold), `.actions` (column, 10px gap, buttons full width).
- `tests/hud.test.js` -- every I/O matrix row via the pure functions; exact story strings per phase; no exclamation marks in any rendered text; button `data-intent`s per phase; `createHudView` with a fake root/doc and mocked timers: markup not replaced on unchanged snapshot, clock/title tick, click on `[data-intent]` sends `{ type }`, rejected reply leaves markup.
- `test-setup/manual-test-plan.md` -- `## Story 1.5` with MT-1.5-01 two clicks to running, -02 stop without confirmation, -03 choice → pause → idle, -04 «Start økt nå» during pause, -05 tab titles, -06 keyboard-only HUD (Norwegian).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a fresh install, when the icon is clicked and then «Start økt» is clicked, then a session runs with «Økt pågår» and the countdown, and «Stopp økt» returns at once to the same first-use HUD (MT-1.5-01/02).
- Given a completed session, when «Ta pause · 5 min» is chosen and the break ends, then the HUD shows idle without a click, and the titles follow the table above (MT-1.5-03..05).
- Given the keyboard only, when tabbing after the top bar, then every HUD button is reached in reading order and acts on Enter/Space (MT-1.5-06).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 30 findings — high 0, medium 1, low 20, false 9, maybe-false 0
- findings:
  - `[medium]` `[patch]` (verification-gap) nothing runs `pages/app/app.js`, so a dropped HUD view, wrong root id or broken `send` would pass `npm test` — added `tests/app.test.js`: imports the real `app.js` with fake `chrome`/`document`, asserts «Øya di» in `#hud`, `{ type: 'startSession' }` reaches `chrome.runtime.sendMessage`, a rejecting send is only logged.
  - `[low]` `[reject]` (verification-gap) break title reads «Pause · 0 min igjen» after `breakEndsAt` until the tick — the `break` alarm is armed at `breakEndsAt` (`shell/timers.js:19-52`), so the window is a moment; a separate branch adds complexity.
  - `[false]` `[reject]` (intent) empty-blocklist note is a new wording — with any non-empty list (incl. the defaults) the text is exactly the story's; the story gives no wording for an empty list, and leaving out the sentence adds no text.
  - `[false]` `[reject]` (intent) gain-note fallback deviates from `lastChoice.gainMin` — `completeSession` always sets `lastChoice` before `choice` (`core/reduce.js:94`); the fallback is unreachable defensive code and renders the same number.
  - `[false]` `[reject]` (intent) gain note names the current pick, not a just-finished building — in Epic 1 the finishing loop keeps `progress.pick` (`core/reduce.js:80-87`), so the current pick is the same building type; picking another arrives in Epic 3.
  - `[low]` `[reject]` (intent) user-facing surface (layout, keyboard, real round trip) checked only by manual cases — no browser in the test stack; MT-1.5-01..06 are what the story's AC asks for; `tests/app.test.js` now covers the page wiring.
  - `[low]` `[reject]` (blind) choice after finishing a building shows the carried minutes («15 / 60 min») and nothing says it finished — the story defines the choice figure as the current minutes; Story 1.6 shows carried minutes as new gold progress and Epic 3 adds the finished view.
  - `[low]` `[reject]` (blind) a phase change drops keyboard focus to body — the spec and UX forbid the app moving focus; Chrome keeps the sequential focus navigation starting point, so Tab continues in the HUD.
  - `[low]` `[reject]` (blind) missing `settings` fields would render «undefined» — `settings` is always written by `initialState()` and the schema reset; guards add branches for an unreachable state.
  - `[low]` `[reject]` (blind) countdown sits at 0:00 for up to 30 s — `end`/`break` alarms fire at the stored end time; 30 s is only the heartbeat fallback.
  - `[false]` `[reject]` (blind) running and break title rules differ, «60 sek» at 59 001 ms — these are the story's rules (seconds only in running's last minute, break in minutes); 60 matches the clock «1:00» from the same ceil.
  - `[low]` `[reject]` (blind) progress bar lacks `aria-valuetext` — would add UI text the story does not have; Story 1.6 owns the bar's semantics.
  - `[low]` `[reject]` (blind) the whole HUD is re-announced on phase change — `aria-live="polite"` on the HUD is mandated; phase changes are what should be announced, the ticking clock is silenced.
  - `[low]` `[reject]` (blind) CSS hard-codes 17px, 8px, 10px — DESIGN.md states these literally and no matching tokens exist; adding tokens is out of proportion.
  - `[false]` `[reject]` (blind) double click sends two intents and may start then stop — the second is rejected `wrongPhase` with no error, as the story requires; «Ny økt» (top of actions) and «Stopp økt» (after the lead) are not at the same spot.
  - `[low]` `[reject]` (blind) error handling duplicated in `send` and the HUD — harmless defence in depth; both paths are tested now.
  - `[low]` `[reject]` (blind) null paths of `hudModel` (no session, unknown pick, demo mode) untested — the same guards are tested via `tabTitle` and `missing state`; low value.
  - `[low]` `[reject]` (blind) fake DOM hides real `closest()`/parsing — real `closest()` matches the button from a nested span natively; MT-1.5-01/06 click the real buttons.
  - `[low]` `[reject]` (blind) manual plan misses custom blocklist, hour-long session, zoom of HUD — blocklist editing and settings arrive in Epics 2/4; h:mm:ss is unit-tested; MT-1.4-03/04 cover widths and zoom of the world.
  - `[false]` `[reject]` (blind) reviewed diff omits the spec — the spec is intentionally kept out of the code diff.
  - `[false]` `[reject]` (edge) «Stopp økt» at 0:00 discards a finished session — the queue ticks before every event (`shell/queue.js:15-16`), so the session completes first and `stopSession` is rejected `wrongPhase`.
  - `[low]` `[reject]` (edge) `lastChoice.finishedTypes` ignored, «0 / 60» after finishing — same as the blind finished-building row.
  - `[false]` `[reject]` (edge) idle after finishing says «Stabbur under bygging» for a finished stabbur — the finishing loop keeps the pick, so a new stabbur is under construction.
  - `[low]` `[reject]` (edge) break title «Pause · 0 min igjen» until the tick — same as the verification-gap row.
  - `[low]` `[reject]` (edge) missing or non-finite `lengthMin`/`breakMin` — same as the blind settings row.
  - `[low]` `[reject]` (edge) `session.lengthMin` missing — the reducer always writes it (`core/reduce.js:150`).
  - `[low]` `[reject]` (edge) demo mode labels say «min» for seconds — demo mode arrives in Epic 5; `setDemoMode` is rejected `unknownEvent` now.
  - `[low]` `[reject]` (edge) focus drops after Enter on a phase-changing button — same as the blind focus row.
  - `[false]` `[reject]` (edge) missing `#hud` throws at load — `#hud` is static in `app.html`, asserted by `tests/appFrame.test.js`.
  - `[low]` `[reject]` (edge) `everySecond` stop is discarded — the view lives for the page's lifetime and is created once.

## Design Notes

- Re-render guard: build markup with an empty clock as the comparison key; if equal to the last key, only update the `[data-clock]` text. Heartbeat ticks write `lastSeen` every 30 s, so a naive re-render would drop focus from «Stopp økt».
- The view holds a reference to the latest snapshot only to recompute the countdown; it never edits or caches derived state (AD-1/AD-4).
- The bar appears in choice too (mockup); Story 1.6 adds the seen/new/pending segments and the bar in running.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.5-01..06 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Built the Byen HUD (FR-1, FR-4, FR-6, FR-22, AD-4, AD-11, UX-DR8/9/21/22/24). The panel shows first use («Øya di», blocklist-built note), idle («Stabbur under bygging»), running («Økt pågår», countdown, «Stopp økt»), choice («Økta er ferdig», «Ny økt», «Ta pause · 5 min») and break («Pause», «Start økt nå»), with numbers and building names from state and the story's texts verbatim. Buttons send `startSession`/`stopSession`/`chooseBreak`; replies are ignored and the next snapshot redraws. The tab title follows the story's table. Markup is only replaced when it changes apart from the clock, so focus survives the 30 s heartbeat; the ticking figure is `aria-live="off"`.

**Files changed:**
- `extension/pages/app/hud.js` -- pure helpers (`joinDomains`, `formatClock`, `tabTitle`, `hudModel`, `hudHtml`) and the DOM binder `createHudView`.
- `extension/pages/app/app.js` -- registers the HUD view; `send` wraps `chrome.runtime.sendMessage` and logs failures.
- `extension/pages/app/app.css` -- figure, unit, bar, lead, note, gain note, full-width action stack.
- `tests/hud.test.js` -- every I/O matrix row, exact strings per phase, binder with fake DOM and mocked timers.
- `tests/app.test.js` -- loads the real `app.js` with fake globals (review patch).
- `test-setup/manual-test-plan.md` -- MT-1.5-01..06 (Norwegian).

**Review findings:** 30 (high 0, medium 1, low 20, false 9).
- **Patched:** 1 medium -- `app.js` wiring had no test; `tests/app.test.js` added.
- **Deferred:** none.
- **Rejected:** the rest, each with its reason in the triage log -- transient 0:00/«0 min» until the end alarm's tick, carried minutes after a finished building (story-defined; 1.6/Epic 3), focus after phase change (app must not move focus), unreachable missing settings/lengthMin, aria-valuetext (new text), whole-HUD announcement (mandated), hard-coded DESIGN.md sizes, duplicated error handling, test-depth and manual-plan gaps, demo labels (Epic 5), undisposed interval; false: title rules (story-defined), double click (rejected by design), stop at 0:00 (queue ticks first), finished pick headline, missing `#hud`, empty-blocklist and fallback wording, current-pick naming, spec outside diff.

**Follow-up review recommended: false** -- patched entries: high 0, medium 1, low 0.

**Verification:** `npm test` -- 187 pass, 0 fail. Matrix audit: every I/O matrix row is covered by a passing test in `tests/hud.test.js`.

**Residual risks:**
- Nothing was run in Chrome; MT-1.5-01..06 must be run by the group.
- After a phase change triggered from the keyboard, the focused button is replaced; focus relies on Chrome's focus navigation starting point.
- The «Stopp økt» margin (28px) adds to the HUD's 16px gap (~44px), as in the mockup.
- When Epic 3 lets the pick change after a finished building, the choice gain note should be revisited (it names the current pick).
