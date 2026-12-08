---
title: 'Story 1.8: The session survives Chrome closing and sleep'
type: 'feature'
created: '2026-12-08'
baseline_revision: 'b4cd654115b99cb27684ba8597ea1b343b55973c'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      On startup after a gap with a warning, the shell queue runs checkActiveTab twice (once from its pre-tick, once from reduce(startup)).
    evidence: |-
      extension/shell/queue.js reduces tick then the event and concatenates both effect lists; reduce(startup) only dedupes within its own list. The same double check already happens before this story when startup detects an expired session. checkActiveTab is log-only in Epic 1 and only re-inspects the active tab in Epic 2, so the duplicate is harmless; deduping belongs in the queue (pre-existing design).
    location: >-
      extension/shell/queue.js:14-19
    severity: low
---

<intent-contract>

## Intent

**Problem:** The reducer's tick runs only "last seen" and "completion" (`runTickSteps` in `extension/core/reduce.js`), so a session keeps counting while Chrome is closed or the PC sleeps and can complete with minutes the user never focused. The HUD never shows that a session was resumed. Story 1.8 in `.docs/planning-artifacts/epics.md` (lines 523–572) defines the gap step (AD-4 step 1).

**Approach:** Add the AD-4 gap step as the first tick step in `core/reduce.js` (shift `session.endsAt`, set `session.resumed`, clear a warning with `hideAll` + `checkActiveTab`), show the muted line «Fortsatte etter pause i Chrome» in the running HUD when `session.resumed` is true, update tests that relied on stale `lastSeen`, add gap tests, and extend the manual test plan.

## Boundaries & Constraints

**Always:**
- Tick order in `runTickSteps`: (1) gap, (2) `lastSeen = now` in every phase, (3) completion / break end (existing code). Step 3 of AD-4 (warning abort) is Epic 2 and is not built.
- Gap step: only when `phase === 'running'` and a `session` exists and `now − lastSeen > 45000` (strictly greater; a named constant `GAP_LIMIT_MS = 45000`). Then `session.endsAt += now − lastSeen` and `session.resumed = true`. If `state.warning !== null`, set `warning = null` and push `hideAll()` then `checkActiveTab()`. No other effect is emitted by a gap without a warning. The session is never aborted by the gap step.
- Breaks, `idle` and `choice` are never moved: `breakEndsAt` is untouched by any gap; an expired break ends to `idle` on the first tick (silent if more than 45 s late — existing `endBreak`).
- Completion after a gap adds exactly `session.lengthMin` and uses `localDate(now)` for the streak day (existing `completeSession`; no change).
- HUD running model: when `snapshot.session.resumed === true`, `note` is exactly `Fortsatte etter pause i Chrome` (rendered by `hudHtml` as `<p class="note">`, which is muted); otherwise `note` is `null`. No popup, no other mention, no change to idle/choice/break models. Remaining time and tab title keep deriving from `session.endsAt`.
- Update file header/comment of `runTickSteps` to list the built steps.

**Never:** No warning-abort step, no overlay/hide/checkActiveTab handler work (Epic 2). No new state fields, no `SCHEMA_VERSION` change, no shell, timer or manifest changes (heartbeat at `periodInMinutes: 0.5` already exists in `shell/timers.js`). No change to `sprint-status.yaml`. No `.logs/` writes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Heartbeat | running, `now − lastSeen = 30000` | only `lastSeen = now`; `resumed` stays false | — |
| Just under / at limit | gap 44 999 / 45 000 | nothing moves, no effects, `resumed` false | — |
| Over limit | gap 45 001, `endsAt = E` | `endsAt = E + 45001`, `resumed = true`, `lastSeen = now`, effects `[]` | — |
| Two gaps | gap 2 min, later gap 3 min | `endsAt` moved by 5 min total, `resumed` true | — |
| Gap + completion same tick | `lastSeen = endsAt` (crafted), gap 60 s | endsAt moved to `now`, completes: `+lengthMin`, phase `choice` | — |
| Gap with warning | `warning = { tabId: 7, deadline: lastSeen + 5000 }`, gap 10 min | `warning = null`, still `running`, effects `[hideAll, checkActiveTab]` | — |
| Break / idle / choice | gap of 2 h | `breakEndsAt` unchanged; break past its end → `idle`, no sound (> 45 s late); `lastSeen = now` | — |
| Midnight | started 2026-12-07 23:50 Oslo, closed 1 h, completes after midnight | `streakDates` gets `2026-12-08`, minutes `+lengthMin` exactly | — |
| HUD resumed | running, `session.resumed: true` | running HUD contains «Fortsatte etter pause i Chrome» | — |
| HUD not resumed | running, `resumed: false` | line absent | — |

