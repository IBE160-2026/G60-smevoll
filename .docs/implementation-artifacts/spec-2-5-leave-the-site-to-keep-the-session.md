---
title: 'Story 2.5: Leave the site to keep the session'
type: 'feature'
created: '2026-12-09'
baseline_revision: '5c78d6e86b267130fdd9b6a52fcb237e8d82dbb5'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      If the warned tab is swapped for a new tab id (tabs.onReplaced, e.g. prerender or instant navigation) without onRemoved, the warning stays on the dead id and the session aborts with no window shown.
    evidence: |-
      The shell has no tabs.onReplaced listener; a pageShown via load for the new id is a no-op while the warning is on another tab. Unverified whether Chrome replaces the active tab id this way during a countdown. Settle by opening a prerendered omnibox result for a non-blocked site from the warned tab and checking whether the session aborts. Belongs with the Story 2.2 prerender/bfcache deferral and Story 2.8 hardening.
    location: >-
      extension/shell/signals.js (no onReplaced); extension/core/reduce.js reducePageShown
    severity: medium (unverified)
---

<intent-contract>

## Intent

**Problem:** Once a warning exists, the reducer ignores every `pageShown` and `tabRemoved` (Story 2.2), so closing the tab, navigating away or switching tab still aborts the session after 10 s, and a reload or SPA route change on the warned tab leaves the page without its window. Story 2.5 in `.docs/planning-artifacts/epics.md` (lines 755–797; FR-9, FR-10, AD-4, AD-5, AD-10, AD-14, AD-18) defines the leave and resend rules.

**Approach:** Extend `reducePageShown` and the `tabRemoved` branch in `extension/core/reduce.js` with the leave rules (clear the warning, keep `endsAt`) and the same-deadline resend; the shell, timers and overlay already behave as required and only get tests. Add the manual cases.

## Boundaries & Constraints

**Always:**
- `tabRemoved { tabId }` while `phase === 'running'`, `warning !== null` and `tabId === warning.tabId` → clone, `warning = null`, everything else (phase, `session` incl. `endsAt`, progress, lastSeen) unchanged, effects `[]` (the tab is gone; no `hide`). Every other case (other tab, no warning, other phase, malformed payload) stays an accepted no-op returning the same state object.
- `pageShown { tabId, hostname, via }` while `running` with a warning on tab A (malformed `tabId`/`hostname` stay lenient no-ops, same object); `entry = matchingEntry(hostname, state.blocklist)`:
  - `tabId === A`, any `via`, `entry !== null` → `warning` unchanged; state may be the same object; effects exactly one `overlay(A, showWarning)` built like Story 2.2's but with the **existing** `warning.deadline` and the current `entry`/pick/minutes/required/lengthMin.
  - `tabId === A`, any `via`, `entry === null` (includes `''`) → `warning = null`, effects `[hide(A)]`.
  - `tabId !== A`, `via === 'activate'` → `warning = null`, effects `[hide(A)]`; then if `entry !== null` also `warning = { tabId: B, deadline: now + 10000 }` and append `overlay(B, showWarning)` with that new deadline (effects order: `hide(A)` first).
  - `tabId !== A`, `via` `load`/`history`/`recheck` → same state object, `[]` (unchanged from 2.2).
- Leaving never touches `session.endsAt`, `progress`, `pickLocked`, `streakDates`, `lastChoice`, and never emits `playSound`, `hideAll` or `checkActiveTab`.
- Blocklist edits keep never touching `warning` (AD-14): removing `youtube.com` during a warning on it does not clear the warning; only a later leave event does.
- After the warning is cleared, `armTimers` (unchanged `extension/shell/timers.js`) clears the `warning` alarm and the `setTimeout`; a late `tick`/`countdownExpired` at or after the old deadline then changes only `lastSeen` (session keeps running).
- Shell (unchanged `extension/shell/signals.js`): `windows.onFocusChanged(WINDOW_ID_NONE)` enqueues nothing and calls no `chrome.tabs`/`windows`; focus back to a normal window enqueues `pageShown(activeTab, host, 'activate')`, which keeps the original deadline. `tabs.onRemoved` enqueues `tabRemoved` while running.
- Deadlock rule (Story 1.3): no effect handler may await `enqueue`; this story adds no effect that enqueues.
- Manual tests in Norwegian, existing `### MT-2.5-NN` format (Krav / Steg / Forventet resultat), sites from `test-setup/test-blocklist.md`.

**Never:** No corner timer (Story 4.3), no `showAborted`/`abortSession` (2.6), no reminder/choice handling (2.7), no hardening of gaps/special pages/double injection (2.8). No changes to overlay, shell, timers, manifest or `shared/` unless a test proves a bug. No new state fields, no `SCHEMA_VERSION` change. No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

