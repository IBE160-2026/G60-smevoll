---
title: 'Story 3.1: All six buildings on the island'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 1
baseline_commit: 'dcb7f7cf239719bced743309521cae88013e87f4'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.1 in `.docs/planning-artifacts/epics.md` (FR-14, FR-15, AD-13, AD-20, UX-DR4–6, UX-DR11, UX-DR24, NFR-6): the island draws only the Stabbur. Other types draw nothing, and every building goes on a land slot. The overlay vignette already draws all six forms.

**Approach:**
- Port the five missing forms plane for plane from `overlay/overlay.js` into `pages/shared/island.js`.
- Replace `slotsFor` with a pure, prefix-stable `place(finished, pick)` that applies the type rules.
- Draw Brygge piers and their water tiles in a late pass.
- Export a thumbnail renderer for Story 3.2.
- Add parity tests between the two copies, and a Story 3.1 section in the manual test plan.

## Boundaries & Constraints

**Always:**
- **Forms:** `island.js` gets the overlay's `naust`, `vaaningshus`, `laave`, `fyr`, `brygge` planes and `SCAFFOLD` sizes unchanged. It also gets the palette tokens `ochre`, `ochreShade`, `windowLit` and `windowDark` from DESIGN.md. A comment in each file names the other copy, and the overlay's "Story 3.1 aligns…" sentence goes. `formBounds(t)` is non-null for 1–6 and null otherwise.
- **Thumbnail:** `export function buildingThumbnail(type, size = 56)` returns an `<svg>` string for the finished form only. It has `viewBox` fitted to `formBounds` with a small margin, `width`/`height` = `size`, `aria-hidden="true"` and `focusable="false"`, and no ids. It returns `''` for unknown types. The island and the thumbnail use the same `formSolid(type)`.
- **Placement:** `export function place(finished, pick)` is pure and DOM-free. It returns `finished.length + 1` entries `{ q, r, kind, water }`, where `water` is `[q, r]` for Brygge and `null` otherwise. Entry *i* depends only on `finished[0..i]`; the last entry is the site of `pick`. Each placement takes the first free candidate:
  - **Stabbur, Våningshus, Låve, or an unknown type:** free ISLAND land slots in today's `slotsFor` order (rings 0–2), then expansion tiles. Expansion tiles are ring k ≥ 3, in `ring(k)` order, not ISLAND keys, and not used or reserved.
  - **Naust:** shore `[0,2]`, then `[1,2]`, then the land-slot and expansion order.
  - **Fyr:** rock `[1,-2]`, then the land-slot and expansion order.
  - **Brygge:**
    - Candidates, in order: `[1,2]` with water `[2,1]`; `[0,2]` with water `[-1,3]`; then each land-slot or expansion candidate in order, paired with its first *diagonal* neighbour (in `DIRS` order, skipping `[0,1]` and `[0,-1]`) that is water. Decided by the human in review loop 1: a pier never reaches straight up or down on screen.
    - Water means not land, shore or rock in ISLAND, not used, and not reserved.
    - Its water key is reserved, so nothing ever builds there as land.
  - Shore and rock are only used by these rules. Shallow `[2,1]` is never land.
- **Drawing (`islandSvg`):**
  - Draw ISLAND, used expansion tiles as `land`, and every Brygge water key that is not an ISLAND tile as `shallow`, all in one y-order (each tile drawn once). Buildings and trees are drawn as today; trees go only on unused, non-site TREES keys.
  - **Pier depth (decided by the human in review loop 1):** each pier is drawn immediately after the later-drawn of its two tiles (its own tile and its water tile) in that y-order. So land behind it never covers it, and tiles, trees and buildings drawn later (in front) do cover it. Piers are not drawn on top of everything.
  - The pier sits at the midpoint between the tile and the water centres. It runs along world x when the water direction's screen `dx·dy > 0`, otherwise along world y (the planes with x and y swapped).
  - When `pick` is Brygge, the whole build-site group (lifted tile, ghost, clipped solid, scaffolding, `.lift`) is drawn at that same point in the order, in place of the pier. It stays a single `.lift` element, and the ring follows its centre.
  - Under-construction (UX-DR6) and reduced-motion behaviour stays as today for every type.
- **Text:** `islandAltText` and the city summary keep today's wording, which already handles any mix of types.
- **Manual test plan:** add `## Story 3.1: Alle seks byggene på øya` (bokmål, MT-3.1-NN, Krav / Steg / Forventet resultat). It has:
  - a fixture for the service-worker console that sets `progress.real` to `finished: [1,2,3,4,5,6]`, `pick: 5`, `minutes: 90`, `seen: { finishedCount: 6, minutes: 90 }`, `pickLocked: true`;
  - checks of the six forms, placement, the pier over the water and the text alternative;
  - a vignette case: for each `pick` 1–6, start a session, open a site from `test-setup/test-blocklist.md`, and compare the vignette with Byen.

