---
title: 'Story 1.6: The island with the stabbur under construction'
type: 'feature'
created: '2026-12-08'
baseline_revision: 'd9b588a1cc955a548a9a230d2217c8c2b1459f6d'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/DESIGN.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** `#island` in Byen is an empty div and `#summary` is empty: finished sessions show up only as a number in the HUD, there is no island, no stabbur rising, no three-part ring/bar, no «+N min siden sist» cue and no `markSeen`. Story 1.6 in `.docs/planning-artifacts/epics.md` (lines 425–477) defines them.

**Approach:** Add a reusable, pure island renderer `extension/pages/shared/island.js` (progress math, placement, Stabbur form, SVG markup, text alternative, a small animation helper), a Byen binder `extension/pages/app/islandView.js` (draws island + summary plate, animates, sends `markSeen`), a per-visit "seen baseline" `extension/pages/app/visit.js` shared by HUD and island, extend the HUD bar to three segments plus the idle gain note, wire it all in `app.js`, style in `app.css`, unit-test, extend the manual test plan.

## Boundaries & Constraints

**Always:**
- UI texts exactly as in the story (Norwegian, no exclamation marks). Let `p = progress[activeMode]`, `req = requiredMinutes(p.pick)`:
  - Summary plate (`#summary`): `p.finished` empty → «Øya er tom. Første bygg kommer etter {req} fokusminutter.» (req is 60 in this epic); else `<strong>N bygg</strong> på øya · M fokusminutter` (strong = Frost Text `--color-text`), N = `finished.length`, M = `totalMinutes(finished, minutes)`, e.g. «1 bygg på øya · 75 fokusminutter».
  - Island text alternative: «Øya er tom.» or «N bygg på øya: a, b.» (lower-case `buildingName(t,'indefinite')` in `finished` order, joined «, ») followed by a space and «{display} under bygging, {minutes} av {req} min.», e.g. «2 bygg på øya: stabbur, stabbur. Stabbur under bygging, 15 av 60 min.»
  - HUD idle (not first use) with new minutes > 0: gold `.gain-note` «+N min siden sist» directly after the bar (N = new minutes total).