</intent-contract>

## Code Map

- `extension/core/reduce.js:31,110-118` -- `SOUND_LATE_LIMIT_MS`; `runTickSteps` sets `lastSeen` then completes. Add the gap step before `state.lastSeen = now`. `hideAll`, `checkActiveTab` already imported. `state` here is already a clone (mutate freely).
- `extension/core/reduce.js:178-186` -- tick/startup branch: startup adds `checkActiveTab` only if none is present, so a gap-with-warning on startup does not duplicate it. No change needed.
- `extension/core/state.js` -- `lastSeen: 0`, `warning: null` already in `initialState()`. Read-only.
- `extension/pages/app/hud.js:155-168` -- `case 'running'` model; add `note`. `hudHtml` (line ~240) already renders `model.note` as `<p class="note">` before the stop button. `extension/pages/app/app.css:180` -- `.note` is muted. Read-only.
- `tests/reduce.test.js` -- helpers `run`, `stateIn` (sets `lastSeen = T0`), `runningWith`, `stateCopy`; T0 = 2026-03-10 10:00 Oslo. Existing completion/streak/startup tests tick at `endsAt` or later with `lastSeen = T0`, i.e. a gap > 45 s: they will now shift `endsAt` instead of completing. Fix them by setting `lastSeen` to a recent heartbeat (e.g. a helper `seenAt(s, now)` that returns a clone with `lastSeen = now − 30000`), not by weakening assertions. Known affected: lines ~275 (demo break, unaffected by gap but check), 352–437 (late tick, 45 s rule, sound off, streak), 438–466 (demo), 551–562 (startup completes). Run the suite to find all.
- `tests/queue.test.js:83-91` -- running state with `lastSeen` 0 (initialState) and expired session; set `state.lastSeen` close to `NOW` so the tick still completes. Check `tests/background.test.js`, `tests/timers.test.js` too.
- `tests/hud.test.js:31,462` -- running fixtures (`resumed: false`); add resumed/not-resumed cases next to existing running HUD tests.
- `test-setup/manual-test-plan.md` -- Norwegian; format `### MT-<story>-NN — title`, **Krav**, **Steg**, **Forventet resultat**; last section is `## Story 1.7: Lyden når økta er ferdig`. Append `## Story 1.8: Økta tåler at Chrome lukkes og PC-en sover`.

## Tasks & Acceptance

