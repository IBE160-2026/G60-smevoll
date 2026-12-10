---
name: 'Focus App'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'single writer, functional core + imperative shell'
scope: 'Focus App v1: the whole Chrome MV3 extension (PRD FR-1 to FR-22, NFR-1 to NFR-8)'
status: final
created: '2026-12-07'
updated: '2026-12-07'
amended: '2026-12-07 (epics A–F, see Amendments)'
binds: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21, FR-22, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-8]
sources:
  - ../../prds/prd-FocusApp-2026-11-05/prd.md
  - ../../ux-designs/ux-FocusApp-2026-11-16/EXPERIENCE.md
  - ../../ux-designs/ux-FocusApp-2026-11-16/DESIGN.md
  - ../../../../spike/README.md
  - ../../../../spike/results.json
companions: []
---

# Architecture Spine — Focus App

## Design Paradigm

**Single writer, functional core + imperative shell.**

- **Core** (`extension/core/`): pure rules. One reducer, `reduce(state, event, now) → { state, effects, result }`, plus pure helpers (buildings, blocklist, streak, time). It knows nothing about Chrome.
- **Shell** (`extension/shell/`): the service worker. It is the only writer of state. It turns Chrome events and view intents into core events, runs the reducer, saves, arms timers, and executes the returned effects.
- **Views** (`extension/pages/`, `extension/overlay/`): the Focus App tab, the full-screen timer window, and the overlay on web pages. They render and send intents. They never write state.

```mermaid
flowchart LR
  subgraph Views
    TAB[pages/app]
    FS[pages/fullscreen]
    OV[overlay/overlay.js]
  end
  subgraph Shell["shell/ (service worker)"]
    Q[event queue] --> R[reduce] --> S[(chrome.storage)]
    S --> ARM[arm timers]
    R --> FX[effect runner]
  end
  CORE[core/]
  SH[shared/]
  OFF[pages/offscreen]

  TAB -- intent --> Q
  FS -- intent --> Q
  OV -- intent --> Q
  S -- storage.onChanged --> TAB
  S -- storage.onChanged --> FS
  R --> CORE
  FX -- "show*/hide (with payload)" --> OV
  FX -- playSound --> OFF
```

**Dependency rules**

| Folder | May import |
|---|---|
| `core/` | `core/` only |
| `shared/` | nothing |
| `shell/` | `core/`, `shared/` |
| `pages/` | `shared/`, `pages/shared/`, and the pure helpers `core/buildings.js`, `core/blocklist.js`, `core/streak.js`, `core/time.js`. Never `core/reduce.js` |
| `overlay/overlay.js` | nothing (self-contained, AD-20) |

## Invariants & Rules

### AD-1 — The service worker is the only writer of state

- **Binds:** all
- **Prevents:** two contexts overwriting each other's state (the spike's sound handler overwrote the phase).
- **Rule:** Only `shell/` writes `chrome.storage`. Pages and the overlay send intents (AD-11). No other context keeps its own copy of the session, the city or the settings.

### AD-2 — All rules live in a pure reducer

- **Binds:** FR-4, FR-6, FR-7, FR-11, FR-12, FR-15 to FR-17, FR-19 to FR-22, NFR-6
- **Prevents:** rules spread across contexts; rules that only run inside Chrome and cannot be unit-tested.
- **Rule:**
  - `core/reduce.js` exports `reduce(state, event, now) → { state, effects, result }`. `core/` never references `chrome`, `Date.now()`, timers or the DOM. The current time arrives as `now` (ms since epoch). `new Date(now)` is allowed for local dates.
  - Every decision about phase, minutes, buildings, streak, demo mode, warnings or blocklist matching is made in `core/`.
  - The events `reduce` accepts are the fixed list in `core/events.js` (AD-18).

### AD-3 — One event at a time: load, tick, reduce, save, arm, effects

