---
review: adversarial (conforming-but-incompatible pairs)
target: ../ARCHITECTURE-SPINE.md
date: 2026-12-07
verdict: NOT READY — 15 holes; 6 blocking, 9 should-fix. All closable with new or tightened ADs, no paradigm change.
---

# Adversarial review — Architecture Spine, Focus App

Method: for each seam, two units one level down (stories built by different students) are described that each obey every AD to the letter, and the point where they fail to fit is shown. Each hole ends with the smallest AD change that closes it.

Severity: **B** = blocking (units will not integrate, or a user-visible FR breaks); **S** = should fix (a likely rework or a bug in one flow).

---

## H-1 (B) Core events are not catalogued: shell and reducer disagree on navigation events

**Seam:** `shell/background.js` (navigation wiring) ↔ `core/reduce.js` (warning rules).

AD-11 lists intents and overlay commands, and AD-3 names `tick`. The events that the shell builds from Chrome listeners (`webNavigation.onCommitted`, `onHistoryStateUpdated`, `tabs.onActivated`, `tabs.onRemoved`, the alarms, the warning timeout) have no names and no shapes.

- **Unit A (shell story):** emits `{type:'pageOpened', tabId, url}` on every trigger. AD-8 allows the URL "in memory"; reducing it to a hostname is done inside core with `blocklist.normalize`.
- **Unit B (core story):** handles `{type:'tabShown', tabId, hostname, sameDocument}` and ignores everything else. It needs `sameDocument` to honour AD-10 "an SPA route change on the warned tab does not restart the countdown", and it needs `tabRemoved` to clear the warning when the tab is closed (FR-10).

Both obey every AD. Nothing reaches the reducer, or A's `onHistoryStateUpdated` restarts the countdown on every YouTube route change, and closing the warned tab never clears `warning`.

**Fix — new AD "Core event catalogue":** `core/events.js` lists every event the reducer accepts, with shapes:
`tick`; every AD-11 intent, unchanged, plus `sender: {tabId|null}`; `pageShown {tabId, hostname, via: 'commit'|'history'|'activate'}` (hostname only, shell strips the URL, AD-8); `tabRemoved {tabId}`; `warningExpired`. The alarm, heartbeat and keep-awake wake-ups all map to `tick`. A `via:'history'` event on the tab that already holds `warning` is a no-op.

---

## H-2 (B) `reject` is not in the effect list, and there is no path back to the sender

**Seam:** `core/reduce.js` ↔ `shell/effects.js` ↔ every view that shows an error.

Consistency Conventions say the reducer "returns a `reject` effect with a reason". The fixed effect list in `core/effects.js` does not contain `reject`. AD-11 says the shell replies `{ok:false, reason}`. AD-3 says effects run after the save and are "never awaited inside the queue", and the `onMessage` `sendResponse` is not an effect target.

- **Unit A (shell):** `onMessage` returns `true`, awaits the queue item, and replies `{ok:true}` unless the reducer threw. `reject` is unknown, so the effect runner logs "unknown effect" and drops it. Every intent replies `ok:true`.
- **Unit B (Innstillinger view):** shows «Lagret» on `ok:true` and the inline range message on `ok:false, reason:'outOfRange'` (FR-2, EXPERIENCE.md Settings fields).

Result: out-of-range lengths show «Lagret» and silently keep the old value.

**Fix — tighten AD-3 and AD-11:** `reduce` returns `{ state, effects, result }`, where `result` is `{ok:true}` or `{ok:false, reason}` and `reason` is a constant in `shared/messages.js` (`outOfRange`, `wrongPhase`, `pickLocked`, `invalidDomain`, `duplicate` …). The queue item resolves with `result` after the save. The intent listener returns `true` and calls `sendResponse(result)`. `reject` is removed from the effect vocabulary.

---

## H-3 (B) `inject` and `sendToTab` are separate, unawaited effects: the command can beat the script

**Seam:** `core/reduce.js` (emits effects) ↔ `shell/effects.js` (runs them) ↔ `overlay/overlay.js`.

AD-9: the overlay shows nothing until it receives a `show*` command. AD-3: effects are never awaited inside the queue. The effect list has both `inject` and `sendToTab`.

