# Review: verification of committed decisions

- **Artifact:** `ARCHITECTURE-SPINE.md` (draft, 2026-12-07) plus `.memlog.md`
- **Lens:** Was each committed technical decision checked against the web, the spike or the project, or was it asserted from memory? Are versions current, and does each named technology still exist and fit?
- **Evidence used:** current developer.chrome.com pages (fetched 2026-12-07), nodejs.org, and the spike (`spike/background.js`, `spike/results.json`, Chrome 158 unpacked, non-module service worker).
- **Date:** 2026-12-07

## Verdict

**Needs revision before build. One load-bearing premise is out of date.**

AD-5 (keep the service worker awake during demo timing) rests on "an alarm cannot fire sooner than 30 s after it is set" in a packed build. The current `chrome.alarms` reference no longer says that. It says Chrome limits alarms to **at most once every second**, and that a `when` less than 1 s ahead fires after at least 1 s. The memlog, the spike README and the AD-5 text all repeat the older 30 s rule from training data or older docs. None of them checked it against the current page, and the spike could not detect the change because unpacked extensions were never limited.

Most other API claims are confirmed by the current docs or by the spike. The remaining gaps are small: the overlay's access to `storage.session`, the Web Store keep-alive policy, the module service worker (the spike did not use one) and the full-screen window (the spike did not open one).

## Status key

| Mark | Meaning |
|---|---|
| verified | Confirmed against current official docs (URL given). |
| spike-verified | Exercised in the spike on Chrome 158 and logged in `results.json` or visible in the spike code. Docs not needed or also agree. |
| unverified | Asserted but not confirmed by the docs fetched or by the spike. Plausible, but needs a check. |
| wrong / outdated | Contradicted by the current docs. |

## Findings by claim

### 1. Alarms: 30 s minimum in packed builds (AD-5, AD-4, memlog Q5, spike README) — **wrong / outdated**

- Spine AD-5: "a packed build, where an alarm cannot fire sooner than 30 s after it is set." Memlog: "Chrome 30 s minimum alarm delay in a packed build." Spike README: "Treat the 30 s minimum as real for anything that ships." Spike code comment: `HEARTBEAT_MIN = 0.5; // Chrome's minimum alarm period`.
- Current reference: "Chrome limits alarms to at most once every second but may delay them an arbitrary amount more." Also: "setting `delayInMinutes` or `periodInMinutes` to less than 1 second will not be honored and will cause a warning", and "`when` can be set to less than 1 second after 'now' without warning but won't actually cause the alarm to fire for at least 1 second." The page has no packed/unpacked distinction and does not mention a 30 s floor.
  - https://developer.chrome.com/docs/extensions/reference/api/alarms
  - https://developer.chrome.com/docs/extensions/reference/api/alarms.md.txt
- Some older copies of the docs (for example the legacy `/extensions/alarms` URL) still show the 30 s text. That is probably where the claim comes from. I did not find a release note dating the change.
- **Consequence:** the problem AD-5 solves (a demo session ending up to ~30 s late) no longer exists on current Chrome according to the docs. The `end` and `break` alarms alone should finish demo sessions on time. That matches the spike's 3–9 ms lateness for 25 s demo sessions (`results.json`, `source: alarm-end`, `demo: true`).
- **Recommended action:** re-run spike scenario 8 on a **packed** build (Pack extension in `chrome://extensions`, or check `chrome://extensions` errors for an alarm warning) to confirm on Chrome 158. If it confirms, demote AD-5 to "not needed", or keep it only as a documented fallback for older Chrome. In either case, change the rationale text in AD-5, the memlog Q5 entry and the spike README. Also re-word the heartbeat rationale: `periodInMinutes: 0.5` is still a valid choice, but it is not "Chrome's minimum."
- Related detail, **verified**: `persistAcrossSessions` (Chrome 150+) defaults to `true`, so the `end` and `break` alarms survive a browser restart. The docs still advise checking at service-worker start that important alarms exist. AD-4 already recreates the heartbeat. Consider also re-arming `end` and `break` from stored end times at startup (same URL).
- Device sleep, **verified**: "an alarm will not wake up a device"; missed alarms fire on wake, and a repeating alarm fires at most once and then reschedules from the wake time. This fits the FR-7 gap model (AD-4) and spike scenarios 11 and 12 (gaps of 160 s and 94 s detected).

### 2. Service worker idle timeout; extension API calls reset it (AD-5) — **verified**, with a policy caveat

