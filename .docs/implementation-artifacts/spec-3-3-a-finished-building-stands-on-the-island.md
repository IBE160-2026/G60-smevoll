---
title: 'Story 3.3: A finished building stands on the island'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '8afec2bc76cb18559fd893807378c5aca07e11ce'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.3 in `.docs/planning-artifacts/epics.md` (FR-4, FR-15, FR-16, AD-6, AD-13, UX-DR6/7/9/10/22, NFR-5, NFR-6): a completion that finishes a building still shows «Økta er ferdig» with no carry-over line, the island marks nothing as new, and the ring keeps a seen part after new finishes.

**Approach:** Add the «Building finished» HUD state, one gold outline per building finished since the visit baseline, and the "all minutes are new" rule in `progressParts`. Cover the completion loop for other types with tests and add MT-3.3 cases.

## Boundaries & Constraints

**Always:**
- **Finished state:** in `choice` with `lastChoice.finishedTypes.length ≥ 1`, the HUD `phase` is `finished`.
  - Headline: 1 entry → «Bygg ferdig, velg neste»; ≥2 → «N bygg står ferdig: a, b og c» (indefinite names joined like `joinDomains`).
  - Lead: the carry-over line, N = `progress.minutes`: «Det har fått plass på øya. N minutter gikk videre til neste bygg.», «1 minutt …» for 1, only «Det har fått plass på øya.» for 0.
  - Picker (3.2), primary «Ny økt» (sub «+L min til ‹definite pick›»), secondary «Ta pause · B min».
  - Note: «Blokkerte sider viser en påminnelse til du har valgt.» (Story 2.7 copy, unchanged).
- **Decision D1 (compact finished HUD):** the finished state shows no figure, bar or gain note, as in the mockup's `#finished`. The ring still shows progress, and this keeps the panel from growing past ~800px with the picker.
- **Decision D2 (reminder line placement):** in the finished state the reminder line is the bottom `note`, after the actions, not next to the picker. This keeps «til du har valgt» away from «Velg neste bygg» (3.2 review note BH-3). The choice-waiting state keeps it as the lead.
- `choice` with `finishedTypes` `[]`, missing, or `lastChoice` null keeps the 1.5 «Økta er ferdig» state.
- **Outlines:** `islandSvg` draws one `<ellipse class="finished-outline">` (stroke Live Gold, 3px with `vector-effect="non-scaling-stroke"`, no fill) for each index `i` with `seen.finishedCount ≤ i < finished.length`. A missing seen counts as 0. Not animated, and the same under reduced motion. Byen's visit baseline already keeps the outlines for the whole visit and drops them on the next one.
- **Decision D3 (outline position):** on the tile top, drawn right after the tile and before its building. For Brygge, it is drawn around the pier position just before the pier.
- **Ring and bar:** when `finished.length > seen.finishedCount`, `progressParts` returns `newOn = minutes` and `seenOn = 0`. Otherwise it is unchanged. `newMinutes` and the gain note are unchanged; they already follow the epic formula.
- Break and idle already show the picker while unlocked; this is covered by tests only.

**Never:**
- No confetti, glow, sound, badge, praise or animation on finishing. No streak (3.4).
- No changes to the reducer logic, `place`, the forms, the overlay, the schema or `shared/text.js`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected |
|---|---|---|
| Naust | pick 2, 110 + 25 | `finished` +[2], minutes 15, `finishedTypes` [2] |
| Four in a row | pick 1, 50 + 240 | [1,1,1,1], 50 |
| Exact | pick 6, 335 + 25 | [6], 0 |
| Nothing | 0 + 25 on 1 | `finishedTypes` [], still locked |
| One finished | choice, [2], minutes 15 | «Bygg ferdig, velg neste», «… 15 minutter gikk videre …» |
| Several | [1,2,1] | «3 bygg står ferdig: stabbur, naust og stabbur» |
| Carry 1 / 0 | minutes 1 / 0 | «1 minutt gikk …» / first sentence only |
| Outlines | finished 4, seen.finishedCount 2 | 2 ellipses (indexes 2, 3) |
| Seen ≥ length | seen 4, finished 4 | 0 ellipses |

</frozen-after-approval>

## Code Map

- `extension/pages/app/hud.js` -- `hudModel` `case 'choice'`: branch on `snapshot.lastChoice?.finishedTypes`. Reuse `joinDomains`, `buildingName(t, 'indefinite')` and `start('Ny økt')`. `hudHtml` needs no change (it renders the lead, picker, actions and note in this order).
- `extension/pages/shared/island.js` -- `progressParts` (new-finish rule). `islandSvg` tile loop and the `piersAfter` loop: emit outlines using `seenParts(data.seen)`, `hex` geometry (`R`, `SQ`) and `C.gold`.
- `extension/pages/app/islandView.js`, `visit.js` -- no change (the key already includes `seen`).
- `extension/core/reduce.js` -- no change. `completeSession` already loops.
- `tests/reduce.test.js` -- add the Naust and Brygge completion tests, plus `pickLocked` false after a finish of another type.
- `tests/hud.test.js` -- finished state, several, carry 0/1/N, order, `lastChoice` null fallback, break and idle pickers, idle gain note after unseen finishes.
- `tests/island.test.js` -- outline count, indexes, reduced motion, Brygge, `progressParts` new-finish rule.
- `test-setup/manual-test-plan.md` -- `## Story 3.3: Et ferdig bygg står på øya` (bokmål, MT-3.3-NN).

## Tasks & Acceptance

