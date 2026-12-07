---
review: reconcile-inputs
target: ../ARCHITECTURE-SPINE.md
inputs:
  - ../../../prds/prd-FocusApp-2026-11-05/prd.md
  - ../../../ux-designs/ux-FocusApp-2026-11-16/EXPERIENCE.md
  - ../../../ux-designs/ux-FocusApp-2026-11-16/DESIGN.md (behaviour only)
  - ../.memlog.md
date: 2026-12-07
---

# Reconcile inputs → spine

**Verdict: revise before build.** The spine lands the core model well (single writer, end times, split progress, shell-owned countdown). But three seams are missing, and each lets two builders diverge in ways a user would see:

1. When the shell inspects the active tab outside navigation events.
2. How overlays get their data and are cleared in tabs that are no longer active.
3. What "seen" progress is and when it is marked.

Two rules also contradict the inputs: a warning expiring across a PC sleep, and a pick lock that has no stored state.

Severity: **H** = contradicts a requirement or breaks a visible flow; **M** = two builders would diverge; **L** = wording or consistency.

## Findings

### G-1 (H) Matching runs only on navigation and activation, but three requirements need it at other moments
- **Inputs:**
  - FR-11 and EXPERIENCE «Varselvindu after an abort»: «Start ny økt» on a blocklisted page shows a new countdown at once.
  - FR-12 and Påminnelse: «Ny økt» turns the window into a warning.
  - FR-7 and EXPERIENCE «Session resumed»: if the active tab is blocklisted on resume, a new countdown starts.
- **Spine:** AD-14 says "Matching runs only on the AD-9 triggers" (onCommitted, onHistoryStateUpdated, onActivated). None of these fires when a session starts from an overlay, when the PC wakes, or reliably for tabs that Chrome restores on restart (the service worker may start after the commit).
- **Fix:** Add a fourth trigger to AD-9 and AD-14. When `phase` becomes `running`, either from `startSession` or from a tick that detects a gap (AD-4), and on `runtime.onStartup`, the shell inspects the active tab of each window. Express it as an effect, for example `inspectActiveTabs`.

### G-2 (H) A warning that spans a PC sleep aborts the session, but FR-7 says it should pause
- **Inputs:** FR-7: "This also applies during a warning countdown: the session pauses instead of being aborted … a new warning … with a new 10-second countdown."
- **Spine:** `warning` sits in `storage.session`, which survives sleep (only a restart clears it). On wake, the shell's `setTimeout` or the overlay's `countdownExpired` arrives. AD-3 ticks first, which pushes `endsAt`. Then `warningExpired` sees `now ≥ deadline` and aborts.
- **Fix:** Add to AD-4 or AD-10: a tick that detects a gap clears `warning`, emits `hide` for its tab, and triggers the G-1 re-inspection. The fresh countdown then comes from G-1.

### G-3 (H) Ticks do not reset `lastSeen`, so the same gap can be counted twice
- **Spine:** AD-4 says the heartbeat updates `lastSeen`, and on any tick a gap over 45 s pushes `endsAt` by the gap. Nothing says the tick that pushes `endsAt` also sets `lastSeen`. After a restart, the first event pushes `endsAt`. Any further event before the next heartbeat sees the same gap and pushes it again.
- **Related:** `startSession` after Chrome has been closed for a long time, while `lastSeen` is stale. Whether this goes wrong depends on whether the heartbeat runs while idle.
- **Fix:** One line in AD-4: every tick sets `lastSeen = now` after the gap check. The heartbeat is then just an event that ticks.

### G-4 (H) Overlays have no defined data source, and nothing clears them in tabs that are no longer active
- **Inputs:** Each overlay shows state-derived text:
  - Corner timer: mm:ss and the building name.
  - Warning: the deadline, «+25 min til naustet hvis du går tilbake» and the domain.
  - Aborted prompt: «Naustet står som før, med 85 av 120 min».
  - Reminder: «Naustet fikk 25 min og står på 110 av 120 min».

  The corner timer must "disappear when the session ends or stops" (EXPERIENCE Corner timer), and the reminder must stop once the choice is made.
- **Spine:**
  - AD-11 says "State never travels in messages: views read `chrome.storage`".
  - But `warning.deadline` is in `storage.session`, which content scripts cannot read unless `setAccessLevel` is called.
  - `overlay.js` cannot import core, so it has no building table or names.
  - AD-8 makes listeners return immediately in `idle` and `break`, so no `hide` reaches tabs that were active earlier. A corner timer or reminder left in a background tab stays on screen when the user returns to that tab after Stopp, after the choice, or after a display change to `hidden` (AD-15).