- **Unit A (core):** emits `[{type:'inject', tabId}, {type:'sendToTab', tabId, message:{type:'showWarning', …}}]` in that order.
- **Unit B (shell effect runner):** runs `effects.forEach(run)` without awaiting each one; AD-3 only forbids awaiting them in the queue, and parallel is faster.

`executeScript` takes 319–808 ms (spike), so `tabs.sendMessage` arrives first, fails with "Receiving end does not exist", is caught and logged per Error conventions, and no warning appears (FR-9 broken, silently).

**Fix — tighten the effect list:** replace `inject` + `sendToTab` with one effect `overlay {tabId, command}`. Its handler is `await executeScript(...)` (idempotent through the double-injection guard) then `await tabs.sendMessage(...)`, inside the effect, outside the queue. Effects of one reduction run in list order; each handler may await its own Chrome calls.

---

## H-4 (B) The overlay cannot read `warning` from `storage.session`, and AD-11 forbids sending it

**Seam:** `shell/effects.js` ↔ `overlay/overlay.js` (countdown, reminder text, corner timer).

AD-11: "State never travels in messages: views read `chrome.storage`." AD-10: the overlay displays the countdown. AD-6: the deadline lives in `chrome.storage.session`, which by default is readable only in trusted extension contexts, not in injected content scripts.

- **Unit A (overlay):** obeys AD-11, reads `warning.deadline` from `chrome.storage.session` → `undefined` (access level `TRUSTED_CONTEXTS`). It falls back to counting 10 s from when the command arrived. It also needs «+25 min til naustet», «85 av 120 min» and the building name, and reads them from `storage.local` with its own inlined key names and its own copy of the Norwegian names.
- **Unit B (shell):** obeys AD-11, sends `{type:'showWarning', hostname}` only (hostname is explicitly allowed by AD-8).

The countdown on screen drifts from the shell's deadline (a slow injection gives a visible countdown that ends after the shell already aborted). The overlay duplicates storage key names and the progress layout that AD-17 may change, so a schema bump silently breaks the overlay.

**Fix — tighten AD-11:** "State never travels in messages" applies to `pages/`. Overlay commands carry a complete, display-ready snapshot computed by the shell from saved state: `showWarning {hostname, deadline, buildingType, gainMin}`, `showReminder {buildingType, gainMin, minutes, required}`, `showAborted {buildingType, minutes, required}`, `showCornerTimer {endsAt, buildingType}`. The overlay never touches `chrome.storage`. Whenever `endsAt` changes (gap push, AD-4), the shell resends `showCornerTimer`.

---

## H-5 (B) Who sends `showCornerTimer`, to which pages, and when it comes back

**Seam:** `shell` navigation wiring ↔ `core/reduce.js` ↔ `overlay/overlay.js`.

The Session Lifecycle table puts the corner timer in the column "Overlay on a page on the blocklist": "`warning`, else `cornerTimer` if enabled". On a blocklisted page during `running` the warning always wins, so read literally the corner timer is shown nowhere. EXPERIENCE.md says it is on every page while a session runs.

- **Unit A (core):** follows the table: on `pageShown` with a match → `showWarning`; no match → nothing.
- **Unit B (core, another student, fixing the gap):** emits `showCornerTimer` on every `pageShown` while `running` and `timerDisplay==='corner'`, but not after the warning is cleared by leaving (AD-10 says "clears `warning` and sends `hide`").

Other undefined moments: changing `timerDisplay` to `corner` mid-session (AD-15 "shows") needs the active tab id, which the reducer does not have; after «Nei takk» on the aborted prompt; after the reminder closes.

**Fix — new rule in AD-9 (overlay mode table):** fix the lifecycle column to "Overlay on the active tab". Then: on every `pageShown` while `running`: match → `showWarning`, else `timerDisplay==='corner'` → `showCornerTimer`, else `hide`. `choice`: match → `showReminder`, else `hide`. `idle`/`break`: on the transition into it, `hide` to the last tab that got a command. Leaving a warning replaces `hide` with the same rule (so the corner timer returns). The shell keeps `overlayTabId` (the active tab last addressed) in `storage.session` so that setting changes and phase changes can address it; the reducer receives it as part of state.