- "After 30 seconds of inactivity. Receiving an event or calling an extension API resets this timer." API calls reset the timers from Chrome 110. A single request longer than 5 minutes is also ended.
  - https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- The "≤ 20 s cheap API call" mechanism is technically sound. The migration guide shows the same pattern (`setInterval(runtime.getPlatformInfo, 25 s)` in a `waitUntil()` helper) for long-running operations.
  - https://developer.chrome.com/docs/extensions/develop/migrate/to-service-workers
- **Policy, partly verified:** the same guide says this is "only reserved for exceptional cases" and that a platform-idiomatic approach usually exists. It says indefinite keep-alive is allowed specifically for enterprise and education on managed devices, and that the extensions team may act against other uses. AD-5's keep-alive is bounded (demo session or demo break only, at most 240 s + 60 s), so it is the "long-running operation" pattern, not indefinite. I found no Chrome Web Store policy text that names keep-alive as a rejection reason (searched; https://developer.chrome.com/docs/webstore/troubleshooting). Web Store publishing is out of scope (Deferred), so this is low risk. However, the spine says the design is "for packed limits anyway", and with finding 1 the keep-alive would now be an exceptional measure with no current need.

### 3. `setTimeout` in the service worker: ~10 s warning countdown (AD-10) and demo end (AD-5) — **verified with a gap**

- The docs warn that timers "can fail in service workers … because the timers are canceled whenever the service worker is terminated", and recommend alarms (migration guide URL above).
- A 10 s timeout started while handling an event finishes well inside the 30 s idle window (lifecycle URL above), so AD-10 is sound in normal operation. The overlay's `countdownExpired` intent is the second path.
- **Gap (unverified behaviour, design-level):** if the worker is terminated anyway (crash, or a manual stop in `chrome://serviceworker-internals`), the timeout is lost and the warning lives on in `storage.session`. If the page is also frozen (a background tab cannot be frozen while it is the active tab, so this is unlikely), nothing aborts the session until the next event. AD-3 ticks on every event, but the spine does not say whether the tick also expires an overdue `warning`. Either state that explicitly, or add a 1 s `when` alarm at the deadline as a backup now that alarms allow it (finding 1).

### 4. MV3 module service worker (`"type": "module"`) — **verified (docs); not spike-verified**

- Declare `"type": "module"` next to `service_worker` and use static `import`. "import(), often called a dynamic import, is not supported." Import assertions are not supported.
  - https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/basics
- The spike used a classic (non-module) worker (`spike/manifest.json`). This is low risk, but the shell must use static imports only, and it must register all listeners synchronously at the top level. The migration guide says: "Registering a listener asynchronously … is not guaranteed to work in Manifest V3." The spike's `chrome.alarms.get('hb').then(...)` top-level pattern is fine because it creates an alarm, not a listener.

### 5. `chrome.storage.session` for `warning` (AD-6) — **verified**; one interaction with the overlay is **unverified / inconsistent**

- "Session storage holds data in memory while an extension is loaded." It is cleared when the extension is disabled, reloaded or updated, and when the browser restarts. The quota is 10 MB (1 MB in Chrome 111 and earlier). "By default, it's not exposed to content scripts"; `setAccessLevel()` changes that.
  - https://developer.chrome.com/docs/extensions/reference/api/storage
- This supports the AD-6 rationale that tab ids never survive a restart.
- **Inconsistency:** AD-11 says "State never travels in messages: views read `chrome.storage`." The overlay is a content script. It **cannot** read `storage.session` (where `warning.deadline` lives) unless the shell calls `chrome.storage.session.setAccessLevel({accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS'})`. Opening session storage to content scripts would expose it to code running in web-page processes. Pick one approach and write it down: either `showWarning` carries `deadline` (an explicit exception to AD-11, like the hostname), or the overlay never needs the deadline from storage. `storage.local` (`session.endsAt` for the corner timer) **is** exposed to content scripts by default, so the corner timer can read it (same URL).
- The memlog has an outdated line: "chrome.storage.session = … heartbeat lastSeen". The later entry and the spine moved `lastSeen` to `storage.local`. Only the memlog needs a cleanup.

### 6. `storage.onChanged` in extension pages (AD-11, diagram) — **spike-verified**; docs only general

- `spike/spike.js:78` subscribes to `chrome.storage.onChanged` from an extension tab and re-renders. The storage reference says all extension contexts have access to the Storage API (URL above).

