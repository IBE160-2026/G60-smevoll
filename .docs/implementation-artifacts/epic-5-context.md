# Epic 5 Context: Demo mode and hand-in

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The group, and the examiner on their own, can show a full session and a finished building in about a minute on a separate demo city, and turning demo mode off brings back the real city and streak unchanged. The epic then makes the repo ready to hand in: stored state that survives later updates (`core/migrate.js`), a Norwegian README with «Load unpacked», the test setup with a test blocklist, the complete manual test plan (including the packed-build demo-timing check) and the `v1.0.0` git tag. The course is graded, so every behaviour must be demonstrable without keys, accounts or help from the group.

## Stories

- Story 5.1: Demo time and a separate demo city in the core
- Story 5.2: Demo mode in the app
- Story 5.3: Stored state survives updates after hand-in
- Story 5.4: Ready to hand in

## Requirements & Constraints

- Demo mode is turned on and off from an out-of-the-way setting, only while no session, break or end-of-session choice is in progress (`idle` only).
- In demo mode 1 real second counts as 1 minute for session lengths, break lengths and focus minutes (25-minute session takes 25 s; a Stabbur about a minute). The 10-second warning countdown still runs in real time.
- Demo data is separate: demo minutes never reach the real city; turning demo off brings back the real city and streak exactly as they were. The demo city keeps its progress between toggles until reset with a control next to the demo setting, possible only with demo on and in `idle`. Demo sessions never count for the streak, so the demo streak shown is always 0.
- Settings and blocklist are shared by both modes.
- Testing: session, city, streak and demo rules (FR-4, FR-6, FR-7, FR-14 to FR-22) are covered by `node:test` unit tests with a fixed `now` (TZ Europe/Oslo from `tests/setup.js`); blocking and settings (FR-1 to FR-3, FR-5, FR-8 to FR-13) by the documented manual test plan in `test-setup/manual-test-plan.md`.
- Hand-in: no keys, accounts, server or paid service; nothing about browsing is stored; README in bokmål; manual test plan with coverage tables and an SM-1 results section; packed-build demo-timing check is not passed without a measurement.

## Technical Decisions

- **Pure core (AD-2):** every decision about phase, minutes, buildings, streak and demo mode is made in `core/reduce.js`, `reduce(state, event, now) → { state, effects, result }`, never throwing or mutating input. Core imports only `core/`.
- **Demo scaling (AD-4):** `unitMs(demo)` in `core/time.js` (1 000 or 60 000 ms per minute) is the only place minute length is chosen. The warning countdown is always 10 000 ms real time. The gap rule (45 s) and the late-sound rule (45 s) stay in real time; a demo Chrome close shorter than 45 s is not detected, and this is accepted.
- **State (AD-6):** `activeMode: 'real' | 'demo'` and `progress: { real: Progress, demo: Progress }` in `storage.local`, already in `initialState()` since Epic 1.
- **Split progress (AD-7):** the reducer reads and writes only `progress[activeMode]`. `setDemoMode` is accepted only in `idle`; `resetDemo` only in `idle` with `activeMode` `'demo'`. Rejections use the shared reason constants (`wrongPhase`, `invalidPayload`).
- **Intents (AD-11):** `setDemoMode { mode }` and `resetDemo` are view → shell intents; pages get only `{ ok }` replies and read state from `chrome.storage` plus `storage.onChanged`. Only the service worker writes storage (single writer).
- **Versioning (AD-17):** `SCHEMA_VERSION` in `core/state.js` is raised with any AD-6 change. Before the tag a mismatch resets to `initialState()`; after the tag the shell runs `core/migrate.js` (`migrate(stored, fromVersion)`, pure, one step per version, `initialState()` when there is no path).
- **Hand-in:** the tag is `v` + `manifest.version` (`v1.0.0`).

## UX & Interaction Patterns

- «For presentasjon» is the last section of Innstillinger: explanatory text above a «Demomodus» switch (native checkbox with `role="switch"`), then «Nullstill demobyen» only while demo mode is on. No confirmation dialogs.
- Outside `idle` both controls are disabled with «Kan endres når ingen økt eller pause pågår.» linked by `aria-describedby`.
- In demo mode the top bar shows the pill badge «Demomodus · 1 sek = 1 min» (transparent, gold text) on every view, and the streak reads «0 dager på rad». Byen, the HUD, overlays and the full-screen window draw the demo city.
- Timers count real time from `session.endsAt`; gains and lengths are shown in focus minutes («+25 min til stabburet», «Ta pause · 5 min»).
- Copy: bokmål, *du*, short neutral sentences, no exclamation marks. Focus ring 2px gold, targets at least 24×24 px.

## Cross-Story Dependencies

- 5.1 (core rules) comes before 5.2 (UI); 5.2 only sends the intents and reads storage.
- Views from Epics 1–4 already read `progress[activeMode ?? 'real']`, and the full-screen window already uses `unitMs`.
- 5.3 changes the shell's startup handling from Story 1.3.
- 5.4 completes the manual test plan and test blocklist begun in Epics 1–4 and depends on 5.1–5.3 for the demo flow, migration and tests.
