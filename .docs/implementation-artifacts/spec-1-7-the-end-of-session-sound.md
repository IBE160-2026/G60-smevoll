---
title: 'Story 1.7: The end-of-session sound'
type: 'feature'
created: '2026-12-08'
baseline_revision: '344b66f7db2e2347a0f28ffc53d265b97f190a27'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The reducer already emits `playSound { sound: 'end' }` at session and break end (45 s rule, `settings.sound`), but the shell's `playSound` handler only logs, there is no offscreen document, and `shared/messages.js` has no offscreen message type, so no sound is ever heard. Story 1.7 in `.docs/planning-artifacts/epics.md` (lines 479–521) defines the missing pieces.

**Approach:** Add `OFFSCREEN_PLAY_SOUND` to `shared/messages.js`; add `extension/shell/sound.js` (ensure one offscreen document + send the play message, all failures caught and logged); wire it as the `playSound` handler; add `extension/pages/offscreen/offscreen.html` + `offscreen.js` that play `end` as one short, calm Web Audio tone; unit-test; extend the manual test plan.

## Boundaries & Constraints

**Always:**
- `shared/messages.js` exports `OFFSCREEN_PLAY_SOUND = 'playSound'` beside `OFFSCREEN_TARGET = 'offscreen'`. `shell/sound.js`, `shell/background.js` and `pages/offscreen/offscreen.js` use these constants, never the string literals.
- `shell/sound.js` exports `ensureOffscreen()` and `playSound(sound)` (plus `OFFSCREEN_PATH = 'pages/offscreen/offscreen.html'`). `ensureOffscreen` calls `chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })` and only if the result is empty calls `chrome.offscreen.createDocument({ url: OFFSCREEN_PATH, reasons: ['AUDIO_PLAYBACK'], justification })`. Overlapping calls share one in-flight promise (same pattern as `focusApp` in `shell/effects.js`), so two calls in a row create at most one document. `playSound` awaits ensure, then `await chrome.runtime.sendMessage({ target: OFFSCREEN_TARGET, type: OFFSCREEN_PLAY_SOUND, sound })`. Every failure (getContexts, createDocument, sendMessage rejection, or a reply that is not `{ ok: true }`) is caught and `console.error`-logged; `playSound` never throws or rejects.
- `shell/effects.js` `HANDLERS[EFFECTS.playSound]` = `(effect) => playSound(effect.sound)`; file header comment updated (focusApp and playSound do real work).
- `pages/offscreen/offscreen.html`: minimal document, `<script type="module" src="offscreen.js">`, no inline script. `offscreen.js` registers one `chrome.runtime.onMessage` listener: messages that are not objects with `target === OFFSCREEN_TARGET` return `false` without replying; with the target and `type === OFFSCREEN_PLAY_SOUND` and `sound === 'end'` it plays the tone and replies `{ ok: true }` (`{ ok: false }` if Web Audio throws, error logged); other target messages reply `{ ok: false }`. Imports only `../../shared/messages.js`. Never touches `chrome.storage`.
- The `end` tone: one sine oscillator (single pitch, about 520–660 Hz), gain envelope from ~0.0001 up to at most 0.25 in ≤ 30 ms, exponential decay to ~0.0001, oscillator stopped at ≤ 0.8 s after start. No audio file, no note sequence/chord/jingle. One `AudioContext` created lazily and reused (resumed if suspended). Tone logic in an exported pure-ish function `playEndTone(ctx)` so a fake AudioContext can test it.
- `background.js` keeps ignoring `target: 'offscreen'` messages (no reply, returns `false`).