- **Binds:** `shell/`
- **Prevents:** interleaved read-modify-write; effects acting on unsaved state; views rendering half-written state.
- **Rule:**
  - The shell handles each event through one promise queue: load both storage areas → `reduce(state, {type:'tick'}, now)` → `reduce(state, event, now)` → save → arm timers (AD-5) → run effects in list order (AD-19) → resolve the sender's reply with `result`.
  - A save is at most one `set` call per storage area. `shell/storage.js` routes each key to its area by the table in AD-6.
  - Effects never enqueue work inside the current step. They may enqueue a new event, which runs after it.

### AD-4 — Time is stored as end times, and each tick runs in a fixed order

- **Binds:** FR-4, FR-6, FR-7, FR-9 to FR-11, FR-20, NFR-3
- **Prevents:** lost or double-counted time; a session completing, or a warning aborting, while Chrome was closed or the PC slept.
- **Rule:**
  - A running session stores `session.endsAt`, a break stores `breakEndsAt`, and a warning stores `warning.deadline`, all as wall-clock ms. Views compute the remaining time from these and never count on their own.
  - A tick runs these steps in this order:
    1. **Gap.** If `phase` is `running` and `now − lastSeen > 45 000`, move `session.endsAt` forward by the gap and set `session.resumed = true`. If a warning exists, clear it and emit `hideAll` and `checkActiveTab`, so the session pauses instead of aborting (FR-7) and a blocklisted active tab gets a fresh countdown.
    2. **Last seen.** Set `lastSeen = now`, in every phase.
    3. **Warning.** If a warning exists and `now ≥ warning.deadline`, abort the session, unless `running` and `session.endsAt ≤ warning.deadline`: then the session ended first, so step 4 completes it (FR-11).
    4. **Completion.** If `running` and `now ≥ session.endsAt`, complete the session (AD-13). If `break` and `now ≥ breakEndsAt`, go to `idle`. Breaks are never moved by a gap (FR-6).
  - Demo scaling is `unitMs(demo)` in `core/time.js` (1 000 or 60 000 ms per minute). The warning countdown is always 10 000 ms of real time (FR-20). In demo mode, a Chrome close shorter than 45 s is not detected as a gap; this is accepted.
  - The end sound plays only if the completion is detected within 45 s of the end time (AD-12).

### AD-5 — The shell arms all timers from saved state

- **Binds:** FR-4, FR-6, FR-11, FR-20
- **Prevents:** timers drifting from state; timers lost when the service worker stops.
- **Rule:**
  - After every save, `shell/timers.js` makes the Chrome timers match the saved state:
    - an `end` alarm at `session.endsAt` while `running`;
    - a `break` alarm at `breakEndsAt` while `break`;
    - a `warning` alarm, plus a `setTimeout`, at `warning.deadline` while a warning exists;
    - a `heartbeat` alarm (`periodInMinutes: 0.5`) at all times.
  - Each alarm firing is a `tick`. Core emits no timer effects.
  - Alarms fire at most once per second, which is precise enough for demo mode. There is no keep-awake mechanism.
  - At every service-worker start, the shell enqueues `startup`, which ticks and re-arms the timers.

### AD-6 — Stored state has one shape and two storage areas

- **Binds:** NFR-2, NFR-3, all views
- **Prevents:** two stories inventing different field names; stale tab ids surviving a restart.
- **Rule:** The stored state is exactly this. Field names are constants in `shared/storageKeys.js`, and `initialState()` lives in `core/state.js`. A new field is added here and in `initialState()` in the same change.

| Key | Area | Shape |
|---|---|---|
| `schemaVersion` | local | integer |
| `settings` | local | `{ lengthMin: 10–240, breakMin: 1–60, timerDisplay: 'corner'｜'fullscreen'｜'hidden', sound: bool, warningSound: bool }` |
| `blocklist` | local | `string[]` of domains, normalized (AD-14) |
| `activeMode` | local | `'real'｜'demo'` |
| `phase` | local | `'idle'｜'running'｜'choice'｜'break'` |
| `session` | local | `null` or `{ startedAt, lengthMin, endsAt, resumed: bool }` (`lengthMin` is fixed at start) |
| `breakEndsAt` | local | `null` or ms |
| `lastChoice` | local | `null` or `{ gainMin, finishedTypes: number[] }`, the result shown while `phase` is `choice` |
| `progress` | local | `{ real: Progress, demo: Progress }` |
| `lastSeen` | local | ms (durable, because the gap after a Chrome restart is measured from it) |
| `warning` | session | `null` or `{ tabId, deadline }` |