**Never:**
- No reducer, `core/`, `shared/text.js`, schema, manifest, overlay behaviour or HUD changes.
- No picker UI (3.2) and no gold outline (3.3).
- No new texts.
- No `.logs/` writes and no `sprint-status.yaml` change.

## I/O & Edge-Case Matrix

| Scenario | Input | Expected |
|---|---|---|
| Fresh | `place([], 1)` | `[{0,0,land}]` |
| Stabbur-only (Story 1.6) | `place([1,1,1], 1)` | same tiles as `slotsFor(4)` today |
| Waterside | `place([2,6,5], 1)` | Naust `[0,2]`, Brygge `[1,2]` with water `[2,1]`, Fyr `[1,-2]`, site `[0,0]` |
| Second Brygge | `place([6], 6)` | site `[0,2]` with water `[-1,3]` |
| Second of each | `place([2,2,2,5,5], 6)` | the 3rd Naust and 2nd Fyr go to land slots; the Brygge site has a water key that is free and not ISLAND land |
| Stability | `place(f, p)` vs `place([...f, x], q)` | the first `f.length` entries are identical |
| 40 of each, and 40 mixed | — | 41 distinct `q,r`; no water key equals any tile or other water key; no tile is `[2,1]`; every water key is a diagonal neighbour (`dq ≠ 0`) |
| Pick change | `place(f, 1)` vs `place(f, 6)` | the first `f.length` entries are identical |

</frozen-after-approval>

## Code Map

- `extension/pages/shared/island.js` -- main change. Reuse `P`, `quad`, `gable`, `box`, `ring`, `DIRS`, `ISLAND`, `KIND`, `TREES`, `underConstruction`, `scaffold` and `ringMarkup`. Replace `FORMS` (1 only), `SCAFFOLD`, `slotsFor` and the slot logic in `islandSvg` (lines 317–351).
- `extension/overlay/overlay.js:141-281` -- source of the five forms; edit the comment only.
- `extension/pages/app/islandView.js` -- caller of `islandSvg` and the summary; no change expected.
- `tests/island.test.js` -- rewrite the `slotsFor` tests as `place` tests (matrix). `formBounds(2)` is no longer null. Add drawing tests: a Brygge pier after every land tile, no tree on a used or site tile, a site for each type, and the thumbnail.
- `tests/overlay.test.js:950` -- turn the Stabbur ghost-bounds parity test into a loop over types 1–6.
- `tests/buildings.test.js` -- already covers the table and the 18 names (AC 1); verify only.
- `test-setup/manual-test-plan.md` -- append the section (bokmål; follow the MT-1.6 fixture style at line 253).

## Tasks & Acceptance

**Execution:**
- [x] `extension/pages/shared/island.js` -- port the forms, add the palette tokens (including `doorDark: '#5c241b'` for the Naust door, the same as the overlay), `place`, `buildingThumbnail`, the late Brygge pass and the cross-reference comment.
- [x] `extension/overlay/overlay.js` -- update the cross-reference comment only (say the island also orients the Brygge pier by its water tile, which the vignette does not), and move `#5c241b` into a `doorDark` token in `C`, with the same value.
- [x] `tests/island.test.js` -- the matrix and drawing tests, including: pier depth (for `place([6,6,6], …)` the 3rd pier on `[-1,1]`/`[-2,2]` comes after both its tiles and before the tile `[-1,2]` in front); and a Brygge build site (`pick: 6`, fresh and after `[1,6,2]`) whose inner translate equals the midpoint offset, whose deck lean follows the dx·dy rule, and whose `ring-track` centre follows the offset.
- [x] `tests/overlay.test.js` -- parity for all six types: ghost bounds, and plane by plane the overlay `solid` polygons (projected points within 0.05, and fills) equal the polygons in `buildingThumbnail(type)`; scaffold posts match each type's `SCAFFOLD` w/d (extend the Stabbur post test).
- [x] `test-setup/manual-test-plan.md` -- the Story 3.1 section. MT-3.1-05 notes that the island may show the Brygge pier mirrored compared with the vignette, because only the island turns it toward its water tile. MT-3.1-02 checks that no pier covers a tree or building in front of it.

