---
title: 'Story 3.2: Pick the next building'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '48b178634363b8d54792755ea2480b814e9f419c'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.2 in `.docs/planning-artifacts/epics.md` (FR-16, AD-1, AD-2, AD-11, AD-13, UX-DR2, UX-DR10, UX-DR22, UX-DR24, NFR-6): `pickBuilding` is still in `NOT_BUILT`, so every city is Stabbur-only. There is no Byggvelger in the HUD.

**Approach:** Build `pickBuilding` in the reducer, add the Byggvelger fieldset and the lock note to the Byen HUD, and keep the island and HUD gold from animating on a pick change. Add a Story 3.2 section to the manual test plan.

## Boundaries & Constraints

**Always:**
- **Reducer:** `pickBuilding` leaves `NOT_BUILT`. It is accepted in all four phases. Checks, in this order:
  - `wrongPhase` while `progress[activeMode].pickLocked` is true.
  - `invalidPayload` unless the only payload field is `buildingType` and it is a number that is not NaN.
  - `outOfRange` when `buildingType` is not in `availableTypes(progress)` (0, 7, 2.5, Infinity).
  - Accepted: sets `progress[activeMode].pick` and returns no effects. Re-picking the stored type returns the input state object. Nothing else changes, even when `minutes` already covers the new requirement.
- **Decision D1 (payload name):** the field is `buildingType`, not `type`, because `type` is the message type in AD-11 (`{ type, ...payload }`). Same name as the overlay commands.
- **Picker visibility:** the picker shows iff `pickLocked === false`, phase ≠ `running` and `finished.length > 0`. So it is hidden in First use and while running.
- **Decision D2 (lock note):** when `pickLocked` is true, every HUD state except First use shows the note «‹Definite, capitalised› er låst til det står ferdig. Etterpå velger du neste bygg.», for example «Naustet er låst …». This covers running, idle, and also choice and break after a session that did not finish a building.
- **Picker markup:**
  - `<fieldset class="picker">` with `<legend>` «Velg neste bygg».
  - One `<label class="pick-row">` per type in `availableTypes` order, holding the radio (`name="pick"`, `value`, `data-pick`), `buildingThumbnail(type, 56)`, the display name and «· N min» in Mist Text.
  - Only the stored `pick` is `checked`.
- **Decision D3 (order):** the picker sits after the lead and before the actions. This follows the mockup's «finished» state.
- **Picker CSS:** the radio is visually hidden (absolute, opacity 0, not `display:none`). The row has a hairline border and 10px radius, and hover fills Raised Panel. The checked row gets a gold border on Raised Panel, and `:has(input:focus-visible)` shows the 2px gold focus ring on the row.
- **Binder:**
  - On a `change` of a pick radio, send `{ type: 'pickBuilding', buildingType: Number(value) }`.
  - **Decision D4 (rejected pick):** if the reply is not `ok`, or the send fails or throws, set every radio's `checked` back to the stored pick. Failures are logged.
  - When the markup is replaced while a pick radio has focus, focus moves to the newly checked radio, so keyboard picking keeps working across re-renders.
- **Decision D5 (no gold animation on a pick change):** when `pick` differs from the previously drawn pick, the HUD bar and the island ring draw the new gold width at once (`prevGold` = target) instead of growing it.
- The figure, bar, primary sub-lines and island already follow `p.pick` and update on the storage change. This is verified by tests only.

**Never:**
- No choice headline or carry-over copy and no gold outline (3.3). No streak (3.4).
- No changes to `place`, the forms, the overlay, schema, manifest or `shared/text.js`.
- `core/` must not import `shared/`. Pages may import `core/buildings.js` only.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected |
|---|---|---|
| Pick in idle/choice/break | unlocked, `{buildingType:5}` | `pick` 5, `ok`, `[]` effects |
| Locked | `pickLocked` true (incl. running) | `wrongPhase`, same state |
| Out of range | 0, 7, 2.5 | `outOfRange` |
| Bad payload | `'2'`, missing, `null`, NaN, extra field | `invalidPayload` |
| Carried minutes | minutes 70, pick 2 → 1 | finished, minutes unchanged |
| Start after pick | pick 5, `startSession` | `pickLocked` true, completion builds a 5 |
| Default pick | completion finishes type 2 | `pick` stays 2 |
| Demo mode | `activeMode: 'demo'` | only `progress.demo` changes |

</frozen-after-approval>

## Code Map

- `extension/core/reduce.js` -- remove `'pickBuilding'` from `NOT_BUILT`, add it to `ACCEPTED_IN` (all phases) and `PAYLOAD_FIELDS` (`['buildingType']`), and handle it in `reduceIntent` before the shared clone. Import `availableTypes`.
- `extension/core/buildings.js` -- `availableTypes` already exists; no change.
- `extension/pages/app/hud.js` -- in `hudModel`, add `picker` and `lock` to `base` and fill them. In `hudHtml`, render them. In `createHudView`, add the change listener, the reply resync, the focus restore and the pick-aware `animateGain`. Import `availableTypes` and `buildingThumbnail`.
- `extension/pages/app/islandView.js` -- track `lastPick`; on a pick change, set `prevGold = gold` with no `gainFrom`.
- `extension/pages/app/app.css` -- picker styles after the HUD internals block.
- `tests/reduce.test.js` -- update the `NOT_BUILT` list and the "unknownEvent beats" test, and add the matrix tests.
- `tests/hud.test.js` -- model and markup tests, plus binder tests. Extend its local `fakeDom` with `querySelectorAll('[data-pick]')`, change events and focus.
- `tests/islandView.test.js` -- a test that a pick change does not animate.
- `test-setup/manual-test-plan.md` -- `## Story 3.2: Velg neste bygg` (bokmål, MT-3.2-NN).

