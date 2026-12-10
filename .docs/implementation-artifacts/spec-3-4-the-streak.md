---
title: 'Story 3.4: The streak'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '54416e09ab9917c7f2fceae5daa6b8b8913d370f'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.4 in `.docs/planning-artifacts/epics.md` (FR-17, FR-18, AD-7, AD-16, UX-DR3/22/23, NFR-5, NFR-6): the reducer already stores `streakDates`, but nothing computes the streak and the top bar does not show it.

**Approach:** Add the pure `core/streak.js`, a small streak view in Byen's top bar that redraws on storage changes, at local midnight and on `visibilitychange`, plus reducer tests for the date rules and MT-3.4 cases.

## Boundaries & Constraints

**Always:**
- `streak(dates, today)`: if `today` is in `dates`, count consecutive calendar days ending today; else if yesterday is in `dates`, count those ending yesterday; else 0. Day steps use calendar arithmetic on `YYYY-MM-DD` (never ±24 h), so DST days count once. Tolerates unsorted and duplicate dates, never throws, imports only from `core/`.
- **Decision D1 (bad input):** a non-array `dates` gives 0; entries that are not valid `YYYY-MM-DD` strings are ignored; an invalid `today` gives 0.
- Top bar: `<p class="streak" id="streak">` after the nav, pushed right. Content `<strong class="streak-figure">N</strong> <span class="streak-label">dager på rad</span>`; «dag på rad» for N = 1. Figure Familjen Grotesk 700 24px in Frost Text; label body face in Mist Text. Not gold, not focusable, no click handler, no `aria-live`, no warnings or praise.
- Value: `streak(progress[activeMode ?? 'real'].streakDates, localDate(now))` with `now` the page clock.
- **Decision D2 (missing state):** a snapshot without a usable `progress[activeMode]` renders nothing (`:empty` hides the slot), not «0 dager på rad».
- Updates: every snapshot (storage `onChanged`), every `visibilitychange` (app.js already redraws), and a timer to the next local midnight (+1 s) that redraws the last snapshot and re-arms itself.
- Below 620px the streak takes its own row (`width: 100%`, no auto margin). It stays readable at 200% zoom.
- Reducer tests: a session started 23:50 and completed 00:15 (Oslo) adds the end date; `stopSession`, `abortSession` during a warning and the `countdownExpired`/tick warning abort add no date.

**Never:**
- No change to the reducer logic, the schema, `shared/text.js` or the HUD. No streak in the overlay. No tab-title change.

## I/O & Edge-Case Matrix

| Scenario | dates / today | Expected |
|---|---|---|
| Empty | [] / 2026-03-10 | 0 |
| Only today | [03-10] | 1 |
| Yesterday, not today | [03-08, 03-09] / 03-10 | 2 |
| Gap | [03-06, 03-08, 03-09, 03-10] | 3 |
| Two missing days | [03-07, 03-08] / 03-10 | 0 |
| Unsorted + duplicates | [03-10, 03-08, 03-09, 03-10] | 3 |
| Year boundary | [2026-12-31] / 2027-01-01 | 1; both dates → 2 |
| Leap day | [2028-02-28, 2028-02-29] / 2028-03-01 | 3 with 03-01 |
| DST | [2026-03-28, 03-29, 03-30]; [10-24, 10-25, 10-26] | 3 each |
| Bad input | null, ['x', 5], today 'x' | 0, ignored, 0 |

</frozen-after-approval>

## Code Map

- `extension/core/time.js` -- `localDate(now)`; reuse, no change.
- `extension/core/reduce.js` -- `completeSession` already adds `localDate(now)` in real mode; no change.
- `extension/core/streak.js` -- NEW `streak(dates, today)`.
- `extension/pages/app/streak.js` -- NEW `streakHtml(n)` and `createStreakView({ root, now = Date.now, setTimer, clearTimer })` returning `(snapshot) => void`; owns the midnight timer.
- `extension/pages/app/app.html` -- add the `#streak` slot in `.topbar` after `<nav>`.
- `extension/pages/app/app.js` -- push the streak view into `views` (`document.getElementById('streak')`).
- `extension/pages/app/app.css` -- `.streak`, `.streak-figure`, `:empty`, 620px rule.
- `tests/dependencies.test.js` -- already allows `core/streak.js`.
- `tests/appFrame.test.js` -- the "no later-story content" test bans `/streak/` and `/på rad/`; drop those two and assert the slot.
- `tests/app.test.js` -- fake `getElementById` needs `streak`.

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/streak.js` + `tests/streak.test.js` -- rule and matrix.
- [x] `tests/reduce.test.js` -- 23:50→00:15 completion; stop / abort / warning abort add no date.
- [x] `extension/pages/app/streak.js` + `tests/streakView.test.js` -- text, plural, empty, midnight re-render with mock timers.
- [x] `app.html`, `app.js`, `app.css`, `tests/appFrame.test.js`, `tests/app.test.js` -- wire and style.
- [x] `test-setup/manual-test-plan.md` -- `## Story 3.4: Dager på rad` (MT-3.4-NN): first session «1 dag på rad», unchanged after stop, update across midnight with the tab open, narrow window and 200% zoom.