- **New minutes** = `totalMinutes(finished, minutes) − totalMinutes(finished.slice(0, seen.finishedCount), seen.minutes)`, floored at 0. On the current building: `newOn = min(minutes, new)`, `seenOn = minutes − newOn`, `pendingOn = phase==='running' ? min(session.lengthMin, max(0, req − minutes)) : 0`. Ring and bar show, in order from 0: House White `seenOn`, Live Gold `newOn`, thin opaque gold `pendingOn`, each as % of `req`.
- **Visit baseline:** the `seen` used for drawing is the stored `p.seen` captured when the visit starts (first render while `document.visibilityState === 'visible'`, and again after every hidden→visible change) and kept for the whole visit, so gold and the note stay for that visit even after `markSeen` lands, and are gone on the next visit. While hidden, the stored `p.seen` is used.
- **`markSeen`:** only while visible, when the drawn `(finished.length, minutes)` differ from stored `p.seen`: send `{ type: 'markSeen', finishedCount, minutes }` with the drawn values 1900 ms after drawing (0.5 s delay + 1.4 s animation, via `setTimeout`, never `transitionend`); under `prefers-reduced-motion: reduce` send right after drawing. Re-check visibility when the timer fires; cancel the timer on hide or when values change (reschedule). Reply ignored; send failures only `console.error`.
- `island.js` imports only `../../shared/*.js` and `../../core/buildings.js`; takes all data as arguments (`finished`, `pick`, `minutes`, `seen`, `pendingMin`, `reducedMotion`, plus `width`/`height`); produces no event handlers, `tabindex`, links or focusable content; no `chrome`, no `Date.now()`. The SVG is `<svg role="img" aria-labelledby="island-alt" viewBox="0 0 W H">` with `<title id="island-alt">` = text alternative.
- **Scene** (port from mockup `drawIsland`, DESIGN.md wins): island origin `ox = W<1000 ? W/2 : min(W·0.42, W−460)`, `oy = H·(W<1000 ? 0.56 : 0.58)`, scale `W<1000 ? min(1.3, W/560) : min(1.6, W/960)`; mountains, waves, boats as decoration; flat-topped hex tiles radius 58, squash 0.56, 16px extrusion with darker side, hairline top stroke; land alternates `#7fb069/#78a962/#86b670` over `grass-side`; shore `sand/sand-side`; rock point `rock`; shallow tiles `shallow-water` at .55 opacity, `[2,1]` reserved (never land); spruce clusters on unbuilt TREES land tiles. The mockup's `ISLAND` tile list and `TREES` are kept.
- **Placement:** land tiles only, centre outward: `[0,0]`, then ring 1, then ring-2 land tiles, in a fixed order; `finished[i]` takes slot i, the building under construction takes slot `finished.length`. If slots run out, add land tiles ring by ring (3, 4, …) in a fixed deterministic order, skipping existing tiles and `[2,1]`, until every building has a slot.
- **Stabbur (type 1)** built from planes in its own unit coordinates (posts, floor box, gabled body, door, as in mockup `ART[1]`) using only palette tokens: posts/door `roof-shade`, floor `roof-shade`/`roof`/`roof`, walls shaded face `falu-red-shade`, lit face `falu-red`, roof `roof`, back roof `roof-shade`. No gradients, no strokes on the solid; drawn at any size only via a parent `scale()`. Unknown types draw no building (Epic 3 adds forms).
- **Under construction:** its tile group sits at `translate(x, y−14)` over the tile-lift ellipse (`#0c2233`, .35); the solid form is clipped to a rect whose height is exactly `min(1, minutes/req)` of the form's analytic height (bounds computed from its polygon points, no `getBBox`), anchored at the bottom; at 0 minutes no solid group; the full form is also drawn as a ghost (`fill="none"`, sand stroke 1.5, `stroke-dasharray="5 5"`, .7 opacity); scaffolding poles (`#d8cfb8`) reach `H·min(1, frac+0.15)`. Finished buildings draw on their own tiles at `scale(1.25)`, unlifted.
- **Ring** around the building under construction: radius 76, `pathLength="100"`, rotated −90° so it starts at 12 o'clock; dark track 13px (`#0f2638`, .55), seen/new arcs 9px butt, pending arc 3px; white start tick at 12 o'clock; all ring strokes `vector-effect="non-scaling-stroke"`. Arcs via `stroke-dasharray="len 100−len"` and `stroke-dashoffset="−start"`; zero-length arcs omitted. Markup always holds the final state.
- **Animation** (binder, via CSSOM only — no inline `style` attributes in markup): when not reduced motion, on the first draw of a visit the lift group animates from `translate(x px, y px)` to its final position (class `lift`, CSS `transition: transform .9s var(--ease-out)`); when `newOn` grows within a visit, the gold arc (class `ring-gain`, CSS `transition: stroke-dasharray 1.4s var(--ease-out) .5s`) animates from the previously drawn gold length (0 at visit start) to the final one, and the HUD `.bar-new` (CSS `transition: width 1.4s var(--ease-out) .5s`) likewise. Start value is set, a style flush forced by reading `getBoundingClientRect()`, then the final value set. With `reducedMotion`, `island.js` omits the `lift`/`ring-gain` classes and the binders set final values only.
- **HUD bar:** `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="req" aria-valuenow="minutes" aria-labelledby="hud-title">` holding `.bar-seen` (House White), `.bar-new` (Live Gold), `.bar-pending` (1.5px gold outline, no left border, right radius), positioned with `left`/`width` % via CSSOM. Shown in first use, idle, choice and now also running (after the figure, before the lead).
- Island markup is rebuilt only when its key (data, size, visit id, visible) changes, so heartbeat snapshots do not restart transitions. `app.js` keeps the latest snapshot reference to redraw on `visibilitychange` (calling `visit.begin()` first when visible) and on window `resize` (debounced 120 ms).

