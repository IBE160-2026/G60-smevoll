---
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - .docs/planning-artifacts/prds/prd-FocusApp-2026-11-05/prd.md
  - .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/ARCHITECTURE-SPINE.md
  - .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/DESIGN.md
  - .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/EXPERIENCE.md
---

# Focus App - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for Focus App, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR-1: Start a session. The user starts a session with the current session length from the extension. With default settings it takes at most two clicks from the toolbar icon (icon opens or focuses the single Focus App tab; second click starts). No setup is needed before the first session. Only one session exists at a time; a session cannot be started while another is running.
FR-2: Set session and break lengths. Defaults 25 and 5 minutes. Session length is whole minutes 10–240, break length whole minutes 1–60. A change applies from the next session started.
FR-3: Choose the timer display: full screen (timer fills a browser window, for a separate screen), corner (small timer window in a browser corner, not over other programs; default) or hidden (no timer while the session runs).
FR-4: Complete a session. When the timer reaches zero the session is completed and its full length is added as focus minutes to the building under construction, whether or not the user is watching. Minutes after zero are not counted. A visual cue and the progress bar's growth are shown the next time the extension is visible.
FR-5: End-of-session sound can be turned on or off (default on). With sound off and timer hidden, nothing signals the end of the session.
FR-6: End-of-session choice between a new session and a break. The choice waits with no time limit. A break lasts the break length, nothing is blocked during it, and it keeps counting in real time while Chrome is closed. During a break or while the choice waits, the user can start a new session from the extension at any time (ends the break / counts as the choice). When a break ends, the end sound plays if on; nothing starts automatically.
FR-7: Pause and resume when Chrome closes. If Chrome closes, crashes or the PC sleeps during a running session, the session pauses with its remaining time and resumes automatically when Chrome opens or the PC wakes, with no time limit. Blocking is active again on resume. A resumed session counts for the day it ends. This also applies during a warning countdown: the session pauses instead of aborting (accepted loophole), and if it resumes with a blocklisted active tab, a new warning with a new 10-second countdown appears.
FR-8: Edit the blocklist. Add and remove sites. Default: youtube.com, tiktok.com, instagram.com, reddit.com. Each entry is a domain that also matches its subdomains (youtube.com covers www. and m.); other domains for the same service (youtu.be) are separate entries. Changes apply to the next site opened, including during a running session.
FR-9: Show the warning window when a blocklisted site is shown in the active tab during a running session. Background tabs (including tabs opened before the session) trigger only when switched to. Only one warning countdown at a time. Appears within 1 second with the page visible behind it. 10-second countdown pulsing red once per second (no pulse under reduced motion) and a message to leave the site to keep the session. Has an «Abort session» button and a close button, both of which abort (FR-11). Only blocklisted sites trigger it; switching to another program does not.
FR-10: Keep the session by leaving. Leaving within 10 seconds (tab closed, tab navigated to a non-blocklisted site, or switched to another tab) keeps the session uninterrupted. Switching to another program does not count as leaving.
FR-11: Abort the session. Countdown reaching zero while still on the site, «Abort session», or the close button aborts the session immediately (no confirmation) and adds no focus minutes. After an abort the window stays and asks neutrally whether to start a new session. Declining (or closing) leaves the site open as normal. Accepting while on a blocklisted site starts a new session and shows a new warning with a new 10-second countdown. If the session timer reaches zero during a countdown, the session is completed instead (FR-4) and the warning window becomes the reminder window (FR-12).
FR-12: Show the reminder window. After a completed session and before the end-of-session choice is made, opening a blocklisted site shows the reminder window: says the session is finished, no countdown, no loss. It offers the end-of-session choice: break leaves the site open; new session shows the warning window (FR-9). It appears again on blocklisted sites until the choice is made.
FR-13: No blocking outside sessions. Outside a running session and outside the time between completion and the end-of-session choice, blocklisted sites open normally.
FR-14: Show the city: all finished buildings and the building under construction, with a progress bar of its focus minutes against what it needs. On first use, the city is empty with a Type 1 building under construction and an empty bar.
FR-15: Finish a building. When the building under construction reaches its required minutes it is finished and appears in the city. Types: 1 Stabbur 60, 2 Naust 120, 3 Våningshus 180, 4 Låve 240, 5 Fyr 300, 6 Brygge 360 (names shown in Norwegian). Leftover minutes go to the next building and may finish several in a row, each of the currently picked type, until less than the next requirement remains. Any type can be built any number of times.
FR-16: Pick the next building from a menu of Type 1–6. Without a pick, the same type as the last building is used; before the first building, Type 1. The pick can be changed until the next session starts, then it is locked until that building is finished. (Skill-tree availability rules are deferred to the stretch goal.)
FR-17: Count the streak. A local calendar day with at least one completed session extends the streak by one; a full calendar day with none resets it to zero. Until the current day is over the streak shows the value from the days before. A session crossing midnight counts for the day it ends. Aborted sessions and demo-mode sessions never count.
FR-18: Show the streak as a number next to the city.
FR-19: Turn demo mode on and off from an out-of-the-way setting. It can be switched only while no session, break or end-of-session choice is in progress.
FR-20: Faster time in demo mode: 1 real second counts as 1 minute for session lengths, break lengths and focus minutes (25-minute session takes 25 s; Type 1 building about 1 minute). The 10-second warning countdown still runs in real time.
FR-21: Separate demo data. Demo mode uses the demo city; turning it off brings back the real city and streak exactly as they were. Demo minutes never reach the real city. The demo city keeps its progress until reset with a control next to the demo setting, possible only while demo mode is on and no session, break or choice is in progress. In demo mode the shown streak is the demo city's own, always 0.
FR-22: Stop a session early from the extension. Counts as an abort: no focus minutes, no streak. Takes effect immediately with no confirmation. Blocking ends at once, and no end-of-session choice or reminder window follows.

### NonFunctional Requirements

NFR-1: Privacy. Sites are checked against the blocklist only while a session is running or between a completed session and the end-of-session choice. Browsing history is never stored or sent anywhere.
NFR-2: Local storage. Sessions, city, streak, blocklist and settings are stored locally in the browser. No login, no server.
NFR-3: Persistence. Progress survives closing and reopening the browser.
NFR-4: Responsiveness. The extension opens and is usable within 1 second; the warning window appears within 1 second.
NFR-5: Light by design. Focus minutes are the only progress unit; no coins, gems or other currencies.
NFR-6: Testing. Blocking and settings (FR-1 to FR-3, FR-5, FR-8 to FR-13) are verified with a documented manual test plan. Session, city, streak and demo rules (FR-4, FR-6, FR-7, FR-14 to FR-22) are covered by unit tests.
NFR-7: Platform. Chrome on desktop, Manifest V3 extension.
NFR-8: Runnable. The examiner installs and runs the extension by following the README (developer mode, «Load unpacked»), with no keys, accounts or paid services. The repo includes a ready test setup with a blocklist for the manual test plan.

### Additional Requirements

From `ARCHITECTURE-SPINE.md`. No starter template: the project is a hand-made, build-step-free folder (the Structural Seed below is the basis for Epic 1 Story 1).

- **Project scaffold (Structural Seed):** root `package.json` (`"type":"module"`, `scripts.test = node --test --import ./tests/setup.js tests/`, no dependencies); `extension/` loaded unpacked with `manifest.json`, `core/`, `shell/`, `shared/`, `pages/app`, `pages/fullscreen`, `pages/offscreen`, `pages/shared/island.js`, `overlay/overlay.js`, `assets/`; `tests/` (with `setup.js` setting `process.env.TZ = 'Europe/Oslo'`); `test-setup/` (`manual-test-plan.md` + `test-blocklist.md`).
- **Stack:** Manifest V3 with `minimum_chrome_version` 158; ES2022 modules, no build step, no runtime dependencies; service worker with `"type": "module"`; Node.js 26 LTS with built-in `node:test`/`node:assert` for tests only. Permissions `storage`, `alarms`, `tabs`, `scripting`, `webNavigation`, `offscreen`; host `<all_urls>`. No manifest `content_scripts`, no `web_accessible_resources`.
- **Dependency rules:** `core/` imports only `core/`; `shared/` imports nothing; `shell/` imports `core/` and `shared/`; `pages/` import `shared/`, `pages/shared/` and the pure helpers `core/buildings.js`, `core/blocklist.js`, `core/streak.js`, `core/time.js`, never `core/reduce.js`; `overlay/overlay.js` imports nothing.
- **AD-1 Single writer:** only `shell/` (the service worker) writes `chrome.storage`; pages and the overlay send intents and keep no copy of state.
- **AD-2 Pure reducer:** `core/reduce.js` exports `reduce(state, event, now) → { state, effects, result }`; `core/` never touches `chrome`, `Date.now()`, timers or the DOM. All decisions on phase, minutes, buildings, streak, demo, warnings and blocklist matching live in `core/`.
- **AD-3 Event queue:** one promise queue in the shell: load both storage areas → `tick` → event → save (at most one `set` per area, routed by `shell/storage.js`) → arm timers → run effects in order → reply with `result`. Effects may enqueue new events but never work inside the current step.
- **AD-4 End times and tick order:** `session.endsAt`, `breakEndsAt`, `warning.deadline` stored as wall-clock ms; views compute remaining time from them. Tick order: (1) gap > 45 000 ms while running moves `endsAt` forward, sets `resumed = true`, clears any warning and emits `hideAll` + `checkActiveTab`; (2) set `lastSeen`; (3) warning deadline passed → abort; (4) completion of session or break (breaks never moved by a gap). `unitMs(demo)` in `core/time.js` (1 000 / 60 000). Warning countdown always 10 000 ms real time. End sound only if completion is detected within 45 s of the end time.
- **AD-5 Timers armed from saved state:** `shell/timers.js` sets `end`, `break`, `warning` (+ `setTimeout`) alarms and a `heartbeat` alarm (`periodInMinutes: 0.5`) after every save; each firing is a `tick`. `startup` is enqueued at every worker start. No keep-awake mechanism.
- **AD-6 Stored state shape:** exactly the keys `schemaVersion`, `settings { lengthMin, breakMin, timerDisplay, sound, warningSound }`, `blocklist`, `activeMode`, `phase` (`idle|running|choice|break`), `session { startedAt, lengthMin, endsAt, resumed }`, `breakEndsAt`, `lastChoice { gainMin, finishedTypes }`, `progress { real, demo }`, `lastSeen` in `storage.local`, and `warning { tabId, deadline }` in `storage.session`. `Progress = { minutes, finished[], pick, pickLocked, streakDates[], seen { finishedCount, minutes } }`. Key names in `shared/storageKeys.js`; `initialState()` in `core/state.js`.
- **AD-7 Progress split by mode:** reducer reads/writes only `progress[activeMode]`; settings and blocklist are shared. `setDemoMode` and `resetDemo` only in `idle` (`resetDemo` only with `activeMode` `'demo'`). Demo sessions never add streak dates.
- **AD-8 No URL stored:** the shell reduces a URL to a hostname in memory for `pageShown`; nothing about browsing is persisted or logged. Navigation listeners return at once in `idle` and `break`.
- **AD-9 One overlay script, injected on demand:** `overlay/overlay.js` has modes `cornerTimer`, `warning`, `aborted`, `reminder`; at most one visible, new `show*` replaces the current. Injected only by the `overlay` effect via `chrome.scripting.executeScript({ files, injectImmediately: true })` on the top frame; failures on `chrome://`, Web Store, PDF viewer are caught and ignored. Guards against double injection and removes itself when `chrome.runtime.id` is undefined. Phase × tab table decides which mode is shown.
- **AD-10 Warning countdown is reducer state:** `pageShown` for a blocklisted host while running with no warning sets `warning = { tabId, deadline: now + 10 000 }`; only one warning; the overlay's `countdownExpired`, the alarm and the `setTimeout` are all ticks (first wins). Leaving (`tabRemoved` of warned tab, `pageShown` on it with a non-blocked host, or `pageShown` via `activate` on another tab) clears it and sends `hide`. Warning abort sends `showAborted`; completion during a countdown sends `showReminder`.
- **AD-11 One message contract:** all message types and rejection reasons are constants in `shared/messages.js`; messages are `{ type, ...payload }`. Intents: `startSession`, `stopSession`, `abortSession`, `countdownExpired`, `chooseBreak`, `pickBuilding`, `markSeen`, `updateSettings`, `addBlocked`, `removeBlocked`, `setDemoMode`, `resetDemo`, `openApp`. Commands: `showWarning`, `showAborted`, `showReminder`, `showCornerTimer`, `hide`. Offscreen messages carry `target: 'offscreen'`. Pages read `chrome.storage` and subscribe to `storage.onChanged` (never state in messages). Every intent replies `{ ok: true }` or `{ ok: false, reason }`; a rejected intent changes nothing.
- **AD-12 Sounds are effects:** reducer emits `playSound { sound: 'end' | 'warning' }` behind `settings.sound` / `settings.warningSound`; the shell plays all sound through one on-demand offscreen document (`AUDIO_PLAYBACK`). If the group rejects the warning sound, `warningSound` defaults off and its switch is hidden.
- **AD-13 Buildings finish only on completion:** completion adds `session.lengthMin` to `progress.minutes`, loops finishing `pick` while minutes cover it (append to `finished`, subtract, `pickLocked = false`), writes `lastChoice`, adds today's date to `streakDates` (real only), sets `phase = 'choice'`. `startSession` sets `pickLocked = true`; abort/stop leave it. `pickBuilding` rejected while locked; a pick change never finishes a building. Types table in `core/buildings.js`; `availableTypes(progress)` is the only availability check (all six today). Norwegian names in `shared/text.js`.
- **AD-14 Blocklist matching:** `core/blocklist.js` owns `normalize(input) → domain | error` and `matches(hostname, blocklist)` (equal or ends with `.` + entry). Matching runs only on `pageShown`; editing the list never adds or cancels a running countdown.
- **AD-15 Settings timing:** `timerDisplay`, `sound`, `warningSound` apply immediately (a `timerDisplay` change while running emits `checkActiveTab`, and `openFullscreen` if switching to fullscreen). `lengthMin`/`breakMin` apply from the next session/break; out-of-range values rejected with `outOfRange`.
- **AD-16 Streak as local dates:** `streakDates` holds local `YYYY-MM-DD`; `streak(dates, today)` in `core/streak.js` is the only computation, used by every view; today counts as unbroken until local midnight.
- **AD-17 Versioned state:** `SCHEMA_VERSION` in `core/state.js` raised with any AD-6 change; before the v1 hand-in tag a mismatch resets to `initialState()`, after it `core/migrate.js` runs.
- **AD-18 Fixed event list** in `core/events.js`: `tick`, `startup`, `pageShown { tabId, hostname, via: load|history|activate|recheck }`, `tabRemoved`, plus every intent. Chrome signal mapping: `webNavigation.onCommitted` (top frame) → load; `onHistoryStateUpdated` → history; `tabs.onActivated` and `windows.onFocusChanged` to a normal window → activate; `checkActiveTab` effect → recheck; `tabs.onRemoved` → `tabRemoved`; alarms/`setTimeout` → `tick`; `onStartup`/`onInstalled`/worker start → `startup`. `pageShown` only for the active tab of the last-focused normal window; focus to no window or to the full-screen timer window is ignored.
- **AD-19 Fixed effect list** in `core/effects.js`, run in order after save: `overlay { tabId, command }` (inject, await, send), `hide { tabId }`, `hideAll` (when phase leaves running/choice), `checkActiveTab` (on entering running/choice, at startup, after a gap), `playSound`, `openFullscreen` (find or create a `popup` window), `focusApp` (find or create the Focus App tab).
- **AD-20 Overlay renders only its command payload:** never reads storage. `showWarning { deadline, hostname, gainMin, buildingName }`, `showAborted { buildingName, minutes, required }`, `showReminder { gainMin, buildingName, minutes, required, breakMin }`, `showCornerTimer { endsAt, buildingType, buildingName }`, `hide` (ignored by an open aborted prompt). The overlay sends only `abortSession`, `countdownExpired`, `startSession`, `chooseBreak`, `openApp`. System fonts and inline SVG only. A unit test checks its inlined message constants against `shared/messages.js`.
- **Session lifecycle:** `idle → running` (startSession); `running → idle` (stop/abort/warning deadline); `running → choice` (tick at endsAt); `choice → running` (startSession); `choice → break` (chooseBreak); `break → running` (startSession); `break → idle` (tick at breakEndsAt). Intent/phase acceptance table; anything else rejected with `wrongPhase` and changes nothing.
- **Conventions:** camelCase file names; intents as imperative verbs; building types as numbers 1–6 in data, names only via `shared/text.js`; instants in ms (`…At`, `deadline`), durations `…Min`/`…Ms`, days local `YYYY-MM-DD`; only Byen sends `markSeen { finishedCount, minutes }`; one island layout module shared by Byen and the full-screen window; reducer never throws (rejects with a reason); shell catches failed Chrome calls and logs to console only; UI text Norwegian bokmål, core returns no display strings; all Chrome listeners registered synchronously at the worker's top level with static imports only.
- **Architecture amendments A–F (2026-12-07):** accepted during story breakdown and written into `ARCHITECTURE-SPINE.md` → Amendments: overlay payloads carry `buildingType` and progress, shell adds names (A, AD-20); `hideAll { exceptTabId }` (B, AD-19); completion beats a late abort when `endsAt ≤ deadline` (C, AD-4); pages refusing the overlay still abort, known limitation (D, AD-9); `openFullscreen` never takes focus (E, AD-19); building forms drawn twice, kept in step (F, AD-20). Where the AD summaries above differ, the stories and the amended spine win.
- **Warning sound (PRD §8 Q1):** decided 2026-12-07 to keep it. `settings.warningSound` exists with a visible switch in Innstillinger; the sound must not reward triggering the warning (SM-C1).
- **Skill tree (PRD §6.1 stretch goal):** planned as an optional final epic. It plugs into `availableTypes(progress)` (AD-13); its rules are specified when that epic starts.
- **Operations:** no server or hosting; unit tests must pass before a merge to `main` (CI deferred); hand-in is a git tag and `manifest.version` matches it; the manual test plan includes a packed-build check of demo timing; README states incognito is not supported.

### UX Design Requirements

