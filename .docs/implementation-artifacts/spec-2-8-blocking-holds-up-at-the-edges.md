---
title: 'Story 2.8: Blocking holds up at the edges'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 1
baseline_commit: 'd4875a40bc0e469af435f901588a204f492d202e'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 2.8 in `.docs/planning-artifacts/epics.md` (lines 892–929; FR-7 warning part, FR-8–13, NFR-1, NFR-6, AD-4, AD-8, AD-9, AD-17, AD-20) hardens blocking at the edges. Most of it already exists: the gap step, startup recheck, failed-injection handling, the double-injection guard and the constants test. These are still missing:
- an overlay that removes itself when the extension context is gone (reload or update);
- a guard that survives that case;
- shell logs that could carry a hostname;
- end-to-end tests for gap or restart → fresh warning and for privacy across all flows;
- a Story 2.8 section in the manual test plan.

**Approach:**
- **Overlay:** add a 1-second heartbeat while shown, which tears down an orphaned or detached overlay, and an orphan-aware guard. Drop any window restored from the back/forward cache (bfcache).
- **Shell:** strip hostnames from the shell's effect logs.
- **Tests:** add the missing chained tests.
- **Manual plan:** write MT-2.8.

## Boundaries & Constraints

**Always:**
- **Heartbeat (overlay):**
  - While any window is shown (warning, aborted, reminder), a 1000 ms interval checks `chrome.runtime?.id`. It is separate from the warning's 250 ms timer.
  - If the id is undefined, or the host is no longer connected to the document (the page removed it), the overlay tears down. Teardown removes the host/root, clears every interval, removes the capture `keydown` listener and, when orphaned, the `onMessage` listener. It never throws, uses try/catch around `chrome.*` and sends nothing.
  - `send`/`request` finding no runtime id also tear down (orphaned).
  - The interval stops on `remove()`. No interval runs while nothing is shown.
- **Guard:**
  - `globalThis.__focusAppOverlay` holds `{ runtime: chrome.runtime, teardown }`.
  - A new run returns at once only if an existing record has `runtime === chrome.runtime` and `chrome.runtime?.id` is defined.
  - Otherwise it calls the old record's `teardown` (in try/catch) and takes over. The result is one root and one live listener.
  - An orphan teardown deletes the record only if it is still its own.
- **bfcache:** `pageshow` with `persisted === true` removes any shown window (warning, aborted prompt, reminder) without sending anything. A warned page only enters the cache by navigating away, which already cleared the warning in the reducer; if a window still applies, the shell's next `pageShown` shows it again (a warning with a fresh 10 s). Decided by the human in review loop 1.
- **Shell logs:** `runEffects` logs only the effect `type` (never the effect object) for unknown effects, and only `type` plus `error?.name` for a failed handler. No URL, hostname or command payload reaches `console`. Test with a spy on `console.error` using a `showWarning` overlay effect whose `hostname` is `youtube.com`.
- **Tests (chained, fixed `now`):**
  - **Gap with a warning:** `running`, warning `{A, T+10000}`, `lastSeen T`, tick at `T+60000` → `endsAt` +60000, `resumed: true`, warning null, `[hideAll(), checkActiveTab()]`, still running. Then `pageShown(A, blocked, 'recheck')` at the same `now` → warning `{A, now+10000}` and `overlay(A, showWarning)`.
  - **Startup:** the same, via `startup` with the warning dropped (session area empty).
  - **Background end-to-end:** session store empty, local `running`, active tab blocked → `startup` listener → `tabs.sendMessage(tab, showWarning)` with `deadline ≈ now+10000`.
  - **Privacy:** one reducer run through warning → leave → new warning → abort → new session → completion with reminder, on ≥3 hostnames (two blocked, one not). Neither `JSON.stringify` of the local split (state without `warning`) nor of the session split (`{ warning }`) contains any of them.