**Never:** No hover/focus/click on the island. No other building forms, picker, finished-building gold ellipse, streak, demo badge (Epic 3/5). No sound (1.7), resume note (1.8). No storage writes from pages. No changes to `core/`, `shell/`, `shared/`, manifest, `app.html` structure (`#island` stays an empty div; the SVG goes inside it) or `sprint-status.yaml`. No inline scripts or `style` attributes. No focus moves. No `transitionend` waits.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First use | `initialState()` | alt «Øya er tom. Stabbur under bygging, 0 av 60 min.»; summary «Øya er tom. Første bygg kommer etter 60 fokusminutter.»; ghost + scaffold, no solid group, no gold/seen arcs; no note; no `markSeen` | — |
| One session, seen later | minutes 25, seen {0,0}, visible | gold 25/60 on ring and bar, note «+25 min siden sist»; `markSeen {0,25}` after 1900 ms | — |
| Same visit after markSeen | stored seen {0,25}, baseline {0,0} | gold and note still shown, no second send | — |
| Next visit | hidden → visible, seen {0,25} | all white, no note, no send | — |
| Carry-over | finished [1], minutes 15, seen {0,50} | new = 75−50 = 25 → newOn 15, seenOn 0; note «+25 min siden sist»; summary «1 bygg på øya · 75 fokusminutter»; alt «1 bygg på øya: stabbur. Stabbur under bygging, 15 av 60 min.» | — |
| Clip | minutes 35 | clip height = 35/60 of form height | — |
| Running | minutes 35, lengthMin 25 | pending 25 min (3px arc, bar outline) | clamped: minutes 50 → pending 10 |
| Hidden | visibilityState 'hidden' | draws with stored seen, no send; timer cancelled on hide | — |
| Reduced motion | matches | no `lift`/`ring-gain` classes, final values only, `markSeen` sent at once | — |
| Slots run out | 20 finished | 21 distinct slots, none `[2,1]`, extra land tiles drawn | — |
| Missing state | snapshot without `phase`/`progress` | `#island` and `#summary` emptied | — |
| Send fails | `send` rejects | nothing shown | `console.error` |

</intent-contract>

## Code Map

- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/hovedvisning.html` lines 155–310 -- reference drawing code: `P` projection, `gable`, `box`, `win`, `ART[1]`, `scaffold`, `partial`, `hex`/`tile`/`axial`, `ISLAND`, `TREES`, `tree`, `boat`, `mountains`, `drawIsland` (ring math), line 44–46 CSS. Port, don't copy blindly: palette colours, analytic bounds instead of `getBBox`, radius 76, CSSOM instead of `style=` attributes, land-only centre-out slots.
- `extension/pages/app/app.html` -- `#island` (`div.island`), `#hud`, `#summary` (`p.summary`, hidden when empty). Unchanged.
- `extension/pages/app/app.js` -- `views` list + `subscribe`; add visit, island view, visibility/resize redraw.
- `extension/pages/app/hud.js` -- `hudModel(snapshot, now)`, `hudHtml`, `createHudView({ root, doc, send, everySecond, log })`; currently one `.bar-fill` set via CSSOM (lines ~226–235). Extend: `hudModel(snapshot, now, seen)`, bar segments, running bar, idle gain note; binder takes `visit` and `reducedMotion`.
- `extension/core/buildings.js` -- `requiredMinutes`, `totalMinutes(finished, minutes)` (allowed page import). `extension/shared/text.js` -- `buildingName(type, form)`. `extension/shared/messages.js` -- `INTENTS.markSeen`.
- `extension/core/reduce.js:128-140` -- read-only: `markSeen` accepted in every phase, payload exactly `{finishedCount, minutes}` non-negative integers, rejected `invalidPayload` if ahead of progress.
- `extension/pages/app/app.css` -- `.island` absolute fill (440px/340px tall in narrow layouts), `.summary` plate, `.bar`/`.bar-fill`; add `.island svg`, `.lift`, `.ring-gain`, bar segments, `.summary strong`.
- `extension/pages/shared/theme.css:292` -- reduced motion turns all transitions off globally.
- `tests/hud.test.js` -- line 144 asserts running has no progressbar and binder fake handles `.bar-fill`: update to the new bar. `tests/app.test.js` -- fake `document`/`chrome` must grow (`#island`, `#summary`, `visibilityState`, `addEventListener`, `matchMedia`, `setTimeout`). `tests/dependencies.test.js` -- must keep passing.
- `test-setup/manual-test-plan.md` -- Norwegian, `### MT-<story>-NN — title` with **Krav**, **Steg**, **Forventet resultat**; add `## Story 1.6`.