**Never:** No audio in `pages/app/`, the overlay or any page except offscreen. No `chrome.notifications`, `chrome.action.setBadge*`, popup, tab/window creation or activation on completion (the existing `focusApp` effect is only emitted for `openApp`/icon). No reducer changes (the rule already exists; tests may be added). No manifest change (the `offscreen` permission exists; no `web_accessible_resources`). No warning sound (Story 4.2). No changes to `sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| No document yet | getContexts → `[]` | createDocument once with url `pages/offscreen/offscreen.html`, reasons `['AUDIO_PLAYBACK']`; then sendMessage `{ target: 'offscreen', type: 'playSound', sound: 'end' }` | — |
| Document exists | getContexts → `[{…}]` | no createDocument; message sent | — |
| Two calls in a row | `playSound('end')` twice without awaiting | createDocument called at most once; two messages sent | — |
| Create fails | createDocument rejects | no message sent; resolves | `console.error` once |
| Send fails | sendMessage rejects or replies `{ ok: false }`/undefined | resolves | `console.error` |
| Offscreen gets foreign message | `{ type: 'startSession' }` or `{ target: 'other' }` | returns `false`, no reply, no tone | — |
| Offscreen gets play | `{ target: 'offscreen', type: 'playSound', sound: 'end' }` | one oscillator started and stopped ≤ 0.8 s later, reply `{ ok: true }` | throws → `{ ok: false }` |
| Sound off | `settings.sound` false, session end on time | no `playSound` effect; state identical to the sound-on run | — |
| Late | detected 45 001 ms after `endsAt` / `breakEndsAt` | no `playSound` effect; break → `idle`, nothing starts | — |

</intent-contract>

## Code Map

- `extension/core/reduce.js:31-32,98,107` -- read-only: `SOUND_LATE_LIMIT_MS = 45000`; `completeSession` pushes `playSound('end')` before `hideAll`/`checkActiveTab`; `endBreak` pushes it alone. Already tested in `tests/reduce.test.js:275-370,463-485,536-547` (45 000 plays / 45 001 silent / sound off, session and break).
- `extension/core/effects.js` -- `EFFECTS.playSound`, `playSound(sound)` → `{ type, sound }`. Read-only.
- `extension/shell/effects.js` -- `HANDLERS` (playSound is `notBuilt`), `focusApp` in-flight sharing pattern to copy, `runEffects` already catches handler errors.
- `extension/shell/queue.js` -- awaits `runEffects` after save/arm; a never-rejecting `playSound` keeps the queue moving.
- `extension/shell/background.js:8,38-40` -- imports `OFFSCREEN_TARGET`, ignores offscreen-target messages before intent check.
- `extension/shared/messages.js:31-32` -- add the type constant next to `OFFSCREEN_TARGET`.
- `spike/background.js:216-230`, `spike/offscreen.js` -- proven spike of getContexts/createDocument/AudioContext; port the pattern, not the chord (the end tone must be a single tone).
- `extension/pages/offscreen/.gitkeep` -- replace with real files.
- `tests/effects.test.js:30-35` -- "log-only handlers" loop includes `playSound`; remove it from that list and test the real handler with a stubbed `chrome`. `tests/focusApp.test.js` -- chrome-stub style to follow. `tests/contracts.test.js:24-29` -- extend for the new constant. `tests/background.test.js:138` -- offscreen ignore test. `tests/dependencies.test.js` -- must keep passing (offscreen.js → `../../shared/messages.js` is legal).
- `extension/pages/app/hud.js:60` -- «Økta er ferdig · Focus App» title already exists (Story 1.5); no change.
- `test-setup/manual-test-plan.md` -- Norwegian, `### MT-<story>-NN — title`, **Krav**, **Steg**, **Forventet resultat**; append `## Story 1.7: Lyden når økta er ferdig`.

## Tasks & Acceptance