`Progress` is `{ minutes, finished: number[], pick: 1–6, pickLocked: bool, streakDates: string[], seen: { finishedCount, minutes } }`.
- `minutes` is the focus minutes on the building under construction.
- `finished` holds the building types in the order they were finished.

### AD-7 — Progress is split by mode, and demo never touches real progress

- **Binds:** FR-17, FR-19, FR-20, FR-21
- **Prevents:** demo minutes reaching the real city; the real streak changing in demo mode.
- **Rule:**
  - The reducer reads and writes only `progress[activeMode]`. `settings` and `blocklist` are shared by both modes.
  - `setDemoMode` is accepted only in `idle` (FR-19).
  - Demo sessions never add streak dates, so the demo streak shown is always 0.
  - The demo progress is kept between toggles and is cleared only by `resetDemo`, which is accepted only in `idle` with `activeMode` `'demo'`.

### AD-8 — No URL is stored, and pages are touched only while blocking is active

- **Binds:** NFR-1, FR-9, FR-12, FR-13
- **Prevents:** a browsing history building up; our code running on pages outside a session.
- **Rule:**
  - The shell reduces a URL to its hostname in memory and passes it in `pageShown`. The reducer never stores a hostname or URL. No log is persisted.
  - The shell inspects tabs and injects the overlay only while `phase` is `running` or `choice`. In `idle` and `break`, the navigation listeners return at once.

### AD-9 — One overlay script, injected on demand, in one mode at a time

- **Binds:** FR-3 (corner timer), FR-9 to FR-12, NFR-4
- **Prevents:** stacked overlays; different injection paths; our script on every page.
- **Rule:**
  - `overlay/overlay.js` has four modes: `cornerTimer`, `warning`, `aborted` and `reminder`. At most one is visible, and a new `show*` replaces the current mode.
  - It reaches a page only through the `overlay` effect (AD-19), which runs `chrome.scripting.executeScript({ files: ['overlay/overlay.js'], injectImmediately: true })` on the top frame and then sends the command. There is no manifest `content_scripts` entry.
  - Injection failures, for example on `chrome://` pages, the Web Store or the PDF viewer, are caught and ignored. Known limitation: the warning state is still set there, so a blocklisted host on such a page aborts after 10 s unless the user leaves.
  - The overlay guards against double injection with a flag in its own isolated world. It removes itself when `chrome.runtime.id` is undefined, which happens after the extension is reloaded.

| Phase | Active tab on the blocklist | Other active tab |
|---|---|---|
| `running` | `warning` (on a route change inside the same single-page app, the countdown keeps running) | `cornerTimer` if `timerDisplay` is `corner`, else nothing |
| `choice` | `reminder` | nothing |
| `idle`, `break` | nothing (`aborted` stays until dismissed) | nothing |

### AD-10 — The warning countdown is state, decided by the reducer

- **Binds:** FR-9, FR-10, FR-11
- **Prevents:** a frozen or closed page deciding an abort; two countdowns at once.
- **Rule:**
  - `pageShown` for a blocklisted host while `running` with no warning sets `warning = { tabId, deadline: now + 10 000 }`.
  - Only one warning exists at a time. A blocklisted page in another tab while a warning exists does nothing.
  - The overlay only displays the countdown. Its `countdownExpired` intent, the `warning` alarm and the shell's `setTimeout` are all just ticks, so the first to arrive aborts (AD-4 step 3) and the rest are no-ops.
  - **Leaving** clears the warning and sends `hide` to that tab (FR-10). Leaving means one of: `tabRemoved` for the warned tab; `pageShown` on the warned tab with a host not on the blocklist; or `pageShown` via `activate` on another tab.
  - An abort caused by the warning sends `showAborted` to the warned tab. A completion during a countdown sends `showReminder` to it (FR-11).