---

## H-6 (B) `lastSeen` update rule is unspecified: a fresh session is pushed by hours

**Seam:** `core/reduce.js` (tick + gap) ↔ `shell` heartbeat wiring.

AD-4: "A heartbeat alarm updates `lastSeen`. On any tick, if `now − lastSeen > 45 000` while a session runs, `endsAt` moves forward by the gap."

- **Unit A (shell):** the heartbeat creates `lastSeen` only while `phase === 'running'` (no point in waking the worker when idle), and maps the heartbeat alarm to an event that the reducer turns into `lastSeen = now`.
- **Unit B (core):** `startSession` sets `endsAt = now + len` and leaves `lastSeen` alone; `tick` checks the gap and does not touch `lastSeen` (the heartbeat owns it).

The user starts a session after being idle for two hours. The very next event ticks, sees a 2 h gap while `running`, and pushes `endsAt` by 2 h. The session will never complete during the demo.

**Fix — tighten AD-4:** the reducer owns `lastSeen`. Every `tick` first checks the gap (only if `phase === 'running'`), then sets `lastSeen = now`, in every phase. The heartbeat alarm runs always and maps to `tick`. `startSession` also sets `lastSeen = now`.

---

## H-7 (S) The `session` shape is undefined: length, start, and the "resumed" flag

**Seam:** `core/reduce.js` ↔ `pages/app` Byen HUD ↔ `pages/fullscreen`.

AD-6 names a `session` key without fields. Byen needs the pending arc (+N min), the full-screen window needs the total, and EXPERIENCE.md requires «Fortsatte etter pause i Chrome» "until the session ends", which is not derivable from `endsAt` alone.

- **Unit A (core):** `session = { endsAt }`. On completion it adds `settings.lengthMin` (AD-13 says "adds the session length"). The resumed line is "a view concern".
- **Unit B (Byen):** shows the pending arc from `settings.lengthMin`, and the resumed line from an in-memory flag set when it sees `endsAt` jump in `onChanged` (lost on reload, and never seen if the tab was closed with Chrome).

User changes length 25 → 50 mid-session: AD-15 says it applies from the next session, but A adds 50 minutes at completion and B shows +50 during the running one. The resumed line never appears after a Chrome restart.

**Fix — tighten AD-4:** `session = { startedAt, lengthMin, endsAt, pausedMs }`, `lengthMin` snapshotted at `startSession`. Completion adds `session.lengthMin`. "Resumed" is `pausedMs > 0`. Break likewise: `breakEndsAt` plus `breakMin` snapshot, or a `brk = {endsAt, lengthMin}` object.

---

## H-8 (S) The "seen" model: within-building vs cumulative minutes, and who may mark seen

**Seam:** `core` (`markSeen`, `sessionCompleted`) ↔ `pages/app` Byen ↔ `pages/fullscreen`.

AD names only `progress.seenMinutes` and the intent `markSeen`. EXPERIENCE.md needs «+25 min siden sist», the gold arc, and gold outlines on "every building finished since the last visit" (FR-15).

- **Unit A (core):** `seenMinutes` = the in-building `minutes` at the last `markSeen`. After a session that finishes the Naust (95 → 120 → carry 0), gain = `0 − 95` = negative.
- **Unit B (Byen):** computes gain as cumulative minutes; tracks "finished since last visit" by comparing `finished.length` with a number in `window.localStorage` (AD-1 only bans `chrome.storage` writes and "copies of the session, the city or the settings").
- **Unit C (full-screen window):** also shows the island and the gain, so it sends `markSeen` when it opens. The gold animation is consumed on the second monitor and Byen never shows it.

**Fix — tighten AD-13:** `Progress` holds `totalMinutes` (cumulative) and `seen = { totalMinutes, finishedCount }`. Gain = `totalMinutes − seen.totalMinutes`; new buildings = `finished.slice(seen.finishedCount)`. `markSeen` takes no payload, sets `seen` to the current values, and is sent only by Byen, only when the document is visible (`visibilitychange`). No view stores anything in `localStorage`.

---

## H-9 (S) Island placement has two owners