- **Manual test plan:** append `## Story 2.8: Blokkering som holder i kantene` with `### MT-2.8-NN` (Krav / Steg / Forventet resultat, bokmål), using the sites in `test-setup/test-blocklist.md`:
  - **-01 Sleep during a countdown:** the PC sleeps for at least 1 minute. On wake, the session is still running and the active blocked tab gets a fresh 10, within 1 second.
  - **-02 Chrome closed during a countdown:** Chrome is closed and reopened. Same result.
  - **-03 Special page:** add `chromewebstore.google.com`, start a session and open the Web Store. No window appears; the console shows «overlay: injection failed in tab N» with no URL; the session aborts after 10 s unless Ida leaves (known limitation); the Focus App tab title keeps updating.
  - **-04 PDF:** a blocked host serving a PDF gives the same outcome.
  - **-05 Extension reload** with a warning, aborted prompt or reminder shown: each is gone within about 1 second, the page is usable with keys working and has no console errors. The next blocked page shows exactly one window.
  - **-06 bfcache:** in `choice`, the reminder shows. Go to another site, choose «Ta pause» in Byen, then go Back. There is no reminder.
  - **-07 Full run of FR-8–FR-13:** edit the blocklist, warning within 1 s, leave, abort, «Start ny økt», completion and reminder, «Ta pause». Each step gets its expected result.

**Never:** No reducer, `shared/`, schema, manifest or timer changes. No new message types. No new visible texts in the overlay. No fullscreen or top-layer handling, no `tabs.onReplaced`. No `.logs/` writes and no `sprint-status.yaml` change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| orphaned while shown | any mode, then `runtime.id` → undefined, 1 s passes | host gone, intervals cleared, key listener gone, nothing sent | no throw |
| page removes host | host detached by page | next heartbeat: torn down, keys reach page | — |
| send while orphaned | warning, click «Avbryt økt», no id | torn down, nothing sent | no throw |
| reinjection after orphan | record with other `runtime` | old torn down, new run works, one listener live | old teardown throws → still proceeds |
| reinjection, live | record with same runtime and id | returns at once | — |
| bfcache restore | any mode (warning, aborted, reminder), `pageshow{persisted:true}` | removed, nothing sent, no `countdownExpired` later | — |
| bfcache, not persisted | any mode, `pageshow{persisted:false}` | kept | — |
| shell logs | unknown effect / failing overlay handler with hostname | log has no hostname | — |

</frozen-after-approval>

## Code Map

- `extension/overlay/overlay.js`:
  - The guard is at l.19–21.
  - `send`/`request` (l.420–439) already check `runtime?.id`.
  - `remove()` (l.502–515) clears the 250 ms `timer` and the capture keydown and drops the host. The listener is registered in `mount` (l.606), and `onMessage` at the end of the file.
  - Add the heartbeat at mount and stop it in `remove()`.
  - Add a `teardown(orphan)` that wraps `remove()` and removes `onMessage` when orphaned.
  - Update the header comment.
- `extension/shell/effects.js` -- `runEffects` (l.150–163): the two `console.error` calls. `showOverlay` (l.77–86) already logs only the tabId on a failed injection and is tested at `tests/effects.test.js:112`; leave it.
- `extension/core/reduce.js` -- read-only.
  - The gap step (l.185–192) already clears the warning and emits `[hideAll, checkActiveTab]`. Startup (l.386–393) emits `checkActiveTab`.
  - The recheck path for a blocked active tab (l.333–338) sets a fresh warning.
- Tests:
  - `tests/reduce.test.js`: existing gap tests at l.1152/1164; add the chained ones next to them and the privacy test near l.1614. Use the existing `stateIn`/`run`/`T0` helpers.
  - `tests/overlay.test.js`:
    - `load()` controls replies and `runtime.id` (see the test at l.1147, "no runtime.id"). The guard test is at l.190; extend it.
    - Test the heartbeat via the harness's timer control.
  - `tests/background.test.js`: the startup listener test is at l.231, and the 2.7 wiring test shows how to seed `stores`, `reset(tabs)` and `waitFor`.
  - `tests/effects.test.js`: the `runEffects` tests.