### AD-11 — One message contract

- **Binds:** all contexts
- **Prevents:** mismatched message names, shapes and replies.
- **Rule:**
  - Every message type and rejection reason is a constant in `shared/messages.js`. Every message is `{ type, ...payload }`.
  - Intents (view → shell): `startSession`, `stopSession`, `abortSession`, `countdownExpired`, `chooseBreak`, `pickBuilding`, `markSeen`, `updateSettings`, `addBlocked`, `removeBlocked`, `setDemoMode`, `resetDemo`, `openApp`.
  - Commands (shell → overlay) are `showWarning`, `showAborted`, `showReminder`, `showCornerTimer` and `hide`. They carry their render data (AD-20).
  - Messages to the offscreen document carry `target: 'offscreen'`. Pages ignore them.
  - Pages never receive state in messages. They read `chrome.storage` and subscribe to `storage.onChanged`, re-reading a full snapshot and ignoring keys they do not render.
  - Every intent gets the reply `{ ok: true }` or `{ ok: false, reason }`. A rejected intent changes no state.

### AD-12 — Sounds are effects behind settings

- **Binds:** FR-5, FR-6, PRD §8 Q1
- **Prevents:** sound logic spreading into views; the group's warning-sound decision forcing rework.
- **Rule:**
  - The reducer emits `{ type: 'playSound', sound: 'end' | 'warning' }`:
    - `end`, when `settings.sound` is on and a session or break end is detected within 45 s of its end time;
    - `warning`, when `settings.warningSound` is on and a warning starts.
  - The shell plays every sound through one offscreen document (`AUDIO_PLAYBACK`), and creates it on demand. No view or overlay plays audio.
  - If the group rejects the warning sound, `warningSound` defaults to off and its switch is hidden. No other code changes.

### AD-13 — Buildings finish only when a session completes

- **Binds:** FR-4, FR-14, FR-15, FR-16
- **Prevents:** buildings finishing outside a session; disagreement on when the pick is locked.
- **Rule:**
  - On completion, the reducer adds `session.lengthMin` to `progress.minutes`. While `minutes` reaches the required minutes of `pick`, it appends `pick` to `finished`, subtracts the requirement and sets `pickLocked = false`. It also writes `lastChoice`, adds today's date to `streakDates` (real mode only), and sets `phase = 'choice'`.
  - `startSession` sets `pickLocked = true`. Abort and stop leave it as it is (FR-16).
  - `pickBuilding` is rejected while `pickLocked`. A pick change never finishes a building, even when `minutes` already covers the new type.
  - The building types are one table in `core/buildings.js` (type → required minutes). `availableTypes(progress)` is the only place that decides which types can be picked; today it returns all six. Norwegian names are in `shared/text.js`.

### AD-14 — The blocklist is matched by domain, only when a page is shown

- **Binds:** FR-8, FR-9, FR-10, FR-13
- **Prevents:** different match rules in the tab and in the shell; a countdown changing when the list changes.
- **Rule:**
  - `core/blocklist.js` owns `normalize(input) → domain | error` and `matches(hostname, blocklist)`: a host matches when it equals the entry, or ends with `.` + entry. Blokkeringsliste calls `normalize` to preview; `addBlocked` stores only what the reducer accepts.
  - Matching runs only on `pageShown`. Editing the list never adds or cancels a countdown already running (deliberate self-bypass is accepted).

### AD-15 — When settings take effect

- **Binds:** FR-2, FR-3, FR-5
- **Prevents:** views and the shell disagreeing on when a change applies.
- **Rule:**
  - `timerDisplay`, `sound` and `warningSound` apply immediately. A `timerDisplay` change during `running` emits `checkActiveTab` (shows or hides the corner timer). A change to `fullscreen` also emits `openFullscreen`.
  - `lengthMin` and `breakMin` apply from the next session or break. Values outside 10–240 and 1–60 are rejected with `outOfRange`.