### 7. Offscreen document `AUDIO_PLAYBACK`; `runtime.getContexts` (AD-12) — **verified + spike-verified**

- "The `AUDIO_PLAYBACK` reason sets the document to close after 30 seconds without audio playing." Only one offscreen document can be open at a time. "The runtime API is the only extensions API supported by offscreen documents." `runtime.getContexts()` was added in Chrome 116. `offscreen.hasDocument()` is new in Chrome 150+ and is an alternative.
  - https://developer.chrome.com/docs/extensions/reference/api/offscreen
- Spike: sounds logged with `audioContext: running` without a user gesture (`results.json`, `kind: sound`).
- **Small correction to the memlog:** it says "content-script AudioContext was suspended". In `results.json`, most warning overlays logged `contentScriptAudio: "running"` and only some were `suspended`. The conclusion (play from offscreen) is still right, because the content-script result depends on the page's own activation state, but the evidence statement is inaccurate.
- **Design note (unverified):** `runtime.sendMessage` from the worker to the offscreen document also reaches every open extension page (the app tab and the full-screen window). Their `onMessage` handlers must ignore offscreen-only types. AD-11 does not mention this.

### 8. `scripting.executeScript({ files, injectImmediately: true })` (AD-9) — **verified + spike-verified**

- `injectImmediately` is "Whether the injection should be triggered in the target as soon as possible" (Chrome 102+). `files` are paths relative to the extension root.
  - https://developer.chrome.com/docs/extensions/reference/api/scripting
- Spike: 319–808 ms from navigation to warning, 53–68 ms on tab switch, no injection failures (memlog, `results.json` `sinceNavStartMs`).
- **Unverified:** "On pages where injection fails (`chrome://`, Web Store, PDF viewer), the shell skips them silently." The fetched docs do not list restricted pages, and the spike logged no `inject-failed`. This is well-known behaviour, but it should be added to the manual test plan (NFR-8).
- Injected `files` cannot be ES modules. The docs do not say so explicitly, but this matches AD-9's choice to keep `overlay.js` self-contained.

### 9. An injected content script using `chrome.runtime.sendMessage` / `onMessage` (AD-11) — **verified + spike-verified**

- Content scripts can directly use `runtime.sendMessage()`, `runtime.onMessage`, `runtime.connect()`, `runtime.getURL()`, `storage` and `i18n`. "Content scripts can be injected as files."
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Spike: `spike/overlay.js:69` (sendMessage) and `:147` (onMessage), used on every warning.

### 10. `webNavigation.onCommitted` / `onHistoryStateUpdated` (AD-9) — **verified + spike-verified**

- onCommitted: "Fired when a navigation is committed"; the document may still be downloading. onHistoryStateUpdated: "Fired when the frame's history was updated to a new URL." The main frame is `frameId` 0. Requires the `webNavigation` permission. No deprecations affect these events.
  - https://developer.chrome.com/docs/extensions/reference/api/webNavigation
- Spike scenario 6 (a single-page-app route change does not restart the countdown) is implemented in `spike/background.js` (`spa-route`).

### 11. `chrome.windows.create` popup with an extension page for the full-screen timer (memlog; AD-15 `openFullscreen`) — **verified (exists); not spike-verified**

- `type: 'popup'` is a valid `CreateType` ("Specifies the window as a popup window"). `state` can be `fullscreen`/`maximized`, but not together with `left/top/width/height`. No permission is needed to create a window.
  - https://developer.chrome.com/docs/extensions/reference/api/windows
- **Unverified:** the docs do not say whether `type: 'popup'` combined with `state: 'fullscreen'` behaves as intended on Windows, or how the worker detects the user closing it (`windows.onRemoved`). The spike never opened a window. Add a 10-minute check before building `pages/fullscreen`.

### 12. Permissions list — **verified**

- `storage`, `alarms`, `tabs`, `scripting`, `webNavigation` and `offscreen` plus host `<all_urls>` match what the spike ran with (`spike/manifest.json`). `windows.create` needs no extra permission (finding 11).

### 13. Chrome 158 as the test target — **verified**

- Chrome 158 went to beta on 2026-10-28 and to stable around 2026-11-17, with point releases up to 158.0.8127.107 on about 2026-12-01. It is the current stable channel.
  - https://developer.chrome.com/blog/chrome-158-beta
  - https://smartscope.blog/en/blog/chrome-158-stable-channel-update-158-0-8127-2026/ (third-party; official schedule page not fetched)