Warning `{ tabId: 3, deadline: D }`, running, `endsAt` E > D, `now` < D unless stated.

| Scenario | Input | Expected state | Expected effects |
|----------|-------|----------------|------------------|
| close warned tab | `tabRemoved {3}` | warning null, `endsAt` E, running | `[]` |
| close other tab | `tabRemoved {4}` | same object | `[]` |
| no warning / idle / choice / break | `tabRemoved {3}` | same object | `[]` |
| navigate away | `pageShown {3,'wikipedia.org','load'}` (also `history`, `activate`, `recheck`, `''`) | warning null | `[hide(3)]` |
| switch to non-blocked tab | `pageShown {4,'wikipedia.org','activate'}` | warning null | `[hide(3)]` |
| switch to blocked tab | `pageShown {4,'m.reddit.com','activate'}` at now | warning `{4, now+10000}` | `[hide(3), overlay(4, showWarning{deadline: now+10000, hostname:'reddit.com', …})]` |
| other tab loads | `pageShown {4, any host, 'load'/'history'/'recheck'}` | same object | `[]` |
| SPA route / reload / other blocked site / activate / recheck of A | `pageShown {3,'www.youtube.com' or 'tiktok.com', any via}` | warning `{3, D}` | `[overlay(3, showWarning{deadline: D, hostname: entry, …})]` |
| removed from list then route change | `removeBlocked 'youtube.com'` then `pageShown {3,'youtube.com','history'}` | after remove: warning `{3,D}`; after pageShown: null | remove `[]`; then `[hide(3)]` |
| tab flip | leave via activate tab 4, then `pageShown {3,'youtube.com','activate'}` at now2 | warning `{3, now2+10000}` | showWarning with new deadline |
| late timer after leave | tick / `countdownExpired` at D+1 | running, only `lastSeen` changed | `[]` |
| focus other program | `onFocusChanged(WINDOW_ID_NONE)` | nothing enqueued | — |

</intent-contract>

## Code Map

- `extension/core/reduce.js` -- `reducePageShown` (around lines 224–247): currently returns early when `input.warning !== null`; restructure into the rules above, reusing one helper that builds the `showWarning` command (pick from `state.progress[state.activeMode]`, `requiredMinutes`, `session.lengthMin`). `reduce()` (around 250–270): replace the `tabRemoved` no-op (`// Leaving a warned tab by closing it comes in Story 2.5.`) with the rule. Helpers `accept`, `isNonNegativeInteger`, `WARNING_MS`, imports `hide`, `overlay`, `COMMANDS`, `matchingEntry` already present. Update the comment above `reducePageShown`.
- `extension/core/effects.js` -- `hide(tabId)`, `overlay(tabId, command)` builders. Read-only.
- `extension/shell/signals.js` -- `onFocusChanged` already ignores `WINDOW_ID_NONE`; `onRemoved` enqueues `tabRemoved`. Read-only (test only).
- `extension/shell/timers.js` -- `armTimers` clears alarm + `setTimeout` when `state.warning` is null. Read-only.
- `extension/overlay/overlay.js:481-483` -- same-deadline `showWarning` is a no-op (Story 2.3). Read-only.
- `tests/reduce.test.js` -- helpers `run`, `stateIn`, `warned(tabId, deadline)`, `blocked(tabId, hostname, via)`, `runningWith`, `T0`, `MIN`, `PHASES`. Rewrite `tabRemoved is an accepted no-op…` (line ~161) and `while a warning exists any pageShown is a no-op…` (~238) to the new rules; keep the 2.2 tests that stay valid. `blocklist edits while warned…` (~1148) stays.
- `tests/timers.test.js` -- `alarmPlan`/`armTimers` stubs; pattern of the "after a deadline abort" test (~127) for the leave case.
- `tests/background.test.js` -- listener harness (`listeners.removed`, `stores.session.warning`, `waitFor`, `alarms`); the 2.2 wiring tests (~266–350) show how to fire listeners against the real queue.
- `tests/signals.test.js` -- `fakeChrome`, `setup`, `RUNNING`, `touchesTabs`; may already cover `WINDOW_ID_NONE` — add only what is missing.
- `test-setup/manual-test-plan.md` -- Story 2.2 note (line ~432) says leaving does not clear the warning until 2.5; update it. Append `## Story 2.5: Forlat siden for å beholde økta` at the end.

## Tasks & Acceptance