### AD-16 — The streak is a set of local dates

- **Binds:** FR-17, FR-18
- **Prevents:** a stored counter drifting from its rule; session history being stored.
- **Rule:**
  - `streakDates` holds local `YYYY-MM-DD` dates, taken from `new Date(now)` when a real session completes.
  - `streak(dates, today)` in `core/streak.js` is the only place the value is computed, and every view uses it. Today counts as unbroken until local midnight.

### AD-17 — Stored state is versioned

- **Binds:** `shell/`, `core/state.js`
- **Prevents:** a teammate's old stored data breaking new code.
- **Rule:** `SCHEMA_VERSION` in `core/state.js` is raised in the same change that alters AD-6. At startup, a mismatch resets the stored state to `initialState()` until the v1 hand-in tag. After the tag, a mismatch runs `core/migrate.js`.

### AD-18 — Core events are a fixed list

- **Binds:** `core/`, `shell/`
- **Prevents:** the shell and the reducer inventing different events for the same Chrome signal.
- **Rule:** `core/events.js` lists every event:
  - `tick`
  - `startup`
  - `pageShown { tabId, hostname, via: 'load'｜'history'｜'activate'｜'recheck' }`
  - `tabRemoved { tabId }`
  - every intent from AD-11, with its payload

  The shell maps Chrome signals to these:

| Chrome signal | Event |
|---|---|
| `webNavigation.onCommitted` (top frame) | `pageShown` via `load` |
| `webNavigation.onHistoryStateUpdated` (top frame) | `pageShown` via `history` |
| `tabs.onActivated`, and `windows.onFocusChanged` to a normal window | `pageShown` via `activate` |
| the `checkActiveTab` effect | `pageShown` via `recheck` |
| `tabs.onRemoved` | `tabRemoved` |
| any alarm, the warning `setTimeout` | `tick` |
| `runtime.onStartup`, `runtime.onInstalled`, worker start | `startup` |

  - `pageShown` is sent only for the active tab of the last-focused normal window. Focus moving to no window (another program) or to the full-screen timer window is ignored (FR-10).
  - Completion is an internal transition of `tick`, not an event.

### AD-19 — Effects are a fixed list, run in order

- **Binds:** `core/`, `shell/`
- **Prevents:** a command reaching a page before the overlay script; ad-hoc side effects.
- **Rule:** `core/effects.js` lists every effect. The shell runs them in list order after the save, with one handler per type:

| Effect | Shell action |
|---|---|
| `overlay { tabId, command }` | inject `overlay.js`, await it, then send `command` |
| `hide { tabId }` | send `hide` to one tab |
| `hideAll { exceptTabId? }` | send `hide` to every tab except `exceptTabId` (errors ignored). Emitted when `phase` leaves `running` or `choice`, including `running` → `choice`. When a warning is on screen, `exceptTabId` is the warned tab, and an `overlay` effect follows for it, so the window changes mode in place |
| `checkActiveTab` | find the active tab (AD-18) and enqueue `pageShown` via `recheck`. Emitted when `phase` enters `running` or `choice`, at `startup`, and after a gap |
| `playSound { sound }` | play it in the offscreen document |
| `openFullscreen` | find the window by its URL, or create it (`windows.create`, `type: 'popup'`, `focused: false`). It never takes focus, so it cannot cover a warning countdown |
| `focusApp` | find the Focus App tab by its URL and focus it, or create it |

### AD-20 — The overlay renders only what its command carries

