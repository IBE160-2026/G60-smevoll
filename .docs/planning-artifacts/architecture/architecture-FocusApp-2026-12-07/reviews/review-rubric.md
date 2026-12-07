---
reviewed: ARCHITECTURE-SPINE.md (status draft, 2026-12-07)
inputs: .memlog.md, PRD prd-FocusApp-2026-11-05/prd.md, EXPERIENCE.md (spot-checked)
lens: good-spine rubric
date: 2026-12-07
---

# Rubric review: Architecture Spine, Focus App

## Verdict

**Strong paradigm, not yet build-ready.** The single-writer and functional-core choice is right for this team and the spike evidence behind it. AD-1 to AD-4 remove the worst MV3 failure modes. But the seams *between* the units the epics will split (shell ↔ core events, shell ↔ overlay payloads, stored state ↔ views) are named and not fixed. Several rules also contradict each other or the PRD (FR-7, FR-11, FR-12, FR-16). No finding is critical. The 7 high findings should be closed before epics and stories are written.

| Tier | Count |
|---|---|
| Critical | 0 |
| High | 7 |
| Medium | 9 |
| Low | 9 |

## Rubric scorecard

| Criterion | Result |
|---|---|
| Fixes the real divergence points for epics/stories, misses none | Partial: paradigm, time model, storage split, warning authority and effects-as-data are fixed. Missing: the core event vocabulary, the stored state shape (Progress is deferred to code), the overlay command payloads and the definition of "active tab" (H-5, H-6, H-7, M-4) |
| Every AD's Rule is enforceable and prevents its divergence | Mostly. AD-14 and AD-9 together *cause* a PRD violation (H-1). The AD-13 pick rule is self-contradictory (M-1). The overlay constants inlining (AD-9, Paradigm) has no enforcement (M-9) |
| Nothing under Deferred lets two units diverge | Fails twice: "Exact Progress fields" (H-6), and "Island rendering … no seam", which is contradicted by the full-screen window drawing the island too (M-6) |
| Named tech verified-current | Pass. Node 26 is LTS since Oct 2026 (local v26.7.0 verified in the memlog). Chrome 158 comes from the spike. The APIs relied on exist in current Chrome: `storage.session` (102+), `injectImmediately` (102+), offscreen `AUDIO_PLAYBACK` (109+), API calls resetting the SW idle timer (110+), `runtime.getContexts` (116+), 30 s alarm minimum (120+). No `minimum_chrome_version` is pinned (M-8) |
| Covers the PRD's capabilities | Pass on mapping: FR-1 to FR-22 and NFR-1 to NFR-8 all appear in `binds` and the Capability map. Failures are in behaviour, not coverage: FR-7 (H-2, H-3), FR-11/FR-12 (H-1) and FR-16 (M-1) |
| Every dimension decided, deferred or open | Mostly. Deployment (load unpacked, no hosting) and logging are decided. Silent: the quality gate (when tests run, CI or not), hand-in release identification, minimum Chrome version, dev reload behaviour (M-8), and overlay assets / `web_accessible_resources` (M-7) |
| Internal contradictions | Found: dependency direction vs AD-13/14/16 (H-4); "state never travels in messages" vs AD-8 (H-7); AD-5 "core unaware" vs `keepAwake` in the core effect list (M-2); AD-10 "shell stores warning" vs AD-2/AD-3 (M-3); AD-13 bullets 2 and 3 (M-1) |
| Over-specification | Light. A few implementation details could move to code (L-6). Most numbers (heartbeat 0.5 min, gap 45 s, 10 000 ms warning) are correctly in the spine, because two units must agree on them |

---

## High

### H-1: A session started or resumed on an already-blocklisted active tab never warns

