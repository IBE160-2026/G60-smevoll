# Epic 1 Context: A focus session that builds the first stabbur

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Ida installs the Chrome extension, opens the single Focus App tab and starts a 25-minute session in two clicks with no setup. The session runs in real time in the service worker, survives Chrome closing or the PC sleeping, and can be stopped. On completion the end sound plays, the tab title changes, and the minutes show up exactly on the stabbur under construction on the island (ring and bar), after which she chooses a new session or a break. The epic also lays the foundation every later epic builds on: the scaffold, the pure reducer with its state/events/effects/messages, the service-worker shell, the design tokens and the shared island renderer.

## Stories

- Story 1.1: Install and open the Focus App tab
- Story 1.2: Session rules in the core reducer
- Story 1.3: The service worker runs sessions in real time
- Story 1.4: Byen's frame: tokens, fonts, buttons and top bar
- Story 1.5: Byen HUD: start, stop and choose
- Story 1.6: The island with the stabbur under construction
- Story 1.7: The end-of-session sound
- Story 1.8: The session survives Chrome closing and sleep

## Requirements & Constraints

- Start: at most two clicks from the toolbar icon (icon opens/focuses the one Focus App tab; second click starts). Only one session at a time. Defaults 25 min session / 5 min break (settings UI comes in Epic 4).
- Completion adds exactly the session length to the building under construction, never more however late detected; visible next time the tab is shown. Finishing loop with carry-over (Stabbur = 60 min; all six types exist in the table).
- End-of-session choice waits with no time limit; break counts real time even while Chrome is closed; nothing starts automatically when a break ends.
- Stop early: immediate, no confirmation, no minutes, no streak date, no choice afterwards.
- Chrome close / crash / sleep during a session pauses it (remaining time kept) and resumes automatically; a resumed session counts for the local day it ends.
- Everything local (`chrome.storage`), no login/server; progress survives browser restart. Tab opens and is usable within 1 second.
- Focus minutes are the only progress unit; no currencies, confetti, badges, notifications or celebratory sounds beyond one short end tone.
- Core rules are unit-tested with `node:test` (fixed `now` values, TZ Europe/Oslo); browser behaviour goes into `test-setup/manual-test-plan.md` (ID, requirement, steps, expected), growing with each story.

## Technical Decisions

- **Stack:** Manifest V3, `minimum_chrome_version` 158, ES2022 modules, no build step, no runtime deps; module service worker `shell/background.js`. Node 26 LTS for tests only. Permissions exactly `storage, alarms, tabs, scripting, webNavigation, offscreen`, host `<all_urls>`; no `content_scripts`, no `web_accessible_resources`, no `default_popup`.
- **Layout & dependency rules:** `core/` → `core/` only; `shared/` → nothing; `shell/` → `core/`, `shared/`; `pages/` → `shared/`, `pages/shared/`, and only `core/buildings.js|blocklist.js|streak.js|time.js` (never `core/reduce.js`); `overlay/overlay.js` → nothing. Enforced by a unit test.
- **Single writer:** only `shell/` writes storage. Pages read a full snapshot of both areas at load and on every `storage.onChanged`, keep no state copy, and send intents `{ type, ...payload }` that reply `{ ok: true }` or `{ ok: false, reason }`.
- **Pure reducer:** `reduce(state, event, now) → { state, effects, result }`; never throws, never mutates input, no `chrome`/`Date.now()`/timers/DOM. Rejection reasons, checked in order: `unknownEvent` → `wrongPhase` → `invalidPayload` → `outOfRange` (constants in `shared/messages.js`). Intents from later epics are rejected `unknownEvent` for now; `pageShown`/`tabRemoved` accepted as no-ops.
- **Lifecycle:** `idle→running` (startSession), `running→idle` (stop), `running→choice` (tick at `endsAt`), `choice→running`, `choice→break` (chooseBreak), `break→running`, `break→idle` (tick at `breakEndsAt`). Anything else `wrongPhase`, no change.
- **Stored state:** exact AD-6 keys via `shared/storageKeys.js` and `initialState()` in `core/state.js` (`SCHEMA_VERSION` 1; mismatch at startup resets to `initialState()`). `warning` in `storage.session`, everything else in `storage.local`. Progress is per mode `progress[activeMode]` = `{ minutes, finished[], pick, pickLocked, streakDates[], seen{finishedCount, minutes} }`.
- **Time:** store end times (`session.endsAt`, `breakEndsAt`) in wall-clock ms; views compute remaining time. Tick order: gap (> 45 000 ms while running → shift `endsAt`, `resumed = true`, clear warning + `hideAll`, `checkActiveTab`) → `lastSeen = now` → warning → completion. Breaks never shifted. `unitMs(demo)` 60 000 / 1 000. End sound only if detected within 45 000 ms of the end time.
- **Shell queue:** one promise chain per event: load both areas → reduce `tick` → reduce event → save (≤ one `set` per area) → arm timers → run effects in order → reply. Timers: `end`, `break`, `warning` alarms (+ `setTimeout`) and `heartbeat` (`periodInMinutes: 0.5`); every firing is a `tick`. `startup` enqueued on every worker start. All listeners registered synchronously at top level, static imports only; failed Chrome calls logged to console and the queue continues.
- **Effects** (fixed list in `core/effects.js`): `overlay`, `hide`, `hideAll`, `checkActiveTab`, `playSound`, `openFullscreen`, `focusApp`. In this epic only `focusApp` and `playSound` do real work; the rest log and return until Epics 2/4.
- **Sound:** all audio through one on-demand offscreen document (`AUDIO_PLAYBACK`, `chrome.runtime.getContexts` check to avoid duplicates); `end` is a short Web Audio tone, no file. Messages to it carry `target: 'offscreen'`.
- **Conventions:** camelCase files; building types numbers 1–6 in data, Norwegian names (display, indefinite, definite forms) only in `shared/text.js`; core returns no display strings; instants `…At` ms, durations `…Min`/`…Ms`, days local `YYYY-MM-DD`. Only Byen sends `markSeen` with the values it just drew.