- **Fix:** Pick one rule in AD-9 or AD-11:
  - **(a)** `show*` commands carry a small render payload (`endsAt`/`deadline`, `typeId`, `lengthMin`, `minutes`, `required`, hostname). The overlay holds its own type-name table. The overlay also listens to `storage.onChanged` on `phase` and `settings` and removes `cornerTimer`, `warning` and `reminder` when they no longer apply, but keeps `aborted` (see G-9).
  - **(b)** The shell sends `hide` to all tabs (`tabs.query({})`) whenever `phase` leaves running or choice, or when `timerDisplay` changes.

  Also state that the overlay reads time only from `endsAt` and `deadline`, so a pushed `endsAt` (FR-7) reaches it.

### G-5 (H) "Seen" progress: what is stored, who marks it, and the race with tick-first
- **Inputs:**
  - EXPERIENCE Progress ring: "«Seen» progress is what was visible the last time Byen was shown. The gold «new» part animates in once when Byen becomes visible, then counts as seen."
  - The «+25 min siden sist» note, and "every building finished since the last visit gets the gold outline".
  - FR-4: the cue is shown "the next time the extension is visible".
- **Spine:** `markSeen` is listed as an intent, and `seenMinutes` is deferred as a `Progress` field. Gaps:
  1. A scalar `seenMinutes` on the current building cannot express gains across a cascade of finished buildings, or which finished buildings still need the gold outline.
  2. Nothing says which view sends `markSeen`, or when. If the full-screen window (which shows the building "growing live") or the reminder overlay also marks it, the climax in the tab never plays.
  3. Race. The app tab opens after a sleep and sends `markSeen`. AD-3 ticks first, completes the overdue session, and then `markSeen` marks the new minutes as seen. The view never shows the gold arc, so Flow 1 step 6 breaks.
  4. If Byen is visible while a session completes, does the gain animate and get marked seen at once?
- **Fix:**
  - Name the seen marker in the spine as cumulative values, for example `seen = { totalMin, finishedCount }`. Gain is total minus seen, and new buildings are `finished.slice(seen.finishedCount)`.
  - Only the Byen view sends `markSeen`, on `visibilitychange` to visible, after its animation starts.
  - `markSeen` carries the values the view rendered, and the reducer sets `seen` to those, never to "current". This removes the race.

### G-6 (M) The pick lock has no stored state, and AD-13 contradicts itself
- **Inputs:**
  - FR-16: the pick can be changed until the next session starts, then it is locked until that building is finished.
  - EXPERIENCE Byggvelger: open from building-finished until the next session starts, including across a break, and open from first use before the first building.
- **Spine:** AD-13 bullet 2 allows `pickBuilding` whenever `phase` is not `running`. Bullet 3 locks it from `startSession` until the building is finished. In idle after a session that did not finish a building, the two bullets disagree. The lock cannot be derived from `minutes > 0`, because carried-over minutes exist while the pick is open. It is also unsaid whether an aborted or stopped session releases the lock.
- **Fix:** Add a stored `progress.pickOpen` (or `pickLocked`). `startSession` sets it to locked, and a building finishing opens it. `pickBuilding` is rejected unless the pick is open and `phase ≠ running`. State the abort and stop rule: under FR-16 as written, the lock stays. The view shows the picker iff `pickOpen`.

### G-7 (M) «Fortsatte etter pause i Chrome»: the view has no way to know a gap happened
- **Inputs:** EXPERIENCE: the HUD shows the muted line "until the session ends" after Chrome was closed or the PC slept.
- **Spine:** AD-4 only moves `endsAt` and leaves no trace.
- **Fix:** The reducer sets `session.resumed = true`, or `pausedMs += gap`, when it pushes `endsAt`. The field is cleared when the session leaves `running`. Name it in AD-4.

### G-8 (M) The full-screen window's lifecycle and the window id
- **Inputs:**
  - EXPERIENCE: the window opens when a session starts with *fullskjerm*.
  - When the session ends, it shows «Økta er ferdig» until the choice is made. «Lukk» only hides the timer.
  - AD-15: switching to fullscreen during a session opens it.
- **Spine:** `openFullscreen` and `closeFullscreen` exist, but nothing says:
  - which transitions emit them (choice → break? stop? abort? «Ny økt» from choice reusing the open window?);
  - whether a resumed session after a restart reopens it;
  - how the shell avoids a second window. A window id is a run-scoped id, like a tab id, and AD-6 allows only `warning` in `storage.session`.