- **Location:** AD-14 ("Matching runs only on the AD-9 triggers"), AD-9 trigger list, AD-15 (corner timer on switch to `corner`).
- **Problem:** The only triggers are `onCommitted`, `onHistoryStateUpdated` and `onActivated`. None of them fires in these cases:
  - FR-11: "Start ny økt" on the aborted overlay, while still on YouTube, must show a new countdown.
  - FR-12: choosing "new session" from the reminder window must show the warning.
  - FR-7: a resumed session with a blocklisted active tab must show a new warning.
  - AD-15: switching to `corner` mid-session must show the corner timer on the current tab.
  
  As written, AD-14 forbids the check that these requirements need. Different story implementers will each bolt on their own workaround, or none.
- **Fix:** Add a fourth trigger to AD-9 and AD-14: "whenever `phase` enters `running` or `choice`, and whenever `timerDisplay` changes, the shell evaluates the active tab as if it had just been activated." Do this through a single `evaluateActiveTab` effect, or a shell step after save.

### H-2: Tick order is not fixed, so FR-7 can complete a session that should have paused

- **Location:** AD-3, AD-4.
- **Problem:** After Chrome restarts or the PC wakes, the first event (often the `end` alarm) ticks with `now` past the stored `endsAt`. If the tick checks completion before applying the gap shift, the session completes while Chrome was closed, which violates FR-7 and FR-4 ("minutes after zero are not counted"). FR-4 (complete) and FR-7 (pause) are likely separate stories, possibly by different people, both editing `tick`.
- **Fix:** In AD-4, state the tick order as a rule: (1) if running and `now − lastSeen > 45 000`, shift `endsAt` by the gap; (2) set `lastSeen = now`; (3) check `now ≥ endsAt` / `now ≥ breakEndsAt`. Add a required unit test: "gap > 45 s with endsAt in the past → session still running".

### H-3: A sleeping PC during a warning countdown aborts the session, but FR-7 says it must pause

- **Location:** AD-10, AD-6, AD-4.
- **Problem:** FR-7: "This also applies during a warning countdown: the session pauses instead of being aborted." `storage.session` survives a PC sleep (only a Chrome restart clears it). On wake, the shell's `setTimeout`, or the overlay's `countdownExpired`, delivers `warningExpired` with `now ≥ deadline`, and AD-10 aborts. The gap rule in AD-4 moves `endsAt` but says nothing about `warning.deadline`.
- **Fix:** Add to AD-4/AD-10: "when the tick detects a gap, it clears `warning` (and emits `hide`) instead of letting it expire; the next trigger on the active tab starts a fresh countdown (FR-7)." Add a unit test for it.

### H-4: The dependency direction forbids what three ADs require