From `DESIGN.md` (look) and `EXPERIENCE.md` (behaviour). Mock references: `mockups/hovedvisning.html` (Byen, seven states) and `mockups/varselvindu.html` (`?state=countdown|aborted|reminder`); where they disagree, the spines win.

UX-DR1: Design tokens as CSS custom properties for every colour, type style, radius and spacing step in the DESIGN.md frontmatter (gold, fjord, panel, text, danger, scrim, world materials; figure/headline/title/body/button/label; radii bar–pill; spacing 4–32). `tabular-nums` set on body and inherited (Tabular Rule). Familjen Grotesk self-hosted (weights 500–700, latin + latin-ext woff2 from the mockups' `fonts/`) used only for figures, headings and the wordmark; system UI face for all other text.
UX-DR2: Button set: primary (gold fill, Fjord Ink, 17px label with a 13px second line stating exactly what the action adds, «Start økt / +25 min til naustet»; hover `gold-hover`; active nudges 1px), secondary (transparent, hairline, «Ta pause · N min» with N the current break length), stop (small, left-aligned, 28px below content, Soft Coral, «Stopp økt»), quiet (small hairline, Mist Text, «Avbryt økt»), disabled (45% opacity, not-allowed). 2px gold focus ring with 3px offset and 6px radius on every focusable element; native outline never removed without replacement. All buttons act at once; no confirmation dialogs anywhere.
UX-DR3: Top bar (64px, Fjord Panel, hairline below): hex wordmark (grass hex with a falu-red house) + «Focus App» linking to Byen; tabs «Byen», «Blokkeringsliste», «Innstillinger» switching the tab's view in place with `aria-current="page"` and gold active fill; streak on the right as text («6 dager på rad», singular «1 dag på rad», figure in grotesk 24px); «Demomodus · 1 sek = 1 min» pill badge while demo mode is on.
UX-DR4: Island renderer (`pages/shared/island.js`), shared by Byen and the full-screen window: SVG filling the area below the top bar, island centred at ~42% width over radial fjord water; flat-topped extruded hex tiles (radius 58, squashed 0.56, 16px extrusion, alternating grass variants, sand shore, grey rock point, reserved shallow-water tile); spruce clusters on unbuilt land. Not interactive (no hover, focus or click); has a text alternative listing the buildings («4 bygg på øya: stabbur, naust, …»).
UX-DR5: Six building forms, flat-shaded three-tone solids with no gradients or outlines, identical at every size (island, 56px picker thumbnail, 112/80px vignette): Stabbur (small dark-red storehouse on posts), Naust (long falu-red boathouse, white-framed gable door), Våningshus (two-storey ochre farmhouse, lit upper windows), Låve (large falu-red barn with låvebru ramp), Fyr (white and red stacked lighthouse with lit lantern), Brygge (plank pier on piles into the water). Placement: Naust and Brygge on shore tiles, Fyr on the rock point, Brygge into a reserved water tile drawn after all tiles and never covered by land; other types fill land slots from the centre outward.
UX-DR6: Building under construction: its tile lifts 14px (0.9s ease-out on arrival) with the tile-lift ellipse shadow; the built part drawn solid, clipped to exactly the progress fraction of its height; the rest as a dashed sand ghost outline; pale scaffolding poles to just above the built height. A just-finished building gets one 3px gold ellipse around its tile and nothing more; every building finished since the last visit gets it.
UX-DR7: Three-part progress ring and bar (Three-Part Ring Rule): ring radius 76, 9px stroke over a 13px dark track, `pathLength="100"`, white start tick at 12 o'clock; segments House White (seen), Live Gold (new since last visit), and a thin opaque gold arc for the running session's pending minutes (3px on ring, 1.5px outline on bar). The gold gain arc animates in over 1.4s after 0.5s once Byen becomes visible, then Byen sends `markSeen`. Bar is an 8px Hairline track with 4px radius and is a real `progressbar` with min, max and current minutes. Exact to the minute.
UX-DR8: HUD panel (360px, 28px from top and right, Fjord Panel, hairline, 24px padding, HUD-lift shadow, `aria-live="polite"`): headline, figure (52px grotesk, unit in 17px body Mist Text), bar, one note, action stack; at most one gold primary action per state.
UX-DR9: Byen states, each with its HUD content and single primary action: First use («Øya di», empty Stabbur bar, line that no setup is needed and which sites are blocked, «Start økt», summary «Øya er tom. Første bygg kommer etter 60 fokusminutter.», streak «0 dager på rad»); Idle («‹Bygg› under bygging», «85 / 120 min», «Start økt»); Idle with new progress (gold note «+25 min siden sist», shown once); Session running («Økt pågår», «18:42 igjen», pending arc, no primary, «Stopp økt» below, locked type named, optional muted «Fortsatte etter pause i Chrome»); Choice waiting («Økta er ferdig», gain on ring and bar, «Ny økt» + «Ta pause · N min»); Building finished («Bygg ferdig, velg neste», carry-over line «Det har fått plass på øya. 15 minutter gikk videre til neste bygg.», picker, «Ny økt» + «Ta pause»); Several buildings finished («2 bygg står ferdig: stabbur og stabbur» + carry-over); Break («Pause», countdown, «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.», «Start økt nå»; ends to Idle); Demo (same states on the demo city).
UX-DR10: Byggvelger «Velg neste bygg»: a native radio-group fieldset of six rows (56px thumbnail, name, minutes in Mist Text; hairline, 10px radius; checked row gold border on Raised Panel; radio visually hidden, focus shown on the row; arrow keys move the pick). Current pick preselected (last built type, or Stabbur). Open from a building finishing until the next session starts, including across a break; before the first building open from first use (hidden in the First use state with Stabbur preselected). Changing the pick moves the lifted tile and ghost to the new type's place at once; carried-over minutes go to the new pick. Not shown while a session runs.
UX-DR11: City summary plate pinned bottom-left (28px, 24px): «4 bygg på øya · 745 fokusminutter» with the count in Frost Text.
UX-DR12: Varselvindu (overlay, countdown state): Fjord Scrim (95%) over the whole page, which cannot be clicked; one opaque dialog ≤ 440px with HUD lift, 10px rise over 0.5s; 112px vignette of the building under construction beside the heading «Økta di pågår» and line «Forlat siden innen 10 sekunder, ellers avbrytes økta.»; countdown ring (104px, Soft Coral 4px stroke over a Hairline track, draining clockwise one step per second, figure pulsing opacity 0.4→1 once per second); gold stake line «+25 min til naustet hvis du går tilbake» and the blocked domain «videoside.no er på blokkeringslista.» in 14px Mist Text; only the quiet «Avbryt økt» and a 36px close button, both aborting at once. `role="alertdialog"` labelled by its heading; focus lands on the heading (a reflex Enter does nothing); Esc is ignored; countdown announced at 10, 5 and 0 seconds only. System fonts and inline SVG only.
UX-DR13: Varselvindu after an abort: the same window changes in place to «Økta ble avbrutt. Vil du starte en ny?» with a note that the building is unchanged («Naustet står som før, med 85 av 120 min.»), «Start ny økt» (primary) and «Nei takk» (secondary). «Nei takk», the close button and Esc close it locally and leave the page usable; it ignores `hide` until dismissed. Nothing is said about loss.
UX-DR14: Påminnelse (reminder overlay): same dialog with no countdown, no red, no loss: «Økta er ferdig», «Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.», «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.», «Ny økt» (primary) and «Ta pause · 5 min». Break leaves the page usable; new session turns it into the warning window; Esc and close just close it, and it returns on the next blocklisted page until the choice is made. A completion during a countdown turns the warning window into the reminder in place.
UX-DR15: Overlay responsive and motion rules: below 480px the dialog padding is 20px, gap 16px, vignette 80px, ring 88px, figure 44px, heading 22px. Under reduced motion the ring stays full and static, only the number changes, and the rise animation is removed.
UX-DR16: Corner timer overlay: countdown (mm:ss) and building name only, no buttons; clicking it opens or focuses the Focus App tab (`openApp`); same corner on every page; hidden while the warning or reminder is shown; disappears when the session ends or stops. Not shown on pages that disallow overlays.
UX-DR17: Full-screen timer window: opens when a session starts with *fullskjerm* (and when switching to it mid-session); shows the island with the building growing live and the HUD with the countdown as the large figure; only a «Lukk» button, which closes the window without affecting the session; at session end shows «Økta er ferdig» and the gain until the choice is made in the Focus App tab. Focus moving to it never counts as leaving a blocked tab.
UX-DR18: Blokkeringsliste view: one field and «Legg til»; a pasted URL is reduced to its domain and the domain shown before saving; duplicates and invalid entries get an inline message under the field; each row has «Fjern», removing at once and offering «Angre» for about 5 seconds; empty state «Ingen sider er blokkert. Legg til en side over.»
UX-DR19: Innstillinger view: session length, break length, timer display (*hjørne* / *fullskjerm* / *skjult*), end sound, and the warning sound (kept by the group 2026-12-07: the switch is shown; it plays when a warning starts, via AD-12). Saved on change with a short «Lagret» next to the field, no Save button; out-of-range values show an inline message and keep the last valid value.
UX-DR20: Demo section «For presentasjon» at the bottom of Innstillinger: explanatory text (1 second = 1 minute, separate demo city, turning off restores the real city and streak); the switch disabled with the reason «Kan endres når ingen økt eller pause pågår.» while a session, break or choice is in progress; «Nullstill demobyen» shown only while demo mode is on, acting at once, disabled with the same reason.
UX-DR21: Tab title states: «Focus App · Byen» normally; «19 min igjen · Focus App» while running (updated each minute, each second in the last minute); «Økta er ferdig · Focus App» until the choice; «Pause · N min igjen · Focus App» during a break. No icon badge, popup or system notification.
UX-DR22: Voice and copy: Norwegian bokmål throughout per the EXPERIENCE.md glossary; *du*; short neutral sentences, no exclamation marks; exact numbers; building names in definite form in running text («naustet»); never shame, praise or reward drifting. Banned: system notifications, icon badges, confetti/reward effects, celebratory sounds beyond the one end sound, streak-loss warnings, anything that rewards triggering the warning (SM-C1, NFR-5).
UX-DR23: Layout and responsiveness: island fills the viewport below the top bar with the HUD over open water; below 1000px the world becomes a column (island a fixed 440px band, HUD and summary flow below with 16px gutters); below 620px the top bar wraps, the streak drops to its own row and the island shrinks to 340px. Usable at 200% zoom.
UX-DR24: Accessibility floor: everything works by keyboard in reading order (top bar, HUD, picker, city summary); click or Enter/Space acts, no drag or hover-only actions; targets at least 24×24 px, primary actions full-width in the HUD; colour and sound are never the only signal; `prefers-reduced-motion` removes the tile lift, ring and bar animation and the blink, showing final states at once. The app never moves focus away from what the user is doing in another tab; only the warning and reminder take focus, inside the blocked page.

### FR Coverage Map

FR-1: Epic 1 - Start a session in two clicks from the toolbar icon
FR-2: Epic 4 - Set session and break lengths (Epic 1 runs on the 25/5 defaults)
FR-3: Epic 4 - Timer display: corner, full screen, hidden (Epic 1 shows the time in Byen and the tab title only)
FR-4: Epic 1 - Complete a session and add its minutes
FR-5: Epic 4 - Turn the end sound on or off (Epic 1 plays it, default on)
FR-6: Epic 1 - End-of-session choice and break
FR-7: Epic 1 - Pause and resume when Chrome closes or the PC sleeps (the warning part is verified in Epic 2)
FR-8: Epic 2 - Edit the blocklist
FR-9: Epic 2 - Show the warning window
FR-10: Epic 2 - Keep the session by leaving
FR-11: Epic 2 - Abort the session and offer a new one
FR-12: Epic 2 - Show the reminder window
FR-13: Epic 2 - No blocking outside sessions
FR-14: Epic 1 - Show the city with the building under construction and its progress
FR-15: Epic 3 - Finish buildings, carry minutes over, all six types on the island
FR-16: Epic 3 - Pick the next building (Byggvelger)
FR-17: Epic 3 - Count the streak
FR-18: Epic 3 - Show the streak
FR-19: Epic 5 - Turn demo mode on and off
FR-20: Epic 5 - Faster time in demo mode
FR-21: Epic 5 - Separate demo data and reset
FR-22: Epic 1 - Stop a session early

NFR coverage: NFR-2, NFR-3, NFR-5, NFR-7 in Epic 1 and kept by every later epic; NFR-1 and NFR-4 (warning) in Epic 2; NFR-4 (tab opens) in Epic 1; NFR-6 grows story by story (unit tests with each core rule, manual test cases with each browser behaviour) and is completed in Epic 5; NFR-8 in Epic 5.

## Epic List

### Epic 1: A focus session that builds the first stabbur
Ida installs the extension, opens Focus App and starts a 25-minute session in two clicks, with no setup. The session runs, survives Chrome closing or the PC sleeping, and can be stopped. When it completes, the end sound plays, the tab title changes, and the minutes appear on the stabbur under construction on the island, with the exact ring and bar. She then chooses a new session or a break. This epic lays the foundation the rest builds on: the project scaffold, the pure reducer with its state, events, effects and messages, the service-worker shell, the design tokens and the island renderer.
**FRs covered:** FR-1, FR-4, FR-6, FR-7, FR-14, FR-22 (on the defaults of FR-2 and FR-5)
**UX-DRs:** UX-DR1, UX-DR2, UX-DR3 (without streak and badge), UX-DR4, UX-DR5 (Stabbur), UX-DR6, UX-DR7, UX-DR8, UX-DR9 (first use, idle, new progress, running, choice, break), UX-DR11, UX-DR21, UX-DR22, UX-DR23, UX-DR24

### Epic 2: Blocking and the warning window
During a session, opening a blocklisted site shows the warning window within a second, with a 10-second countdown. Leaving keeps the session; staying, «Avbryt økt» or closing aborts it and offers a new one in a neutral tone. After a completed session, blocked sites show the reminder window until the choice is made, and outside sessions nothing is blocked or inspected. Ida edits her blocklist in Blokkeringsliste.
**FRs covered:** FR-8, FR-9, FR-10, FR-11, FR-12, FR-13 (plus the warning part of FR-7; NFR-1, NFR-4)
**UX-DRs:** UX-DR12, UX-DR13, UX-DR14, UX-DR15, UX-DR18

### Epic 3: The city grows
When a building reaches its minutes it stands finished on the island with one gold outline, leftover minutes carry over (finishing several buildings in a row if they are enough), and Ida picks the next of the six types in Byggvelger, locked once a session starts. All six building forms and their placement rules are drawn. The streak counts consecutive days and is shown in the top bar.
**FRs covered:** FR-15, FR-16, FR-17, FR-18
**UX-DRs:** UX-DR3 (streak), UX-DR5 (all six forms and placement), UX-DR6 (finished outline), UX-DR9 (building finished, several finished), UX-DR10

### Epic 4: Settings and timer displays
Ida tunes the app to how she works in Innstillinger: session and break lengths, the end sound, the warning sound, and how the timer is shown. The corner timer follows her across tabs, and the full-screen timer window shows the island growing live on a second monitor.
**FRs covered:** FR-2, FR-3, FR-5 (and the warning sound decided for PRD §8 Q1)
**UX-DRs:** UX-DR16, UX-DR17, UX-DR19

### Epic 5: Demo mode and hand-in
The group, and the examiner on their own, can demonstrate a full session and a finished building in about a minute on a separate demo city, then turn demo mode off and find the real city and streak unchanged. The repo is ready to hand in: README with «Load unpacked», the test setup with a test blocklist, the complete manual test plan (including the packed-build demo-timing check), and the v1 git tag.
**FRs covered:** FR-19, FR-20, FR-21 (plus NFR-6 completion and NFR-8)
**UX-DRs:** UX-DR3 (demo badge), UX-DR9 (demo), UX-DR20

### Epic 6 (optional stretch): Skill tree
Some building types start locked and are unlocked through a skill tree (PRD §6.1). Built only if there is time before the hand-in; otherwise it ships soon after v1. Its rules are specified when the epic starts, and it plugs into `availableTypes(progress)` (AD-13).
**FRs covered:** none in v1 (FR-16's deferred skill-tree note)

## Epic 1: A focus session that builds the first stabbur

Ida installs the extension, opens Focus App and starts a 25-minute session in two clicks with no setup. The session runs in real time, survives Chrome closing or the PC sleeping, and can be stopped. When it completes, the end sound plays, the tab title changes, and the minutes appear on the stabbur under construction on the island with an exact ring and bar, after which she chooses a new session or a break. The epic also lays the foundation the later epics build on: scaffold, pure reducer with its state, events, effects and messages, the service-worker shell, design tokens and the island renderer.

### Story 1.1: Install and open the Focus App tab

As a developer in the group,
I want the project scaffold, the shared contracts and a toolbar icon that opens the one Focus App tab,
So that every later story builds on the same files, names and folder rules.

**Covers:** FR-1 (opening the tab), NFR-2, NFR-4 (tab opens), NFR-7, AD-1, AD-6, AD-11, AD-17, AD-18, AD-19 (`focusApp`), Structural Seed, Stack, Dependency rules, Conventions (listeners)

**Acceptance Criteria:**

**Given** a fresh clone with Node.js 26 LTS
**When** the developer runs `npm test`
**Then** it runs `node --test --import ./tests/setup.js tests/` from `package.json` (`"type": "module"`, no `dependencies` or `devDependencies`) and passes
**And** `tests/setup.js` sets `process.env.TZ = 'Europe/Oslo'`, and test files are named `*.test.js`

**Given** the repo
**When** the developer opens `extension/manifest.json`
**Then** it is Manifest V3 with `name` «Focus App», `minimum_chrome_version` `"158"`, permissions exactly `storage`, `alarms`, `tabs`, `scripting`, `webNavigation`, `offscreen`, `host_permissions` `["<all_urls>"]`, `background` `{ "service_worker": "shell/background.js", "type": "module" }`, an `action` with no `default_popup`, and toolbar icons in `assets/icons/` drawn from the wordmark (grass hex with a falu-red house)
**And** it has no `content_scripts` and no `web_accessible_resources`

**Given** the Structural Seed
**When** the scaffold is created
**Then** the folders `extension/core`, `shell`, `shared`, `pages/app`, `pages/fullscreen`, `pages/offscreen`, `pages/shared`, `overlay`, `assets`, plus `tests/` and `test-setup/` exist
**And** a unit test (`tests/dependencies.test.js`) reads every `import` in `extension/` and fails if a file breaks the dependency table (`core/` → `core/` only; `shared/` → nothing; `shell/` → `core/`, `shared/`; `pages/` → `shared/`, `pages/shared/` and `core/buildings.js`, `core/blocklist.js`, `core/streak.js`, `core/time.js` only, never `core/reduce.js`; `overlay/overlay.js` → nothing)

**Given** `shared/storageKeys.js` and `core/state.js`
**When** `initialState()` is called
**Then** it returns exactly the AD-6 keys: `schemaVersion: SCHEMA_VERSION` (`1`), `settings { lengthMin: 25, breakMin: 5, timerDisplay: 'corner', sound: true, warningSound: false }`, `blocklist ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']`, `activeMode: 'real'`, `phase: 'idle'`, `session: null`, `breakEndsAt: null`, `lastChoice: null`, `lastSeen: 0`, `warning: null`, and `progress.real` and `progress.demo` each `{ minutes: 0, finished: [], pick: 1, pickLocked: false, streakDates: [], seen: { finishedCount: 0, minutes: 0 } }`
**And** a unit test checks that the key names in `shared/storageKeys.js` equal the keys of `initialState()`, with `warning` routed to the `session` area and every other key to `local`

**Given** `shared/messages.js`, `core/events.js` and `core/effects.js`
**When** the developer reads them
**Then** `shared/messages.js` exports constants for the 13 intents of AD-11, the 5 overlay commands, the offscreen target `'offscreen'`, and the rejection reasons `wrongPhase`, `outOfRange`, `invalidPayload` and `unknownEvent` (their meaning is fixed in Story 1.2)
**And** `core/events.js` lists `tick`, `startup`, `pageShown { tabId, hostname, via }` (`via` one of `load`, `history`, `activate`, `recheck`), `tabRemoved { tabId }` and every intent; `core/effects.js` lists `overlay`, `hide`, `hideAll`, `checkActiveTab`, `playSound`, `openFullscreen`, `focusApp`, each with a small constructor function

**Given** Chrome 158 with the extension loaded unpacked and no Focus App tab open
**When** Ida clicks the toolbar icon
**Then** one tab opens on `pages/app/app.html`, titled «Focus App · Byen», and is usable within 1 second
**And** a second click on the icon, from any tab or window, focuses that tab and its window instead of opening another one

**Given** `shell/background.js`
**When** the service worker starts
**Then** every Chrome listener (here `chrome.action.onClicked`) is registered synchronously at the top level, and the worker uses only static `import`
**And** the toolbar click calls the `focusApp` handler in `shell/effects.js` (find the tab by its extension URL with `chrome.tabs.query`, then `tabs.update({ active: true })` and `windows.update({ focused: true })`, or `tabs.create`), and failed Chrome calls are caught and logged to the console only

**Given** the repo root
**When** a group member reads `README.md` and `test-setup/manual-test-plan.md`
**Then** the README stub says how to load `extension/` unpacked in Chrome and how to run `npm test`
**And** the manual test plan exists with a case format (ID, requirement, steps, expected result) and the first cases: icon opens the tab, a second click focuses the same tab, the tab is usable within 1 second

### Story 1.2: Session rules in the core reducer

As a developer in the group,
I want every session rule in one pure reducer with unit tests,
So that starting, stopping, completing, choosing and breaking behave the same everywhere and can be tested without Chrome.

**Covers:** FR-1, FR-4, FR-6, FR-14, FR-15 (finishing loop), FR-17 (streak dates only), FR-22, NFR-5, NFR-6, AD-2, AD-4 (steps 2 and 4), AD-6, AD-7 (reads and writes `progress[activeMode]` only), AD-11 (replies), AD-12 (`end`), AD-13, AD-16 (dates), AD-19, Session Lifecycle

**Acceptance Criteria:**

**Given** `core/reduce.js`
**When** it is called as `reduce(state, event, now)`
**Then** it returns `{ state, effects, result }` with `result` `{ ok: true }` or `{ ok: false, reason }`, never throws, never mutates its input, and never references `chrome`, `Date.now()`, timers or the DOM
**And** a rejected event returns the input state unchanged and no effects; an event type not in `core/events.js`, or one whose story is not built yet (`abortSession`, `countdownExpired`, `pickBuilding`, `updateSettings`, `addBlocked`, `removeBlocked`, `setDemoMode`, `resetDemo`), is rejected with `unknownEvent`, while `pageShown` and `tabRemoved` are accepted with no change until Epic 2

**Given** any intent that the reducer rejects
**When** it picks the reason
**Then** it applies this one rule, checked in this order, which every later story follows: `unknownEvent` (the type is not in `core/events.js`, or its story is not built yet); `wrongPhase` (the intent is not accepted in the current phase per the Session Lifecycle table, or it is a `pickBuilding` while `pickLocked`, or a `resetDemo` outside demo mode); `invalidPayload` (a required field is missing, an unknown field is present, or a value has the wrong type, for example `'45'` as a string, `'2'` as a pick, `NaN`, `null` or `undefined`; also a value that can never be valid whatever the range: a `markSeen` value that is not a non-negative integer or is ahead of progress, a blocklist entry that `normalize` rejects, or a `setDemoMode` `mode` other than `'real'` or `'demo'`); `outOfRange` (a well-typed number or enum value outside its allowed set, for example `lengthMin: 5`, `lengthMin: 12.5`, `timerDisplay: 'diagonal'` or `pickBuilding { type: 7 }`)
**And** the blocklist adds two reasons of its own in Story 2.1, `duplicate` and `notFound`; no other reasons exist, and a unit test checks that every reason the reducer returns is a constant in `shared/messages.js`

**Given** `core/time.js`, `core/buildings.js` and `shared/text.js`
**When** they are imported
**Then** `unitMs(false)` returns `60000`, `unitMs(true)` returns `1000`, and `localDate(now)` returns the local `YYYY-MM-DD` of `new Date(now)`
**And** `core/buildings.js` holds the table `1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360`, `requiredMinutes(type)`, `availableTypes(progress)` (all six) and `totalMinutes(finished, minutes)` (sum of the requirements of `finished` plus `minutes`)
**And** `shared/text.js` holds, for all six types, every name form the later stories use: the display name («Stabbur», «Naust», «Våningshus», «Låve», «Fyr», «Brygge»), the indefinite lower-case name («stabbur», «naust», «våningshus», «låve», «fyr», «brygge») and the definite form («stabburet», «naustet», «våningshuset», «låven», «fyret», «brygga»), so no later story adds a name

**Given** `phase` `idle`, `choice` or `break`
**When** `startSession` is reduced at `now`
**Then** `phase` becomes `running`, `session` is `{ startedAt: now, lengthMin: settings.lengthMin, endsAt: now + settings.lengthMin × unitMs(activeMode === 'demo'), resumed: false }`, `breakEndsAt` and `lastChoice` become `null`, `progress[activeMode].pickLocked` becomes `true`, and the effects are `[checkActiveTab]` from `idle` or `break`, and `[hideAll, checkActiveTab]` from `choice` (AD-19: `phase` leaves `choice`)
**And** `startSession` while `running` is rejected with `wrongPhase` and the running session is untouched

**Given** `phase` `running`
**When** `stopSession` is reduced
**Then** `phase` becomes `idle`, `session` becomes `null`, `minutes`, `finished`, `pickLocked` and `streakDates` are unchanged, no `lastChoice` is written, and the effects are `[hideAll]`
**And** `stopSession` in `idle`, `choice` or `break` is rejected with `wrongPhase`

**Given** `phase` `running` with `session.lengthMin` 25 and `progress.real.minutes` 50 on pick 1
**When** `tick` is reduced at `now ≥ session.endsAt`
**Then** exactly 25 minutes are added (never more, however late `now` is), `minutes` reaches 75, `finished` becomes `[1]`, `minutes` becomes 15, `pickLocked` becomes `false`, `pick` stays 1, `lastChoice` is `{ gainMin: 25, finishedTypes: [1] }`, `session` becomes `null` and `phase` becomes `choice`
**And** a completion that does not reach the requirement leaves `finished` and `pickLocked` (`true`) unchanged with `finishedTypes: []`; a gain large enough loops and finishes several buildings of the picked type until less than the requirement is left

**Given** a completion
**When** it is reduced in real mode
**Then** `localDate(now)` is added to `progress.real.streakDates` once (no duplicate for a second session the same day), and nothing is added in demo mode
**And** the effects are, in order, `playSound { sound: 'end' }` if `settings.sound` is on and `now − endsAt ≤ 45 000`, then `hideAll` (`phase` leaves `running`), then `checkActiveTab` (`phase` enters `choice`); with sound off, or detected more than 45 000 ms late, there is no `playSound`

**Given** `phase` `choice`
**When** `chooseBreak` is reduced
**Then** `phase` becomes `break`, `breakEndsAt` is `now + settings.breakMin × unitMs(activeMode === 'demo')`, `lastChoice` becomes `null`, and the effects are `[hideAll]`
**And** `chooseBreak` in any other phase is rejected with `wrongPhase`

**Given** `phase` `break`
**When** `tick` is reduced at `now ≥ breakEndsAt`
**Then** `phase` becomes `idle` and `breakEndsAt` becomes `null`, with `playSound { sound: 'end' }` only if `settings.sound` is on and `now − breakEndsAt ≤ 45 000`, and nothing starts by itself
**And** every `tick` sets `lastSeen = now` in every phase, before the completion step

**Given** any phase
**When** `markSeen { finishedCount, minutes }` or `openApp` is reduced
**Then** `markSeen` stores the values in `progress[activeMode].seen` and changes nothing else
**And** `markSeen` is rejected with `invalidPayload` if a value is not a non-negative integer, if `finishedCount > finished.length`, or if `finishedCount === finished.length` and `minutes > progress.minutes` (the values would be ahead of the current progress)
**And** `openApp` changes no state and returns the effect `[focusApp]`

**Given** any phase
**When** `startup` is reduced at `now`
**Then** it is accepted in every phase, runs the same steps as `tick` (so a session or break whose end has passed completes, and `lastSeen` is set), changes nothing else, and replies `{ ok: true }`
**And** after those steps it emits `checkActiveTab` when `phase` is `running` or `choice`, and no `checkActiveTab` in `idle` or `break`

**Given** the rules above
**When** `npm test` runs
**Then** `tests/reduce.test.js`, `tests/time.test.js` and `tests/buildings.test.js` cover every accepted and rejected transition in the Session Lifecycle table, the rejection-reason rule and its order, the `markSeen` limits (equal to progress accepted, one ahead rejected), `startup` in each phase (with and without `checkActiveTab`, and completing an expired session), the finishing loop with carry-over and several finishes, the 45 s sound rule, streak dates (real only, no duplicates), and input immutability, all with fixed `now` values

### Story 1.3: The service worker runs sessions in real time

As a user,
I want the extension to keep my session going in the background and end it on time,
So that it completes whether or not the Focus App tab is open.

**Covers:** FR-1, FR-4, FR-6, NFR-2, NFR-3, AD-1, AD-3, AD-5, AD-6, AD-11, AD-17, AD-18 (intents, alarms, startup), AD-19

**Acceptance Criteria:**

**Given** `shell/queue.js`
**When** events arrive
**Then** each one is handled in one promise chain, one at a time: load both storage areas → `reduce(state, { type: 'tick' }, now)` → `reduce(state, event, now)` → save → arm timers → run effects in list order → resolve the sender's reply with `result`
**And** the queue takes its load, save, arm and effect functions as parameters, and a unit test shows that two `startSession` events sent back to back give `{ ok: true }` then `{ ok: false, reason: 'wrongPhase' }`, with one session saved

**Given** `shell/storage.js`
**When** a state is saved
**Then** it makes at most one `set` call to `chrome.storage.local` and one to `chrome.storage.session`, routing `warning` to `session` and every other AD-6 key to `local`, using a pure `splitByArea(state)` that is unit-tested
**And** no context other than `shell/` writes `chrome.storage` (no `storage.*.set` or `remove` in `pages/` or `overlay/`)

**Given** a saved state
**When** `shell/timers.js` arms the timers after a save
**Then** an `end` alarm is set at `session.endsAt` while `running`, a `break` alarm at `breakEndsAt` while `break`, a `warning` alarm plus a `setTimeout` at `warning.deadline` while a warning exists, and a `heartbeat` alarm with `periodInMinutes: 0.5` always; alarms that no longer match the state are cleared
**And** every alarm firing and the warning `setTimeout` enqueue `tick`

**Given** the service worker starts (`runtime.onStartup`, `runtime.onInstalled` or a plain worker start)
**When** `startup` is enqueued
**Then** a missing or different `schemaVersion` clears both storage areas and saves `initialState()` (logged to the console), and otherwise the stored state is kept
**And** `startup` is then reduced as in Story 1.2: it completes a session or break whose end passed while the worker was stopped, emits `checkActiveTab` when `phase` is `running` or `choice`, and the timers are re-armed

**Given** a page sends an intent with `chrome.runtime.sendMessage({ type, ...payload })`
**When** the shell receives it
**Then** it is enqueued and the reply is `{ ok: true }` or `{ ok: false, reason }`; an unknown `type` replies `{ ok: false, reason: 'unknownEvent' }`
**And** messages with `target: 'offscreen'` are ignored by the shell, and pages never receive state in a message

**Given** the effect runner in `shell/effects.js`
**When** effects are run after a save
**Then** each effect type in `core/effects.js` has exactly one handler, `focusApp` opens or focuses the Focus App tab, and the handlers for `overlay`, `hide`, `hideAll`, `checkActiveTab`, `playSound` and `openFullscreen` log and return until Stories 1.7, 2.2 and 4.4 fill them in
**And** an effect handler that throws or whose Chrome call fails is logged to the console and the remaining effects still run

**Given** a session started with the defaults and the Focus App tab closed
**When** 25 minutes pass with Chrome open
**Then** the session completes within a few seconds of `endsAt` (alarm-driven), `progress.real.minutes` grows by 25 and `phase` is `choice` in `chrome.storage.local`
**And** the manual test plan gains cases for: completion with the tab closed, a break ending to `idle`, state surviving a Chrome restart in `idle`, and the worker being stopped from `chrome://serviceworker-internals` mid-session without losing the session

### Story 1.4: Byen's frame: tokens, fonts, buttons and top bar

As a user,
I want the Focus App tab to open into a calm, readable frame with one top bar,
So that every view built later looks and behaves the same and works by keyboard and at any width.

**Covers:** NFR-4, AD-1, AD-11 (pages read storage and subscribe to changes), UX-DR1, UX-DR2, UX-DR3 (without streak and badge), UX-DR22, UX-DR23, UX-DR24

**Acceptance Criteria:**

**Given** the Focus App tab
**When** it loads
**Then** every colour, type style, radius and spacing step from the DESIGN.md frontmatter is a CSS custom property in one shared stylesheet, `font-variant-numeric: tabular-nums` is set on `body`, and Familjen Grotesk (weights 500–700, latin and latin-ext woff2 copied from the mockups' `fonts/` into `extension/assets/fonts/`) is self-hosted and used only for figures, headings and the wordmark; all other text uses the system UI face
**And** the button set follows UX-DR2 (primary with its 13px second line, secondary, stop, quiet, disabled) as shared classes, with a 2px gold focus ring, 3px offset and 6px radius on every focusable element, and the native outline is never removed without that replacement

**Given** the tab
**When** it renders the top bar (64px, Fjord Panel, hairline below)
**Then** it shows the hex wordmark and «Focus App» linking to Byen, and a nav with «Byen» marked `aria-current="page"` with the gold active fill
**And** there is no streak, no demo badge and no tab for a view that does not exist yet (Blokkeringsliste and Innstillinger are added by Stories 2.1 and 4.1)

**Given** the tab is open
**When** the stored state changes
**Then** one small page module reads a full snapshot of both storage areas at load and again on every `chrome.storage.onChanged`, hands it to the views, ignores keys they do not render, keeps no copy of state between snapshots, and never writes `chrome.storage` (AD-1)
**And** views that show a remaining time refresh it once per second from the stored end time only

**Given** the viewport and input
**When** the tab is used below 1000px, below 620px, at 200% zoom and by keyboard alone
**Then** the layout follows UX-DR23: below the top bar the world area fills the viewport, with places for the HUD panel over open water and the city summary bottom-left; below 1000px it becomes a column with 16px gutters; below 620px the top bar wraps
**And** every control is reachable in reading order and acts on click or Enter/Space, targets are at least 24×24px, and the manual test plan gains cases for the top bar, the focus ring, the three widths and 200% zoom

### Story 1.5: Byen HUD: start, stop and choose

As a user,
I want a calm panel in Byen that shows the state and offers the one action I need,
So that I can start a session in my second click, stop it, and make the choice afterwards.

**Covers:** FR-1, FR-4, FR-6, FR-22, NFR-4, NFR-5, AD-4 (views compute from end times), AD-11, UX-DR8, UX-DR9 (first use, idle, running, choice, break), UX-DR21, UX-DR22, UX-DR24

**Acceptance Criteria:**

**Given** the HUD panel (360px, 28px from top and right, 24px padding, HUD lift, `aria-live="polite"`) in the frame from Story 1.4
**When** the stored state is the first use (`phase` `idle`, `finished` empty, `minutes` 0)
**Then** it shows the headline «Øya di», the figure «0» with the unit «/ 60 min», an empty bar, the lead «Hver fullførte økt gir fokusminutter. Når bygget er ferdig, står det på øya.», the note «Ingen oppsett trengs. youtube.com, tiktok.com, instagram.com og reddit.com blokkeres under økta. Du kan endre lista senere.» and the primary «Start økt» with the second line «+25 min til stabburet»
**And** the list of sites in the note is built from the current stored `blocklist` (domains joined with commas and «og»), not hard-coded, so it shows the defaults on a fresh install and follows later edits
**And** after a stopped first session the same first-use state is shown again, with nothing marking the stop

**Given** `phase` `idle` with progress
**When** the HUD renders
**Then** it shows «Stabbur under bygging», the figure «35» with «/ 60 min», the bar and the primary «Start økt» / «+25 min til stabburet», where 25 is `settings.lengthMin` and the building is the current `pick`
**And** clicking it sends `startSession`; from the toolbar icon this is the second click (FR-1)

**Given** `phase` `running`
**When** the HUD renders
**Then** it shows «Økt pågår», the remaining time from `session.endsAt` as the figure (`m:ss`, or `h:mm:ss` from one hour) with the unit «igjen», the lead «Når tiden er ute, får stabburet 25 min. Blokkerte sider gir et varsel med 10 sekunder til å snu.», no primary action, and «Stopp økt» set 28px below the content (the lead's second sentence is kept from the start, although it becomes true only when Epic 2 adds blocking)
**And** «Stopp økt» sends `stopSession` at once with no confirmation, and the HUD returns to idle with the building unchanged

**Given** `phase` `choice`
**When** the HUD renders
**Then** it shows «Økta er ferdig», the figure with the current minutes «/ 60 min», the gold note «+25 min til stabburet» from `lastChoice.gainMin`, the primary «Ny økt» / «+25 min til stabburet» and the secondary «Ta pause · 5 min» (N is `settings.breakMin`)
**And** «Ny økt» sends `startSession` and «Ta pause · 5 min» sends `chooseBreak`; the choice waits with no time limit

**Given** `phase` `break`
**When** the HUD renders
**Then** it shows «Pause», the remaining time from `breakEndsAt` with «igjen», the lead «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.» and the primary «Start økt nå» / «+25 min til stabburet», which sends `startSession`
**And** when the break ends the HUD shows idle without any click

**Given** the HUD sends an intent
**When** the reply is a rejection (for example a stale doubled click giving `wrongPhase`)
**Then** it shows no error and leaves the HUD to the next snapshot from Story 1.4's storage module

**Given** the tab title
**When** the state changes
**Then** it reads «Focus App · Byen» in idle and first use, «N min igjen · Focus App» while running (N = remaining minutes rounded up, updated each minute) and «N sek igjen · Focus App» in the last minute (updated each second), «Økta er ferdig · Focus App» in `choice`, and «Pause · N min igjen · Focus App» during a break
**And** there is no icon badge, popup or system notification; copy uses *du*, no exclamation marks, exact numbers and the definite building name in running text

**Given** the HUD and keyboard alone
**When** it is used
**Then** every HUD action is reachable in reading order after the top bar and acts on click or Enter/Space, and primary actions are full-width in the HUD
**And** the manual test plan gains cases for: two clicks from icon to running session, stop with no confirmation, choice to break to idle, «Start økt nå» during a break, tab titles, and keyboard-only use of the HUD

### Story 1.6: The island with the stabbur under construction

As a user,
I want to see the island with my stabbur rising exactly as far as my minutes reach,
So that each finished session shows up as visible, exact progress.

**Covers:** FR-4 (visual cue next time visible), FR-14, FR-15 (finished stabburs drawn), NFR-5, AD-6 (`seen`), Conventions ("Seen" progress, Island), UX-DR4, UX-DR5 (Stabbur), UX-DR6 (lift, clip, ghost, scaffold), UX-DR7, UX-DR9 (idle with new progress), UX-DR11, UX-DR24

**Acceptance Criteria:**

**Given** `pages/shared/island.js`
**When** Byen draws it below the top bar
**Then** an SVG fills the area, with the island centred at about 42% of the width over radial fjord water, flat-topped extruded hex tiles (radius 58, squashed 0.56, 16px extrusion, alternating grass variants), a sand shore, a grey rock point, a reserved shallow-water tile, and spruce clusters on unbuilt land
**And** the module takes its data as arguments (finished types, pick, minutes, seen, pending minutes, reduced motion), imports only `shared/` and `core/buildings.js`, and has no hover, focus or click behaviour, so Story 4.4 can reuse it

**Given** the Stabbur form
**When** it is drawn on the island or at a smaller size
**Then** it is a small dark-red storehouse on posts, flat-shaded in three tones from the world palette, with no gradients or outlines, and looks the same at every size

**Given** the building under construction
**When** it is drawn
**Then** its tile lifts 14px (0.9s ease-out on arrival) over the tile-lift ellipse shadow, the built part is solid and clipped to exactly `minutes / required` of its height, the rest is a dashed sand ghost outline, and pale scaffolding poles reach just above the built height
**And** at 0 minutes only the ghost and scaffolding show; at 35 of 60 the solid part is 35/60 of the height

**Given** `progress.finished` holds one or more stabburs
**When** the island is drawn
**Then** each finished stabbur stands on a land slot, filled from the centre outward, in the order finished, and the building under construction takes the next free slot
**And** if the land slots run out, the island adds tiles so no building is dropped

**Given** the three-part ring (radius 76, 9px stroke over a 13px dark track, `pathLength="100"`, white start tick at 12 o'clock) and the HUD bar (8px Hairline track, 4px radius)
**When** they are drawn
**Then** both show, in this order, House White for seen minutes, Live Gold for new minutes, and while `running` a thin opaque gold arc (3px on the ring, 1.5px outline on the bar) for the pending `session.lengthMin`, clamped to the requirement
**And** new minutes are `totalMinutes(finished, minutes) − totalMinutes(finished[0..seen.finishedCount], seen.minutes)`, so after a stabbur finishes the carried minutes on the next one count as new; the bar is a `progressbar` with `aria-valuemin` 0, `aria-valuemax` the requirement and `aria-valuenow` the current minutes

**Given** new minutes exist and Byen becomes visible (`document.visibilityState === 'visible'`)
**When** the gold arc has animated in (1.4s after a 0.5s delay)
**Then** Byen sends `markSeen { finishedCount, minutes }` with the values it has just drawn, and nothing is sent while the tab is hidden
**And** under `prefers-reduced-motion` the final state is drawn at once with no lift, ring or bar animation, and `markSeen` is sent right after drawing

**Given** `phase` `idle` and new minutes when Byen becomes visible
**When** the HUD renders
**Then** it adds the gold note «+25 min siden sist» under the bar (25 being the new minutes), keeps it for that visit, and does not show it on the next visit
**And** the gain is written in text as well as gold, so colour is never the only signal

**Given** the city summary plate (bottom-left, 28px and 24px insets)
**When** `finished` is empty
**Then** it reads «Øya er tom. Første bygg kommer etter 60 fokusminutter.»
**And** with finished buildings it reads «N bygg på øya · M fokusminutter» with the count in Frost Text, where M is `totalMinutes(finished, minutes)` (for example «1 bygg på øya · 75 fokusminutter»)

**Given** a screen reader
**When** it reaches the island
**Then** the SVG has `role="img"` and a text alternative listing the buildings («2 bygg på øya: stabbur, stabbur.», or «Øya er tom.») followed by «Stabbur under bygging, 15 av 60 min.»
**And** the manual test plan gains cases for: first-use island, the ring and bar after one completed session seen later, the third 25-minute session finishing the first stabbur with 15 minutes carried over, the note shown once, and reduced motion

### Story 1.7: The end-of-session sound

As a user,
I want one short, calm sound when my session or break ends,
So that I notice the end while I am working in another program.

**Covers:** FR-4, FR-5 (default on), FR-6 (break-end sound), NFR-5, AD-4 (45 s rule), AD-11 (offscreen target), AD-12, AD-19 (`playSound`), Structural Seed (`shell/sound.js`), UX-DR21, UX-DR22, UX-DR24 (sound never the only signal)

**Acceptance Criteria:**

**Given** `shared/messages.js`
**When** this story is done
**Then** it exports the offscreen message type `playSound` (for example `OFFSCREEN_PLAY_SOUND = 'playSound'`) beside the offscreen target `'offscreen'`, and both the shell and `pages/offscreen/offscreen.js` use these constants instead of string literals

**Given** a `playSound { sound }` effect
**When** the `playSound` handler in `shell/effects.js` runs it
**Then** it calls `shell/sound.js`, which holds all offscreen logic: an ensure step that checks for an existing offscreen document with `chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })` and creates `pages/offscreen/offscreen.html` with reason `AUDIO_PLAYBACK` only if none exists (two calls in a row never create two documents), and a send step that posts `{ target: 'offscreen', type: 'playSound', sound }`
**And** a failure to create the document or play is caught and logged, and the queue continues

**Given** `pages/offscreen/offscreen.js`
**When** it receives a message
**Then** it ignores every message without `target: 'offscreen'`, plays `end` as one short, calm tone of under one second generated with Web Audio (no audio file and no celebratory jingle), and never reads or writes `chrome.storage`
**And** no other page or the overlay plays audio

**Given** the default settings (`settings.sound` `true`)
**When** a session completes within 45 s of `session.endsAt`
**Then** the end sound plays once
**And** with `settings.sound` set to `false` in storage, no sound plays and the completion is otherwise identical

**Given** a break with the sound on
**When** the break ends within 45 s of `breakEndsAt`
**Then** the same end sound plays once and nothing starts by itself
**And** if the end was detected more than 45 s late (for example Chrome was closed past the break end), the break ends silently

**Given** a running session and the Focus App tab in the background, or not open at all
**When** the session completes
**Then** only the sound plays (if on) and, when the tab exists, its title becomes «Økta er ferdig · Focus App»
**And** focus is not moved, no tab or window is opened or activated, and there is no notification, icon badge or popup

**Given** the reducer rule for the sound already in Story 1.2
**When** `npm test` runs
**Then** unit tests cover sound on and off, session and break ends, and detection at exactly 45 000 ms (plays) and 45 001 ms late (silent)
**And** the manual test plan gains cases for: sound at session end with VS Code in front, sound at break end, no sound with `sound` off, and the title change with the tab hidden

### Story 1.8: The session survives Chrome closing and sleep

As a user,
I want a running session to pause while Chrome is closed or my PC sleeps and resume by itself,
So that I never lose the time I have already focused, and never get minutes I did not focus.

**Covers:** FR-6 (breaks keep real time), FR-7, FR-17 (day the session ends), NFR-3, NFR-6, AD-4 (step 1), AD-5 (heartbeat), AD-16, AD-19 (`hideAll`, `checkActiveTab` after a gap), UX-DR9 (running, resumed line), UX-DR22

**Acceptance Criteria:**

**Given** `phase` `running` and `now − lastSeen > 45 000`
**When** `tick` is reduced
**Then** `session.endsAt` moves forward by `now − lastSeen`, `session.resumed` becomes `true`, and only then `lastSeen` is set to `now`
**And** with a gap of exactly 45 000 ms or less nothing moves, so the 30-second heartbeat keeps a session with Chrome open from ever being marked resumed

**Given** a gap while a `warning` exists
**When** `tick` is reduced
**Then** the warning becomes `null`, the session is not aborted, and the effects include `hideAll` and then `checkActiveTab`
**And** a unit test proves this with a stored warning whose deadline has passed during the gap (Epic 2 verifies it in the browser)

**Given** `phase` `break`, `idle` or `choice`
**When** a tick arrives after a gap of any length
**Then** nothing is moved: a break whose `breakEndsAt` passed while Chrome was closed ends to `idle` on the first tick, silently if more than 45 s late
**And** `lastSeen` is still set to `now`

**Given** a session started at 23:50 local time on 2026-12-07 that resumes after Chrome was closed for one hour
**When** it completes after midnight
**Then** `2026-12-08` is added to `streakDates`, not `2026-12-07`
**And** the minutes added are exactly `session.lengthMin`

**Given** a resumed session
**When** Byen renders the running HUD
**Then** it adds the muted line «Fortsatte etter pause i Chrome» until the session ends, with no popup and no other mention
**And** the remaining time and the tab title continue from the remaining time at the pause

**Given** the rules above
**When** `npm test` runs
**Then** `tests/reduce.test.js` covers the gap step with simulated `now` values: gap just under, at and over 45 000 ms; multiple gaps in one session; a gap followed by completion in the same tick; a gap with a warning; breaks unaffected; and the day-of-end rule in `Europe/Oslo`

**Given** a real browser
**When** the group runs the manual test plan
**Then** it contains cases for: closing Chrome for 2 minutes mid-session (remaining time preserved, resumed line shown); the PC sleeping for 2 minutes mid-session; a break that ends while Chrome is closed (idle on reopen, no sound); and a 25-minute session with Chrome open but idle (no resumed line)

## Epic 2: Blocking and the warning window

During a session, opening a blocklisted site shows the warning window within a second with a 10-second countdown; leaving keeps the session, while staying, «Avbryt økt» or closing aborts it and offers a new one in a neutral tone. After a completed session, blocked sites show the reminder window until the choice is made, and outside sessions nothing is blocked or inspected. Ida edits her blocklist in Blokkeringsliste.

### Story 2.1: Edit the blocklist

As a user,
I want to add and remove the sites that are blocked during a session,
So that the warning window catches exactly the sites I drift to.

**Covers:** FR-8, AD-1, AD-11, AD-14, UX-DR3, UX-DR18, UX-DR22, UX-DR24, NFR-2, NFR-6

**Acceptance Criteria:**

**Given** the Focus App tab, whose top bar has only «Byen» after Epic 1
**When** this story is done
**Then** the top bar has a second tab «Blokkeringsliste» after «Byen»; clicking it (or Enter/Space) switches the tab's view in place without reloading, the current tab carries `aria-current="page"` with the gold active fill, and the wordmark and «Byen» lead back to Byen

**Given** `core/blocklist.js` exports `normalize(input)` and `matches(hostname, blocklist)` and imports nothing outside `core/`
**When** `normalize` is called
**Then** it returns the bare lower-case domain for `'YouTube.com '` → `youtube.com`, `'https://www.youtube.com/shorts/abc?x=1'` → `youtube.com`, `'www.reddit.com/r/x'` → `reddit.com`, `'reddit.com:443'` → `reddit.com`, `'reddit.com.'` → `reddit.com`, `'m.youtube.com'` → `m.youtube.com` (only a leading `www.` is stripped) and `'youtu.be'` → `youtu.be`
**And** it returns an error with reason `invalid` for `''`, `'   '`, `'youtube'` (no dot), `'you tube.com'`, `'http://'` and `'localhost'`

**Given** the blocklist `['youtube.com']`
**When** `matches` is called
**Then** it is true for `youtube.com`, `www.youtube.com` and `m.youtube.com`, and false for `notyoutube.com`, `youtube.com.evil.net`, `youtu.be` and `''`

**Given** `initialState()` in `core/state.js`
**Then** `blocklist` is exactly `['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']`

**Given** any phase
**When** the reducer receives `addBlocked { domain }`
**Then** it runs `normalize` on `domain` itself and appends only the normalized domain to `blocklist`, replying `{ ok: true }`
**And** it rejects with `invalidPayload` when `normalize` fails, and with `duplicate` when `matches(normalizedDomain, blocklist)` is already true (so `www.youtube.com` or `m.youtube.com` is a duplicate of `youtube.com`); a rejected intent changes nothing
**And** the new reasons `duplicate` and `notFound` are added as constants in `shared/messages.js` beside the existing `wrongPhase`, `outOfRange`, `unknownEvent` and `invalidPayload`; `addBlocked` and `removeBlocked` are no longer rejected with `unknownEvent`

**Given** any phase
**When** the reducer receives `removeBlocked { domain }`
**Then** the entry is removed at once and the reply is `{ ok: true }`; an entry not on the list is rejected with `notFound` and nothing changes
**And** neither intent touches `warning`, `phase` or `progress` (AD-14: editing never adds or cancels a countdown)

**Given** the Blokkeringsliste view in the Focus App tab
**When** Ida types or pastes into the one field
**Then** the domain from `normalize` is shown under the field before saving («Lagres som youtube.com»); «Legg til» and Enter send `addBlocked`
**And** on `{ ok: true }` the field is cleared and keeps focus, and the new row appears from `storage.onChanged` (the view keeps no copy of the list and never writes `chrome.storage`)
**And** on a rejection the field keeps its text and an inline message under it, tied to the field with `aria-describedby`, says «youtube.com er allerede på blokkeringslista.» (`duplicate`) or «Skriv et domene, for eksempel youtube.com.» (`invalidPayload`)

**Given** the list has entries
**When** Ida clicks «Fjern» on a row (accessible name «Fjern youtube.com»)
**Then** `removeBlocked` is sent at once with no confirmation, the row is replaced by «youtube.com er fjernet.» with an «Angre» button that receives focus, and «Angre» disappears after 5 seconds (focus then moves to the field)
**And** «Angre» sends `addBlocked` with the same domain; rows are shown sorted alphabetically, so the entry returns to its place

**Given** the list is empty
**Then** the view shows «Ingen sider er blokkert. Legg til en side over.»
**And** all of the view works by keyboard with the gold focus ring (UX-DR2), with targets at least 24×24 px

**Given** `npm test`
**Then** `normalize`, `matches`, the default list and `addBlocked`/`removeBlocked` (accepted and every rejection, fixed `now`) are covered by `node:test` tests in `tests/`
**And** manual test cases for adding a pasted URL, a duplicate, an invalid entry, «Fjern» + «Angre» and the empty state are added to the manual test plan `test-setup/manual-test-plan.md`

**Given** the manual tests of Epic 2 need the same sites every time
**When** this story is done
**Then** `test-setup/test-blocklist.md` exists and lists the domains the plan uses: the four defaults (youtube.com, tiktok.com, instagram.com, reddit.com), `youtu.be` as a separate entry, a subdomain case (`m.youtube.com`, expected to be covered by youtube.com) and one site that must not be blocked (for example `wikipedia.org`)
**And** it says how to load them: start from the defaults of a fresh install, add each extra entry through Blokkeringsliste (paste, «Legg til»), and get back to a clean state by removing and loading the extension again; later stories refer to this file, and Story 5.4 verifies and extends it

### Story 2.2: Blocked sites are detected during a session

As a user,
I want the extension to notice when I open a blocklisted site during a session, start a 10-second countdown and end the session if I stay,
So that a reflex visit has a real consequence, while nothing is inspected outside a session.

**Covers:** FR-9, FR-11 (deadline abort), FR-13, FR-22, NFR-1, AD-3, AD-4 (step 3), AD-5 (warning alarm), AD-8, AD-9, AD-10, AD-11, AD-12, AD-18, AD-19, AD-20

**Acceptance Criteria:**

**Given** the service worker starts
**Then** it registers, synchronously at top level, `webNavigation.onCommitted` (frameId 0 → `pageShown` via `load`), `webNavigation.onHistoryStateUpdated` (frameId 0 → via `history`), `tabs.onActivated` and `windows.onFocusChanged` to a `normal` window (→ via `activate`) and `tabs.onRemoved` (→ `tabRemoved { tabId }`)
**And** `pageShown` is enqueued only for the active tab of the last-focused `normal` window; focus to `chrome.windows.WINDOW_ID_NONE` (another program) or to a non-`normal` window is ignored
**And** the URL is reduced in memory to `new URL(url).hostname`; no URL or hostname is stored or logged

**Given** `phase` is `idle` or `break`
**When** any of these Chrome signals fires
**Then** the listener returns without calling `chrome.tabs`, `chrome.scripting` or enqueueing `pageShown`
**And** the reducer, if it ever receives `pageShown` in `idle` or `break`, returns the state unchanged with no effects (unit-tested)

**Given** `phase` is `running` and `warning` is `null`
**When** the reducer receives `pageShown { tabId, hostname }` and `matches(hostname, blocklist)` is true
**Then** it sets `warning = { tabId, deadline: now + 10 000 }` (stored in `storage.session`), also in demo mode
**And** it emits `overlay { tabId, command: { type: 'showWarning', deadline, hostname, gainMin: session.lengthMin, buildingType: pick, minutes, required } }`, where `hostname` is the matched blocklist entry (this replaces Epic 1's no-change handling of `pageShown` and `tabRemoved`)
**And** with the default `settings.warningSound === false` no `playSound` is emitted (the warning sound itself is Story 4.2)
**And** a host not on the list changes nothing; the blocklist is read at each `pageShown`, so an entry added during the session applies to the next page (FR-8)

**Given** a warning exists for tab A
**When** `pageShown` arrives for another tab B via `load`, `history` or `recheck` with a blocklisted host
**Then** nothing changes: only one countdown exists (FR-9)

**Given** `startSession` moves `phase` into `running`
**Then** the reducer emits `checkActiveTab`, and the shell handler finds the active tab of the last-focused `normal` window and enqueues `pageShown` via `recheck`
**And** when `stopSession` ends a session that has a warning, `warning` becomes `null` and the reducer emits `hideAll` and no `showAborted` (FR-22)
**And** `hideAll` keeps Epic 1's rule (emitted whenever `phase` leaves `running` or `choice`, including `running` → `choice`) and gains an optional payload `hideAll { exceptTabId }`: the shell sends `hide` to every tab except `exceptTabId`, ignoring errors. The reducer sets `exceptTabId` only when the same step also sends its own command to the warned tab: `hide` in this story's deadline abort, later replaced by the in-place `showAborted` (Story 2.6) and `showReminder` (Story 2.7), so that window changes mode without disappearing first (architecture clarification of AD-19)

**Given** `phase` `running` with `warning = { tabId: A, deadline: D }` and `session.endsAt > D`
**When** a tick arrives with `now ≥ D` (AD-4 step 3)
**Then** the session is aborted: `phase` becomes `idle`, `session` and `warning` become `null`, `progress` is unchanged (no minutes added, `pickLocked` stays `true`), no date is added to `streakDates`, `lastChoice` is unchanged and no `playSound` is emitted
**And** the effects are, in order, `hideAll { exceptTabId: A }` then `hide { tabId: A }`; until Story 2.6 adds the aborted prompt, the warning on tab A simply disappears
**And** a tick with `now < D` changes nothing about the warning
**And** when `session.endsAt ≤ D` the session ended before the countdown ran out, so step 4 completes it instead (AD-4 as amended 2026-12-07); until Story 2.7, that completion emits plain `hideAll` as in Epic 1, so the warning on tab A disappears

**Given** the deadline has passed
**When** the overlay's `countdownExpired`, the `warning` alarm and the `setTimeout` all arrive
**Then** `countdownExpired` is accepted in `running` and reduced as a tick with no other change, so the first of the three aborts and the others change nothing; a `countdownExpired` that arrives after the abort is rejected with `wrongPhase`, and one arriving while `now < D` changes nothing
**And** because the abort sets `warning` to `null`, `shell/timers.js` arms no `warning` alarm and clears the `setTimeout` after that save, so no alarm is ever left at a past deadline to fire again and loop

**Given** Story 1.3 left the `overlay`, `hide`, `hideAll` and `checkActiveTab` handlers as log-only stubs
**When** this story is done
**Then** all four do the real work described here; `countdownExpired` is accepted from this story on (above), and the reducer still rejects `abortSession` with `unknownEvent` until Story 2.6

**Given** an `overlay { tabId, command }` effect
**When** the shell runs it
**Then** the shell, not core, resolves names: for each building type number (1–6) in a `showWarning`, `showAborted` or `showReminder` command it adds the name in definite form (e.g. `buildingName: 'naustet'`) from `shared/text.js` and keeps the number, so the overlay gets both the name for text and the type for the vignette (Story 4.3 adds the display form for `showCornerTimer`). The type field is `buildingType`, not `type`, because `type` is the message type (architecture clarification of AD-20). Then it runs `chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true })`, awaits it, then sends the command with `chrome.tabs.sendMessage`
**And** a failed injection or send is caught and logged to the console only
**And** in this story `overlay/overlay.js` may be minimal: on `showWarning` it shows a plain box with «Økta di pågår» and the seconds left, sends `countdownExpired` once at 0, and removes itself on `hide`; Story 2.3 builds the real warning window

**Given** `npm test`
**Then** the rules above (blocked, not blocked, idle/break ignored, second tab ignored, list read at `pageShown`, `checkActiveTab` on start, `hideAll` on stop, deadline abort with its effects, completion winning when `endsAt ≤ deadline`, first-tick-wins, early and late `countdownExpired`, no `warning` alarm after the abort) are covered with a fixed `now`
**And** the manual test plan gets cases, using the sites in `test-setup/test-blocklist.md`, for: a blocked site during a session shows the warning; a blocked tab opened before the session triggers only when switched to; switching to another program shows nothing; nothing appears in idle or during a break; staying 10 seconds ends the session and the warning disappears

### Story 2.3: The warning window over a blocked page

As a user,
I want a clear warning window over the blocked page, with the time I have left to leave,
So that I understand at once what happens and can act by keyboard or mouse.

**Covers:** FR-9, NFR-4, AD-9, AD-11, AD-20, UX-DR12, UX-DR22, UX-DR24

**Acceptance Criteria:**

**Given** the `overlay` effect from Story 2.2 injects `overlay/overlay.js` and sends `showWarning`
**When** the overlay receives it
**Then** it replaces the minimal box from Story 2.2 with its `warning` mode: it registers one `chrome.runtime.onMessage` listener at injection and attaches one closed shadow root to `document.documentElement` with a full-viewport scrim that blocks pointer events to the page, and a dialog with `role="alertdialog"`, `aria-modal="true"`, labelled by its heading «Økta di pågår», the line «Forlat siden innen 10 sekunder, ellers avbrytes økta.», the seconds figure, «+25 min til naustet hvis du går tilbake» and «youtube.com er på blokkeringslista.»
**And** the figure is `ceil((deadline − Date.now()) / 1000)` clamped to 0–10, updated each second, so a window shown late starts below 10
**And** at 0 it sends `countdownExpired` once and keeps showing 0 until the next command; `hide` removes it; it uses system fonts and inline SVG only and never reads `chrome.storage`

**Given** the warning window is shown
**Then** «Avbryt økt» (quiet) and the 36px close button (accessible name «Lukk og avbryt økta») each send `abortSession` at once, with no confirmation (the reducer accepts it from Story 2.6; until then the reply is `unknownEvent` and the countdown goes on)
**And** focus lands on the heading (`tabindex="-1"`), so a reflex Enter does nothing; Esc is ignored; Tab and Shift+Tab cycle only between «Avbryt økt» and the close button
**And** a live region announces «10 sekunder igjen.», «5 sekunder igjen.» and «0 sekunder igjen.» only

**Given** the manual test plan
**When** this story is done
**Then** it gets cases, using the sites in `test-setup/test-blocklist.md`, for: the window appears within 1 second of opening a blocked site (NFR-4); the page behind cannot be clicked; focus is on the heading and Enter does nothing; Esc is ignored; Tab cycles between the two buttons; a screen reader hears 10, 5 and 0 seconds only

### Story 2.4: The countdown ring, vignette and narrow layout of the warning window

As a user,
I want the warning window to look calm and show what I am building,
So that it reads as a nudge back to my building and not as an alarm.

**Covers:** FR-9, AD-20, UX-DR12, UX-DR15, UX-DR22

**Acceptance Criteria:**

**Given** the warning window is shown
**Then** the scrim is Fjord Scrim `rgba(22,50,74,.95)` over the whole page, the dialog is at most 440px wide, opaque Fjord Panel with a hairline, 12px radius, HUD lift, 24px padding and 20px gap, and it rises 10px over 0.5s ease-out on arrival
**And** the close button is 36px, top right with a 12px inset and 8px radius, with an inline-SVG X in Mist Text

**Given** the countdown is running
**Then** the figure sits in Soft Coral in a 104px ring with a 4px Soft Coral stroke over a Hairline track, draining clockwise from 12 o'clock one step per second (1s linear), and the figure pulses opacity 0.4 → 1 once per second
**And** a window shown with 7 seconds left starts with the ring 70% full
**And** Soft Coral is the only red in the dialog

**Given** the stake area
**Then** «+25 min til naustet hvis du går tilbake» is the gold label at 600 and 15px, and the domain line is 14px Mist Text below it

**Given** the `showWarning` payload carries `buildingType`, `minutes` and `required`
**Then** a 112px vignette beside the heading shows that building type on its lifted tile with scaffolding, the built part clipped to `minutes / required` of its height and the rest as a dashed sand ghost outline
**And** the six forms are inline SVG inside `overlay.js` and drawn with the three-tone shapes described in DESIGN.md → Building types
**And** in this story the vignette is checked against those DESIGN.md form descriptions only: Stabbur is the only type reachable in the browser before Epic 3, and the other forms can be checked once Story 3.1 exists (Story 3.1 also adds the side-by-side comparison with Byen)

**Given** a viewport narrower than 480px
**Then** the dialog padding is 20px, the gap 16px, the vignette 80px (12px gap), the ring 88px, the figure 44px and the heading 22px

**Given** `prefers-reduced-motion: reduce`
**Then** the ring stays full and static, the figure does not pulse and the rise animation is removed; only the number changes

**Given** host pages with their own aggressive CSS
**Then** the dialog looks the same, because all styles live in the shadow root and are reset (`all: initial` on the host element)
**And** the manual test plan gets cases checking the window on three different sites from `test-setup/test-blocklist.md`, at 400px width and under reduced motion, and the Stabbur vignette against its DESIGN.md description

### Story 2.5: Leave the site to keep the session

As a user,
I want leaving the blocked site within 10 seconds to keep my session,
So that a reflex mistake costs me nothing when I turn back.

**Covers:** FR-9, FR-10, AD-4, AD-5, AD-10, AD-14, AD-18

**Acceptance Criteria:**

**Given** a warning for tab A
**When** the reducer receives `tabRemoved { tabId: A }`
**Then** `warning` becomes `null` and the session keeps running with `endsAt` unchanged

**Given** a warning for tab A
**When** `pageShown` arrives for tab A with a host not on the blocklist
**Then** `warning` becomes `null` and the reducer emits `hide { tabId: A }` (Story 4.3 later sends the corner timer to tab A instead when the timer display is «Hjørne»)

**Given** a warning for tab A
**When** `pageShown` arrives via `activate` for another tab B
**Then** `warning` becomes `null` and `hide { tabId: A }` is emitted
**And** if tab B's host is itself blocklisted, a new warning starts for B with `deadline: now + 10 000` and `showWarning` is sent to B

**Given** a warning for tab A
**When** `pageShown` arrives for tab A with a blocklisted host (a single-page-app route change via `history`, a reload or navigation to another blocked site via `load`, or `activate`/`recheck` of tab A)
**Then** `warning.deadline` is unchanged, and `showWarning` with the same deadline is sent again; the overlay treats a `showWarning` with its current deadline as a no-op, so the countdown neither restarts nor flickers

**Given** a warning for tab A and Ida switches to VS Code
**When** `windows.onFocusChanged` reports `WINDOW_ID_NONE`
**Then** nothing is enqueued and the countdown keeps running (switching program is not leaving)
**And** when she returns to Chrome with tab A still active, the warning keeps its original deadline

**Given** Ida left a blocked tab and the warning was cleared
**When** she switches back to it
**Then** a new warning with a fresh 10-second deadline starts (tab-flip loophole accepted for v1)

**Given** a warning for tab A on `youtube.com`
**When** `youtube.com` is removed from the blocklist
**Then** the countdown is not cancelled; only leaving clears it (AD-14)

**Given** a warning was cleared by leaving
**Then** `shell/timers.js` removes the `warning` alarm and clears the `setTimeout`, and a late alarm tick changes nothing
**And** every rule above is covered by `node:test` unit tests with a fixed `now`, and manual cases (close the tab, navigate to a non-blocked site, switch tab, switch to another program, return to the tab, YouTube route change) are added to the manual test plan `test-setup/manual-test-plan.md`

### Story 2.6: Abort and offer a new session

As a user,
I want a session I stayed through, aborted or closed to end at once and to be offered a new one in a neutral way,
So that losing a session is a plain fact and starting again is one click.

**Covers:** FR-11, FR-13, AD-4, AD-10, AD-11, AD-13, AD-19, AD-20, UX-DR13, UX-DR22

**Acceptance Criteria:**

**Given** the deadline abort from Story 2.2 for a warning on tab A
**When** this story is done
**Then** the state change is the same as in Story 2.2, and the effects become, in order, `hideAll { exceptTabId: A }` then `overlay { tabId: A, command: { type: 'showAborted', buildingType: pick, minutes, required, lengthMin: settings.lengthMin } }` in place of Story 2.2's `hide { tabId: A }`, so the warning window on A changes into the aborted prompt with no gap
**And** `abortSession` is no longer rejected with `unknownEvent`

**Given** `phase` `running` with a warning, and a tick arrives late with both `now ≥ warning.deadline` and `now ≥ session.endsAt`
**When** `session.endsAt ≤ warning.deadline` (the session ended before the countdown ran out)
**Then** the session completes: `phase` becomes `choice`, `session.lengthMin` minutes are added as in AD-13, there is no abort and no `showAborted` is emitted (FR-11; AD-4 as amended 2026-12-07; the reminder this case shows is Story 2.7)
**And** when `warning.deadline < session.endsAt` the abort with `showAborted` applies, and both cases are covered by `node:test` unit tests with a fixed `now`

**Given** `phase` `running` with a warning and time left
**When** the reducer receives `abortSession` (from «Avbryt økt» or the close button)
**Then** the session is aborted at once with the same state and effects as a deadline abort
**And** `abortSession` with no warning aborts and emits only `hideAll` (no `exceptTabId`); in any other phase it is rejected with `wrongPhase` and nothing changes

**Given** the overlay receives `showAborted`
**Then** the same window changes in place: heading «Økta ble avbrutt», line «Vil du starte en ny?», note «Naustet står som før, med 85 av 120 min.», «Start ny økt» (primary, second line «+25 min til naustet») and «Nei takk» (secondary); the close button's name is «Lukk»
**And** there is no countdown, no red and nothing about loss; focus moves to the heading and «Økta ble avbrutt.» is announced

**Given** the aborted prompt is open
**Then** it ignores `hide` (including the one from `hideAll`) until it is dismissed; a new `show*` command replaces it
**And** «Nei takk», the close button and Esc close it locally without sending anything, and the page is usable as normal

**Given** the aborted prompt on a blocklisted page
**When** Ida clicks «Start ny økt»
**Then** the overlay sends `startSession`; the session starts (`pickLocked = true`), `checkActiveTab` rechecks the tab and a new warning with `deadline: now + 10 000` replaces the prompt with `showWarning` within 1 second
**And** if `startSession` is rejected (for example `wrongPhase` because a session was already started from Byen), the prompt closes locally

**Given** Byen after an abort
**Then** it shows the Idle state with the building's minutes unchanged and nothing marking the abort

**Given** `npm test`
**Then** the deadline abort with `showAborted`, the late-tick completion without `showAborted`, `abortSession` with and without a warning and `wrongPhase` rejections are covered with a fixed `now`
**And** manual cases for staying 10 seconds, «Avbryt økt», the close button, «Nei takk», Esc and «Start ny økt» on a blocked page are added to the manual test plan `test-setup/manual-test-plan.md`

### Story 2.7: The reminder window after a completed session

As a user,
I want a calm reminder on blocked sites after a session ends, until I choose,
So that a session that ended unnoticed does not leave me drifting.

**Covers:** FR-11, FR-12, FR-13, NFR-1, AD-4, AD-8, AD-9, AD-10, AD-19, AD-20, UX-DR9, UX-DR14, UX-DR22

**Acceptance Criteria:**

**Given** `phase` `choice`
**When** the reducer receives `pageShown` for a blocklisted host (any `via`)
**Then** no warning is created and it emits `overlay { tabId, command: { type: 'showReminder', gainMin: lastChoice.gainMin, buildingType, minutes, required, breakMin: settings.breakMin, lengthMin: settings.lengthMin, nextBuildingType: pick } }`
**And** when `lastChoice.finishedTypes` is empty, `buildingType`/`minutes`/`required` describe the building under construction; when not empty, they describe the last finished type with `minutes === required`
**And** a host not on the list changes nothing

**Given** a tick completes the session (`running` → `choice`)
**Then** the reducer emits `checkActiveTab`, so a blocklisted active tab gets the reminder

**Given** `phase` `running` with a warning for tab A and `now < warning.deadline`
**When** a tick arrives with `now ≥ session.endsAt`
**Then** the session completes as in AD-13, `warning` becomes `null`, and the effects are `hideAll { exceptTabId: A }` then `overlay { tabId: A, showReminder … }`; tab A never receives `hide`, so the warning window turns into the reminder in place with no visible gap; there is no abort
**And** the same effects follow the late-tick case of Story 2.6 (`now ≥ warning.deadline`, `now ≥ session.endsAt` and `session.endsAt ≤ warning.deadline`), replacing the plain `hideAll` that Story 2.2 emitted for it
**And** without a warning, completion emits plain `hideAll` as in Epic 1

**Given** the overlay receives `showReminder`
**Then** it shows heading «Økta er ferdig», the line «Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.» (or «Naustet fikk 25 min og står ferdig. Velg ny økt eller pause.» when `minutes === required`), the note «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.», «Ny økt» (primary, «+25 min til naustet» from `lengthMin` and `nextBuildingType`) and «Ta pause · 5 min» (from `breakMin`)
**And** it has no countdown and no red; focus moves to the heading; Esc and the close button («Lukk») close it locally

**Given** the reminder is shown
**When** Ida clicks «Ny økt»
**Then** the overlay sends `startSession`; `checkActiveTab` rechecks the tab and the warning window with a new 10-second countdown replaces the reminder

**Given** the reminder is shown
**When** Ida clicks «Ta pause · 5 min»
**Then** the overlay sends `chooseBreak`, `phase` becomes `break`, `hideAll` removes the reminder from every tab and the page is usable

**Given** Ida closed the reminder locally and `phase` is still `choice`
**When** she opens or switches to a blocklisted page (including a route change on the same site)
**Then** the reminder shows again

**Given** Byen in the Choice waiting state (and, after Story 3.3, Building finished)
**Then** the HUD shows the note «Blokkerte sider viser en påminnelse til du har valgt.» under the gain, and it is gone once a new session or a break is chosen

**Given** `phase` `idle` or `break`
**Then** blocklisted sites open normally: no injection, no `pageShown`, no state change (FR-13, NFR-1)
**And** reminder payloads, `checkActiveTab` on entering `choice`, completion during a countdown (including the late-tick case) and `hideAll` on `choice` → `break` are covered by unit tests with a fixed `now`; manual cases (reminder after completion, «Ny økt», «Ta pause», returns after close, completion during a countdown, nothing in a break) are added to the manual test plan `test-setup/manual-test-plan.md`

### Story 2.8: Blocking holds up at the edges

As a user,
I want blocking to behave predictably after sleep, on special pages and after updates,
So that the warning never misfires, never leaks my browsing and never leaves broken overlays behind.

**Covers:** FR-7 (warning part), FR-8 to FR-13, NFR-1, NFR-6, AD-4, AD-8, AD-9, AD-17, AD-20

**Acceptance Criteria:**

**Given** `phase` `running`, a warning for tab A with `deadline = T + 10 000` and `lastSeen = T`
**When** a tick arrives at `now = T + 60 000`
**Then** the gap step moves `session.endsAt` forward by 60 000 ms, sets `session.resumed = true`, clears the warning and emits `hideAll` and `checkActiveTab`, and the session is not aborted
**And** the following `pageShown` via `recheck` for a still-blocked active tab starts a fresh warning with `deadline: now + 10 000` (FR-7)

**Given** Chrome is closed during a countdown and reopened
**Then** `warning` is gone with `storage.session`, the `startup` event (Story 1.2) emits `checkActiveTab` because `phase` is still `running`, and a blocklisted active tab gets a new 10-second countdown

**Given** a page that disallows overlays (`chrome://` pages, the Chrome Web Store, the PDF viewer)
**When** an `overlay` effect targets it
**Then** the rejected `executeScript` is caught, logged to the console only and not retried; the Focus App tab title keeps updating
**And** the manual test plan records the known outcome: a blocklisted host on such a page still counts down and aborts unless Ida leaves

**Given** the extension is reloaded while an overlay is on a page
**Then** the overlay checks `chrome.runtime?.id` each second and before every send, and when it is `undefined` it removes its root, timers and listeners without throwing

**Given** `overlay.js` is injected twice into the same page
**Then** a flag in its isolated world makes the second run return at once: one root, one message listener, each command handled once

**Given** `overlay.js` inlines its message constants (it imports nothing)
**Then** a unit test reads `overlay.js` and fails if any inlined value differs from `shared/messages.js` (AD-20)

**Given** a reducer run of `pageShown` events with several hostnames through warning, leave, abort and reminder
**Then** a unit test asserts that the serialized state of both storage areas contains none of those hostnames (NFR-1, AD-8)
**And** a code review confirms that no shell code passes a URL or hostname to `chrome.storage` or `console`

**Given** the manual test plan `test-setup/manual-test-plan.md`
**Then** it covers FR-8 to FR-13 end to end with the sites in `test-setup/test-blocklist.md`, each case with steps and expected result, including the within-1-second check (NFR-4), resume with a blocked active tab, and a special page

## Epic 3: The city grows

When a building reaches its required minutes it stands finished on the island with one gold outline, leftover minutes carry over (finishing several buildings in a row when they are enough), and Ida picks the next of the six types in Byggvelger, locked once a session starts. All six building forms and their placement rules are drawn, and the streak of consecutive days is counted and shown in the top bar.

### Story 3.1: All six buildings on the island

As a user,
I want every building type I finish to stand on the island in its own form and its own place,
So that my city looks like a fjord village that grew from my own focus minutes.

**Covers:** FR-14, FR-15, AD-13, AD-20 (forms drawn twice, Amendment F), UX-DR4, UX-DR5, UX-DR6, UX-DR11, UX-DR24, NFR-6

**Acceptance Criteria:**

**Given** `core/buildings.js`
**When** it is imported
**Then** it still exports the one type table `1 → 60, 2 → 120, 3 → 180, 4 → 240, 5 → 300, 6 → 360` and the `requiredMinutes(type)` lookup from Story 1.2
**And** this story verifies, and does not add to, the name forms Story 1.2 put in `shared/text.js` (display name, indefinite lower-case name and definite form for all six types); core returns no display strings
**And** a `node:test` unit test in `tests/` checks the table values and that all three name forms exist for all six types

**Given** `pages/shared/island.js`
**When** a building of any type 1–6 is drawn
**Then** it uses one form function per type, flat-shaded three-tone solids from the world palette with no gradients or outlines: Stabbur (small dark-red storehouse on posts), Naust (long falu-red boathouse with a white-framed gable door), Våningshus (two-storey ochre farmhouse with lit upper windows), Låve (large falu-red barn with a låvebru ramp), Fyr (white and red stacked lighthouse with a lit lantern), Brygge (plank pier on piles into the water)
**And** the same form function renders the island building and a standalone thumbnail at a given size (56px for the picker), exported so Story 3.2 reuses it without a second drawing of any form

**Given** any of the six types is the building under construction
**When** the island is drawn with `progress.minutes` below its requirement
**Then** the UX-DR6 treatment works for that form: the tile lifts 14px with the tile-lift ellipse shadow, the built part is clipped to exactly `minutes / requiredMinutes(pick)` of the form's height, the rest is a dashed sand ghost outline, and scaffolding poles reach just above the built height
**And** under `prefers-reduced-motion` the lift is shown at its final position with no animation

**Given** a list of finished types and the current `pick`
**When** the layout is computed
**Then** a pure, DOM-free placement function in `pages/shared/island.js` (for example `place(finished, pick)`) returns one tile per finished building in `finished` order and then one for the building under construction
**And** Naust goes on a free shore tile, the first Fyr on the rock point, Brygge on a shore tile reaching into its own reserved shallow-water tile, and Stabbur, Våningshus and Låve fill land slots from the centre outward
**And** when the preferred tiles for a type are taken it falls back to the next free slot in a fixed order, and when all slots are taken the island adds tiles outward, so any mix and count of types can be placed (FR-15: any type any number of times)

**Given** the placement function
**When** it is unit-tested in `tests/` with fixed inputs
**Then** it is deterministic (same input, same output), no two buildings share a tile, a building's tile never changes when later buildings are finished or when the pick changes (so a building stands where it was built), no reserved water tile is ever used as land, and 40 buildings of each single type and of a mixed sequence all get distinct tiles

**Given** the island with finished buildings
**When** it is drawn
**Then** Brygge piers and their reserved water tiles are drawn after all land tiles, so no land tile covers a pier
**And** spruce clusters stand only on unbuilt land tiles, never on a tile with a finished building or the lifted tile
**And** the island stays non-interactive (no hover, focus or click)

**Given** finished buildings of several types
**When** Byen renders
**Then** the island's text alternative lists every finished building by its lower-case name in `finished` order, for example «4 bygg på øya: stabbur, stabbur, våningshus, brygge» (singular form «1 bygg på øya: naust»), and the empty-island text from Story 1.6 is unchanged
**And** the city summary reads «N bygg på øya · M fokusminutter» where M is the sum of `requiredMinutes` over `finished` plus `progress.minutes`, for any mix of types

**Given** the manual test plan `test-setup/manual-test-plan.md`
**When** this story is done
**Then** it contains a fixture state with all six types finished and a non-Stabbur building under construction, how to load it through the service worker's DevTools console, and checks of the six forms, the placement rules, the Brygge drawn over water and the text alternative

**Given** the six building forms are drawn twice, in `pages/shared/island.js` and inline in `overlay/overlay.js` (the overlay imports nothing, AD-20), and all six forms and the fixture loading now exist
**When** the manual test plan is run
**Then** it has a case that sets each of the six types in turn as the building under construction (via the fixture), opens a blocked site from `test-setup/test-blocklist.md` during a session, and compares the warning window's vignette with the same type in Byen, checking that the forms and colours match (UX-DR5)
**And** a code comment in both files names the other copy, so a change to one form is made in both

### Story 3.2: Pick the next building

As a user,
I want to choose which building I work on next,
So that my city grows the way I want it to.

**Covers:** FR-16, AD-1, AD-2, AD-11, AD-13, UX-DR2, UX-DR10, UX-DR22, UX-DR24, NFR-6

**Acceptance Criteria:**

**Given** `core/buildings.js`
**When** `availableTypes(progress)` is called
**Then** it returns `[1, 2, 3, 4, 5, 6]` for any progress, and it is the only place that decides which types can be picked (the hook for the optional skill tree)

**Given** `progress[activeMode].pickLocked` is `false`
**When** the reducer handles `pickBuilding { type }` with a type in `availableTypes(progress)`, in any phase
**Then** it sets `progress[activeMode].pick = type`, emits no effects and returns `{ ok: true }`
**And** picking the type that is already picked returns `{ ok: true }` with no change

**Given** `pickLocked` is `true`
**When** `pickBuilding` arrives
**Then** it is rejected with `wrongPhase` (per the rejection-reason rule in Story 1.2) and nothing changes
**And** a `type` that is a number but not an integer in `availableTypes(progress)` (for example 0, 7 or 2.5) is rejected with `outOfRange`, a missing `type` or one of the wrong type (for example `'2'`, `undefined` or `null`) is rejected with `invalidPayload`, and in both cases nothing changes

**Given** `progress.minutes` already covers the requirement of the newly picked type (for example 70 carried minutes and a change from Naust to Stabbur)
**When** `pickBuilding` is accepted
**Then** no building is finished, `finished` and `minutes` are unchanged, and the building is finished only by the next completion (AD-13)

**Given** no pick was ever made
**When** sessions complete
**Then** the type built is `pick` as stored, which is `1` before the first building and stays the last built type after each finish, because finishing never changes `pick`

**Given** the rules above
**When** `npm test` runs
**Then** `node:test` unit tests with a fixed `now` cover: accepted pick in `idle`, `choice` and `break`; rejection while locked (including `running`); `outOfRange` for 0, 7 and 2.5; `invalidPayload` for `'2'` and `undefined`; no finish on a pick change; `startSession` after a pick locks the new type; the default pick after a finish; and that a pick writes only `progress[activeMode]`

**Given** Byen with `pickLocked` false, `phase` not `running` and at least one finished building
**When** the HUD renders
**Then** it shows the Byggvelger fieldset «Velg neste bygg»: six native radio rows, each with the 56px thumbnail from Story 3.1, the display name and the minutes in Mist Text («Stabbur · 60 min» … «Brygge · 360 min»); the checked row has a gold border on Raised Panel; the radio is visually hidden and the focus ring shows on the row
**And** the stored `pick` is checked; arrow keys move the pick and each change sends `pickBuilding`; the view renders the pick only from storage, so a rejected pick leaves the stored one checked

**Given** the picker is shown
**When** the pick changes
**Then** after the storage change the lifted tile, ghost and ring move at once to the new type's place on the island, the figure shows the carried minutes against the new requirement («15 / 300 min»), and every primary button's second line names the new pick in definite form («+25 min til fyret»)

**Given** First use (no finished building, `minutes` 0)
**When** Byen renders
**Then** the picker is hidden and Stabbur is the building under construction
**And** this is a deliberate UX decision (UX-DR10, EXPERIENCE.md → First use): before the first building the picker is hidden and Stabbur is fixed, a recorded deviation from the PRD's FR-16 wording, which lets the user pick before the first building too

**Given** `phase` is `running`, or `idle` with `pickLocked` true after a stop or abort
**When** the HUD renders
**Then** the picker is not shown and the HUD names the locked type: «‹Definite form› er låst til det står ferdig. Etterpå velger du neste bygg.» (for example «Naustet er låst til det står ferdig. Etterpå velger du neste bygg.»)
**And** the manual test plan `test-setup/manual-test-plan.md` gains cases for picking by mouse and keyboard, the island moving with the pick, and the picker hidden while running

### Story 3.3: A finished building stands on the island

As a user,
I want to see clearly when a building is finished and where my leftover minutes went,
So that I see my city grow without any reward noise.

**Covers:** FR-4, FR-15, FR-16, AD-6, AD-13, UX-DR6, UX-DR7, UX-DR9, UX-DR10, UX-DR22, NFR-5, NFR-6

**Acceptance Criteria:**

**Given** the completion loop from Story 1.2 (AD-13)
**When** `npm test` runs
**Then** `node:test` unit tests with a fixed `now` cover finishing for types other than Stabbur: Naust at 110 + 25 → one Naust finished, 15 carried; Stabbur at 50 + a 240-minute session → four Stabbur finished, 50 carried; Brygge at 335 + 25 → exactly 360 finishes with 0 carried; each finish sets `pickLocked = false` and `lastChoice = { gainMin, finishedTypes }` lists every type finished by that completion in order; a completion that finishes nothing writes `finishedTypes: []`

**Given** `phase` is `choice` and `lastChoice.finishedTypes` has one entry
**When** Byen renders
**Then** the HUD headline is «Bygg ferdig, velg neste» with the carry-over line «Det har fått plass på øya. N minutter gikk videre til neste bygg.», N = `progress.minutes`
**And** N = 1 reads «1 minutt gikk videre til neste bygg.», and N = 0 shows only «Det har fått plass på øya.»
**And** the picker (Story 3.2) is shown with «Ny økt» as the only primary action and «Ta pause · N min» as secondary, N the current break length

**Given** `phase` is `choice` and `lastChoice.finishedTypes` has two or more entries
**When** Byen renders
**Then** the headline names them all with lower-case names: «2 bygg står ferdig: stabbur og stabbur», «3 bygg står ferdig: stabbur, naust og stabbur», followed by the same carry-over line, picker and actions

**Given** Byen becomes visible while `progress.finished.length` is greater than `progress.seen.finishedCount`
**When** the island is drawn
**Then** every building at index `seen.finishedCount` or higher in `finished` gets one 3px gold ellipse around its tile, and nothing else (no confetti, glow, sound, badge or praising text)
**And** the outlines stay for as long as Byen stays visible, even after it sends `markSeen { finishedCount, minutes }` and storage changes; they are gone the next time Byen becomes visible
**And** under `prefers-reduced-motion` the outlines are drawn the same, statically

**Given** buildings were finished since the last visit
**When** the ring, bar and gain note are drawn
**Then** the seen part is 0, the gold new part is all of `progress.minutes` on the new building under construction, and «+N min siden sist» uses N = sum of `requiredMinutes` over the newly finished buildings + `progress.minutes` − `seen.minutes`
**And** with no new finish, the Epic 1 rule (new = `minutes` − `seen.minutes`) is unchanged

**Given** the «Building finished» state
**When** Ida clicks «Ta pause · N min»
**Then** the break HUD («Pause», countdown, «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.», «Start økt nå») also shows the picker, because the pick stays open through the break
**And** when the break ends, Byen goes to Idle with the picker still shown until a session starts

**Given** buildings were finished while Ida never opened Byen (for example she chose from the reminder window and the break has ended)
**When** she opens Byen in `idle`
**Then** the gold outlines and gain note follow `progress.seen`, the picker is shown because the pick is open, and the HUD uses the Idle state («‹Bygg› under bygging»)

**Given** this story's browser behaviour
**When** it is done
**Then** the manual test plan `test-setup/manual-test-plan.md` gains cases for one finished building, several finished in one completion, the carry-over line for 0, 1 and N minutes, outlines after a hidden-tab completion, and the picker staying open through a break

### Story 3.4: The streak

As a user,
I want to see how many days in a row I have completed a session,
So that I have a calm reason to come back each day.

**Covers:** FR-17, FR-18, AD-7, AD-16, UX-DR3, UX-DR22, UX-DR23, NFR-5, NFR-6

**Acceptance Criteria:**

**Given** `core/streak.js`
**When** `streak(dates, today)` is called with local `YYYY-MM-DD` strings
**Then** if `today` is in `dates` it returns the number of consecutive calendar days ending today; else if yesterday is in `dates` it returns the consecutive days ending yesterday (today counts as unbroken until local midnight); else it returns 0
**And** it tolerates unsorted and duplicate dates, never throws, and imports only from `core/`

**Given** the streak rule
**When** `npm test` runs (TZ Europe/Oslo from `tests/setup.js`)
**Then** `node:test` unit tests cover: empty list → 0; only today → 1; yesterday but not today → the value from the days before; a gap day → the count restarts after the gap, and two missing days → 0; duplicates; month and year boundaries (2026-12-31 → 2027-01-01) and a leap day (2028-02-28 → 2028-02-29 → 2028-03-01); the DST days 2026-03-29 and 2026-10-25 counted as one calendar day each
**And** reducer-level tests with a fixed `now` check that a session started at 23:50 and completed at 00:15 adds the date it ends, and that stopped, aborted and warning-aborted sessions add no date

**Given** Byen in any view
**When** the top bar renders
**Then** the streak shows on the right as text: «N dager på rad», singular «1 dag på rad», «0 dager på rad» on first use, the figure in Familjen Grotesk 24px and the label in the body face
**And** the value is `streak(progress[activeMode].streakDates, today)` with `today` the page's local date, so demo mode later shows the demo city's own streak with no extra code

**Given** the streak text
**When** it is shown
**Then** it is not a control (not focusable, no click), is not gold, and has no warnings, highlights or messages about losing or keeping it (UX-DR22, NFR-5)

**Given** the Focus App tab is open
**When** a completion adds today's date, or local midnight passes, or the tab becomes visible again
**Then** the streak updates without reloading: on `storage.onChanged`, and on a check of the local date at midnight and on `visibilitychange`

**Given** a window narrower than 620px
**When** the top bar wraps
**Then** the streak drops to its own row, and it stays readable at 200% zoom

**Given** this story's browser behaviour
**When** it is done
**Then** the manual test plan `test-setup/manual-test-plan.md` gains cases for the streak after the first completed session («1 dag på rad»), unchanged after a stopped session, and its update across local midnight with the tab open

## Epic 4: Settings and timer displays

Ida sets the app up the way she works in Innstillinger: session and break lengths, the end sound, the warning sound and how the timer is shown. The corner timer follows her from tab to tab, and the full-screen timer window shows the island growing live on a second monitor. Every setting is saved as soon as it changes, and the service worker is the only writer.

### Story 4.1: Set session and break lengths

As a user,
I want to set how long my sessions and breaks are,
So that the rhythm fits the work I am doing instead of a fixed 25/5.

**Covers:** FR-2, FR-3 and FR-5 (validation of their settings only), AD-1, AD-6 (`settings`), AD-11, AD-15, UX-DR2, UX-DR19, UX-DR22, UX-DR24, NFR-2, NFR-6

**Acceptance Criteria:**

**Given** the reducer in `core/reduce.js`
**When** it receives `updateSettings` with a partial settings payload, e.g. `{ type: 'updateSettings', lengthMin: 45 }`, in any phase (`idle`, `running`, `choice`, `break`)
**Then** it merges only the given fields into `settings`, replies `{ ok: true }` and leaves every other key of the state unchanged
**And** `updateSettings` is never rejected with `wrongPhase`

**Given** an `updateSettings` payload
**When** the reducer validates it
**Then** it checks all five settings fields in this story, so Stories 4.2 and 4.3 add only UI and effects: `lengthMin` an integer 10–240, `breakMin` an integer 1–60, `timerDisplay` one of `'corner'`, `'fullscreen'`, `'hidden'`, `sound` a boolean, `warningSound` a boolean
**And** following the rejection-reason rule in Story 1.2, a well-typed value outside its set (`lengthMin: 5`, `lengthMin: 300`, `lengthMin: 12.5`, `breakMin: 0`, `timerDisplay: 'diagonal'`) is rejected with `outOfRange`, and a wrong type, a missing value or an unknown field (`lengthMin: '45'`, `lengthMin: NaN`, `breakMin: ''`, `timerDisplay: 5`, `sound: 'yes'`, `warningSound: 1`, `{ colour: 'red' }`, an empty payload) is rejected with `invalidPayload`
**And** on any rejection the state is unchanged, including the other fields in the same payload (all or nothing), and the boundary values 10, 240, 1 and 60 are accepted

**Given** a session is running with `session.lengthMin` 25
**When** `updateSettings { lengthMin: 45 }` is accepted
**Then** `session.lengthMin`, `session.endsAt` and the minutes added at completion stay those of the running session (25)
**And** the next `startSession` (from `idle`, `choice` or `break`) uses 45

**Given** a break is running with `breakEndsAt` set
**When** `updateSettings { breakMin: 10 }` is accepted
**Then** `breakEndsAt` does not move
**And** the next `chooseBreak` sets `breakEndsAt = now + 10 × unitMs`

**Given** the top bar from Epic 1 and Story 2.1 («Byen», «Blokkeringsliste»)
**When** this story is done
**Then** the top bar has a third tab «Innstillinger» that switches the Focus App tab's view in place, marked `aria-current="page"` with the gold active fill when current (UX-DR3)

**Given** the Innstillinger view
**When** it opens
**Then** it shows the fields «Øktlengde» and «Pauselengde» as whole-minute number inputs (`min`/`max`/`step="1"`, unit «min»), filled from `chrome.storage` and kept current through `storage.onChanged`, styled with the panel, form and focus-ring tokens from UX-DR1/UX-DR2
**And** there is no Save button and no confirmation dialog

**Given** Ida changes «Øktlengde» to 45 and the field fires `change` (Enter, leaving the field or the spinner)
**When** the view sends `updateSettings { lengthMin: 45 }` and gets `{ ok: true }`
**Then** a short «Lagret» appears next to that field for about 2 seconds, announced once through a polite live region
**And** the view never writes `chrome.storage` itself (AD-1)

**Given** Ida types 5 in «Øktlengde» (or 300, 12,5 or leaves it empty)
**When** the field fires `change`
**Then** on the rejection (`outOfRange` or `invalidPayload`) an inline message under the field says «Velg et helt tall fra 10 til 240.» («Velg et helt tall fra 1 til 60.» for «Pauselengde»), linked with `aria-describedby`, no «Lagret» is shown, and the stored value is unchanged
**And** when the field loses focus it shows the last valid value again; the message goes away at the next accepted change

**Given** Byen is open in idle or choice and `lengthMin` is changed to 45 in another view or tab
**When** `storage.onChanged` fires
**Then** the primary button's second line reads «+45 min til ‹bygget›», and every «Ta pause · N min» button shows the current `breakMin`
**And** a running session's HUD countdown and pending arc are unchanged

**Given** the rules above
**When** `npm test` runs
**Then** `node:test` tests in `tests/` with a fixed `now` cover: accepted change in each phase for each of the five fields, each `outOfRange` and `invalidPayload` case above incl. boundaries and the all-or-nothing payload, running session and break not affected, next session/break using the new value
**And** the manual test plan `test-setup/manual-test-plan.md` gains FR-2 cases: change both lengths and see «Lagret», out-of-range input keeps the old value, the change applies from the next session, the value survives a Chrome restart

### Story 4.2: Sound switches

As a user,
I want to turn the end sound and the warning sound on or off,
So that sound signals the moments I care about and stays silent otherwise.

**Covers:** FR-5, FR-6, AD-12, AD-15, UX-DR19, UX-DR22, UX-DR24, NFR-6, PRD §8 Q1, SM-C1

**Acceptance Criteria:**

**Given** a fresh install
**When** `initialState()` is read
**Then** `settings.sound` is `true` and `settings.warningSound` is `false`, so the warning sound never surprises anyone who has not turned it on

**Given** the Innstillinger view
**When** it renders
**Then** its sections come in this fixed order: the length fields («Øktlengde», «Pauselengde», Story 4.1), the timer display («Tidtaker under økta», Story 4.3), the end sound, the warning sound, and last, from Epic 5, «For presentasjon» (Story 5.2); this story adds the two sound switches in their places, after the place reserved for the timer display
**And** the switches are «Lyd når økta eller pausen er ferdig» (`settings.sound`) and «Lyd når varselvinduet vises» (`settings.warningSound`), each a native checkbox with `role="switch"`, operable with click and Space, with the 2px gold focus ring
**And** each change sends `updateSettings { sound }` or `updateSettings { warningSound }` and shows «Lagret» next to that switch on `{ ok: true }`; validation is Story 4.1's, so this story adds no reducer rule for these fields

**Given** `settings.sound` is turned off while a session or break is running
**When** the session or break end is detected within 45 s of its end time
**Then** the reducer emits no `playSound` effect, and the tab title and Byen state still change as before (the sound is never the only signal)
**And** turning it back on before the end makes `playSound { sound: 'end' }` play at that end (applies immediately, AD-15)

**Given** `settings.warningSound` is `true` and a session is running with no warning
**When** `pageShown` for a blocklisted host sets `warning = { tabId, deadline }`
**Then** the reducer emits `playSound { sound: 'warning' }` once, in the same step as the `overlay` effect with `showWarning`
**And** it plays again only when a new countdown starts (returning to a blocked tab, «Start ny økt» on a blocked page, a fresh countdown after resume), never per second of the countdown

**Given** `settings.warningSound` is `false`, or a warning already exists, or the overlay shows the reminder or the aborted prompt
**When** the reducer handles the event
**Then** no `playSound { sound: 'warning' }` is emitted

**Given** a `playSound { sound: 'warning' }` effect
**When** the shell runs it
**Then** it goes through `shell/sound.js` and the same on-demand offscreen document (`AUDIO_PLAYBACK`, messages with `target: 'offscreen'`) as the end sound (Story 1.7); no view or overlay plays audio
**And** this story extends `pages/offscreen/offscreen.js` to play `warning`: one short (under 1 s), soft, neutral tone generated with Web Audio like the end tone (no audio file), different from the end sound and never a fanfare or chime that could feel like a reward (SM-C1)

**Given** the rules above
**When** `npm test` runs
**Then** `node:test` tests with a fixed `now` cover: defaults, `sound` off suppresses end and break-end sounds, `warningSound` on emits exactly one warning sound per new warning and none for an existing warning, reminder, abort or idle/break pages, toggling takes effect for the next event
**And** the manual test plan `test-setup/manual-test-plan.md` gains FR-5 cases (end sound off, then on; with sound off and timer *skjult* nothing signals the end except the tab title) and warning-sound cases (off by default; on plays once within 1 s of the warning; SM-C1 check that the sound is neutral)

### Story 4.3: The corner timer

As a user,
I want a small timer in the corner of the page I am on,
So that I can see how long is left without leaving my work.

**Covers:** FR-3, AD-9, AD-15, AD-19, AD-20, UX-DR16, UX-DR19, UX-DR24, NFR-6

**Acceptance Criteria:**

**Given** the Innstillinger view
**When** it renders
**Then** it shows a native radio group «Tidtaker under økta» in its place from the order in Story 4.2, between the length fields and the sound switches, with «Hjørne» (default, `'corner'`), «Fullskjerm» (`'fullscreen'`) and «Skjult» (`'hidden'`), arrow keys moving the choice, each change sending `updateSettings { timerDisplay }` and showing «Lagret»
**And** validation of `timerDisplay` is Story 4.1's; this story adds no reducer rule for its value

**Given** `phase` is `running`, `timerDisplay` is `'corner'`, no warning exists and the active tab shows a page whose host is not on the blocklist
**When** the reducer handles `pageShown` (any `via`) for that tab
**Then** it emits `overlay { tabId, command: { type: 'showCornerTimer', endsAt, buildingType } }` with `endsAt = session.endsAt` and `buildingType` the locked `pick`
**And** the shell, not core, adds `buildingName` before sending: the capitalised indefinite display name from `shared/text.js` (for example «Naust»), as in the HUD, so the overlay receives `showCornerTimer { endsAt, buildingType, buildingName }` (AD-20 as amended)
**And** with `timerDisplay` `'hidden'` or `'fullscreen'` the same `pageShown` emits `hide { tabId }` instead

**Given** `phase` is `running`, `timerDisplay` is `'corner'` and a warning exists for tab A
**When** Ida leaves by navigating tab A to a host not on the blocklist
**Then** the warning is cleared as in Story 2.5, and the reducer emits `overlay { tabId: A, command: showCornerTimer … }` for tab A instead of `hide { tabId: A }`, so the warning is replaced by the corner timer in place
**And** when she leaves by activating another tab B with a host not on the blocklist, tab A gets `hide` and tab B gets `showCornerTimer`; with `timerDisplay` `'hidden'` or `'fullscreen'` the effects stay those of Story 2.5
**And** this story updates the earlier unit tests of Stories 2.2 and 2.5 that expected no effect or `hide` for a non-blocked `pageShown` while running, so they now expect `showCornerTimer` with display corner and `hide` with the other displays

**Given** the overlay receives `showCornerTimer`
**When** it renders
**Then** it shows only the remaining time in the same format as the HUD in Story 1.5 (`m:ss`, or `h:mm:ss` from one hour), computed from `endsAt` each second and the building name, in a small opaque Fjord Panel plate fixed in the bottom-right corner on every page, with system fonts only, no other buttons, and never reading `chrome.storage` (AD-20)
**And** the plate removes itself when the countdown reaches 0:00, and is replaced by any later `show*` or removed by `hide`

**Given** the corner timer is visible
**When** Ida clicks it, or focuses it and presses Enter/Space (it is one focusable element with the accessible name «Åpne Focus App, ‹mm:ss› igjen»)
**Then** the overlay sends `openApp`, the reducer accepts it in any phase and emits `focusApp`, and the Focus App tab is focused (or created) on Byen

**Given** a session starts from the Focus App tab
**When** Ida switches to a normal web page tab, or navigates within the active tab
**Then** the corner timer appears there within 1 second, while no corner timer is ever shown on the Focus App tab, `chrome://` pages, the Web Store or the PDF viewer (injection failures ignored, AD-9)

**Given** the corner timer is shown and a blocklisted page opens in the active tab, or the session completes
**When** the warning (or, in `choice`, the reminder) is shown on that page
**Then** the corner timer is not visible at the same time (one overlay mode, AD-9)
**And** after Ida leaves the warning by switching to a non-blocklisted tab, that tab shows the corner timer again

**Given** `phase` is `running`
**When** an accepted `updateSettings` changes `timerDisplay`
**Then** the reducer emits `checkActiveTab`, so switching to «Hjørne» shows the corner timer on the active page at once and switching away hides it there (other tabs update when they are activated)
**And** an `updateSettings` that does not change `timerDisplay`, or any change in `idle`, `choice` or `break`, emits no `checkActiveTab`

**Given** a session stops, aborts or completes, or resumes after a gap
**When** the phase leaves `running`, or the gap step moves `endsAt`
**Then** no stale corner timer stays visible: `hideAll` on leaving `running`, self-removal at 00:00 on completion, and a fresh `showCornerTimer` with the new `endsAt` on the `checkActiveTab` after a gap

**Given** the rules above
**When** `npm test` runs
**Then** `node:test` tests with a fixed `now` cover: `showCornerTimer { endsAt, buildingType }` for each `pageShown` via, `hide` for `hidden`/`fullscreen`, the corner timer replacing `hide` when leaving a warned tab with display corner, no corner timer on blocklisted hosts or in `choice`/`idle`/`break`, `checkActiveTab` only on a real change while running, `openApp` → `focusApp` in every phase; a shell-side test or manual case checks that `buildingName` is the display name
**And** the manual test plan `test-setup/manual-test-plan.md` gains FR-3 corner cases: timer appears on tab switch, counts down correctly, hides under the warning, switching to «Skjult» mid-session hides it, click opens the app, absent on `chrome://extensions`

### Story 4.4: The full-screen timer window

As a user,
I want a separate timer window with the island that I can place on my second monitor,
So that I can watch the building grow while I work on the other screen.

**Covers:** FR-3, AD-1, AD-15, AD-18, AD-19, UX-DR4, UX-DR6, UX-DR7, UX-DR17, UX-DR24, NFR-6

**Acceptance Criteria:**

**Given** `settings.timerDisplay` is `'fullscreen'`
**When** `startSession` is accepted from `idle`, `choice` or `break` (from Byen or from the overlay)
**Then** the reducer emits `openFullscreen` in addition to its other effects
**And** a rejected `startSession`, or `timerDisplay` `'corner'`/`'hidden'`, emits no `openFullscreen`

**Given** `phase` is `running`
**When** an accepted `updateSettings` changes `timerDisplay` to `'fullscreen'`
**Then** the reducer emits `checkActiveTab` and `openFullscreen` (AD-15)
**And** the same change in `idle`, `choice` or `break` emits neither

**Given** an `openFullscreen` effect
**When** the shell runs it
**Then** it finds the window showing `pages/fullscreen/fullscreen.html` and leaves it where it is without taking focus, or creates one with `chrome.windows.create({ type: 'popup', url, focused: false })`; there is never more than one such window
**And** when the session was started from the overlay («Start ny økt» or «Ny økt» on a blocked page), the new warning countdown on that page keeps focus and is not covered by the full-screen window (AD-19 as amended 2026-12-07)
**And** a failing Chrome call is caught and logged to the console only

**Given** the full-screen window is open during a running session
**When** it renders
**Then** it draws the island with `pages/shared/island.js` (the same module as Byen) and a HUD with the building name, the countdown as the large figure («18:42 igjen», computed from `session.endsAt`) and the ring and bar with the pending arc
**And** the pending arc and the built part of the building grow live with the elapsed whole minutes (`session.lengthMin` minus remaining, using `unitMs` from `core/time.js`), drawn at full height but never finished before completion if the pending minutes cover the requirement (AD-13)

**Given** the full-screen window
**When** it reads state
**Then** it reads `chrome.storage` and re-renders on `storage.onChanged`, imports only `shared/`, `pages/shared/` and the pure core helpers, sends no intents and never sends `markSeen`
**And** its only control is «Lukk», which closes the window and leaves the session, timers and state unchanged

**Given** the session completes while the full-screen window is open
**When** `phase` becomes `choice`
**Then** it shows «Økta er ferdig», the gain «+‹gainMin› min» from `lastChoice` with the gold segment on ring and bar, and the line «Velg ny økt eller pause i Focus App-fanen.», with any building in `lastChoice.finishedTypes` shown finished with its gold outline
**And** after the choice it shows «Pause» with the break countdown during `break`, and the building with «‹minutes› / ‹required› min» and no countdown in `idle`, until Ida closes it

**Given** a warning countdown is running on a blocked tab
**When** focus moves to the full-screen window (opened or clicked)
**Then** this does not count as leaving: no `pageShown` is sent (AD-18), the warning stays and the countdown continues
**And** the full-screen window itself never gets an overlay

**Given** reduced motion is preferred, or the window is resized to a narrow or short size
**When** the window renders
**Then** the lift and arc animations are removed and the final state is shown at once, and the island and HUD stay readable and «Lukk» stays reachable by keyboard with the gold focus ring

**Given** the rules above
**When** `npm test` runs
**Then** `node:test` tests with a fixed `now` cover `openFullscreen` on `startSession` from each accepted phase, not on rejection or other display modes, and on a real change to `'fullscreen'` only while running
**And** the manual test plan `test-setup/manual-test-plan.md` gains FR-3 full-screen cases: window opens at session start and when switching mid-session, only one window, live growth, «Lukk» keeps the session, «Økta er ferdig» at the end, focusing it during a warning does not keep the session, and *skjult* shows no timer anywhere

## Epic 5: Demo mode and hand-in

The group, and the examiner on their own, can show a full session and a finished building in about a minute on a separate demo city. When they turn demo mode off, the real city and streak are unchanged. The repo is then ready to hand in: a README with «Load unpacked», the test setup with a test blocklist, the complete manual test plan (including the packed-build demo-timing check), `core/migrate.js`, and the v1 git tag.

### Story 5.1: Demo time and a separate demo city in the core

As a developer in the group,
I want the reducer to scale session and break time in demo mode and keep a separate demo progress,
So that demo mode can be shown in about a minute and never changes the real city or streak.

**Covers:** FR-19, FR-20, FR-21, FR-17 (demo never counts), AD-2, AD-4, AD-6, AD-7, AD-11, NFR-6

**Acceptance Criteria:**

**Given** `core/time.js`
**When** `unitMs(demo)` is called
**Then** `unitMs(false)` returns `60000` and `unitMs(true)` returns `1000`
**And** every place in `core/` that turns a `…Min` value into ms uses `unitMs(state.activeMode === 'demo')`. No other `60000` or `1000` is hard-coded in `core/` for session or break time.

**Given** `phase` `idle`, `activeMode` `'demo'` and `settings.lengthMin` 25
**When** `reduce(state, { type: 'startSession' }, now)` runs with a fixed `now = T`
**Then** `session` is `{ startedAt: T, lengthMin: 25, endsAt: T + 25000, resumed: false }`, and `progress.demo.pickLocked` is `true`
**And** with `activeMode` `'real'`, the same event gives `endsAt = T + 1500000` (unchanged from Epic 1).

**Given** `phase` `choice`, `activeMode` `'demo'` and `settings.breakMin` 5
**When** `chooseBreak` runs at `T`
**Then** `breakEndsAt` is `T + 5000`
**And** a `tick` at `T + 4999` leaves `phase` `break`, and a `tick` at `T + 5000` sets `phase` `idle`.

**Given** a demo session of 25 minutes is running, and `progress.demo` is `{ minutes: 50, pick: 1, … }` (Stabbur, 60 min)
**When** a `tick` arrives at or after `session.endsAt`
**Then** the AD-13 finishing loop runs on `progress.demo` only: `progress.demo.finished` gains `1`, `progress.demo.minutes` is `15`, `pickLocked` is `false`, `lastChoice` is `{ gainMin: 25, finishedTypes: [1] }` and `phase` is `choice`
**And** `progress.demo.streakDates` stays `[]`, and `progress.real` is deep-equal to its value before the tick (minutes, finished, pick, pickLocked, streakDates and seen).

**Given** a demo session is running and the blocklist contains `youtube.com`
**When** `pageShown { hostname: 'www.youtube.com', via: 'load' }` arrives at `T`
**Then** `warning.deadline` is `T + 10000`, in real time, the same as in real mode (FR-20)
**And** a `tick` at `T + 9999` keeps the session, and a `tick` at `T + 10000` aborts it
**And** the gap rule (AD-4 step 1) still uses 45 000 ms of real time and the end-sound rule (AD-12) still uses 45 s of real time. A demo gap shorter than 45 s is not detected, and a test documents that this is accepted.

**Given** `phase` `idle`
**When** `setDemoMode { mode: 'demo' }` and later `setDemoMode { mode: 'real' }` run
**Then** each one sets `activeMode` and replies `{ ok: true }`, and neither changes `progress.real`, `progress.demo`, `settings` or `blocklist`
**And** the demo progress is kept between toggles: after real → demo → real → demo, `progress.demo` is the same as before
**And** setting the mode that is already active replies `{ ok: true }` and changes nothing. A missing `mode`, or any `mode` other than `'real'` or `'demo'`, is rejected with `invalidPayload` (the rejection-reason rule in Story 1.2), and nothing changes.

**Given** `phase` is `running`, `choice` or `break`
**When** `setDemoMode` or `resetDemo` arrives
**Then** the reply is `{ ok: false, reason: 'wrongPhase' }`, and the state is deep-equal to the state before the event (FR-19).

**Given** `phase` `idle` and `activeMode` `'demo'`, with a demo city that has finished buildings and minutes
**When** `resetDemo` runs
**Then** `progress.demo` equals the `Progress` from `initialState()` (`minutes: 0`, `finished: []`, `pick: 1`, `pickLocked: false`, `streakDates: []`, `seen: { finishedCount: 0, minutes: 0 }`), and `progress.real` is unchanged
**And** `resetDemo` with `activeMode` `'real'` is rejected with `wrongPhase`, and nothing changes (FR-21).

**Given** `activeMode` `'demo'`
**When** `pickBuilding`, `markSeen`, `stopSession` and `abortSession` run
**Then** each reads and writes only `progress.demo` (for example, `markSeen { finishedCount, minutes }` sets `progress.demo.seen`, and `progress.real.seen` does not change)
**And** `updateSettings`, `addBlocked` and `removeBlocked` change the shared `settings` and `blocklist`, which both modes use (AD-7).

**Given** the rules above
**When** `npm test` runs
**Then** every rule in this story is covered by `node:test` unit tests in `tests/` (for example `tests/demo.test.js`) that use a fixed `now`, and all tests pass
**And** no `SCHEMA_VERSION` change is needed, because `activeMode` and `progress.demo` have been in AD-6 and `initialState()` since Epic 1. If a story before this one left them out, they are added here and `SCHEMA_VERSION` is raised (AD-17).

### Story 5.2: Demo mode in the app

As an examiner,
I want to turn on demo mode in Innstillinger and watch a session finish a building on a separate demo city,
So that I can check the whole app on my own in a few minutes and then get the real city back unchanged.

**Covers:** FR-19, FR-20, FR-21, UX-DR3 (demo badge), UX-DR9 (demo), UX-DR20, UX-DR22, UX-DR24, AD-1, AD-11, SM-3

**Acceptance Criteria:**

**Given** the Focus App tab on Innstillinger
**When** the user scrolls to the bottom
**Then** a section headed «For presentasjon» comes last, below every other setting
**And** a text above the switch explains, with no other help, that 1 second counts as 1 minute, that demo mode uses its own demo city, and that turning it off brings the real city and streak back unchanged. Suggested wording: «I demomodus teller 1 sekund som 1 minutt. Demomodus bruker en egen demoby. Når du slår den av, får du den vanlige byen og dagene på rad tilbake som de var.» The text uses *du*, has no exclamation marks and follows the UX-DR22 voice rules
**And** a switch labelled «Demomodus» shows the stored `activeMode`, read from `chrome.storage` and kept current through `storage.onChanged`.

**Given** `phase` `idle` and demo mode off
**When** the user turns the switch on, with a click or with Space or Enter
**Then** the page sends `setDemoMode { mode: 'demo' }`, with no confirmation, and does not write storage itself (AD-1)
**And** after the storage change, the top bar shows the pill badge «Demomodus · 1 sek = 1 min» (DESIGN.md `demo-badge`: transparent, gold text, pill radius) on every view, the streak reads «0 dager på rad», and Byen draws the island, HUD and city summary from `progress.demo`
**And** if the demo city is empty, Byen shows the First use state on the demo city.

**Given** demo mode is on and the real city had, for example, 2 buildings, 85 min on the naust and a streak of 6
**When** the user turns the switch off in `idle`
**Then** the badge disappears, and Byen, the city summary and the streak show the real city exactly as before («6 dager på rad», 85 / 120 min) (FR-21).

**Given** `phase` is `running`, `choice` or `break`
**When** Innstillinger is shown
**Then** the switch is disabled, and the reason «Kan endres når ingen økt eller pause pågår.» is shown next to it and linked with `aria-describedby`
**And** when the phase becomes `idle` (for example when a demo break ends), the switch is enabled without a reload, through `storage.onChanged`
**And** if a stale click still sends the intent and gets `{ ok: false, reason: 'wrongPhase' }`, the page shows the stored state again, with no error dialog.

**Given** demo mode is on
**When** Innstillinger is shown
**Then** «Nullstill demobyen» appears below the switch. It is not rendered at all while demo mode is off
**And** in `idle` it sends `resetDemo` at once, with no confirmation, and Byen then shows the empty demo city while the real city is untouched
**And** while `phase` is `running`, `choice` or `break` it is disabled with the same reason, «Kan endres når ingen økt eller pause pågår.».

**Given** a demo session is running
**When** the user looks at the HUD, the tab title, the corner timer or the full-screen window
**Then** each timer counts down in real time from `session.endsAt` (a 25-minute demo session shows «0:25 igjen» and ends 25 s later), and the tab title follows UX-DR21 for the time that is left
**And** focus minutes, gains and lengths are shown in focus minutes: «Start økt / +25 min til stabburet», «Ta pause · 5 min», the ring and bar in `progress.demo` minutes
**And** the full-screen window (UX-DR17) draws the demo city with `pages/shared/island.js` and grows the building live, using `unitMs` from `core/time.js` to turn the elapsed ms into minutes.

**Given** a demo session is running and the user opens a blocklisted site
**When** the warning window appears
**Then** its countdown runs 10 real seconds (FR-20), and `showWarning`, `showAborted` and `showReminder` carry the demo city's building name, minutes and required minutes.

**Given** the keyboard and accessibility floor (UX-DR24)
**When** the section is used with the keyboard only, at 200% zoom
**Then** the switch and «Nullstill demobyen» can be reached in reading order, show the 2px gold focus ring, and are at least 24×24 px
**And** demo mode is not shown by colour alone, because the badge has text.

**Given** demo mode is on
**When** Chrome is closed and opened again
**Then** demo mode is still on, the badge is shown, and the demo city is kept (`activeMode` is in `storage.local`).

**Given** the manual test plan `test-setup/manual-test-plan.md`
**When** this story is done
**Then** it contains a Flow 5 case that the tester can follow alone: Load unpacked → Innstillinger → «For presentasjon» → demo mode on (badge, demo city) → «Start økt» (ends after about 25 s) → open youtube.com during the session (warning countdown of 10 real seconds; leave the site) → three sessions in a row finish the stabbur (75 ≥ 60, 15 min carried over, one gold outline) → «Ta pause · 5 min» (5 s) → wait until the break ends → demo mode off → the real city and streak are unchanged
**And** the case includes the failure path: during a session, a break or a waiting choice, the switch and «Nullstill demobyen» are disabled with the reason shown
**And** it includes «Nullstill demobyen» emptying the demo city while the real city stays the same.

### Story 5.3: Stored state survives updates after hand-in

As a user,
I want my city, streak and settings kept when the group ships an update after v1,
So that an update never wipes the progress I have built.

**Covers:** NFR-3, NFR-6, AD-2, AD-17

**Acceptance Criteria:**

**Given** stored state from an earlier build (AD-17)
**When** `core/migrate.js` is added
**Then** it exports `migrate(stored, fromVersion) → state`, which is pure (no `chrome`, no `Date.now()`). It applies registered steps one version at a time up to `SCHEMA_VERSION`. With no path, for example a version older than the tag or newer than the code, it returns `initialState()`
**And** at the tag, the list of steps is empty and a stored state at the current `SCHEMA_VERSION` passes through unchanged

**Given** the shell's `startup` handling from Story 1.3
**When** the stored `schemaVersion` differs from `SCHEMA_VERSION`
**Then** the shell calls `migrate` and saves its result instead of resetting to `initialState()`, logging the outcome to the console only
**And** a missing `schemaVersion` (a fresh install) still saves `initialState()`

**Given** the rules above
**When** `npm test` runs
**Then** unit tests cover pass-through at the current version, reset for an unknown version, and one step applied from a test-only step list
**And** from the v1 tag on, any change to AD-6 raises `SCHEMA_VERSION` and adds a migration step to `core/migrate.js` with its own test

### Story 5.4: Ready to hand in

As an examiner,
I want to install the extension from the README, run the unit tests and follow a complete manual test plan,
So that I can check every requirement on my own PC with no keys, accounts or help from the group.

**Covers:** NFR-6, NFR-7, NFR-8, Operations (hand-in tag, packed-build demo-timing check), SM-1, SM-2, SM-3, SM-C1

**Acceptance Criteria:**

**Given** the repo root
**When** the examiner opens `README.md`
**Then** it explains in Norwegian bokmål: what Focus App is (one paragraph); the requirements (Chrome on desktop, version 158 or newer, and Node.js 26 LTS only for the tests); installing it (clone or unzip → `chrome://extensions` → turn on Developer mode → «Load unpacked» → choose the `extension/` folder → pin the icon); that incognito is not supported and blocking does not apply there; how to run `npm test`; where demo mode is (Innstillinger → «For presentasjon»); and where the manual test plan and test blocklist are
**And** it states that no keys, accounts, server or paid service are needed (NFR-8), and that nothing about browsing is stored (NFR-1).

**Given** `test-setup/`
**When** the tester prepares a run
**Then** `test-setup/test-blocklist.md` from Story 2.1 is verified against the final plan and extended where needed: it lists every domain the plan uses, including the four defaults (youtube.com, tiktok.com, instagram.com, reddit.com), at least one subdomain case (for example `m.youtube.com`) and one site that is not blocked, with steps for adding them through Blokkeringsliste
**And** the plan explains how to get back to a clean state (remove and load the extension again, which clears storage).

**Given** the manual test cases that Epics 1–5 added
**When** the plan is completed in this story
**Then** it is the one document `test-setup/manual-test-plan.md`, with numbered cases that each have preconditions, steps, and an expected result in the exact Norwegian UI strings, covering FR-1, FR-2, FR-3, FR-5 and FR-8 to FR-13 (NFR-6), plus the edge cases already written: pages without overlays, extension reload, resume after closing Chrome, the SPA route change, and Flow 5
**And** a coverage table maps each of these FRs to its case numbers, with no FR left without a case.

**Given** the PRD's last open check (PRD §8 Q5)
**When** the packed-build demo-timing case is run
**Then** the plan describes packing `extension/` with «Pack extension» in `chrome://extensions`, installing the packed build, and running in demo mode a 25-minute session (expected to end 25 s ± 2 s after start) and a 5-minute break (expected 5 s ± 2 s), with the measured times written down
**And** if Chrome will not install the packed build on the test PC, the plan says so, and the result records how the check was done instead and the outcome. The case is not marked as passed without a measurement.

**Given** the success measures
**When** the plan is completed
**Then** it has an SM-1 results section (each case, pass or fail, date, Chrome version, tester)
**And** an SM-3 case: with demo mode on, a session is started in two clicks from the toolbar icon (the icon opens or focuses the Focus App tab, then «Start økt»), and a building is finished in demo mode
**And** an SM-C1 checklist confirming that nothing rewards triggering the warning: there is no count of warnings anywhere, no streak or minutes effect beyond an abort, the warning sound is off by default and is not celebratory, there are no system notifications, toolbar icon badges or confetti, and the abort text says nothing about loss.

**Given** NFR-6's unit-test list (FR-4, FR-6, FR-7 and FR-14 to FR-22)
**When** this story is done
**Then** a table in the test plan (or the README) maps each of these FRs to the test files in `tests/` that cover it. Any FR without a test gets a `node:test` test with a fixed `now` in this story
**And** `npm test` passes on the commit that is tagged (SM-2).

**Given** the hand-in
**When** the group tags v1
**Then** `extension/manifest.json` `version` is `1.0.0`, and the tag is `v1.0.0` (the tag is always `v` + `manifest.version`)
**And** the README, or a short `RELEASING.md` section in it, describes the procedure: all unit tests pass on `main`, the manual test plan has been run with the results filled in, `manifest.version` is set, `SCHEMA_VERSION` is noted, `git tag v1.0.0` is created on `main` and pushed
**And** the procedure reminds that from the tag on, any change to AD-6 raises `SCHEMA_VERSION` and adds a migration step to `core/migrate.js` (Story 5.3).

**Given** a fresh Chrome profile on a PC that has never had the project
**When** a group member follows only the README
**Then** the extension loads with no errors in `chrome://extensions`, the Focus App tab opens in Byen within 1 second (NFR-4), and `npm test` passes. Any missing step found this way is fixed in the README before the tag.

## Epic 6 (optional stretch): Skill tree

Some building types start locked and are unlocked through a skill tree (PRD §6.1, FR-16 note). This epic is built only if v1 (Epics 1–5) is finished and tagged with time to spare; otherwise it ships in a release soon after v1. Its rules are not yet specified, so the first story specifies them before anything is built.

### Story 6.1: Specify the skill tree rules

As a developer in the group,
I want the skill tree's unlock rules written down and agreed before any code is written,
So that the implementation has testable rules and does not break the light-by-design principle.

**Covers:** PRD §6.1, FR-16 (skill-tree note), NFR-5, SM-C1, AD-13

**Acceptance Criteria:**

**Given** the PRD, EXPERIENCE.md and DESIGN.md are final
**When** the group specifies the skill tree
**Then** the PRD gains new numbered FRs (from FR-23) that state which building types start locked, what unlocks each one, and what the user sees for a locked type in Byggvelger
**And** unlocking is driven only by focus minutes or finished buildings, never by a currency, coins or any other progress unit (NFR-5)
**And** nothing in the rules rewards triggering the warning window (SM-C1)

**Given** the new rules
**When** they are checked against the architecture
**Then** they fit behind `availableTypes(progress)` in `core/buildings.js` (AD-13) without a new phase, intent or storage area, or the architecture spine is updated first with the AD-6 shape change and a raised `SCHEMA_VERSION` (AD-17, using `core/migrate.js` since v1 is tagged)

**Given** the new rules are agreed
**When** the spec is finished
**Then** EXPERIENCE.md states the locked-type behaviour of Byggvelger and the existing real cities keep every building already finished

### Story 6.2: Unlock building types through the skill tree

As a user,
I want some building types to unlock as my city grows,
So that I have something to work towards beyond the next building.

**Covers:** the FRs added in Story 6.1, FR-16, AD-13, UX-DR10

**Acceptance Criteria:**

**Given** the rules from Story 6.1
**When** `availableTypes(progress)` is called
**Then** it returns exactly the unlocked types for that progress, and this is covered by `node:test` unit tests with fixed progress fixtures

**Given** a locked type
**When** the user tries to pick it through `pickBuilding`
**Then** the intent is rejected with a reason constant from `shared/messages.js`, and no state changes

**Given** Byggvelger is open
**When** some types are locked
**Then** locked rows are shown as disabled radios that cannot be selected, with a short Norwegian line saying what unlocks them, and keyboard arrow keys skip them

**Given** a real city from v1 with buildings already finished
**When** the extension is updated to this version
**Then** `core/migrate.js` keeps the city and the current pick, and a pick that is now locked falls back to the last unlocked type

**Given** demo mode is on
**When** types unlock in the demo city
**Then** the real city's unlocks are unaffected (AD-7)