## Tasks & Acceptance

**Execution:**
- `extension/pages/shared/island.js` -- export pure `newMinutes(finished, minutes, seen)`, `progressParts({ finished, pick, minutes, seen, pendingMin })` → `{ req, seenOn, newOn, pendingOn }`, `slotsFor(count)`, `formBounds(type)`, `islandAltText(finished, pick, minutes)`, `islandSvg(data)` (data incl. `width`, `height`, `reducedMotion`), and `animateIsland(svgRoot, { lift, gainFrom })` (CSSOM only); header comment naming Story 4.4 reuse.
- `extension/pages/app/visit.js` -- `createVisit({ doc })` → `{ visible(), id(), begin(), seenFor(snapshot) }` per the baseline rule (capture keyed by `activeMode`).
- `extension/pages/app/islandView.js` -- export `summaryHtml(snapshot)` and `createIslandView({ root, summaryRoot, doc, send, visit, reducedMotion, setTimer, clearTimer, log })` returning `(snapshot) => void`: keyed rebuild, animation, `markSeen` scheduling.
- `extension/pages/app/hud.js` -- three-segment bar, running bar, idle «+N min siden sist», `visit`/`reducedMotion` in the binder, bar-new animation per visit.
- `extension/pages/app/app.js` -- create visit; register HUD and island views; keep latest snapshot; `visibilitychange` and debounced `resize` redraw.
- `extension/pages/app/app.css` -- island svg fill, transitions, bar segments, summary strong.
- `tests/island.test.js`, `tests/islandView.test.js` (+ visit cases), `tests/hud.test.js`, `tests/app.test.js` -- every I/O matrix row; island.js import list and absence of `on*=`/`tabindex`/`style=` in markup; ring radius 76, `pathLength="100"`, stroke widths 13/9/3; Stabbur fills only palette hexes; mocked timers for 1900 ms and hidden cases.
- `test-setup/manual-test-plan.md` -- `## Story 1.6` with MT-1.6-01 first-use island, -02 ring and bar after one session seen later, -03 third 25-min session finishes the first stabbur with 15 carried over (summary «1 bygg på øya · 75 fokusminutter»), -04 note shown once, -05 reduced motion, -06 screen reader text alternative.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given Byen open in Chrome after one finished session seen later, when it becomes visible, then the tile lifts, the gold arc and bar segment grow in after 0.5 s, «+25 min siden sist» shows under the bar, and `progress.real.seen` becomes `{ finishedCount: 0, minutes: 25 }` about 2 s later; reloading shows all white and no note (MT-1.6-02/04).
- Given reduced motion, when Byen draws, then the final state shows at once and `seen` is updated immediately (MT-1.6-05).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 28 findings — high 0, medium 1, low 13, false 14, maybe-false 0
- findings:
  - `[medium]` `[patch]` (verification-gap) app-level `visibilitychange` test passes even if the listener never redraws (first-use fake state) — `tests/app.test.js` now uses mutable fake storage with unseen progress: hidden event sends nothing; hidden→visible event alone yields `markSeen {0,25}` at 1900 ms (fails if the redraw line is removed).
  - `[low]` `[patch]` (verification-gap) app.js reduced-motion wiring never exercised (`reduced` never true) — added app test: `reduced = true` → `markSeen` sent without a tick, no `lift`/`ring-gain` classes.
  - `[low]` `[reject]` (blind) double `visit.begin()` could replay animations — only if a render lands between the visibility flip and its event; a hidden render already clears `inVisit`, so normal ordering starts one visit; fix adds state for an unlikely race.
  - `[low]` `[patch]` (blind) failed `markSeen` never retried in the visit — `sentKey` is now cleared on throw, rejection or `ok !== true`; `send()` in app.js returns the reply; test added in `tests/islandView.test.js`.
  - `[false]` `[reject]` (blind) `markSeen` carries no mode, mode switch in 1900 ms — `setDemoMode` is rejected `unknownEvent` in Epic 1; `activeMode` cannot change (Epic 5).
  - `[false]` `[reject]` (blind) gold vanishes mid-visit when no `seen` is stored — `initialState()` and the schema reset always write `seen {0,0}` (`core/state.js:13`).
  - `[low]` `[reject]` (blind) fixed SVG ids clash on reuse — Story 4.4 reuses the renderer in its own full-screen page with one island per document; prefixing adds a parameter for a case that does not exist.
  - `[low]` `[reject]` (blind) alt text for unknown pick reads «undefined» — `pick` is always a valid type (reducer); the view filters unknown picks.
  - `[low]` `[reject]` (blind) reduced-motion change mid-visit not listened to — applies from the next draw (heartbeat ≤ 30 s); the story does not ask for live switching.
  - `[low]` `[patch]` (blind) app.test dead `reduced` fixture and weak visibility test — same root cause as the two verification-gap rows; fixed there.
  - `[false]` `[reject]` (blind) empty-island summary ignores progress — the text is the story's verbatim wording (epics.md:471).
  - `[low]` `[reject]` (blind) resize during animation snaps to the end state — cosmetic, rare; deferring resizes adds complexity.
  - `[low]` `[reject]` (blind) HUD and island gold widths computed separately (clamp differs) — `minutes < req` always holds after the finishing loop, so both give the same value.
  - `[low]` `[reject]` (blind) bar segments lack `aria-valuetext` — would add UI text the story does not have; the note «+N min siden sist» and the alt text carry the numbers.
  - `[false]` `[reject]` (blind) diff omits spec and a reducer test for the payload — the spec is kept out of the code diff by design; `tests/reduce.test.js:561-602` covers the exact `markSeen` payload.
  - `[false]` `[reject]` (edge) missing stored `seen` — same as the blind row; always stored.
  - `[low]` `[patch]` (edge) rejected `markSeen` blocks retry — same root cause as the blind retry row; fixed there.
  - `[false]` `[reject]` (edge) mode switch with equal values suppresses send — `activeMode` is fixed in Epic 1.
  - `[low]` `[reject]` (edge) state missing then returning keeps lift/gold trackers — no such transition in practice (state is always present after install); only cosmetic.
  - `[false]` `[reject]` (edge) `prevGold` carried across modes — `activeMode` is fixed in Epic 1.
  - `[false]` `[reject]` (edge) `minutes > req` breaks dash arrays — the reducer's finishing loop keeps `minutes < requiredMinutes(pick)`.
  - `[false]` `[reject]` (edge) unknown type in `finished` gives «NaN» summary — `finished` is only written by the reducer with valid types.
  - `[false]` `[reject]` (edge) unknown type makes `newMinutes` NaN → 0 — same as above.
  - `[false]` `[reject]` (intent) Stabbur uses four fills vs «three tones» — DESIGN.md defines three tones per solid (lit, shaded, top); walls and roof are separate solids, all from the palette.
  - `[false]` `[reject]` (intent) ring radius/lift in scene units, not screen px — matches DESIGN.md and the mockup (scene is scaled); strokes stay 13/9/3 px via non-scaling stroke.
  - `[low]` `[reject]` (intent) «on arrival» read as each visit — defensible reading consistent with the per-visit gold animation; MT-1.6-04 documents it.
  - `[false]` `[reject]` (intent) no smaller-size render — forms are drawn only through a parent `scale()`, so they look the same at any size; thumbnails arrive with Story 3.2.
  - `[false]` `[reject]` (intent) Story 1.5 HUD tests rewritten — the 1.6 AC requires the bar while running and the gain note; the old expectations contradict it.