- **Binds:** `overlay/overlay.js`, `shell/`
- **Prevents:** the overlay reading storage it cannot reach (content scripts cannot read `storage.session` by default); overlay and shell disagreeing on data.
- **Rule:**
  - The overlay never reads `chrome.storage`. Each command carries everything it shows:
    - `showWarning { deadline, hostname, gainMin, buildingType, buildingName, minutes, required }`
    - `showAborted { buildingType, buildingName, minutes, required, lengthMin }`
    - `showReminder { gainMin, buildingType, buildingName, minutes, required, breakMin, lengthMin, nextBuildingType }`
    - `showCornerTimer { endsAt, buildingType, buildingName }`
    - The reducer emits the numbers (`buildingType` 1–6, minutes). The shell adds `buildingName` from `shared/text.js` before sending (definite form in the dialogs, display form «Naust» in the corner timer), so core returns no display strings. `hostname` is the matched blocklist entry.
    - `hide`, which an `aborted` prompt ignores until the user dismisses it
  - The overlay sends only `abortSession`, `countdownExpired`, `startSession`, `chooseBreak` and `openApp`. «Nei takk» and the close button on the `aborted` prompt only close it locally.
  - It uses system fonts and inline SVG only. There are no `web_accessible_resources`. Its vignette therefore draws the six building forms a second time; a comment in both `overlay.js` and `pages/shared/island.js` names the other copy, and the manual test plan compares them.
  - The message constants it inlines are checked against `shared/messages.js` by a unit test.

## Session Lifecycle

`phase` drives blocking. The «aborted, start a new one?» prompt is an overlay mode, not a phase.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> running: startSession
  running --> idle: stopSession / abortSession / warning deadline passed
  running --> choice: tick, now ≥ endsAt
  choice --> running: startSession («Ny økt»)
  choice --> break: chooseBreak
  break --> running: startSession («Start økt nå»)
  break --> idle: tick, now ≥ breakEndsAt
```

| Intent | Accepted in |
|---|---|
| `startSession` | `idle`, `choice`, `break` |
| `stopSession`, `abortSession`, `countdownExpired` | `running` |
| `chooseBreak` | `choice` |
| `pickBuilding` | any phase, while `pickLocked` is false |
| `setDemoMode`, `resetDemo` | `idle` |
| `markSeen`, `updateSettings`, `addBlocked`, `removeBlocked`, `openApp` | any phase |

Any other combination is rejected with `wrongPhase`, and nothing changes. A stale or doubled click is therefore harmless.

## Consistency Conventions

| Concern | Convention |
|---|---|
| Naming | Files are `camelCase.js`. Intents are imperative verbs, and overlay commands are `show*`/`hide`. Building types are numbers `1`–`6` in data, and names appear only through `shared/text.js`. |
| Times and dates | Instants are integer ms since epoch (`…At`, `deadline`). Durations are whole minutes (`…Min`) or ms (`…Ms`). Days are local `YYYY-MM-DD`. |
| "Seen" progress | Only Byen sends `markSeen { finishedCount, minutes }`, with the values it has just drawn. The gold "new" part is the difference between `progress` and `progress.seen`. |
| Island | One layout module, `pages/shared/island.js`, is used by both Byen and the full-screen window. |
| Errors | The reducer never throws on an intent. It rejects with a reason. The shell catches failed Chrome calls, logs to the console and continues. |
| Logging | `console` only. Nothing is logged to storage (AD-8). |
| UI text | Norwegian bokmål per EXPERIENCE.md, in views and in `shared/text.js`. Core returns no display strings. |
| Listeners | The shell registers every Chrome listener synchronously at the top level of the worker, and uses static `import` only. |

## Stack

| Name | Version |
|---|---|
| Chrome, Manifest V3 | `minimum_chrome_version` 158 (the version tested) |
| JavaScript | ES2022 modules, no build step, no runtime dependencies; service worker with `"type": "module"` |
| Node.js (tests only) | 26 LTS, built-in `node:test` and `node:assert` |
| Permissions | `storage`, `alarms`, `tabs`, `scripting`, `webNavigation`, `offscreen`; host `<all_urls>` |

## Structural Seed

```text
package.json               # {"type":"module"}, scripts.test = node --test --import ./tests/setup.js tests/; no dependencies
extension/                 # loaded unpacked (NFR-8)
  manifest.json
  core/                    # state, reduce, events, effects, buildings, blocklist, streak, time, migrate
  shell/                   # background.js (listeners → queue), storage, timers, effects, sound
  shared/                  # messages, storageKeys, text (Norwegian names)
  pages/
    app/                   # Byen, Blokkeringsliste, Innstillinger
    fullscreen/
    offscreen/             # sound only
    shared/island.js
  overlay/overlay.js
  assets/