**Execution:**
- `extension/shared/messages.js` -- add `OFFSCREEN_PLAY_SOUND` -- one message contract.
- `extension/shell/sound.js` -- new: `OFFSCREEN_PATH`, `ensureOffscreen`, `playSound` per Always -- all offscreen logic in one place.
- `extension/shell/effects.js` -- real `playSound` handler, header comment.
- `extension/pages/offscreen/offscreen.html`, `extension/pages/offscreen/offscreen.js` -- new; delete `.gitkeep` -- the only audio player.
- `tests/sound.test.js` -- new: every shell-side matrix row with a stubbed `chrome` (getContexts/createDocument/sendMessage), the in-flight sharing case, constants used.
- `tests/offscreen.test.js` -- new: import `offscreen.js` with a stubbed `chrome.runtime.onMessage` capturing the listener and a fake `AudioContext`; foreign messages ignored, play replies `{ ok: true }` with one oscillator, stop ≤ 0.8 s, peak gain ≤ 0.25; source contains no `chrome.storage`, no `'offscreen'`/`'playSound'` literals, no `new Audio(`/audio file extension. Also assert no file under `extension/pages/app/` or `extension/overlay/` contains `AudioContext` or `new Audio(`.
- `tests/effects.test.js`, `tests/contracts.test.js` -- update as in Code Map; effects test: the handler calls `playSound` → sendMessage with the effect's sound.
- `tests/reduce.test.js` -- add: session completion with sound off yields the same `state` as with sound on (only the `playSound` effect differs); break end late yields `idle` with no `session`.
- `test-setup/manual-test-plan.md` -- MT-1.7-01 sound at session end with VS Code in front, -02 sound at break end, -03 no sound with `sound` off (set via `chrome.storage.local` in the service-worker console), -04 title change with the tab hidden and no focus move/badge/notification, -05 late break end silent (Chrome closed past the break end).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given Chrome with the extension and VS Code in front, when a session ends on time, then one short calm tone plays once, the Focus App tab title (if open) becomes «Økta er ferdig · Focus App», and focus, tabs and windows are unchanged with no notification, badge or popup (MT-1.7-01/04).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 18 findings — high 0, medium 0, low 13, false 5, maybe-false 0
- findings:
  - `[low]` `[reject]` (blind) offscreen replies `{ ok: true }` without awaiting `resume()`, so a silent tone may be reported as played — an `AUDIO_PLAYBACK` offscreen context needs no gesture (spike Q1) and a tone scheduled on a suspended context plays on resume; the only loss is a log line. The fix adds an async reply path and state branches.
  - `[low]` `[reject]` (blind) the document may close between `getContexts` and `sendMessage`, and `createDocument` may fail with "already exists" — the window is milliseconds against a 30 s idle close, and one service worker plus the shared in-flight promise prevents a parallel create. A retry branch adds complexity for a rare case.
  - `[low]` `[reject]` (blind) sound name `'end'` is a literal in both `core/reduce.js` and `offscreen.js` — `core/` may not import `shared/` (dependency table); a shared constant needs a new public surface and a contract test for a value the story fixes as `end`.
  - `[low]` `[patch]` (blind) the "other target messages" test checks `contexts.length`, which cannot see a tone on the reused context — it now counts oscillators across all contexts.
  - `[low]` `[patch]` (blind) offscreen tests leak `globalThis.chrome`/`AudioContext` — an `after()` hook now restores them.
  - `[low]` `[patch]` (blind) the retry after a failed ensure is untested — added a `tests/sound.test.js` case: first create rejects, the next play creates the document and sends.
  - `[low]` `[reject]` (blind) the late break test repeats the 45 s test, and there is no break sound-off state-parity test — the duplicate is harmless; break end with sound off already asserts `effects: []`, and `endBreak` touches no state that depends on `sound`.
  - `[low]` `[patch]` (blind) the manual plan depends on timing in MT-1.7-01 and has no case for a tone after the document closed by itself — MT-1.7-01 now prepares the console command first and adds step 5 (after more than one minute `getContexts` returns `[]` and the next session end still plays).
  - `[low]` `[patch]` (blind) the effects test deletes `chrome` instead of restoring it and does not assert that no document is created — it now restores the previous value and asserts `createDocument` was not called.
  - `[low]` `[reject]` (edge) a `resume()` rejection or pending resume still replies `{ ok: true }` — same root cause as the first blind row; rejected there.
  - `[low]` `[reject]` (edge) a cached `AudioContext` in state `closed` stays silent — nothing in the code calls `close()`, and Chrome does not close a context when the audio device changes; the guard covers a state that was not shown to occur.
  - `[low]` `[reject]` (edge) `createDocument` reports "already exists" after `getContexts` returned none — same root cause as the second blind row.
  - `[low]` `[reject]` (edge) the document closes before `sendMessage`, with no retry — same root cause as the second blind row.
  - `[low]` `[reject]` (edge) the awaited `playSound` delays `hideAll`/`checkActiveTab` — both are log-only in Epic 1; `createDocument`/`sendMessage` settle quickly and every failure is caught. Fire-and-forget would let effects run unordered, against AD-19.
  - `[low]` `[patch]` (verification-gap) the `resume()` rejection path is untested — added an offscreen test: a rejected resume logs one error, the tone is still scheduled, and the reply is `{ ok: true }`.
  - `[false]` `[reject]` (intent) "calm and audible" and the real Chrome path are checked only with fakes — hearing cannot be unit-tested; MT-1.7-01/02 cover it by design, and the story asks for manual cases.
  - `[false]` `[reject]` (intent) the UI text «Økta er ferdig · Focus App» is not tested by this diff — `tests/hud.test.js:80,369` already assert it, and the story reuses the Story 1.5 title unchanged.
  - `[low]` `[patch]` (intent) the no-audio scan covers only `pages/app` and `overlay` — it now scans all of `pages/` except `pages/offscreen/`, plus `overlay/`.