## Design Notes

- Why a visit baseline: `markSeen` lands seconds after the animation; without the baseline the gold would flip to white and the note vanish mid-visit, against «keeps it for that visit».
- Summary uses `requiredMinutes(pick)` for «60»: identical in Epic 1 (pick is always 1).
- Animation sketch: `el.style.transform = \`translate(${x}px, ${y}px)\`; el.getBoundingClientRect(); el.style.transform = \`translate(${x}px, ${y - 14}px)\`;`

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.6-01..06 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Built Byen's island (FR-4, FR-14, FR-15, AD-6 `seen`, UX-DR4–7, 9, 11, 24). `pages/shared/island.js` is a pure, reusable renderer: hex-tile island with shore, rock, reserved shallow tile, spruces, mountains and boats; the palette-only Stabbur on posts; the building under construction lifted 14 over the tile-lift ellipse with the solid clipped to exactly minutes/required of its analytic height, dashed ghost and scaffolding; finished stabburs on centre-out land slots with growth past 16 slots; the three-part ring (radius 76 scene units, 13/9/3 non-scaling strokes, `pathLength="100"`, start tick); `role="img"` with the story's text alternative. `islandView.js` draws it and the summary plate, animates lift and gold once per visit, and sends `markSeen` 1900 ms after drawing (at once under reduced motion, never while hidden). `visit.js` keeps the visit's seen baseline so gold and «+N min siden sist» stay for the visit. The HUD bar now has seen/new/pending segments and shows while running.

