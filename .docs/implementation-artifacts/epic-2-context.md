# Epic 2 Context: Blocking and the warning window

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

During a running session, opening a blocklisted site in the active tab shows the warning window (Varselvindu) within one second with a 10-second countdown. Leaving keeps the session; staying, «Avbryt økt» or the close button aborts it, and the same window then offers a new session in a neutral tone. After a completed session, blocked sites show a calm reminder (Påminnelse) until the end-of-session choice is made. Outside sessions nothing is inspected or blocked. Ida edits her blocklist in a new «Blokkeringsliste» view. This epic turns Epic 1's stub effects (`overlay`, `hide`, `hideAll`, `checkActiveTab`) into real work and gives the app its consequence for drifting without shaming or rewarding.

## Stories

- Story 2.1: Edit the blocklist
- Story 2.2: Blocked sites are detected during a session
- Story 2.3: The warning window over a blocked page
- Story 2.4: The countdown ring, vignette and narrow layout of the warning window
- Story 2.5: Leave the site to keep the session
- Story 2.6: Abort and offer a new session
- Story 2.7: The reminder window after a completed session
- Story 2.8: Blocking holds up at the edges

## Requirements & Constraints

- Blocklist: default `youtube.com, tiktok.com, instagram.com, reddit.com`. An entry matches itself and its subdomains (`www.`, `m.`); other domains of the same service (`youtu.be`) are separate entries. Changes apply to the next page shown, also mid-session; editing never adds or cancels a running countdown.
- Warning: only for the active tab of the last-focused normal window while `running`; background tabs trigger only when switched to; only one countdown at a time; switching to another program is not leaving and triggers nothing. Appears within 1 second (NFR-4). Countdown is always 10 s real time, also in demo mode.
- Leaving within 10 s (tab closed, navigated to a non-blocked host, switched tab) keeps the session with `endsAt` unchanged. Returning to a blocked tab starts a fresh 10 s (tab-flip loophole accepted).
- Abort (deadline, «Avbryt økt», close button): immediate, no confirmation, no minutes, no streak date, `pickLocked` stays, no sound. If the session timer reached its end first (`endsAt ≤ deadline`), the session completes instead and the warning becomes the reminder.
- Stop from Byen during a warning: clears the warning, `hideAll`, no aborted prompt, no reminder.
- Reminder: in `choice` only, on every blocked page until the choice is made, returns after a local close; no countdown, no loss.
- Privacy: no inspection, injection or `pageShown` in `idle`/`break`; URLs reduced to hostnames in memory only; no hostname or URL is ever stored or logged (unit test checks serialized state).
- Chrome close or sleep during a countdown pauses the session (gap step clears the warning); on resume a still-blocked active tab gets a new 10 s countdown.
- Pages refusing injection (`chrome://`, Web Store, PDF viewer): failure caught and logged, not retried; the warning state still exists there, so it aborts unless the user leaves (known limitation). Incognito not supported.
- Testing: every reducer rule with `node:test` and fixed `now`; browser behaviour into `test-setup/manual-test-plan.md`, using the sites listed in `test-setup/test-blocklist.md` (created in 2.1: defaults, `youtu.be`, `m.youtube.com` subdomain case, one never-blocked site such as `wikipedia.org`, and how to load/reset them).

## Technical Decisions

- **`core/blocklist.js`:** `normalize(input) → domain | { error: 'invalid' }` (lower-case, strip scheme/path/query/port/trailing dot, strip only a leading `www.`, needs a dot, no spaces) and `matches(hostname, blocklist)` (equal or ends with `.` + entry). Importable by pages.
- **New intents/reasons:** `addBlocked { domain }` (reducer normalizes itself; `invalidPayload` if invalid, `duplicate` if already matched) and `removeBlocked { domain }` (`notFound`) accepted in any phase; never touch `warning`, `phase` or `progress`. `abortSession` accepted only in `running` (with warning: same as deadline abort; without: abort + plain `hideAll`). `countdownExpired` reduced as a tick in `running`, `wrongPhase` otherwise. Add `duplicate`, `notFound` to `shared/messages.js`.
- **Warning state:** `warning = { tabId, deadline: now + 10 000 }` in `storage.session`. Overlay `countdownExpired`, the `warning` alarm and the `setTimeout` are all ticks; first wins. Clearing the warning must also clear its alarm and `setTimeout` so no past-deadline alarm loops.
- **`pageShown` rules:** `running` + no warning + match → set warning, emit `overlay showWarning`. Same warned tab with blocked host (route change, reload, recheck) → same deadline, resend `showWarning` (overlay treats same deadline as no-op). Warned tab with non-blocked host, or `activate` on another tab → clear + `hide { tabId }` (new warning if the new tab is blocked). Another tab via `load`/`history`/`recheck` while warned → nothing. `choice` + match → `showReminder`, no warning.
- **Effects:** `checkActiveTab` on entering `running`/`choice`, on startup while running, after a gap. `hideAll { exceptTabId? }` when leaving `running`/`choice`; `exceptTabId` only when the same step sends its own command to the warned tab, so the window changes mode in place (warning → aborted / reminder) without a gap.
- **Overlay commands (render only their payload, never read storage):** `showWarning { deadline, hostname, gainMin, buildingType, buildingName, minutes, required }`, `showAborted { buildingType, buildingName, minutes, required, lengthMin }`, `showReminder { gainMin, buildingType, buildingName, minutes, required, breakMin, lengthMin, nextBuildingType }`, `hide`. Core emits numbers; the shell adds `buildingName` (definite form) from `shared/text.js`. Field is `buildingType`, not `type`. `hostname` is the matched blocklist entry. Reminder describes the last finished type (`minutes === required`) when `lastChoice.finishedTypes` is non-empty.
- **Shell listeners** (sync, top level): `webNavigation.onCommitted` (frame 0 → `load`), `onHistoryStateUpdated` (→ `history`), `tabs.onActivated` and `windows.onFocusChanged` to a `normal` window (→ `activate`), `tabs.onRemoved` (→ `tabRemoved`). Listeners return at once in `idle`/`break`; `WINDOW_ID_NONE` and non-normal windows ignored.
- **Injection:** `chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true })`, await, then `chrome.tabs.sendMessage`. Failures logged only.
- **`overlay/overlay.js`:** imports nothing; inlines message constants (unit test compares them to `shared/messages.js`). Modes `warning`, `aborted`, `reminder` (later `cornerTimer`); one visible, new `show*` replaces. One closed shadow root on `document.documentElement` with `all: initial` reset; one `onMessage` listener; double-injection guard flag; checks `chrome.runtime?.id` each second and before every send and removes itself if gone. Sends only `abortSession`, `countdownExpired`, `startSession`, `chooseBreak` (and later `openApp`). System fonts and inline SVG only; the six building forms are drawn a second time here (comment cross-referencing `pages/shared/island.js`).