- `test-setup/manual-test-plan.md`: write unambiguous steps (e.g. say whether an entry ends up on or off the list; for Chrome restart, state the «Fortsett der du slapp» startup setting as a precondition). MT-2.8-06 also covers a warning: leave a warned page, stop the session in Byen, press Back → no window. Append after the Story 2.7 section (ends with MT-2.7-08). MT-1.8-01..04 cover sleep without a blocked tab; leave them.

## Tasks & Acceptance

**Execution:**
- [x] `extension/overlay/overlay.js` -- heartbeat, teardown, orphan-aware guard, bfcache rule -- per Always.
- [x] `extension/shell/effects.js` -- hostname-free `runEffects` logs.
- [x] `tests/overlay.test.js` -- every overlay matrix row, including "no interval while nothing is shown" and "teardown never throws when `chrome.runtime.onMessage.removeListener` throws".
- [x] `tests/reduce.test.js` -- chained gap and startup → recheck tests, multi-host privacy test.
- [x] `tests/background.test.js` -- startup end-to-end fresh warning.
- [x] `tests/effects.test.js` -- log-content test.
- [x] `test-setup/manual-test-plan.md` -- MT-2.8-01..07.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given the extension is reloaded while an overlay is shown, when 1 second passes, then the overlay is gone and the page works normally.
- Given a code search of `extension/shell` and `extension/background.js` for `console.` and `chrome.storage`, then none passes a URL, hostname or command payload.