- **Location:** Design Paradigm ("`pages/` → `shared/`"), AD-14 (view calls `normalize`), AD-16 (`streak()` computed "whenever it is shown"), AD-13 / FR-14 (the progress bar needs required minutes from `core/buildings.js`), AD-4 (the views' remaining time in demo needs `unitMs`).
- **Problem:** A beginner team will read the arrow list literally. Either they copy the rules into `pages/`, which is the exact divergence AD-2 exists to prevent, or they break the stated rule.
- **Fix:** Change the line to "`pages/` → `shared/`, and pure read-only helpers in `core/` (`blocklist.normalize`, `streak`, `buildings`, `time`). Pages never call `reduce`." The overlay stays self-contained (see H-7 and M-9).

### H-5: The shell → core event vocabulary is not fixed

- **Location:** AD-2, AD-3, Consistency Conventions (Naming), Session Lifecycle.
- **Problem:** Intents (AD-11) and effects (Conventions) are fixed lists, but the core events are not. Only `tick`, `sessionCompleted` and `warningExpired` are named. Even `sessionCompleted` is ambiguous: the diagram shows it as the result of a tick, while Naming lists it as an event. Navigation (`tabNavigated {tabId, hostname, isActive}`?), tab activation, tab removal, heartbeat, alarm firing, full-screen window closed and SW startup all have no names or payloads. The shell author and the core author will each invent their own.
- **Fix:** Add a table "Core events" to AD-2: name, payload and source for each. Example: `tick`, `heartbeat`, `alarmFired{name}`, `pageShown{tabId, hostname}` (hostname transient per AD-8), `tabLeft{tabId}`, `warningExpired`, `fullscreenClosed`, `startup`, plus each intent passed through unchanged. Decide whether `sessionCompleted` is an event or an internal transition.

### H-6: The stored state shape is the view contract, and part of it is deferred to code

- **Location:** Deferred ("Exact `Progress` fields beyond those named here … the code owns them"), AD-6, AD-7, AD-13.
- **Problem:** AD-11 makes storage the *only* channel from shell to views. That makes the stored shape the main seam between the core author and the Byen, full-screen and top-bar authors. `finished[]` element shape, `pick`, the pick-lock flag (needed by M-1), `seenMinutes`, `session` (does it store `lengthMin` at start, which AD-15 implies?), `settings` field names and enums (`timerDisplay: 'fullscreen'|'corner'|'hidden'`?), and `activeMode` values (`'real'|'demo'`) are all scattered or missing. This deferral directly lets two units diverge, which fails the rubric.
- **Fix:** Replace the Deferred bullet with a short "Stored state" table in AD-6: key → shape → writer → readers. Keep only truly internal fields deferred. AD-17 stays the change process.

### H-7: Overlay command payloads are undefined, and "state never travels in messages" is false for the overlay

- **Location:** AD-11 (bullet 4), AD-8 (bullet 3), AD-9, AD-10, EXPERIENCE.md (corner timer shows countdown and building name; the aborted note shows "85 av 120 min").
- **Problem:** The overlay is injected by `executeScript` and cannot read `storage.session` (where `warning.deadline` lives) unless `setAccessLevel` is changed. It also has no building-name table. So `showWarning` must carry hostname and deadline (AD-8 already says it carries hostname), `showCornerTimer` must carry `endsAt` and the building name, and `showAborted` must carry progress. AD-11 says state never travels in messages, and it fixes no payload shapes. The overlay builder and the shell builder will diverge here first.
- **Fix:** Reword AD-11 to "Views read state from storage; the overlay is the exception and receives everything it renders in the command payload." Then list the payload for each of the five commands. Also state the overlay never reads `chrome.storage`.

---

## Medium

### M-1: AD-13 contradicts itself on when the pick can change

- **Location:** AD-13, bullets 2 and 3.
- **Problem:** Bullet 2 allows `pickBuilding` whenever `phase` is not `running`, which includes `choice` and `break`. Bullet 3 locks the pick "from `startSession` until the building is finished". After a completed session that did not finish the building, the two bullets give opposite answers. FR-16 sides with bullet 3.
- **Fix:** Make the guard "rejected while `progress.pickLocked`". `startSession` sets the flag, and finishing a building clears it. Name the flag in the state table (H-6).

### M-2: The effect list contradicts AD-5 and the Errors convention, and is incomplete

- **Location:** Consistency Conventions (Effects, Errors), AD-5, AD-10, AD-11 (`openApp`).
- **Problem:**
  - AD-5 says "`core/` is unaware of" keep-awake, yet `keepAwake` is in the fixed effect list in `core/effects.js`.
  - Errors says the reducer returns a `reject` effect, which is not in the fixed list.
  - No effect exists for starting or clearing the shell's warning timer (AD-10), for opening or focusing the app tab (`openApp`, the corner-timer click, the FR-1 icon click), or for hiding overlays in every tab where one may be shown on stop or abort.
- **Fix:** Pick one: either core emits `keepAwake{until}`/`stopKeepAwake` (simpler, testable), or the shell derives it from `phase` + `activeMode`. Then delete the other wording. Add `reject`, `startWarningTimer`/`clearWarningTimer` (or fold them into `setAlarm`-like semantics), `focusApp`, and `hideAll`, or note that `hide` is broadcast.

### M-3: It is unclear who owns `warning`, the reducer state or the shell

- **Location:** AD-10 ("the shell stores `warning`"), AD-2 ("every decision … in `core/`"), AD-3 (load → reduce → save), AD-6.
- **Problem:** If `warning` is reducer state, then save must split keys across `local` and `session`, and that is not said. If it is shell state, then the reducer's "aborts only if a warning exists and `now ≥ deadline`" check needs it passed in somehow.
- **Fix:** State that the loaded state is the merge of both areas, the reducer owns `warning`, and `shell/storage.js` routes each key to its area using the AD-6 table.

### M-4: "Active tab" is undefined with several windows, and the trigger list misses leave events

- **Location:** AD-9 triggers, AD-10 bullet 4, FR-9/FR-10.
- **Problem:** `tabs.onActivated` does not fire when the user focuses another Chrome window. Opening the full-screen timer window (AD-15) also creates a second window, and its focus must not count as "leaving". The tab being closed (AD-10) needs `tabs.onRemoved`, which is not listed.
- **Fix:** Define "active tab" as the active tab of the last-focused *normal* window. Add `windows.onFocusChanged` (ignoring the full-screen window and `WINDOW_ID_NONE`, which is "switched to another program" per FR-10) and `tabs.onRemoved` to the listener list.

### M-5: Service-worker startup does not re-arm alarms or run a tick

- **Location:** AD-4 (last bullet), AD-3.
- **Problem:** Only the heartbeat is recreated at SW start. Chrome documents that alarms may be cleared on browser restart. A break that ended while Chrome was closed (FR-6), or a resumed session, then depends on the next heartbeat at about 30 s, and its `end` alarm may be gone.
- **Fix:** At every SW start (`runtime.onStartup`, `onInstalled` and top-level), enqueue a `startup` event that ticks, then re-sets `end`/`break` alarms from the stored times.

### M-6: The "no seam" deferral for island rendering is wrong, and building names are needed in three places

- **Location:** Deferred (Island rendering), Consistency Conventions (Naming: "Norwegian names live only in UI text"), EXPERIENCE.md lines 34, 78 and 79.
- **Problem:** The full-screen window draws the island too ("The island … with the building growing live"), and the deferral's own text says "(plus the full-screen window)". The corner timer shows the building name, so the Byen view, the full-screen window and the overlay all need the type → Norwegian name mapping.
- **Fix:** Add one shared module, e.g. `pages/shared/island.js`, used by `app` and `fullscreen`, and a single `typeNames` table in `shared/`. The shell passes the name in the `showCornerTimer` payload (H-7), so the overlay stays self-contained.

### M-7: Overlay assets and `web_accessible_resources` are not decided

- **Location:** AD-9, Structural Seed (`assets/` holds fonts), Stack (permissions).
- **Problem:** If the overlay uses the extension's fonts or images on a web page, the manifest needs `web_accessible_resources`. That exposes them to every site, a fingerprinting and privacy concern next to NFR-1. The overlay author and the manifest author need the same answer.
- **Fix:** Decide in AD-9: either the overlay uses system fonts and inline SVG only (no WAR), or it lists exact WAR entries with `use_dynamic_url: true`.

### M-8: The operational envelope is only partly decided

- **Location:** Stack, Structural Seed, Deferred.
- **Problem:** Deployment (load unpacked) and logging are decided. These are silent:
  - **Quality gate:** when `node --test` must pass (before merge? CI via GitHub Actions or none?).
  - **Hand-in release:** which commit or tag the examiner loads, and the `manifest.version` policy.
  - **Minimum Chrome version:** the ADs rely on 116+/120+ APIs, but there is no `minimum_chrome_version`.
  - **Dev reload/update:** after "Reload" in `chrome://extensions`, old overlays are orphaned ("Extension context invalidated"), and a DOM-based double-injection guard may see the orphan's host element.
- **Fix:** Add an "Operations" block: tests must pass before merge to `main` (CI optional, or explicitly deferred), the hand-in is a git tag, `minimum_chrome_version: "120"`, and the overlay removes itself when `chrome.runtime.id` is undefined, while the guard checks a per-injection marker.

### M-9: The overlay's inlined message constants have no enforcement

- **Location:** Design Paradigm (dependency line), AD-9, AD-11.
- **Problem:** "Inlines the message constants it uses" is a copy that will drift from `shared/messages.js` without anyone noticing.
- **Fix:** Either inject `files: ['shared/messages.classic.js', 'overlay/overlay.js']` (files in one `executeScript` share the isolated world, so a classic script can define a global), or add a `node --test` case that parses `overlay.js` and asserts its constants equal `shared/messages.js`.

---

## Low

- **L-1, full-screen window lifecycle is only in the memlog.** Location: AD-15, memlog lines 40 and 79 of EXPERIENCE. "Closing only hides the timer", whether it reopens on the next session, and how the shell avoids duplicates (look it up via `tabs.query`/`getContexts` vs storing a window id) are not in the spine. Fix: add two lines to AD-15.
- **L-2, AD-5 guards a limit the hand-in never hits.** Location: AD-5, Deferred (Web Store). NFR-8 is load-unpacked, where the spike showed on-time alarms. Keep the AD, but mark keep-awake as the last demo story, so a beginner team does not spend early effort on it.
- **L-3, the 45 s gap threshold is in real time in demo mode.** Location: AD-4. A demo session can complete while Chrome is closed for under 45 s (about 45 demo minutes). Acceptable. Say so explicitly, so a tester doesn't file it as a bug.
- **L-4, the heartbeat writes `lastSeen` to `storage.local` every 30 s, also when idle.** Location: AD-4, AD-6. Every view's `storage.onChanged` fires every 30 s. Fix: views filter on the keys they render (one line in Conventions).
- **L-5, the local date in core depends on the machine's timezone.** Location: AD-2, AD-16. `new Date(now)` is needed for `YYYY-MM-DD` but AD-2 only bans `Date.now()`. Fix: explicitly allow `new Date(now)` in core, and pin `TZ=Europe/Oslo` in the test script so tests behave the same on every member's PC.
- **L-6, minor over-specification.** Location: AD-9 (closed shadow root), AD-12 (`runtime.getContexts`), AD-5 ("cheap extension API"). These are implementation choices inside one unit and can move to code or story notes. The cross-unit numbers in AD-4 and AD-10 belong where they are.
- **L-7, offscreen creation can race.** Location: AD-12. Effects are not awaited, so two `playSound` effects close together can both call `createDocument`, and one fails. Fix: one in-flight creation promise in `shell/sound.js`.
- **L-8, the memlog has a superseded entry that is not marked.** Location: `.memlog.md` line 21 ("storage.session = … heartbeat lastSeen") vs line 44 and AD-6 (local). Mark line 21 as superseded so the course write-up does not quote it.
- **L-9, the phase table's overlay column is misleading.** Location: Session Lifecycle table, `running` row ("`warning`, else `cornerTimer` if enabled" under "page on the blocklist"). The corner timer applies to *every* page during `running`. Fix: split into two columns, "blocklisted page" and "other page".

---

## What is good (keep)

- The paradigm choice and its rejected alternatives are well argued, and AD-1 directly fixes the race the spike observed.
- End-time storage, gap detection and the injection triggers are grounded in measured spike data, not assumptions.
- AD-7 (progress split by mode) and AD-16 (streak as a date set) turn FR-21 and FR-17 into data shapes that cannot be violated by accident.
- AD-12 makes the open product question (warning sound) a one-line default change, which is the right way to carry an open question.
- The Capability → Architecture map makes PRD traceability easy for the examiner.