**Acceptance Criteria:**
- Given first use, when Byen opens, then the top bar shows «0 dager på rad» on the right.
- Given `streakDates` gains today via storage, when `onChanged` fires, then the text updates without reload.
- Given the tab is open with «1 dag på rad» from yesterday only, when local midnight passes, then it still reads 1; one more midnight with no session, then 0.

## Verification

**Commands:**
- `npm test` -- expected: every test passes.

**Manual checks:**
- Run MT-3.4 in Chrome.

## Implementation Notes

- Planning ran without the human (autonomous session): Checkpoint 1 was auto-approved; D1 and D2 are decisions taken here, not answers from the human. Implemented directly in this session (no separate implementation subagent).
- `core/` may not use `Date` outside `time.js` (`dependencies.test.js`), so `streak.js` does calendar arithmetic on plain numbers (`isLeap`, `daysInMonth`, `dayBefore`).
- `theme.test.js` allows the grotesk only on listed selectors; `.streak-figure` was added (DESIGN.md: «the streak figure uses the same face at 24px»).
- `appFrame.test.js` banned `/streak/` and `/på rad/` as later-story content; those two patterns were dropped and a slot/CSS test added.
- The midnight timer lives in the streak view (`createStreakView`, injectable `now`/`setTimer`/`clearTimer`); it re-arms on every render, so a late-firing timer after sleep only redraws.
- Review patch: the midnight timer delay is capped at 60 s (`MAX_CHECK_MS`), so the date is re-checked at least once a minute; it still lands 1 s after midnight when timers are on time, and it catches up after sleep or a clock change (the Always rule's midnight timer, made robust).
- Review: one pass; 4 small patches (timer cap with a late-timer test, app-level onChanged test, MT-3.4-04 text, a clearer timer test); nothing deferred.
- `npm test`: 592 pass, 0 fail. MT-3.4 not yet run in Chrome.
- HUD height is unaffected (the streak is in the top bar). The tab title still reads «Økta er ferdig» in the finished state (carried over from 3.3, out of scope).

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| BH-1 / ECH-1: the midnight timer fires late after sleep or a clock change, and no `visibilitychange` follows, so the streak stays stale | medium | patch | Chrome timers can be delayed across sleep; capped the delay at 60 s so the date is re-checked each minute; test fires a timer two days late. |
| BH-2 / ECH-2: `nowrap` streak may overflow the fixed 64px top bar between 620 and 1000 CSS px | low | reject | Wordmark (~131px) + tabs (~200px) + streak (~112px) + gaps and padding ≈ 510px < 621px, also at 200% zoom on 1280px. Epic 4 adds «Innstillinger» (~100px), which then needs a re-check; noted as an open item. |
| BH-3: `app.js` wiring tested only for the first render | low | patch | Added an `app.test.js` case: `storage.onChanged` with today's date → «1 dag på rad», then back to 0. |
| BH-4: the 620px CSS test relies on rule order | low | reject | Test asserts exactly two `.streak` rules, so a third rule fails loudly rather than silently. |
| BH-5: «0 dager på rad» lacks context for screen readers | low | reject | Copy is fixed by UX (EXPERIENCE.md, epics AC); adding text changes the frozen copy. |
| BH-6: a timer is armed even with nothing to show; no teardown | low | reject | One cheap timer per tab, cleared before re-arming; the page never tears views down. |
| BH-7: MT-3.4-04 misses "turn off automatic time" and the before-midnight check | low | patch | Text fix. |
| BH-8: `24 * 3600e3 - 1000 + 1000` is confusing; no DST firing in the view | low | patch | Test rewritten around the per-minute checks; DST stays covered by `msToNextMidnight` 23/25 h cases. |
| BH-9: the import guard in `streak.test.js` misses side-effect/dynamic imports | false | reject | `dependencies.test.js` already checks every import form for `core/`. |
| BH-10: the diff leaves out the spec and sprint-status | false | reject | Deliberate: the spec is the claims file for the edge-case layer. |
| VG: no verification gaps | — | — | The verification-gap layer reported none. |