- **Fix:** One rule in AD-15 or the lifecycle table:
  - `openFullscreen` on entering `running` if no window exists, found with `runtime.getContexts` or by an id in `storage.session`.
  - The window renders `running` and `choice`.
  - `closeFullscreen` (or the window closing itself) on entering `idle` or `break`.
  - Say whether it reopens on resume.

### G-9 (M) The post-abort prompt versus phase-driven clearing
- **Inputs:** FR-11: after an abort, the window stays and asks about a new session. Declining or closing it leaves the page usable.
- **Spine:** The prompt is an overlay mode in `idle`, which is fine. But any fix for G-4 that hides overlays on leaving running or choice will also remove the prompt. AD-10's "leaving clears and sends `hide`" applies to `warning` only, so it is unclear whether switching tabs hides the prompt.
- **Fix:** In AD-9, `aborted` is dismissed only by the user (or replaced by the warning that follows `startSession`). It is exempt from phase-driven hides.

### G-10 (M) Effects in one event may run out of order, so a message can arrive before the injected script
- **Spine:** AD-3 says effects "are never awaited inside the queue". Showing an overlay requires `inject`, then `sendToTab`. If the effects run concurrently, `sendToTab` can arrive before `overlay.js` has registered its listener, and the warning fails silently, which breaks NFR-4's 1 s window.
- **Fix:** In AD-3: the effects of one event run in order, each awaited, outside the queue. Alternatively, make `show*` a single effect that injects and then sends.

### G-11 (L) The fixed effect list is incomplete
- **Spine:** The Effects convention lists 8 types. The Errors convention uses a `reject` effect that is not in the list. Nothing executes `openApp` (corner-timer click and toolbar icon: open or focus the tab, FR-1 and EXPERIENCE Corner timer), and nothing names `action.onClicked`. `hide` and the G-1 inspection are also missing.
- **Fix:** Add `reject`, `focusApp` and `inspectActiveTabs` to `core/effects.js`. Say that `openApp` is an intent with no state change that produces `focusApp`, and that the toolbar click maps to the same intent.

### G-12 (L) "Another tab activated" is ambiguous with several windows
- **Inputs:** FR-10: leaving = closing the tab, navigating away, or switching to another tab. Switching program does not count.
- **Spine:** AD-10 says "another tab activated". With two Chrome windows, activating a tab in window B leaves the warned tab active and visible in window A.
- **Fix:** "Leaving = the warned tab is closed, navigates off the blocklist, or stops being the active tab **of its window**".

### G-13 (L) The end sound plays when a break ended while Chrome was closed
- **Inputs:** FR-6: the end sound plays when a break ends. Breaks keep running while Chrome is closed.
- **Spine:** AD-12 emits `playSound` on break end. A break that ended hours earlier would chime when Chrome starts.
- **Fix:** Emit `playSound` only when `now − breakEndsAt` is small, for example under 60 s. One line in AD-12.

## Checked and landed (no action)

- **FR-19 demo switch disabled during choice:** AD-7 allows `activeMode` to change only in `idle`, and `resetDemo` only in idle. The view disables the switch from `phase`.
- **Picker open across a break:** landed once G-6 adds the stored flag.
- **Tab title:** the app view derives it from `phase`, `endsAt` and `breakEndsAt` through `storage.onChanged`. One unit can decide it, given AD-4 (no local counters). Note: Chrome throttles timers in background tabs, so per-second updates in the last minute may lag. This is acceptable, and the title still changes to «Økta er ferdig» through `onChanged`.
- **«Angre» on blocklist removal:** view-local, by re-sending `addBlocked` within about 5 s. One unit can decide it. AD-14 keeps any countdown already on screen unaffected.
- **NFR-4 1 s:** covered by AD-9 (on-demand injection with `injectImmediately`; spike 319–808 ms), subject to G-10.
- **FR-11 completion during a countdown:** tick-first (AD-3) plus `showReminder` (AD-10) handles it.
- **Demo isolation and streak (FR-17, FR-21):** AD-7 and AD-16.
- **Deferred items** (island rendering, skill tree, incognito, the warning-sound decision, Web Store) are deferred with reasons, so they are not reported.
- **memlog consistency:** memlog line 21 (`lastSeen` in `storage.session`) is superseded by line 44 and by AD-6 (`storage.local`). Consistent.
- **Source updates already flagged in memlog:** PRD FR-21 and the EXPERIENCE demo switch need a line on keeping the demo city between toggles plus a «Nullstill demobyen» control (`resetDemo`). Also, EXPERIENCE says «Picker hidden» in First use but "open from first use" in Byggvelger. This is a UX inconsistency, not a spine gap, but G-6 should settle which one the flag encodes.