tests/                     # unit tests for core/ (NFR-6); setup.js sets process.env.TZ = 'Europe/Oslo'
test-setup/                # manual test plan + test blocklist (NFR-8)
```

```mermaid
flowchart TB
  DEV[Developer PC] -->|npm test → node --test tests/| T[core/ unit tests]
  DEV -->|Load unpacked| EXT[extension/ in Chrome]
  TAG[git tag v1] --> EX[Examiner PC: README → Load unpacked]
```

**Operations**
- No server, hosting or provider. The folder itself is the build.
- Unit tests must pass before a merge to `main`. CI is deferred.
- The hand-in is a git tag, and `manifest.version` matches the tag.
- The manual test plan includes a packed-build check of demo timing.

## Capability → Architecture Map

| Capability | Lives in | Governed by |
|---|---|---|
| FR-1 start, FR-22 stop | `pages/app` → `core/reduce` | AD-1, AD-2, AD-11, Lifecycle |
| FR-2, FR-3, FR-5 settings | `pages/app` Innstillinger, `core/reduce`, `shell/effects` | AD-12, AD-15, AD-19 |
| FR-4, FR-6 completion, choice, break | `core/reduce`, `shell/timers` | AD-4, AD-5, AD-13 |
| FR-7 pause on close or sleep | `core` tick, heartbeat | AD-4, AD-5 |
| FR-8 blocklist | `pages/app` Blokkeringsliste, `core/blocklist` | AD-14 |
| FR-9 to FR-12 warning, abort, reminder | `shell` listeners, `overlay/overlay.js`, `core/reduce` | AD-9, AD-10, AD-18 to AD-20 |
| FR-13, NFR-1 privacy | `shell` listeners gated by phase | AD-8 |
| FR-14 to FR-16 city and pick | `core/buildings`, `pages/app` Byen, `pages/shared/island.js` | AD-6, AD-13 |
| FR-17, FR-18 streak | `core/streak`, `pages/app` | AD-16 |
| FR-19 to FR-21 demo | `core/time`, `core/reduce` | AD-4, AD-7 |
| NFR-4 responsiveness | `overlay` effect | AD-9, AD-19 |
| NFR-6 tests | `tests/` | AD-2 |
| NFR-8 runnable | `extension/`, `test-setup/`, README | Operations |

## Deferred

- **Island drawing technique** (SVG, canvas or images): inside `pages/shared/island.js`, owned by DESIGN.md.
- **Internal structure of each view:** no other unit depends on it.
- **CI:** to add if the group wants it. Until then, tests are run locally before merging.
- **Skill tree** (PRD §6.1): plugs into `availableTypes` (AD-13) when specified.
- **Web Store packaging:** out of scope.
- **Incognito:** not supported. Blocking does not apply there, and the README says so.
- ~~Warning sound on or off~~ Decided 2026-12-07: kept. `warningSound` defaults to off and its switch is shown in Innstillinger.

## Amendments

2026-12-07, from epic and story breakdown (`.docs/planning-artifacts/epics.md`), accepted by the group:
- **A (AD-20):** overlay commands carry `buildingType`, progress and lengths; the shell, not core, adds `buildingName`.
- **B (AD-19):** `hideAll { exceptTabId }` lets a warning turn into the reminder or the aborted prompt in place.
- **C (AD-4):** a late tick completes the session instead of aborting it when `session.endsAt ≤ warning.deadline`.
- **D (AD-9):** pages that refuse the overlay still count down and abort; recorded as a known limitation.
- **E (AD-19):** `openFullscreen` never takes focus.
- **F (AD-20):** the building forms are drawn twice (island and overlay); kept in step by comments and a manual test.
- Warning sound (PRD §8 Q1): kept, default off.