**Acceptance Criteria:**
- Given any type 1–6 as `pick` with `minutes` below its requirement, when `islandSvg` renders, then it has `.ghost`, a `.solid` clip with height = `minutes/req` × `formBounds(pick).height`, `.scaffold` and the `.tile-lift` shadow, and with `reducedMotion` there is no `lift` class.
- Given finished `[1,2,3,4,5,6]`, when rendered, then there are six `.building` groups and every polygon fill is a palette token. There are no gradients.
- Given the overlay and the island, when each type's ghost bounds, solid polygons and scaffold posts are compared, then they match within 0.05, with identical fills.

## Design Notes

Placement is computed incrementally with a `used` set and a `reserved` set. That makes it prefix-stable by construction: later buildings and the pick never touch earlier entries. Pier depth reads DESIGN.md's «so no land tile covers it» as being about land *behind* the pier, so piers are depth-sorted (review loop 1). The fallback order is a fixed choice made here, not stated in the UX docs:
- **Extra Naust and Fyr:** they go to land slots.
- **Extra Brygge:** it goes to the first slot that has a free diagonal water neighbour.

## Verification

**Commands:**
- `npm test` -- expected: all tests pass, including the new `place`, drawing and parity tests.

**Manual checks:**
- Run MT-3.1 in Chrome with the fixture loaded.

## Implementation Notes

- Naust door fill `#5c241b` is now the named token `doorDark` in `C` in both copies (same value). It is not in DESIGN.md's palette, so the six-types test allows it explicitly.
- Loop 1: there is no late pass. Water tiles outside ISLAND join the one y-ordered tile list as `shallow`; ISLAND's own `[2,1]` stays where it is, so every tile is drawn once. Each pier (or the Brygge build site) is emitted right after the later-drawn of its two tiles.
- Loop 1: form planes (`formSolid`, ghost) are written with two decimals instead of one, as in the overlay, so the plane-by-plane parity check holds within 0.05 (one decimal alone gave up to 0.05 rounding error). Tile polygons keep one decimal.
- `formBounds` now returns null for non-integer types (for example the string `'1'`).
- `npm test`: 522 pass, 0 fail (loop 1). MT-3.1 not yet run in Chrome.

## Spec Change Log