## Implementation Notes

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| ECH-1 / ECH-2 / BH-6: a warning restored from bfcache stays at its old deadline; in idle/break nothing replaces it (stuck at 0, Esc ignored, keys trapped) and it sends a stale `countdownExpired` | medium | intent_gap | A warned page only enters bfcache by navigating away, and that leave cleared the warning in the reducer. The `hide` reaches the new document, not the cached one. On Back in idle/break, `reducePageShown` is a no-op, so the stale box stays. The frozen rule "A warning is kept" causes it. Loop 1: back to the human. |
| BH-1: an upgrade from 2.7 (old `true` flag) leaves the old instance's host and capture key listener | low | rejected | Only if a window was shown at the moment of the update. One instance cannot remove another's `keydown` listener, so a host cleanup would only half-fix it. Rare for an unpacked student extension. |
| BH-2 / ECH-3: `queue.js:22` and other shell logs still log whole `error` objects | low | rejected | They log the event type and an error from the reducer or storage. Those errors carry no event values, so no URL or hostname is passed. The AC targets values passed to `console`, and Always limits the change to `runEffects`. |
| BH-3: logging only `error?.name` hides the cause | low | rejected | This trade-off is mandated by Always (shell logs). The fix edits the spec. |
| BH-4: the fake timers classify any 1000 ms interval as a heartbeat; nothing checks the teardown waits for the 1 s tick | false | rejected | The requirement is "within 1 s"; earlier is not a defect. There is no other 1000 ms interval in overlay.js. |
| BH-5: `assertTornDown` does not check `pageListeners` | low | moot (loopback) | The reinjection test checks `pageListeners.length === 1`. Re-check after re-derivation. |
| BH-7: the background startup test has no try/finally, an unexplained `pickLocked` and a narrow privacy regex | low | rejected | Same pattern as the other background tests; a failure there already fails the run. |
| BH-8: a detached host traps keys for up to 1 s | low | rejected | Accepted by the heartbeat design; the fix adds a branch in `onKey`. |
| BH-9: MT wording (-03/-04 known limitation, -07 «fjern og angre reddit.com», -02 restore setting) | low | moot (loopback) | -03/-04 record the known limitation that the epic AC requires. -07 and -02 wording to be fixed on re-derivation. |
| BH-10: no automated test that bfcache restore fires `onCommitted` → reminder returns | false | rejected | That is Chrome behaviour; it is covered by MT-2.8-06. The shell's `onCommitted` → `pageShown` path is already unit-tested. |
| BH-11: `sprint-status.yaml` change contradicts Never | false | rejected | The workflow changes sprint status, not the implementation. |
| VG: no verification gaps | — | — | The verification-gap layer reported none. |
| L1 ECH-1 / ECH-2 / BH-1: a host detached by the page is treated as live until the next heartbeat (`mount` reuses it, same-payload no-ops skip a repeat) | low | patch | A show* within that second renders invisibly and the heartbeat then drops it. Fix: a detached host counts as no window. |
| L1 ECH-3: the page removing the host during a warning hides a countdown that still aborts | low | rejected | Teardown on a detached host is the approved Always rule. A page removing an extension's root element is rare, and re-appending would fight the page. |
| L1 ECH-4: a pre-2.8 `true` flag leaves the old host and key listener | low | rejected | carried: same claim as BH-1 of loop 0. |
| L1 ECH-5: the shell's show* for a restored page could arrive before `pageshow(persisted)` and be dropped | maybe-false | defer | The order of extension messages and `pageshow` on a bfcache restore is unverified; the outcome would be medium if true (invisible warning). MT-2.8-06's positive cases settle it. |
| L1 ECH-6: the `onPageShow` comment promises a fresh 10 s, but a still-held warning is resent with its old deadline | low | patch | Comment wording only; the behaviour (keeping the deadline) is correct. |
| L1 ECH-7: a resumed 250 ms timer may send a stale `countdownExpired` before `pageshow` | maybe-false | rejected | If it happens, the reducer treats it as a tick. With no warning or a future deadline it is a no-op; with a past deadline the abort is due anyway. Low if true. |
| L1 ECH-8 / ECH-10: other shell logs carry raw error objects or the offscreen reply | low | rejected | carried: same claim as BH-2/ECH-3 of loop 0. |
| L1 ECH-9: `notBuilt` logs the whole effect | false | rejected | It is only used for `openFullscreen`, which is `{ type }` (core/effects.js:48); no payload. |
| L1 BH-2: the success path of the bfcache rule (Back while running or in choice) is not in MT-2.8-06 | low | patch | Add the positive steps to MT-2.8-06; this also settles L1 ECH-5. |
| L1 BH-3: no chained test for `countdownExpired` arriving before the tick after sleep | low | patch | A test addition; it pins the tick-step order MT-2.8-01 relies on. |
| L1 BH-4..6: MT wording (-07 clashes with youtu.be in test-blocklist.md; -03/-04 temporary entries and the PDF assumption; -02 timing and missing Focus App tab precondition) | low | patch | Direct corrections to the manual plan. |
| L1 BH-7: the privacy test's last assertion passes for any effects list, and the reminder in choice is not asserted | low | patch | Use `deepEqual(out.effects, [])` and assert `showReminder`. |
| L1 BH-8: the guard's real-Chrome assumption (shared isolated world after reload) is unverified | low | rejected | Either way the old instance's heartbeat cleans up within 1 s, and MT-2.8-05 checks the visible result. The fix edits the spec. |
| L1 BH-9: `chrome.runtime` undefined at injection throws | false | rejected | `executeScript` from this extension always runs with `chrome.runtime` defined; an orphaned context cannot inject. |
| L1 BH-10: a non-Error throw whose `name` holds payload would be logged | low | rejected | No handler throws such values; restricting the name adds complexity for an unrealistic case. |
| L1 VG-1: the same-runtime/no-id reinjection test passes even if the guard ignores `alive()` | low | patch | Assert a new record and a working new instance. |

## Design Notes

- **Orphan-aware guard:** the epic asks that a second run "returns at once", but a plain `true` flag survives an extension reload in the same page and would block the new instance (spec-2-2 defer). Comparing the `chrome.runtime` object keeps "one root, one listener" in the live case and lets a fresh instance replace a dead one.
- **bfcache:** removing every mode covers the 2.7 deferred stale-reminder case and the stale warning (review loop 1). A window that is still valid comes back via `onCommitted` → `pageShown`.
- **Deferred items addressed:** deferred-work 2.7 ECH-1 (bfcache reminder), spec-2-2 guard after reload, and spec-2-3 invisible key trap (host detached). Fullscreen/top layer and `tabs.onReplaced` stay deferred.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.8-01..07 in `test-setup/manual-test-plan.md` (run by the group in Chrome).