**Files changed:**
- `extension/pages/shared/island.js` -- pure island renderer and CSSOM animation helper.
- `extension/pages/app/islandView.js` -- island + summary binder, `markSeen` scheduling and retry.
- `extension/pages/app/visit.js` -- per-visit seen baseline.
- `extension/pages/app/hud.js` -- three-segment bar, running bar, idle gain note, gold growth per visit.
- `extension/pages/app/app.js` -- wiring, visibility/resize redraw, `send` returns the reply.
- `extension/pages/app/app.css` -- island svg, transitions, bar segments, summary strong.
- `tests/island.test.js`, `tests/islandView.test.js` (new); `tests/hud.test.js`, `tests/app.test.js` (updated).
- `test-setup/manual-test-plan.md` -- MT-1.6-01..06.

**Review findings:** 28 (high 0, medium 1, low 13, false 14).
- **Patched:** 1 medium (app visibility test), 3 low rows in two root causes (reduced-motion app test; `markSeen` retry after failure).
- **Deferred:** none.
- **Rejected:** the rest, each with its reason in the triage log -- unlikely double-begin race, reuse id prefixes, unknown pick text, live reduced-motion switching, resize mid-animation, duplicated gold math, aria-valuetext, state flapping, "on arrival" reading; false: Epic 5 mode switches, always-stored `seen`, verbatim summary text, reducer invariants (minutes < req, valid types), three tones per solid, scene units, scale-only forms, required 1.5 test changes, spec outside diff.

**Follow-up review recommended: false** -- patched entries: high 0, medium 1, low 2.

**Verification:** `npm test` -- 242 pass, 0 fail. Matrix audit: every I/O matrix row has a passing test in `tests/island.test.js`, `tests/islandView.test.js` or `tests/hud.test.js`. The implementer also loaded `app.js` in headless Chrome with a stubbed `chrome`: island, ring, summary and note drew, and one `markSeen {1,15}` went out after ~1.97 s.

**Residual risks:**
- MT-1.6-01..06 have not been run in real Chrome (lift/arc timing, reduced motion, screen reader).
- Deviation: the ring is drawn outside the scaled scene group with `r = 76 × scale`, because Chrome repeats the `pathLength` dash pattern for non-scaling strokes under `scale()`; visual radius is still 76 scene units.
- The clip uses the 2D projected height while the scaffold uses the 3D height (41), as in the mockup; mid-progress shows a band of roof.
- MT-1.5 cases that describe idle after a completion may now also show «+25 min siden sist».