**Execution:**
- `extension/core/reduce.js` -- add `GAP_LIMIT_MS` and the gap step per Always; update comments -- AD-4 step 1, FR-7.
- `extension/pages/app/hud.js` -- running model `note` per Always -- UX-DR9 resumed line.
- `tests/reduce.test.js` -- fix tests relying on stale `lastSeen`; add a `// --- gap ---` section covering every reducer matrix row: under/at/over 45 000, heartbeat, two gaps in one session, gap + completion in the same tick, gap with warning (deadline passed during the gap → warning null, still running, `[hideAll, checkActiveTab]`), gap with warning on `startup` has exactly one `checkActiveTab`, break/idle/choice unaffected (`breakEndsAt` unchanged, late break → idle silent, `lastSeen = now`), and the midnight rule: `startSession` at `Date.UTC(2026, 11, 7, 22, 50)` (23:50 Oslo), heartbeat ticks, Chrome closed 1 h (no ticks), resumed tick, then completion tick after midnight → `streakDates` `['2026-12-08']`, minutes `+25`.
- `tests/queue.test.js` (and any other failing test) -- set a recent `lastSeen` where a test expects completion.
- `tests/hud.test.js` -- running HUD with `resumed: true` contains `Fortsatte etter pause i Chrome` in `hudHtml` output inside `class="note"`; with `resumed: false` it does not; tab title for a resumed session is still `N min igjen · Focus App` from `endsAt`.
- `test-setup/manual-test-plan.md` -- MT-1.8-01 close Chrome 2 min mid-session (remaining time preserved, resumed line shown); MT-1.8-02 PC sleeps 2 min mid-session (same); MT-1.8-03 break ends while Chrome is closed (idle on reopen, no sound); MT-1.8-04 25-min session with Chrome open but idle (no resumed line, completes on time).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a running session and Chrome closed for 2 minutes, when Chrome reopens and the Focus App tab is shown, then the remaining time equals the remaining time at closing (± heartbeat 30 s), the HUD shows «Fortsatte etter pause i Chrome» until the session ends, and no popup appears (MT-1.8-01).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 18 findings — high 0, medium 0, low 12, false 6, maybe-false 0
- findings:
  - `[false]` `[reject]` (intent) `startSession` does not refresh `lastSeen`, so a session started after sleep could be marked resumed — `shell/queue.js:15` reduces a `tick` before every event, and the tick sets `lastSeen = now` in every phase, so `startSession` never sees a stale value (pinned by `tests/queue.test.js`).
  - `[low]` `[reject]` (intent) after a wake the page shows the un-shifted countdown until the next alarm tick — at most one heartbeat (≤ 30 s, alarms fire on wake); a page-side fix would add counting logic to views, which AD-1/AD-4 forbid. MT-1.8-02 already tells the tester to wait.
  - `[false]` `[reject]` (intent) gap + completion in one tick needs a crafted state — that is by construction (the shift equals the gap) and the spec says so; the test proves step order, which is what the AC asks.
  - `[low]` `[reject]` (intent) each resume shifts by up to 30 s of focused time — this is the AC's formula (`now − lastSeen`) applied literally; credited minutes stay exactly `lengthMin`.
  - `[false]` `[reject]` (intent) no shell-level tests for the gap — the shell is unchanged; `tests/queue.test.js` pins tick-before-event and `tests/timers.test.js` pins the 30 s heartbeat (verification-gap layer confirmed).
  - `[low]` `[defer]` (edge) startup after a gap with a warning runs `checkActiveTab` twice through the real queue — real but harmless (log-only now, a re-inspection in Epic 2) and the same pattern already exists for a late completion at startup; deduping is a queue change. Deferred.
  - `[low]` `[reject]` (edge) clock moved backwards lowers `lastSeen` and lengthens the session — wall-clock end times are the AD-4 design; manual clock changes are rare and a guard adds a branch for an unshown case.
  - `[low]` `[reject]` (edge) a heartbeat delayed more than 15 s gives a false gap — the 45 000 ms threshold is fixed by the story and AD-4; changing it would edit the intent.
  - `[low]` `[reject]` (edge) shift includes up to 30 s of active time — same root cause as the intent row above; AC formula.
  - `[low]` `[patch]` (edge) the test 'gap with a warning on startup: exactly one checkActiveTab' implies one check in production — renamed to 'reduce(startup) alone after a gap with a warning: one checkActiveTab' with a comment about the queue's pre-tick.
  - `[false]` `[reject]` (blind) `startSession` keeps a stale `lastSeen` — same refutation as the first intent row (queue ticks first).
  - `[false]` `[reject]` (blind) no test for Chrome closed across the original end time — the midnight test closes Chrome at minute 5 for 60 min (past the original 25-min end) and asserts `running`, `resumed` and the shifted `endsAt`.
  - `[low]` `[patch]` (blind) MT-1.8-01 places the resumed line «under knappene», but it renders above «Stopp økt» — reworded to «rett over «Stopp økt»».
  - `[low]` `[patch]` (blind) MT-1.8-01/02/04 expect values no step records — added steps to read and note `session.endsAt`/`resumed` before closing/sleep and during the idle session; MT-1.8-02 now says «25-minutters økt».
  - `[low]` `[reject]` (blind) wall-clock jumps forward/backward are unhandled — same as the edge clock row; AD-4 design, rare.
  - `[low]` `[patch]` (blind) heartbeat jitter / Modern Standby may keep heartbeats running during sleep — the threshold is fixed by the story (rejected for code); MT-1.8-02 now has a «Forutsetning» line (use Dvalemodus on S0ix machines or mark not applicable).
  - `[false]` `[reject]` (blind) no upper bound on a gap — FR-7/AD-4 intend that a session always resumes with its remaining time; the midnight test covers completion on a later day.
  - `[low]` `[reject]` (blind) near-duplicate heartbeat test — harmless overlap; one names the gap rule explicitly.