## UX & Interaction Patterns

- All UI text Norwegian bokmål, *du*, short neutral sentences, no exclamation marks, exact numbers, definite building names in running text («stabburet»). Never shame or reward.
- Design tokens from DESIGN.md frontmatter as CSS custom properties; `tabular-nums` on body; self-hosted Familjen Grotesk (500–700, from `ux-designs/.../mockups/fonts/`) for figures, headings and wordmark only; system UI for the rest. Mock references: `mockups/hovedvisning.html`.
- Buttons: primary (gold, 13px second line stating the gain, e.g. «Start økt / +25 min til stabburet»), secondary («Ta pause · N min»), stop («Stopp økt», 28px below content), disabled. 2px gold focus ring, 3px offset. No confirmation dialogs; at most one primary per state.
- Top bar 64px with hex wordmark, «Focus App», and only the «Byen» tab (`aria-current="page"`); no streak, badge or future tabs yet.
- HUD panel (360px, top-right, `aria-live="polite"`) states: first use, idle, idle with new progress («+N min siden sist», once), running (remaining time, «Stopp økt», optional «Fortsatte etter pause i Chrome»), choice («Ny økt» + «Ta pause · N min»), break («Start økt nå»). Rejected intents show no error.
- Island (`pages/shared/island.js`, reused later by the full-screen window): SVG hex tiles, non-interactive, `role="img"` with text alternative. Under-construction stabbur lifts 14px, solid part clipped exactly to `minutes/required`, rest a dashed ghost with scaffolding.
- Three-part ring and bar: seen (House White), new (Live Gold, animates in 1.4s after 0.5s when visible, then `markSeen`), pending session (thin gold). Bar is a real `progressbar`. City summary plate bottom-left.
- Tab titles: «Focus App · Byen», «N min igjen · Focus App» (seconds in last minute), «Økta er ferdig · Focus App», «Pause · N min igjen · Focus App». The app never moves focus.
- Responsive: column below 1000px, top bar wraps below 620px, usable at 200% zoom; full keyboard use; `prefers-reduced-motion` shows final states at once.

## Cross-Story Dependencies

- 1.1 (scaffold, contracts, `initialState`, messages, events/effects lists) precedes everything. 1.2 (reducer) precedes 1.3 (shell) and the gap/sound rules in 1.7–1.8. 1.4 (frame + storage snapshot module) precedes 1.5 (HUD) and 1.6 (island).
- Later epics plug into this foundation: Epic 2 fills `overlay`/`hide`/`hideAll`/`checkActiveTab` handlers and adds the Blokkeringsliste tab; Epic 3 adds the remaining five forms, picker and streak in the top bar; Epic 4 adds Innstillinger and reuses `island.js` for the full-screen window; Epic 5 uses `activeMode` and `unitMs(true)`. Keep the AD-6 shape, message contract and dependency rules intact.