## UX & Interaction Patterns

- Reference mock: `ux-designs/ux-FocusApp-2026-11-16/mockups/varselvindu.html` (`?state=countdown|aborted|reminder`); DESIGN.md/EXPERIENCE.md win on conflict.
- **Warning:** Fjord Scrim `rgba(22,50,74,.95)` over the whole page, page not clickable; opaque Fjord Panel dialog ≤ 440px, hairline, 12px radius, HUD lift, 24px padding, 20px gap, rises 10px over 0.5s. `role="alertdialog"`, `aria-modal`, labelled by heading «Økta di pågår»; line «Forlat siden innen 10 sekunder, ellers avbrytes økta.»; gold stake «+25 min til naustet hvis du går tilbake» (600, 15px); «youtube.com er på blokkeringslista.» (14px Mist Text). 112px vignette: building on lifted tile, solid part clipped to `minutes/required`, dashed sand ghost, scaffolding. Countdown figure `ceil((deadline − now)/1000)` clamped 0–10 in Soft Coral inside a 104px ring (4px stroke over Hairline track) draining clockwise per second; figure pulses 0.4→1. Soft Coral is the only red. Quiet «Avbryt økt» + 36px close button («Lukk og avbryt økta»), both abort at once. Focus on heading (`tabindex="-1"`), Enter does nothing, Esc ignored, Tab cycles the two buttons; live region announces 10, 5 and 0 seconds only.
- **Aborted (in place):** «Økta ble avbrutt», «Vil du starte en ny?», note «Naustet står som før, med 85 av 120 min.», «Start ny økt» (primary, «+25 min til naustet») and «Nei takk»; close named «Lukk». No countdown, no red, nothing about loss. Ignores `hide` until dismissed; «Nei takk»/close/Esc close locally without sending. If `startSession` is rejected, close locally.
- **Reminder:** «Økta er ferdig», «Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.» (or «… og står ferdig. …»), note «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.», «Ny økt» (primary) and «Ta pause · 5 min». Esc/close close locally. Byen's Choice state gains the note «Blokkerte sider viser en påminnelse til du har valgt.».
- **Narrow (< 480px):** padding 20, gap 16, vignette 80 (12px gap), ring 88, figure 44, heading 22. **Reduced motion:** ring full and static, no pulse, no rise; only the number changes.
- **Blokkeringsliste view:** second top-bar tab after «Byen», switches in place, `aria-current="page"`. One field + «Legg til» (Enter works); preview «Lagres som youtube.com» under the field; on success clear field and keep focus; rows from `storage.onChanged`, sorted alphabetically. Inline errors tied with `aria-describedby`: «youtube.com er allerede på blokkeringslista.» / «Skriv et domene, for eksempel youtube.com.». «Fjern» (name «Fjern youtube.com») removes at once; row becomes «youtube.com er fjernet.» with focused «Angre» for 5 s, then focus to the field. Empty state «Ingen sider er blokkert. Legg til en side over.». Keyboard-only usable, gold focus ring, targets ≥ 24×24 px.
- Copy: bokmål, *du*, neutral, no exclamation marks, definite building names; never shame, and nothing that rewards triggering the warning.

## Cross-Story Dependencies

- 2.1 (blocklist module, intents, test-blocklist file) precedes 2.2. 2.2 (listeners, real effect handlers, warning state, deadline abort, minimal overlay) precedes 2.3–2.8.
- 2.3 builds the real warning dialog; 2.4 styles it (ring, vignette, narrow, reduced motion). 2.6 replaces 2.2's `hide` on deadline abort with `showAborted` and enables `abortSession`. 2.7 replaces plain `hideAll` on completion-during-countdown with `hideAll { exceptTabId }` + `showReminder`. 2.8 hardens gap/restart/special pages/reload/double-injection and completes the manual plan for FR-8 to FR-13.
- Builds on Epic 1's reducer, tick order (gap step already clears warnings), timers, `storage.session` routing and Byen HUD. Later: Epic 3 adds the other five building forms (vignette compared with Byen in 3.1); Epic 4 adds the corner timer mode (sent to tab A on leave when display is «Hjørne») and the warning sound switch (`warningSound`, default off, no sound emitted in this epic); Epic 5 completes the manual plan and test blocklist.