## Design Notes

- Why the heartbeat matters: `lastSeen` is refreshed every 30 s by the `heartbeat` alarm while Chrome runs, so a gap > 45 s means no tick ran — Chrome was closed or the PC slept. The time lost is at most one heartbeat (≤ 45 s), which is accepted by AD-4.
- Gap step sketch:
  ```js
  if (state.phase === 'running' && state.session && now - state.lastSeen > GAP_LIMIT_MS) {
    state.session.endsAt += now - state.lastSeen;
    state.session.resumed = true;
    if (state.warning !== null) { state.warning = null; effects.push(hideAll(), checkActiveTab()); }
  }
  state.lastSeen = now;
  ```
- A gap followed by completion in the same tick only occurs if `lastSeen ≥ endsAt` was stored; the test crafts that state to prove the order (gap, then completion).

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.8-01..04 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** A running session now pauses while Chrome is closed or the PC sleeps (FR-7, AD-4 step 1). The tick's first step checks `now − lastSeen > 45 000` while `running`. If so, it moves `session.endsAt` forward by the gap and sets `session.resumed = true`. If a warning exists, it clears it and emits `hideAll`, then `checkActiveTab`. Only then is `lastSeen` set. Breaks, idle and choice are never moved, and completion still adds exactly `lengthMin` on the local day it ends. The running HUD shows the muted line «Fortsatte etter pause i Chrome» while `session.resumed` is true. The remaining time and the tab title keep deriving from the shifted `endsAt`.

**Files changed:**
- `extension/core/reduce.js` -- `GAP_LIMIT_MS` and the gap step in `runTickSteps`.
- `extension/pages/app/hud.js` -- running HUD `note` for resumed sessions.
- `tests/reduce.test.js` -- `seenAt` helper for tests that assume a recent heartbeat; new gap section (boundaries, two gaps, gap + completion, warning, startup, break/idle/choice, midnight).
- `tests/queue.test.js` -- recent `lastSeen` in one completion fixture.
- `tests/hud.test.js` -- resumed / not-resumed HUD tests.
- `test-setup/manual-test-plan.md` -- MT-1.8-01..04.

**Review findings:** 18 (high 0, medium 0, low 12, false 6).
- **Patched (4 low):** the startup test renamed to make clear it covers reducer-only behaviour; MT-1.8-01 line placement; recording steps in MT-1.8-01/02/04; Modern Standby assumption in MT-1.8-02.
- **Deferred (1 low):** the queue runs `checkActiveTab` twice on startup after a gap with a warning. This is a pre-existing queue pattern and harmless.
- **Rejected:**
  - Stale display after waking: at most one heartbeat.
  - Up to 30 s shift per resume, raised by two layers: this is the AC formula.
  - Clock jumps, raised by two layers: the AD-4 wall-clock design.
  - Heartbeat jitter: the threshold is fixed by the story.
  - Near-duplicate test: harmless.
  - False: stale `lastSeen` at `startSession`, raised by two layers (the queue ticks first); the crafted gap + completion state is by construction; missing shell tests (the shell is unchanged and already pinned); no test for Chrome closed past the original end (the midnight test covers it); no upper bound on a gap (intended).

**Follow-up review recommended: false** -- patched entries: high 0, medium 0, low 4.

**Verification:** `npm test` -- 276 pass, 0 fail (265 before this story). Matrix audit: every I/O row is covered by a passing test in `tests/reduce.test.js` or `tests/hud.test.js`.

**Residual risks:**
- MT-1.8-01..04 have not been run in real Chrome.
- On Modern Standby laptops, sleep may not stop the heartbeat, so no gap is detected.
- After a wake, the HUD may briefly show the un-shifted countdown until the first alarm tick.