**Seam:** `pages/app` Byen ↔ `pages/fullscreen`.

Deferred says island rendering has "no seam" because only Byen draws it "(plus the full-screen window)", which is a second drawer. EXPERIENCE.md: each type has "its place on the island", and a second Stabbur must go somewhere.

- **Unit A (Byen):** places buildings by type slot, then the next free slot clockwise.
- **Unit B (full-screen):** places by index in `finished[]` on a grid.

Same city, two different islands on two monitors.

**Fix — new AD (or move out of Deferred):** placement is one pure function `layout(finished, pick) → [{type, slot}]` in `core/buildings.js` (or one shared `pages/shared/island.js` renderer used by both pages). `finished[]` element shape is fixed as the type number `1`–`6`.

---

## H-10 (S) Dependency direction contradicts AD-14 and AD-16: views cannot import core

**Seam:** `pages/app` (Blokkeringsliste, top bar, Byggvelger) ↔ `core/`.

Dependency direction: "`pages/` → `shared/`" only. AD-14: the view "calls `normalize`" from `core/blocklist.js`. AD-16: the streak "is computed whenever it is shown, by one core function". The picker needs `availableTypes` and "is the pick open?", and the HUD needs required minutes from `core/buildings.js`.

- **Unit A (top bar):** obeys the dependency rule and reimplements `streak()` in the view, with a different midnight rule.
- **Unit B (Byggvelger):** obeys AD-13/AD-14 and imports `core/buildings.js` and `core/blocklist.js`, breaking the dependency rule a reviewer will enforce.

**Fix — tighten the dependency rule:** `pages/` may import pure selectors from `core/` (`streak`, `normalize`, `availableTypes`, `canPick`, `required`, `unitMs`, `layout`) but never `reduce`. Add `canPick(state)` to AD-13 as the single "pick open" predicate used by both the reducer guard and the picker.

---

## H-11 (S) No intent × phase table: stale and duplicate intents resolve differently

**Seam:** `core/reduce.js` ↔ Byen, overlay, full-screen.

The lifecycle diagram shows legal transitions but not what an intent does in other phases. AD-3 (tick first) creates this exact race: «Stopp økt» clicked at 24:59.9 arrives after the tick completed the session.