## Tasks & Acceptance

**Execution:**
- [x] `extension/core/reduce.js` -- the `pickBuilding` rules.
- [x] `tests/reduce.test.js` -- the matrix, plus the epics test list: pick accepted in idle, choice and break; rejected while locked, including running; out of range and bad payload; no finish on a pick change; start locks the new type; the default pick after a finish; only `progress[activeMode]` is written.
- [x] `extension/pages/app/hud.js` -- model, markup and binder per Always.
- [x] `extension/pages/app/app.css` -- picker styles.
- [x] `extension/pages/app/islandView.js` -- D5.
- [x] `tests/hud.test.js`, `tests/islandView.test.js` -- visibility per state, the six rows and thumbnails, the checked row from storage, lock note texts, change → send, rejected → resync, focus restore, D5, the order test including the picker, and no `style=`.
- [x] `test-setup/manual-test-plan.md` -- cases for picking by mouse and keyboard, the island moving with the pick, the picker hidden while running and in First use, and the lock note after a stop.

**Acceptance Criteria:**
- Given idle with `finished:[2]`, `pick:5`, `minutes:15` and unlocked, when the HUD renders, then it shows «Fyr under bygging», «15» «/ 300 min», the primary sub «+25 min til fyret», and a picker with Fyr checked.
- Given idle with `pickLocked` true and pick 2, when the HUD renders, then there is no picker and the note reads «Naustet er låst til det står ferdig. Etterpå velger du neste bygg.».

## Verification

**Commands:**
- `npm test` -- expected: every test passes.

**Manual checks:**
- Run MT-3.2 in Chrome.

## Implementation Notes

- Planning ran without the human (autonomous session): Checkpoint 1 was auto-approved and the spec (about 1650 tokens) was kept whole. D1–D5 are decisions taken here, not answers from the human.
- `reducePick` runs the lock check before the generic payload check, so a locked pick with a bad payload gets `wrongPhase` (rule order from Story 1.2).
- The lock note is `<p class="note lock-note">`, placed after the actions and before the other note, as in the mockup's idle state.
- The radio covers the whole row (`inset: 0`, opacity 0), so a click anywhere on the row hits it. Under forced colors the checked row gets a `Highlight` outline (review patch).
- D4: a rejected or failed pick also puts focus back on the stored radio when a pick radio had focus (review patch).
- D5 resets on each visit, so the normal grow-in at the start of a visit still happens.
- MT-3.2-06 sets `settings.lengthMin = 1` in storage for a 1-minute session and sets it back to 25 afterwards.
- `npm test`: 550 pass, 0 fail. MT-3.2 not yet run in Chrome.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| BH-1: checked row invisible under forced colors (radio opacity 0, border/background overridden) | medium | patch | Confirmed: no `forced-colors` rule; NFR-6. Direct CSS addition with an outline in `Highlight`. |
| BH-2: D4 resync resets `checked` but not focus | low | patch | Confirmed in `resyncPick`; the next arrow key moves from the rejected row. Direct fix: focus the checked radio when a pick radio had focus. |
| BH-3: choice lead «… til du har valgt» reads as if picking ends the reminder | low | reject | Pre-existing copy; Story 3.3 rewrites the choice HUD (headline and carry-over line). Noted for the user. |
| BH-4: lock note in the very first session (running, nothing finished) is untested | low | patch | D2 covers running explicitly, so the text is intended; only the test is missing. |
| BH-5: the whole HUD (aria-live polite) is rebuilt on every pick, so screen readers may re-announce it | maybe-false | reject | Same pattern as every other HUD change since 1.5. Would need a screen reader run to settle; in-place updates add complexity. Noted for the user (MT). |
| BH-6: MT-3.2-06 needs a full 25-minute session | low | patch | Direct MT text fix: the fixture sets `settings.lengthMin = 1`. |
| BH-7: no reducer test for demo active with `progress.demo.pickLocked` true | low | patch | Direct test addition; proves the lock is read from the active mode. |
| BH-8: binder test calls `mock.timers.reset()` mid-test | false | reject | Same pattern as the existing «a failing send is only logged» test: `setup()` enables mock timers, which must be reset before the second `setup()`. No hidden coupling. |
| BH-9: `picker: null` in First use and the `running` check in `pickerModel` are redundant | low | reject | Harmless defensive code that mirrors the spec's visibility rule; no named harm. |
| BH-10: the review diff leaves out the spec and sprint-status | false | reject | Deliberate: the spec is the claims file, read only by the edge-case layer. |
| ECH-1: an open reminder keeps the old `nextBuildingType` after a pick in choice | low | reject | In choice every `pageShown` on a blocked host (including tab activation) resends `reminderCommand` with the current pick, so the reminder is fresh whenever its tab is viewed. |
| ECH-2: reducer accepts a pick before the first building (initial `pickLocked` false) | low | reject | The frozen rule allows any phase while unlocked; no UI path sends it (the picker is hidden in First use). |
| ECH-3: missing or non-boolean `pickLocked` is treated differently by reducer and HUD | false | reject | `initialState` and every write set a boolean; no path stores another value. |
| ECH-4 / ECH-5: fast arrow picks may briefly re-render an older pick, or a stale rejection resyncs | low | reject | The shell queue is serialised and storage round trips are milliseconds; the final state is always the last accepted pick. A sequence-id guard adds complexity for a transient flicker. |
| ECH-6: `goldPick` is stale after a break (bar null) | low | reject | The only effect is that the first idle render after the pick change draws gold at once, which is what D5 wants anyway. |
| ECH-7: a non-numeric radio value sends a malformed message | false | reject | Values are rendered from `availableTypes` numbers; a NaN would be rejected and resynced. |
| VG: no verification gaps | — | — | The verification-gap layer reported none. |
