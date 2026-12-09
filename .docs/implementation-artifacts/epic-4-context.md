# Epic 4 Context: Settings and timer displays

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Ida sets the app up the way she works in a third top-bar view, «Innstillinger»: session and break lengths, the end sound, the warning sound and how the timer is shown while a session runs. The corner timer follows her from tab to tab, and the full-screen timer window shows the island growing live on a second monitor. Epics 1–3 ran on the fixed 25/5 defaults with the time shown only in Byen and the tab title. This epic makes the rhythm and the signals hers, while keeping every write in the service worker and every rule in the pure core.

## Stories

- Story 4.1: Set session and break lengths
- Story 4.2: Sound switches
- Story 4.3: The corner timer
- Story 4.4: The full-screen timer window

## Requirements & Constraints

- Lengths: defaults 25 and 5 minutes. Session length is whole minutes 10–240, break length whole minutes 1–60. A length change applies from the next session or break, never to the running one.
- Timer display: `'corner'` (default), `'fullscreen'` or `'hidden'`. End sound on by default; warning sound off by default and must never feel like a reward for triggering the warning.
- `timerDisplay`, `sound` and `warningSound` apply immediately. With sound off and the timer hidden, only the tab title signals the end; sound is never the only signal.
- Every setting is saved as soon as it changes: no Save button, no confirmation dialog, a short «Lagret» next to the field. Out-of-range values show an inline message and keep the last valid value.
- Settings and blocklist are shared between real and demo mode; only progress is split by mode.
- Testing: reducer rules get `node:test` tests with a fixed `now` (TZ Europe/Oslo from `tests/setup.js`). Settings and timer-display behaviour in the browser goes into `test-setup/manual-test-plan.md` (FR-2, FR-3, FR-5 cases).

## Technical Decisions

- **Single writer:** only the service worker writes `chrome.storage`. Views send `updateSettings` and read `chrome.storage` plus `storage.onChanged`; they keep no copy of state and never receive state in messages.
- **`updateSettings`:** a partial payload merged into `settings`, accepted in every phase, never `wrongPhase`. All five fields are validated in Story 4.1 so later stories add only UI and effects. All-or-nothing: any bad field rejects the whole payload. A well-typed value outside its set → `outOfRange`; wrong type, missing value, unknown field or empty payload → `invalidPayload`. A rejected intent changes nothing. Reasons are constants in `shared/messages.js`.
- **Effects of settings (AD-15):** a real `timerDisplay` change while `running` emits `checkActiveTab`, plus `openFullscreen` when switching to `'fullscreen'`; no such effects in other phases or for unchanged values.
- **Sounds are effects:** the reducer emits `playSound { sound: 'end' | 'warning' }` gated by `settings.sound` / `settings.warningSound`. The shell plays all audio through one on-demand offscreen document; tones are generated with Web Audio, no audio files.
- **Overlay:** one injected script with modes `cornerTimer`, `warning`, `aborted`, `reminder`, at most one visible. It renders only its command payload and never reads storage. `showCornerTimer { endsAt, buildingType }` from core; the shell adds `buildingName`. It imports nothing; its message constants are checked against `shared/messages.js` by a unit test.
- **Full-screen window:** `openFullscreen` finds or creates a single `popup` window with `focused: false`. It reuses `pages/shared/island.js`, reads storage only, sends no intents and never `markSeen`. Focus moving to it is ignored as a tab switch.
- **Dependency rules:** pages import `shared/`, `pages/shared/` and the pure core helpers (`buildings`, `blocklist`, `streak`, `time`), never `core/reduce.js`.

## UX & Interaction Patterns

- **Top bar:** tabs «Byen», «Blokkeringsliste», «Innstillinger» switch the Focus App tab's view in place; current tab `aria-current="page"` with the gold fill. The streak stays on the right; below 620px it drops to its own row.
- **Innstillinger order (fixed):** «Øktlengde», «Pauselengde» → «Tidtaker under økta» (radio group «Hjørne», «Fullskjerm», «Skjult») → «Lyd når økta eller pausen er ferdig» → «Lyd når varselvinduet vises» → «For presentasjon» (Epic 5, last).
- No mock exists for Innstillinger, the corner timer or the full-screen window: they inherit the panel, button, form and focus-ring tokens (2px gold ring, 3px offset, 6px radius) and are built from the experience rules.
- Native controls: number inputs for lengths, native radios for display, checkboxes with `role="switch"` for sounds. Inline errors under the field linked with `aria-describedby`; «Lagret» announced once through a polite live region.
- **Corner timer:** small opaque Fjord Panel plate bottom-right, remaining time (`m:ss` / `h:mm:ss`) and building name only, one focusable element opening the app; hidden under the warning or reminder; gone when the session ends.
- **Full-screen window:** island plus HUD with the countdown as the large figure and the pending arc growing live; only «Lukk»; «Økta er ferdig» at session end until the choice is made in the Focus App tab.
- Copy: bokmål, *du*, short neutral sentences, exact numbers, no exclamation marks. «Ta pause · N min» and «+N min til ‹bygget›» always show the current settings.

## Cross-Story Dependencies

- 4.1 creates the Innstillinger view, the third tab and the full `updateSettings` validation; 4.2 and 4.3 add their controls to that view in the fixed order and add only effects.
- 4.3 changes earlier Epic 2 unit tests (non-blocked `pageShown` while running now yields `showCornerTimer` with display corner).
- 4.4 reuses `pages/shared/island.js` and the HUD ring/bar from Epics 1 and 3.
- Epic 5 adds «For presentasjon» at the bottom of Innstillinger and the demo badge in the top bar, which must still fit.