## Design Notes

- The offscreen document replies `{ ok: true }` so `sendMessage` resolves cleanly instead of rejecting with "message port closed"; the background listener returns `false` for offscreen-target messages, so only the offscreen reply counts.
- Chrome closes an `AUDIO_PLAYBACK` offscreen document after ~30 s of silence, so `ensureOffscreen` checks `getContexts` on every play instead of caching a flag.
- Tone sketch: `o.frequency.value = 587; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.start(t); o.stop(t + 0.65);`

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.7-01..05 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** The end-of-session sound now plays (FR-4, FR-5, FR-6, AD-11, AD-12, AD-19). `shared/messages.js` exports `OFFSCREEN_PLAY_SOUND`. The new `shell/sound.js` checks for an offscreen document with `getContexts`, creates `pages/offscreen/offscreen.html` (`AUDIO_PLAYBACK`) only if none exists (overlapping calls share one in-flight promise), and sends `{ target, type, sound }`. Every failure is logged and the call never rejects. The `playSound` effect handler calls it. The new offscreen document plays `end` as one 587 Hz sine tone (peak 0.2 after 20 ms, decayed by 0.6 s, stopped at 0.65 s) on one reused `AudioContext`, ignores foreign messages and never touches storage. The reducer's 45 s and sound-off rules (Story 1.2) were unchanged; tests were added. The tab title is unchanged from Story 1.5.

**Files changed:**
- `extension/shared/messages.js` -- `OFFSCREEN_PLAY_SOUND`.
- `extension/shell/sound.js` -- new: ensure the offscreen document, then send the play message.
- `extension/shell/effects.js` -- real `playSound` handler.
- `extension/pages/offscreen/offscreen.html`, `offscreen.js` -- new: the only audio player (`.gitkeep` removed).
- `tests/sound.test.js`, `tests/offscreen.test.js` -- new; `tests/effects.test.js`, `tests/contracts.test.js`, `tests/reduce.test.js` -- updated.
- `test-setup/manual-test-plan.md` -- MT-1.7-01..05.

**Review findings:** 18 (high 0, medium 0, low 13, false 5).
- **Patched (7 low):** oscillator-based no-tone test, offscreen test global cleanup, retry after a failed create, MT-1.7-01 timing and a case for the document closing by itself, effects test restore and no-create assertion, resume rejection test, no-audio scan across all pages.
- **Deferred:** none.
- **Rejected:** unawaited `resume()` reply, plus the same issue from the edge layer (rare, costs only a log line); close/create race between ensure and send, plus its two edge rows (millisecond window, single worker); the `'end'` literal (core may not import shared); duplicate late-break test and missing break parity test; closed `AudioContext` (never closed); awaited `playSound` order (AD-19 ordering, log-only followers). False: hearing is checked only manually, which is by design; the title is already tested in `hud.test.js`.

**Follow-up review recommended: false** -- patched entries: high 0, medium 0, low 7.

**Verification:** `npm test` -- 265 pass, 0 fail (263 before the review patches). Matrix audit: every I/O row is covered by a passing test in `tests/sound.test.js`, `tests/offscreen.test.js` or `tests/reduce.test.js`.

**Notes on the run:** the implementation subagent wrote and committed a session log in `.logs/` against the run rules. That commit was undone with `git reset --soft` before review, and the log file and `issues.md` change were discarded. The review patches were applied by the orchestrating agent instead of the implementation subagent.

**Residual risks:**
- MT-1.7-01..05 have not been run in real Chrome. Pitch, loudness and whether the tone sounds calm still need to be judged by ear.
- The Story 1.5 shortcut detects a session end at the next heartbeat (up to 30 s), close to the 45 s sound limit.