**Execution:**
- `extension/core/reduce.js` -- implement the `tabRemoved` and `pageShown` leave/resend rules per Always.
- `tests/reduce.test.js` -- every reducer matrix row with fixed `now`, plus: `endsAt` unchanged after each leave; no `playSound`/`hideAll`/`checkActiveTab` on leave; resend in demo mode uses the same deadline; malformed payloads with a warning stay same-object no-ops; serialized state after a B warning holds no hostname.
- `tests/timers.test.js` -- after a leave (warning null, still running) the `warning` alarm is cleared and the `setTimeout` callback never fires.
- `tests/background.test.js` -- wiring: with a warning on tab 3, firing the registered `tabs.onRemoved(3)` ends with `storage.session.warning === null`, phase `running`, `endsAt` unchanged, no `warning` alarm.
- `tests/signals.test.js` -- if not already covered: `onFocusChanged(WINDOW_ID_NONE)` while running enqueues nothing and touches no tabs/windows.
- `test-setup/manual-test-plan.md` -- update the 2.2 limitation note; add MT-2.5-01 close the warned tab (session continues, end time unchanged in Byen), -02 navigate the warned tab to `https://www.wikipedia.org/` (window disappears, session continues), -03 switch to a non-blocked tab within 10 s (no abort after the old deadline; session keeps running), -04 switch to another blocked tab (new window with 10 there, old tab's window gone), -05 switch to another program (e.g. VS Code) for 3 s and back: countdown kept its pace, not restarted, -06 return to the left blocked tab: fresh 10 (loophole accepted), -07 YouTube route change (click a video) during the countdown: the window stays and the number does not restart or flicker, -08 remove `youtube.com` in Blokkeringsliste during the countdown: countdown continues; then leaving clears it. Each case says to watch `await chrome.storage.session.get('warning')` in the service worker console where useful.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a running session with the warning on `youtube.com` in Chrome, when Ida closes the tab, navigates it to a non-blocked site or switches to a non-blocked tab within 10 s, then the window disappears (or the tab is gone), the session keeps running with the same end time in Byen, and no abort happens at the old deadline.
- Given the warning on tab A, when a YouTube route change or reload happens on A, then the window stays with the countdown continuing from the same deadline.

## Spec Change Log

## Review Triage Log

### 2026-12-09 — Review pass
- verdicts: 22 findings — high 0, medium 3, low 17, false 1, maybe-false 1
- findings:
  - `[medium]` `[patch]` (intent) AD-14 only holds at the reducer surface; in the browser, opening Blokkeringsliste is itself leaving, so MT-2.5-08 expected an impossible result — MT-2.5-08 rewritten («Endringer i blokkeringslista gjelder neste side som vises»): opening the list clears the warning, no window after removal, warns again after re-adding; notes that removal-alone is unit-tested.
  - `[low]` `[reject]` (intent) no automated sequence for WINDOW_ID_NONE then refocus — each half is tested (signals WINDOW_ID_NONE test, reducer same-tab resend); MT-2.5-05 covers the chain.
  - `[false]` `[reject]` (intent) the overlay no-op for a same-deadline resend is unverified — tests/overlay.test.js already asserts the same-deadline no-op (Story 2.3); unchanged code.
  - `[medium]` `[patch]` (verification-gap) MT-2.5-08 contradicts the reducer — same root and fix as the intent row.
  - `[low]` `[reject]` (verification-gap) going to Byen to stop also clears the warning, so later checks read null — the cases run the console check in the service worker DevTools before going to Byen; DevTools windows are not normal windows and trigger nothing.
  - `[medium]` `[patch]` (blind) MT-2.5-08 cannot work as written — same fix as above.
  - `[low]` `[patch]` (blind) MT-2.5-04 stops before youtube's old deadline has passed — step 3 now waits on tiktok until about 3.
  - `[low]` `[patch]` (blind) MT-2.5-07 Back goes to the new-tab page and pasting is a load — steps reordered: paste video URL (load), Back to the front page, F5; title adjusted.
  - `[low]` `[patch]` (blind) focusing another Chrome window with a non-blocked tab is an undocumented loophole — the spec's rule (activate on another tab = leaving); documented as an accepted limitation in the 2.5 intro.
  - `[low]` `[reject]` (blind) closing A while Chrome activates a blocked neighbour is untested — composition of two tested rules (tabRemoved clear; Story 2.2 start on activate), and the reverse event order goes through the tested activate-B-blocked branch.
  - `[low]` `[reject]` (blind) no background wiring test for onActivated/onCommitted leave paths — reducer effect order is unit-tested, the queue runs effects in order, and hide/overlay handlers are tested in tests/effects.test.js.
  - `[low]` `[reject]` (blind) reload test no longer pins injection count — every resend re-injects by design (Story 2.2 handler); the overlay's double-injection guard handles it and Story 2.8 owns double injection.
  - `[low]` `[patch]` (blind) duplicate case and missing result assertion in the tabRemoved no-op test — second case is now warning on 7 / close 3; stray loop asserts result.
  - `[low]` `[patch]` (blind) assertLeft does not check the input is unmutated — clone-and-compare added.
  - `[low]` `[patch]` (blind) resend test cannot catch mutation — clone-and-compare plus `assert.equal(out.state, s)`.
  - `[low]` `[patch]` (blind) stale hostname after a blocked-to-blocked route change not in the manual plan — accepted-limitation note added to the 2.5 intro.
  - `[maybe-false]` `[defer]` (edge) tabs.onReplaced leaves the warning on a dead tab id — deferred (medium, unverified); see frontmatter.
  - `[low]` `[reject]` (edge) a stale load/history pageShown queued before a tab switch arrives last — signals check the active tab right before enqueue; the window is sub-millisecond and a fresh activate follows any real switch.
  - `[low]` `[reject]` (edge) async handlers finishing out of order in a quick A→B→A flip — same rare race; a fix needs sequence stamping across the shell.
  - `[low]` `[patch]` (edge) timers test deadline of 20 ms can flake — deadline 1000 ms and wait 1100 ms so the check is meaningful.
  - `[low]` `[patch]` (edge) background resend count taken right after the first send — 20 settle turns before counting.
  - `[low]` `[patch]` (edge) duplicate case in the tabRemoved test — same fix as the blind row.

## Design Notes

- Resend on the warned tab sends the current `entry` as `hostname`, but the overlay ignores a `showWarning` with its current deadline, so navigating from `youtube.com` to `reddit.com` keeps showing «youtube.com er på blokkeringslista.» while the countdown continues. Accepted: the AC asks for the same-deadline no-op; after a reload the window is rebuilt from the resend and shows the new host.
- After a blocklist entry is removed, a later `pageShown` on the warned tab for that host counts as "non-blocked host" and clears the warning. This is the "changes apply to the next page shown" rule; the removal itself never clears it (AD-14).
- `tabRemoved` emits no `hide`: the tab no longer exists, and Chrome's following `onActivated` for the next tab arrives as a normal `pageShown` (no warning → Story 2.2 start rule).

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.5-01..08 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Leaving a warned blocked page within 10 s now keeps the session. In `extension/core/reduce.js`: closing the warned tab (`tabRemoved`) clears the warning with no effects; the warned tab showing a non-blocked host clears it and emits `hide(A)`; activating another tab clears it with `hide(A)` and, if that tab is blocked, starts a fresh 10 s warning there (`hide(A)` first); the warned tab showing a blocked host (route change, reload, recheck, refocus) resends `showWarning` with the unchanged deadline; another tab via load/history/recheck stays a no-op. `endsAt`, progress and everything but `warning` stay untouched; no sound, `hideAll` or `checkActiveTab` on leave. Shell, timers and overlay were already correct and are only tested. No effect enqueues a follow-up event, so the Story 1.3 deadlock rule is untouched.

**Files changed:**
- `extension/core/reduce.js` -- leave/resend rules in `reducePageShown`, new `reduceTabRemoved`, shared `showWarning` builder.
- `tests/reduce.test.js` -- every matrix row with fixed `now`, immutability checks, rewritten 2.2 no-op tests.
- `tests/timers.test.js` -- alarm and setTimeout cleared after each way of leaving.
- `tests/background.test.js` -- registered `tabs.onRemoved` wiring test; reload now asserts a same-deadline resend.
- `test-setup/manual-test-plan.md` -- Story 2.2 note updated; Story 2.5 section MT-2.5-01..08 with accepted limitations.

**Review findings:** 22 (high 0, medium 3, low 17, false 1, maybe-false 1) from four layers.
- **Patched (entries; medium 1, low 9):** MT-2.5-08 rewritten; MT-2.5-04 wait; MT-2.5-07 steps; two accepted-limitation notes; tabRemoved test cases; immutability checks; timers test timing; background resend settle.
- **Deferred (1):** `tabs.onReplaced` leaving the warning on a dead tab id (medium, unverified).
- **Rejected:** refocus sequence (halves tested); same-deadline overlay no-op (false, already tested); Byen-stop clearing (checks run before); neighbour activation after close (composition of tested rules); background leave wiring (handlers and order tested elsewhere); injection count (by design, 2.8); out-of-order signal races (rare, large fix).

**Follow-up review recommended: false** -- one medium entry patched (manual-plan text), no high.

**Verification:** `npm test` -- 434 pass, 0 fail (422 before this story). Matrix audit: every I/O row is covered by passing tests in `tests/reduce.test.js`, `tests/timers.test.js` and `tests/signals.test.js` (WINDOW_ID_NONE).

**Residual risks:**
- MT-2.5-01..08 not yet run in Chrome.
- AD-14 (removing an entry alone keeps the countdown) is only reachable at the reducer level; in the browser, editing the list means leaving.
- Accepted loopholes: tab flip and focusing another Chrome window give a fresh countdown or clear it while the blocked page may stay visible elsewhere.
- The deferred `tabs.onReplaced` item.