**Execution:**
- [x] `tests/reduce.test.js` -- completion tests from the matrix.
- [x] `extension/pages/shared/island.js` -- `progressParts` rule and outlines.
- [x] `tests/island.test.js` -- outline and parts tests.
- [x] `extension/pages/app/hud.js` -- finished state per Always.
- [x] `tests/hud.test.js` -- HUD tests.
- [x] `test-setup/manual-test-plan.md` -- one finished, several in one completion, carry-over 0/1/N, outlines after a hidden-tab completion, gone on the next visit, picker through the break into idle.

**Acceptance Criteria:**
- Given choice with `finished:[2]`, `pick:2`, `minutes:15`, `lastChoice {25,[2]}`, when the HUD renders, then it shows the headline, the carry-over line, the picker with Naust checked, «Ny økt» «+25 min til naustet», «Ta pause · 5 min», and the reminder note last.
- Given idle, `finished:[1,1]`, `minutes:15`, seen `{0, 50}`, when Byen renders, then the island has 2 outlines, the ring gold is all 15 minutes, and the gain note reads «+85 min siden sist».

## Verification

**Commands:**
- `npm test` -- expected: every test passes.

**Manual checks:**
- Run MT-3.3 in Chrome.

## Implementation Notes

- Outline geometry: ellipse rx = 0.86·R, ry = 0.86·R·SQ, centred on the tile top (or the pier midpoint for Brygge); `indexAt` maps a tile key to its `finished` index.
- Two Story 3.2 HUD tests used `choice` with `finishedTypes: [2]` and expected «Økta er ferdig» and a figure; they now assert the finished state (figure checked in idle instead), and the D5 binder test's last step uses idle.
- `tabTitle` in choice still reads «Økta er ferdig · Focus App» (not covered by the spec).
- MT-3.2-06 step 2 expectation updated to point at the new finished state.
- Planning ran without the human (autonomous session): Checkpoint 1 was auto-approved and the spec (about 1650 tokens) was kept whole. D1–D3 are decisions taken here, not answers from the human.
- Review: one pass; 4 small patches (two `progressParts` tests that pin the new rule, two MT text fixes); nothing deferred.
- `npm test`: 567 pass, 0 fail. MT-3.3 not yet run in Chrome.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| BH-1: «Det har fått plass på øya.» stays singular under a plural headline («De» would be correct) | low | reject | Real grammar issue, but the epic AC says "followed by the same carry-over line"; changing it edits the frozen copy. Noted for the user. |
| BH-2: the single and multi headlines differ (no «velg neste» in the plural one) | false | reject | Both texts are verbatim from epics.md and EXPERIENCE.md. |
| BH-3: `joinDomains` is reused for building names | low | reject | Generic join helper; the name is the only issue and no caller diverges. |
| BH-4: the `?? 'bygg'` fallback for an unknown finished type is untested | low | reject | Unreachable: `finishedTypes` holds only picks that passed `availableTypes`. |
| BH-5 / ECH-3: `lastChoice` is global, not per mode; `phase: 'finished'` is read only by tests | low | reject | Pre-existing (the 1.5 choice gain already reads the global `lastChoice`); demo mode does not exist until Epic 5, which owns mode switching. `phase` labels the model like the existing `firstUse`. |
| BH-6: no page-level test that outlines survive `markSeen` while visible | false | reject | `islandView` passes `visit.seenFor()` (unchanged), whose baseline-per-visit behaviour is covered by the 1.6 visit/islandView tests; the outline reads that same `seen`. |
| BH-7: later tiles may hide the outline | false | reject | The ellipse (0.86·R, 0.86·R·SQ) lies inside its own hex top face (apothem 0.866·R), and hex top faces never overlap; only taller buildings in front can cross it, which is normal depth. |
| BH-8: the outline has no text alternative | low | reject | The HUD headline and the island alt text already name the finished buildings; the island is non-interactive by design (UX-DR). |
| BH-9: reducer tests miss multi-finish order, pick after Brygge, picks in break | false | reject | 50 + 240 → [1,1,1,1] exists (1.2), and break/idle picks are tested in 3.2. |
| BH-10: `progressParts` with minutes 0 after new finishes untested | low | patch | Direct test addition. |
| BH-11: MT intro «den er lik» has the wrong gender | low | patch | «Omrisset» is neuter; text fix. |
| BH-12: MT-3.3-06 step 3 leaves the gain note unspecified | low | patch | The note depends on the visit baseline; the step now switches tabs first and expects no note. |
| BH-13: the diff leaves out the spec and sprint-status | false | reject | Deliberate: the spec is the claims file for the edge-case layer. |
| ECH-1: negative `minutes` would print «-5 minutter» | false | reject | The reducer only adds session lengths and subtracts requirements while minutes ≥ requirement; no path stores a negative value. |
| ECH-2: tab title still «Økta er ferdig · Focus App» in the finished state | low | reject | Still true (the session is done) and not in the story's copy; noted for the user. |
| ECH-4: missing `seen` outlines every building | false | reject | `initialState` sets `seen {0,0}` and the spec defines missing as 0. |
| ECH-5: lock note in the finished state when `pickLocked` is true | false | reject | Every finish sets `pickLocked = false`, and only `startSession` (which leaves `choice`) locks it again. |
| VG-1: no test fails if `progressParts` reverts to the old rule; misleading test comment | medium | patch | Verified: all new inputs have `seen.minutes` below the new finishes' requirement. Added the MT-3.3-01 case (seen {1,134}) and fixed the comment. |