- **Unit A (core):** `stopSession` in `choice` → `idle` ("stop means stop"); `startSession` in `running` → restarts the session (from the reminder's «Ny økt» clicked twice, or from Byen and the overlay at once).
- **Unit B (core, another rule author):** both reject. Byen shows an error toast on any `ok:false`.

A's version throws away the pending choice or restarts a 20-minute-old session; B's shows an error for a click that the user experienced as working.

**Fix — new table in Session Lifecycle:** for each intent, the phases where it is legal; everywhere else → `{ok:false, reason:'wrongPhase'}`, state unchanged. Views treat `wrongPhase` as silent (the next `onChanged` re-renders). `pickBuilding` legal only when `canPick(state)` (AD-13: phase ≠ running and pick not locked), else `pickLocked`.

---

## H-12 (S) `keepAwake` and the warning timer: effect or derived?

**Seam:** `core/reduce.js` ↔ `shell/keepAwake.js` ↔ AD-10 warning timeout.

AD-5: "Only `shell/keepAwake.js` does this, and `core/` is unaware of it." The effect list contains `keepAwake`, which only core emits. AD-10's `setTimeout` to the deadline is not in the effect list either, and `setAlarm` cannot fire sooner than 30 s in a packed build.

- **Unit A (core):** emits `{type:'keepAwake', until: endsAt}` on demo `startSession`, nothing on stop (core "is unaware" of stopping). For the warning, emits `setAlarm('warning', deadline)`.
- **Unit B (shell):** after every save, derives keep-awake from `phase` and `activeMode`, and arms the warning `setTimeout` from `warning.deadline`.

Result: two keep-awake loops, one never stopped; the warning aborts via a packed-build alarm up to 30 s late when A's path is the only one.

**Fix — tighten AD-3/AD-5:** remove `keepAwake` from the effect list. After every save, the shell reconciles three timers from the saved state only: keep-awake (demo + running/break), the warning `setTimeout` (`warning.deadline`), and the `end`/`break` alarms (`endsAt`/`breakEndsAt`). `setAlarm`/`clearAlarm` leave the effect list too. Core emits only effects that are not a function of state: `overlay`, `playSound`, `openFullscreen`.

---

## H-13 (S) The full-screen window: no id, no close rule, reopen after the user closed it

**Seam:** `core` (`openFullscreen`/`closeFullscreen`) ↔ `shell/effects.js` ↔ `pages/fullscreen`.

`closeFullscreen` needs a window id; AD-6 allows only `warning` in `storage.session`. The spine does not say when the window closes; EXPERIENCE.md says it stays with «Økta er ferdig» until the choice, and that closing it "only hides the timer".

- **Unit A (shell):** keeps `fullscreenWindowId` in a module variable. The service worker sleeps (any non-demo session), the id is lost, `closeFullscreen` does nothing, and the next `openFullscreen` opens a second window.
- **Unit B (core, following H-12's reconcile idea):** emits `openFullscreen` whenever `running && timerDisplay==='fullscreen'` and no window is known, so the window reopens on every tick after the user pressed «Lukk».

**Fix — new rule in AD-15:** `openFullscreen` is emitted only by `startSession` and by `updateSettings` to `fullscreen` while `running`. The shell finds the window by URL (`chrome.runtime.getContexts` / `tabs.query` on `pages/fullscreen/*`) and focuses it instead of opening a second one; no window id is stored. It closes on the choice (`startSession` from `choice` keeps it, `chooseBreak` closes it), on `stopSession`/abort, and on a change away from `fullscreen`. After Chrome restarts, it is not reopened.

---

## H-14 (S) `storage.onChanged` sees partial state

**Seam:** `shell/storage.js` (save) ↔ every page that subscribes.

AD-3 says "save" but not how. The state spans two areas, so at least two `onChanged` events fire per save.

- **Unit A (shell storage):** saves each changed key with its own `set` call (simple diff loop), session area first.
- **Unit B (Byen):** keeps a snapshot and re-renders on each `onChanged`, using only `changes`.

Between A's writes Byen renders `phase:'choice'` with the old `progress`: the gold arc animates from the wrong base, and `markSeen` (H-8) can be sent on that intermediate render and record the wrong `seen`.

**Fix — tighten AD-3/AD-6:** the shell writes all changed `local` keys in one `storage.local.set` call, then all `session` keys in one `storage.session.set` call. Pages render only from a full snapshot: on any `onChanged`, re-read both areas (or merge into a complete cached copy) before rendering. Pages read `storage.session` through the trusted page context only.

---

## H-15 (S) Concurrent schema bumps and an unowned `Progress` shape

**Seam:** any two stories that add a stored field (e.g. streak story adds `streakDates`, Byen story adds `seen`).

Deferred: `Progress` fields "beyond those named here" are code-owned; AD-17: raise the version in the same commit. Two branches each raise `schemaVersion` 1 → 2 with different `migrate` steps. Both obey AD-17; the merge keeps version 2 with one migration, and the other student's stored data passes as current.

**Fix — tighten AD-17:** `core/state.js` holds the one JSDoc typedef of the full state (all areas, all keys), and `initialState()` is the only place a field is introduced. Until v1 ships, any shape change resets (no migrations); the version bump is resolved at merge (the second branch to merge rebumps). After v1, migrations are chained `migrate[n]` functions.

---

## Not holes (checked and dismissed)

- **Tick completion vs `startSession` in `choice`/`break`:** AD-3 ticks first, then the intent; the outcome is the same whichever order the user perceives. Only the stale-intent cases in H-11 remain.
- **Two `warningExpired` sources:** AD-10 makes the second a no-op through the reducer guard. Sound.
- **Demo progress leaking into real:** AD-7 with `activeMode` frozen outside `idle` is sufficient.
- **Duplicate overlay instances:** AD-9 double-injection guard plus single-mode replacement is sufficient, provided H-3 fixes ordering.

Side note: `.memlog.md` still contains the superseded "storage.session = … heartbeat lastSeen" decision; the later line overrides it, but mark the earlier one superseded so no story is built from it.