- The manifest has no `minimum_chrome_version`. The APIs used need at most Chrome 116 (`runtime.getContexts`). That is fine for this course, but `"minimum_chrome_version": "116"` would make the requirement explicit.

### 14. Node.js 26 LTS; `node:test` (Stack) — **verified**

- Node 26 is in LTS: release April/May 2026, LTS from October 2026, end of active support 2027-10-27, end of life 2029-04-30. The latest release is 26.14.0 (2026-11-30). The developer's local version is v26.7.0, which is supported but behind. "Node 26 LTS" is still a correct pin. Node 26 is also the last line on the old release model; from Node 27 the cycle is annual.
  - https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule
  - https://endoflife.date/nodejs
- The test runner is "Stability: 2 – Stable". `node --test` with no arguments finds `**/*.test.{cjs,mjs,js}` and `**/test/**/*.{cjs,mjs,js}`. Note that the seed folder is `tests/` (plural), which is **not** a default pattern. Test files must therefore be named `*.test.js`, or the npm/README command must pass the folder (`node --test tests/`). Whether `.js` is treated as ESM depends on the normal Node rules, so `core/` and `tests/` need a `package.json` with `"type": "module"` (or `.mjs` files). The memlog says `node --test` ran ESM tests locally, which counts as project-verified, but the spine does not record the `"type": "module"` requirement.
  - https://nodejs.org/api/test.html

### 15. ES2022 modules, no build step, no runtime dependencies — **verified (by the platform)**

- Extension pages and module service workers support standard ES modules (finding 4). Chrome 158 fully supports ES2022. No external library versions are pinned, so there is nothing to go out of date.

## Summary table

| # | Claim | Status |
|---|---|---|
| 1 | Packed alarms cannot fire sooner than 30 s (AD-5 premise) | **wrong / outdated** (docs now say 1 s) |
| 1b | Alarms persist across restart; missed alarms fire on wake | verified |
| 2 | API calls reset the 30 s idle timer | verified |
| 2b | Bounded keep-alive acceptable for the Web Store | partly verified (docs: "exceptional cases only"; no store policy found) |
| 3 | 10 s `setTimeout` in the service worker is reliable | verified for normal operation; termination gap unaddressed |
| 4 | Module service worker | verified (docs), not spike-verified; no dynamic `import()` |
| 5 | `storage.session` scope and quota | verified |
| 5b | Overlay reads warning state from storage | **inconsistent**: session area is closed to content scripts by default |
| 6 | Extension pages use `storage.onChanged` | spike-verified |
| 7 | Offscreen `AUDIO_PLAYBACK` closes after 30 s; `getContexts` | verified + spike-verified |
| 8 | `executeScript` `injectImmediately`, under 1 s | verified + spike-verified |
| 8b | Restricted pages fail silently | unverified |
| 9 | Content script `runtime.sendMessage`/`onMessage` | verified + spike-verified |
| 10 | `webNavigation.onCommitted`/`onHistoryStateUpdated` | verified + spike-verified |
| 11 | `windows.create` popup for the full-screen timer | verified (API); behaviour unverified |
| 12 | Permission list | verified + spike-verified |
| 13 | Chrome 158 | verified (current stable) |
| 14 | Node 26 LTS, `node:test` stable | verified; `tests/` folder not a default pattern |

## Recommended edits

1. AD-5: replace the 30 s rationale with the current 1 s rule. Re-test demo completion on a packed build. Then either drop keep-awake (and the `keepAwake` effect, `shell/keepAwake.js` and the "designed for packed limits" line in Deferred), or keep it as a fallback marked as such, citing the lifecycle and migration pages.
2. Memlog and spike README: correct "30 s minimum", "Chrome's minimum alarm period", "content-script AudioContext was suspended" and the stale `lastSeen`-in-session line.
3. AD-10/AD-3: state that the tick expires an overdue `warning`, or add a deadline alarm as a backup.
4. AD-11: decide how the overlay learns the warning deadline (message payload or `setAccessLevel`), and say that pages ignore offscreen-only messages.
5. Stack/Seed: record `"type": "module"` in a root `package.json` (or `.mjs`), and give the exact test command (`node --test tests/`).
6. Before building: a short spike for `windows.create({type:'popup', state:'fullscreen'})`, and one injection attempt on `chrome://` or the Web Store.