- **Loop 1** (findings BH-1/ECH-1 and BH-2, intent_gap, decided by the human):
  - **Amended:** pier depth now follows the y-order (no longer last on top), and Brygge water must be a diagonal neighbour (the 2nd preferred pair is now `[0,2]`→`[-1,3]`). The patch findings BH-4/5/6/10, ECH-3/4 and VG-2 were folded into Tasks.
  - **Known-bad state avoided:** piers painted over tiles, trees and buildings in front of them, and diagonal piers lying across a vertical tile edge.
  - **KEEP:** the loop-0 implementation is saved at `C:/Users/Bjørmar/AppData/Local/Temp/claude/s/600214132658/scratchpad/story-3-1-loop0.diff` (apply it with `git apply` as a starting point). Keep the form ports verbatim from the overlay, `place()` built incrementally with `used`/`reserved` sets and the generator `landOrder()`, `buildingThumbnail`, the `swap` mechanism (planes and scaffold with x and y swapped), the `buildSite(t, fx, fy, swap)` helper with the ring following the offset, every loop-0 test (`checkLayout`, 40-of-each, prefix stability, trees, thumbnail), and the MT-3.1 section text.

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| BH-1 / ECH-1: the late pass draws piers over tiles, buildings and the site in front of them | medium | intent_gap | Confirmed: `place([6,6],6)` puts the 3rd Brygge on `[-1,1]` with water `[-2,2]`. `[-1,2]` (land, trees or a building) is lower on screen but is painted under the pier. The frozen Always rule says "after all land tiles"; DESIGN.md says "so no land tile covers it". There are two readings. |
| BH-2: a vertical water direction (`[0,2]`→`[0,3]`, fallback `[0,±1]`) gives a diagonal pier across the tile edge | low | intent_gap (grouped with the pier-geometry question) | Real: dx = 0 falls to swap, and neither world axis is vertical on screen. The preferred pair is in the frozen block. |
| BH-3: the vignette tile kind (overlay `TILE_KIND`) differs from the island for fallback placements | low | reject | Real but cosmetic. It shows only for a 2nd Naust or Fyr or a fallback Brygge, and fixing it needs a new overlay payload field (the spec rules out overlay behaviour changes). Noted for the user. |
| BH-4 / VG-1: overlay parity is tested only by ghost bounds for types 2–6 | medium | patch | Confirmed: fills, inner planes or SCAFFOLD sizes could drift with every test still passing. |
| BH-5: the Brygge thumbnail comparison is skipped (`\|\| t === 6`) | low | patch (grouped with BH-4) | The new overlay parity test compares thumbnail polygons with the overlay solid for all six types. |
| BH-6: the Naust door `#5c241b` is a literal, not a named token | low | patch | Direct fix: a `doorDark` token in `C` in both copies. Adding it to DESIGN.md stays out of scope. |
| BH-7: `place` tests miss ring-3 water, reserved-water skipping and an undefined pick | false | reject | The 40-Brygge `checkLayout` already forces ring-3+ water and asserts that no water key is a tile. Undefined pick draws an empty site, as before this change (pre-existing). |
| BH-8: the pier-order test relies on markup details | low | reject | It does not affect users. The fix (data hooks) adds surface. |
| BH-9: MT-3.1-03 is thin on reduced motion and fallback piers | low | reject | Covered by MT-3.1-02/03 visual checks; no named harm. |
| BH-10: comments drift (overlay overstates parity, `landOrder` termination) | low | patch | Direct comment corrections. |
| ECH-2: the late water tile tints the side band of the land tile behind it | false | reject | In normal y-order, `[2,1]` was already drawn after `[2,0]` and covered its side band the same way. No change. |
| ECH-3 / ECH-4: the island Brygge is swapped (mirrored), but the vignette and thumbnail are not | low | patch (MT text) | Real: `place([],6)` gives swap = true. Orientation follows the water tile on the island only. MT-3.1-05 must say the pier may be mirrored. The thumbnail has no water, so its orientation is arbitrary. |
| VG-2: the Brygge build-site offset, swap and ring centre are untested | medium | patch | Confirmed: dropping `fx`/`fy`/`swap` in the late pass passes every test. |
| **Loop 1 review** | | | |
| carried BH-3: vignette `TILE_KIND` differs for fallback placements | low | reject | carried: the code still reads as logged (overlay `TILE_KIND` fixed per type). |
| carried BH-5: the island-side Brygge thumbnail check is skipped | low | patch (done) | carried: the overlay parity test compares `buildingThumbnail(6)` with the overlay solid plane by plane. |
| carried ECH-3/4: the thumbnail and vignette Brygge are mirrored relative to the island | low | patch (done) | carried: MT-3.1-05 notes it. |
| carried BH-8: tests depend on markup details (`maskSite`, `tileAt`) | low | reject | carried: no user harm. |
| carried BH-7: edge cases untested (non-array finished, thumbnail size, missing pick) | false | reject | carried: the behaviour is pre-existing or guarded in code; no defect shown. |
| L1-BH-1 / L1-ECH-1: a Brygge build site anchored on a front water tile (fallback `[1,0]` direction) is drawn after its front-left neighbour, so the lifted tile and pier paint over that neighbour's trees or building | low | reject | Real, but only for a 3rd or later Brygge while it is under construction (the preferred pairs give no tile between). Both fixes conflict with the frozen block: two `.lift` elements, or a new `DIRS` order. Noted for the user. |
| L1-ECH-2: `PIER_DIRS` takes `[1,0]` first, which makes the case above usual for fallbacks | low | reject (grouped with L1-BH-1) | The `DIRS` order is fixed by the frozen block. |
| L1-BH-2: UX-DR5 says the pier is drawn after all tiles, but the code depth-sorts | false | reject | The human decided this in review loop 1, and it is recorded in the frozen block. epics.md wording is a planning-doc follow-up. |
| L1-BH-3: a reserved ring-3 water tile can later be surrounded by expansion land (a pond) | low | reject | Real, cosmetic, after more than 20 buildings. The fix needs placement look-ahead. |
| L1-BH-4: a fallback Brygge can stand on the ring-1 tile `[-1,1]` | low | reject | It follows the agreed fallback (first slot with free diagonal water). The water `[-2,2]` is a real shallow tile on the island's edge. |
| L1-BH-5: `doorDark` is not in DESIGN.md, and `gold`/`ochre` share a hex | false | reject | DESIGN.md's Gold Is Live Rule says ochre deliberately shares the hex. `doorDark` keeps the existing overlay colour, and adding it to DESIGN.md is out of scope. |
| L1-BH-6: the trees test asserts only `q` of the site | low | patch | Direct fix: assert the key `'0,-2'`. |
| L1-BH-7: `firstLand`'s `return null; // unreachable` and the dead `return firstLand()` after the type-6 loop are misleading | low | patch | Direct fix: throw instead of returning null, and comment why the type-6 loop always returns. |
| L1-VG-1: no test checks that trees are hidden on a finished Brygge's own land tile | medium | patch | Confirmed: making `occupied` skip Brygge would pass every test. |
