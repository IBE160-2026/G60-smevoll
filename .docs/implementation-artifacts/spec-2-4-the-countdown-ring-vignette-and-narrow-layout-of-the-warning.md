---
title: 'Story 2.4: The countdown ring, vignette and narrow layout of the warning window'
type: 'feature'
created: '2026-12-09'
baseline_revision: 'f0b2a2641594972535636800ac4900dca00983dd'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The warning window from Story 2.3 has the right texts and behaviour but only basic styling: a bare number, no ring, no picture of the building, no rise, no narrow layout and no reduced-motion rules. Story 2.4 in `.docs/planning-artifacts/epics.md` (lines 718–754; FR-9, AD-20, UX-DR12, UX-DR15, UX-DR22) asks for the calm, designed look.

**Approach:** Restyle `extension/overlay/overlay.js` in its closed shadow root to the DESIGN.md «Warning and reminder dialog» and «Countdown ring» specs and the mock `varselvindu.html`: HUD-lift panel that rises on arrival, a 104px Soft Coral countdown ring draining clockwise around the pulsing figure, and a 112px vignette of the building under construction (six inline-SVG forms) beside the heading; add a `< 480px` layout and `prefers-reduced-motion` rules in the same stylesheet.

## Boundaries & Constraints

**Always:**
- Overlay-only story: code changes go in `extension/overlay/overlay.js`, `tests/overlay.test.js` and `test-setup/manual-test-plan.md`. Keep every Story 2.2/2.3 behaviour and invariant: no `import`, inlined message strings, no `chrome.storage`, no `innerHTML`/`outerHTML`/`insertAdjacentHTML` (build SVG with `createElementNS` + `setAttribute`), system fonts and inline SVG only, `globalThis` guard, one closed shadow root on a host appended to `document.documentElement`, `:host { all: initial; }`, texts verbatim as in 2.3 (heading «Økta di pågår», line «Forlat siden innen 10 sekunder, ellers avbrytes økta.», stake «+{gainMin} min til {buildingName} hvis du går tilbake», domain «{hostname} er på blokkeringslista.», «Avbryt økt», close name «Lukk og avbryt økta», live texts «N sekunder igjen.» for 10/5/0), countdown math, `countdownExpired` once, same-deadline no-op, key trap, live region, scroll block, `hide`.
- Styles (all in the shadow-root `<style>`; tokens from DESIGN.md): scrim `rgba(22,50,74,.95)` fixed `inset: 0`, 16px padding, centring the dialog. Dialog: `max-width: 440px`, opaque `#122a3e`, `1px solid #2c5470`, `border-radius: 12px`, `box-shadow: 0 18px 40px -12px rgba(5,15,25,.6)` (HUD lift), `padding: 24px`, `gap: 20px`, arrival animation translateY(10px) → none over `0.5s` ease-out (`cubic-bezier(.16,1,.3,1)`). Close: 36×36px, `top: 12px; right: 12px`, `border-radius: 8px`, X in Mist `#b4c8d6`; hover Frost `#eef3f6` on Raised Panel `#183650`. Heading 700 26px/1.15, letter-spacing -0.01em. Figure 700 52px/1, -0.02em, tabular numbers, Soft Coral `#f0a090`, centred in the ring. Stake 600 15px gold `#e3b04b`; domain 14px Mist directly below it. Countdown row below a 1px hairline rule with 20px above, ring and stake 18px apart. «Avbryt økt» is the DESIGN.md quiet button (transparent, Mist text, hairline border, 10px 16px padding, 15px label, 10px radius, left-aligned; hover Frost text and Mist border). Focus-visible: 2px gold outline, 3px offset on both buttons.
- Ring: 104px SVG (`viewBox="0 0 104 104"`, `aria-hidden="true"`), a track circle (r 46, 4px stroke, Hairline `#2c5470`) and a drain circle (r 46, 4px stroke `#f0a090`, `pathLength="100"`, `stroke-dasharray="100 100"`, rotated -90° so it starts at 12 o'clock). The drain's visible arc is `figure × 10` percent: dash offset `-(10 − figure) × 10` (empty part grows clockwise from 12 o'clock). The offset is set on the drain as an inline style (`style.strokeDashoffset`) with `transition: stroke-dashoffset 1s linear`, already correct before the element is inserted, so a window shown at 7 starts 70% full with no animation from full. It is updated whenever the shown figure changes. The figure gets one opacity pulse 0.4 → 1 (1s, ease-out) on each figure change, restarted without forced reflow (e.g. alternate between two identical keyframe classes).
- Soft Coral `#f0a090` is the only red **UI** colour in the stylesheet (figure and ring); the building colours inside the vignette are world material and exempt.
- Vignette: when `buildingType` is an integer 1–6 and `minutes`/`required` are finite with `required > 0`, a head row puts a 112px-wide inline SVG (`aria-hidden="true"`, `class="vignette"`, about 104px tall) before the heading block with a 16px gap (grid `112px 1fr`, right padding for the close button); otherwise the vignette is omitted and the heading block stands alone (no error, no empty box). Content, as in the mock: a lifted tile (dark ellipse `#0c2233` at 35% under it, side face, top face with hairline) — shore sand tile for Naust (2) and Brygge (6), rock tile for Fyr (5), grass tile for Stabbur (1), Våningshus (3), Låve (4) — then, scaled to fit, the form as a dashed sand ghost (`fill="none"`, stroke `#e9e2cf`, width 1.5, `stroke-dasharray="5 5"`, opacity .7), the solid form clipped by a `clipPath` rect to exactly `frac = clamp(minutes / required, 0, 1)` of the form's projected height measured from its bottom (no solid group when `frac` is 0), and pale scaffolding (`#d8cfb8`, 1.4 width) up to `min(1, frac + 0.15)` of the form's height when `frac < 1`. Clip-path id is unique in the shadow root.
- Six forms inline in `overlay.js`, built with the same slanted projection `P(x,y,z) = [(x − y)·0.82, (x + y)·0.47 − z]` and plane helpers as `extension/pages/shared/island.js`, flat three-tone solids from the world palette (no gradients, no outlines): Stabbur (1) copies `island.js` `stabbur()` planes and its scaffold size exactly; Naust (2) follows the mock's `naust()` (long falu-red boathouse, white-framed gable door); Våningshus (3) two-storey ochre `#e3b04b`/`#b98a2f` farmhouse with lit upper windows `#f2d48a` under a dark roof; Låve (4) large falu-red barn with an earth ramp (låvebru); Fyr (5) white and red stacked lighthouse with a lit lantern; Brygge (6) plank pier on piles. A comment above the forms names `pages/shared/island.js` as the other copy (AD-20; Story 3.1 aligns the island with these).
- Narrow, `@media (max-width: 479.98px)`: dialog padding 20px, gap 16px; head grid `80px 1fr` with 12px gap, vignette 80px wide; ring 88px; figure 44px; heading 22px.
- Reduced motion, `@media (prefers-reduced-motion: reduce)`: no dialog rise animation, no figure pulse, drain `stroke-dashoffset: 0 !important` and no transition (ring full and static); only the number changes.
- Manual tests in Norwegian: new section `## Story 2.4: Nedtellingsringen, bygningsbildet og smal visning` with `### MT-2.4-NN` cases in the existing format (Krav / Steg / Forventet resultat); update the Story 2.3 intro sentence that says ring/vignette/narrow/reduced motion come in 2.4.

**Never:** No changes to core, shell, manifest, `shared/` or `pages/` (the island's five missing forms are Story 3.1). No `showAborted`/`showReminder` (2.6/2.7), no leave rules (2.5), no hardening such as `chrome.runtime?.id` self-removal (2.8), no warning sound, no web fonts or external assets. No JS `matchMedia` branching needed for reduced motion or narrow layout (CSS only). No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| full window | `showWarning {deadline: now+10000, hostname:'youtube.com', gainMin:25, buildingName:'naustet', buildingType:2, minutes:85, required:120}` | texts as 2.3; ring drain offset `0` (100% full); vignette SVG before heading with tile, ghost, clipped solid (clip height = 85/120 of form height), scaffold | — |
| late window | deadline now+6500 | figure 7, drain offset `-30` (70% full) | — |
| tick | advance to figure 6 | drain offset `-40`; figure pulse class changes | — |
| expiry | figure 0 | drain offset `-100`; `countdownExpired` once (unchanged) | — |
| each type | `buildingType` 1…6 | vignette has a non-empty solid group and ghost for every type | — |
| frac 0 | `minutes: 0` | ghost + scaffold, no solid group | — |
| frac over 1 | `minutes: 200, required: 120` | clamped to full; no scaffold | — |
| no vignette data | `buildingType` missing/0/7/'naust', or `required` 0/missing, or `minutes` not finite | no vignette element; heading, texts, ring, buttons shown | no throw |
| same deadline | repeat `showWarning` | no-op as in 2.3 (no new host, no re-pulse reset) | — |

</intent-contract>

## Code Map

- `extension/overlay/overlay.js` -- the whole story. `STYLE` array (lines 24–49) to restyle and extend with keyframes and both media queries; `update()` (77–92) is where figure changes should also set the drain offset and flip the pulse class; `showWarning()` (150–219) builds DOM: add the head row with vignette, replace `.count`'s bare figure with a `.dial` (ring SVG + figure). `closeIcon()` (133–148) is the `createElementNS` pattern to reuse for ring and vignette. Update the header comment (line 6).
- `extension/pages/shared/island.js:165-260` -- source of truth to copy: `P`, `quad`, `gable`, `box`, `stabbur()` planes, `SCAFFOLD[1] = {w:13,d:12}`, `formBounds`, `formGhost`, `underConstruction` clip math (`y = maxY − h`, `h = height × frac`), `scaffold`. Read-only. Its palette `C` (lines 9–22) and DESIGN.md frontmatter colours (ochre `#e3b04b`, ochre-shade `#b98a2f`, window-lit `#f2d48a`, window-dark `#2a3b4c`, rock `#8c9a8f`, grass `#7fb069`/side `#5a8a4c`, sand `#e9e2cf`/side `#b9ae92`).
- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/varselvindu.html` -- reference: CSS lines 43–104 (dialog, dial, num pulse, media queries), `naust()` 163–171, `scaffold()` 172–178, `tile()` 179–184, `vignette()` 185–189 (viewBox `-54 -64 108 92`), ring 194–205 and drain math 254–255. Reference only; DESIGN.md wins on conflict.
- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/DESIGN.md:303-331` -- building types table, warning dialog and countdown ring specs.
- `tests/overlay.test.js` -- fake DOM harness `element()` (18–58): add a `style` object to fake elements (and anything else needed, e.g. `classList` if used). `showFull()` (162–165) passes `buildingType: 'naust'`; change to `2`. The DOM-order test (199–217) and `page.figure()`/`byClass('figure')` helpers must keep working if the figure's className changes (match by class token, not equality). `texts()` excludes STYLE only; SVG elements have no text so existing text lists stay valid.
- `test-setup/manual-test-plan.md` -- Story 2.3 intro (around line 482) to update; append 2.4 section at the end. `test-setup/test-blocklist.md` -- sites to use (youtube.com, reddit.com, instagram.com, tiktok.com).

## Tasks & Acceptance

**Execution:**
- `extension/overlay/overlay.js` -- add ring, vignette with six forms, the styles, narrow and reduced-motion media queries per Always; keep all 2.3 behaviour.
- `tests/overlay.test.js` -- extend the fake DOM and cover every matrix row, plus stylesheet assertions: dialog `max-width: 440px`, 12px radius, HUD-lift shadow, 24px padding, 20px gap, rise keyframes 10px over 0.5s; close 36px/12px inset/8px radius; ring 104px, 4px stroke, track `#2c5470`, drain `#f0a090`, `transition: stroke-dashoffset 1s linear`; pulse 0.4 → 1; stake 600 15px gold, domain 14px Mist; narrow block values (20/16/80/12/88/44/22); reduced-motion block (no animation, dashoffset 0 !important, no transition); the only red-ish UI hex in the stylesheet is `#f0a090`; all old 2.2/2.3 assertions still pass.
- `test-setup/manual-test-plan.md` -- update the Story 2.3 intro; add MT-2.4-01 the window looks the same on youtube.com, reddit.com and instagram.com (scrim, panel, shadow, rise, close button, ring, figure, stake/domain colours, vignette beside heading); -02 ring drains clockwise from 12 o'clock one step per second and the figure pulses; -03 reload the blocked page at about 7 seconds left: the new window starts at 7 with the ring 70% full; -04 at 400px window width (DevTools device toolbar) the narrow values apply and nothing overflows; -05 under reduced motion (DevTools Rendering → Emulate `prefers-reduced-motion: reduce`) the ring stays full and static, no pulse, no rise, only the number changes; -06 the Stabbur vignette matches DESIGN.md (small dark-red storehouse on posts, three tones, built part solid to the progress, dashed sand ghost above, pale scaffolding, on a lifted grass tile) and compare it with Byen; note that the other five forms are checked in Story 3.1.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given a running session building a Stabbur at 15 of 60 min, when Ida opens `youtube.com`, then the window shows the rising panel, a full Soft Coral ring around the 10 that drains one step per second clockwise, and a Stabbur vignette beside «Økta di pågår» with its lower quarter solid.
- Given a 400px-wide window or reduced motion, when the warning shows, then the narrow sizes or the static full ring apply as specified.

## Spec Change Log

## Review Triage Log

### 2026-12-09 — Review pass
- verdicts: 19 findings — high 0, medium 2, low 15, false 2, maybe-false 0
- findings:
  - `[low]` `[patch]` (blind) the Stabbur copy is not pinned to island.js — test added comparing the overlay's Stabbur ghost bounds with `formBounds(1)` imported from `pages/shared/island.js`.
  - `[low]` `[patch]` (blind) long single-token hostnames cannot wrap in the `1fr` column at 320–400px — `.facts { min-width: 0 }` and `overflow-wrap: anywhere` on `.stake`/`.domain`; stylesheet assertions added.
  - `[low]` `[patch]` (blind) heading clears the close button by only 4px (0px narrow) — `.head` padding-right 32px, 36px in the narrow block; asserted.
  - `[low]` `[reject]` (blind) scaffold top (world z) and clip (projected height) measured differently, poor for flat Brygge — same method as island.js, which the spec mandates; only Stabbur is reachable before Epic 3 and its scaffold clears the clip (now tested); Story 3.1 aligns the other forms.
  - `[false]` `[reject]` (blind) untraced hard-coded colours — the tile hairlines, rock side/specks come verbatim from `island.js` `tile()` and the Naust door `#5c241b` from the mock's `naust()`, both cited by the spec.
  - `[low]` `[reject]` (blind) vignette viewBox differs from the mock and fit ignores maxY — implementer rendered all six types at 0/45/120 progress in headless Chrome and adjusted the fit; no cropping observed; the mock is reference only.
  - `[low]` `[patch]` (blind) narrow/reduced-motion tests only match strings; vignette height not asserted — narrow test now asserts `.vignette { width: 80px; height: 74px; }`; the rest is a fake-DOM limit covered by MT-2.4-04/05.
  - `[low]` `[reject]` (blind) manual plan lacks focus-ring, no-vignette and combined narrow+reduced cases — focus ring is covered by MT-2.3-05; the no-vignette fallback is unreachable in the browser (core always sends `pick`); combined case adds little.
  - `[low]` `[patch]` (blind) MT-2.4-06 step 1 garbled and assumes 15 min — step reworded to note the actual minutes.
  - `[low]` `[reject]` (blind) `update()` overwrites the figure className; duplicated `pulseB` reset — no other class exists on the figure; harmless; later stories can switch to token swaps if they add one.
  - `[low]` `[reject]` (blind) Code Map uses line numbers — fix would edit this build's spec.
  - `[low]` `[patch]` (edge) long hostname overflow at narrow widths — same root and fix as the blind row.
  - `[low]` `[reject]` (edge) a window shorter than the dialog (~380px) hides «Avbryt økt» — rare for desktop Chrome; a fix needs scroll handling that conflicts with the wheel block from 2.3.
  - `[low]` `[patch]` (edge) narrow layout leaves 0px between heading and close button — same fix as the blind row.
  - `[low]` `[patch]` (edge, deletion) removed `.heading` padding-right 40px reduced clearance — same fix as the blind row.
  - `[medium]` `[patch]` (verification-gap) scaffold height and footprint unasserted — test added for Stabbur at 15/60 and 30/60: top at `P(…, zMax·(frac+0.15))`, above the clip edge, posts at `P(±13, ±12, 0)`.
  - `[medium]` `[patch]` (intent) `all: initial` only via `:host`, which page rules on the host `div` can beat; the story puts it on the host element — host now also gets inline `style="all: initial !important;"`; test added.
  - `[false]` `[reject]` (intent) scaffolding dropped at frac ≥ 1 — during a running session `minutes < required` always (the building completes at session end), and the spec states the rule.
  - `[low]` `[reject]` (intent) the visual acceptance surface (real browser, host CSS, drain direction) is only covered by manual tests — the story assigns these checks to the manual plan (MT-2.4-01..06).

## Design Notes

- «Soft Coral is the only red in the dialog» is read as the UI palette: the AC also requires a dark-red Stabbur and falu-red Naust/Låve in the vignette, which are world material per DESIGN.md (Colour: «on the island it is material, in the UI it is state»).
- The drain offset is an inline style so the reduced-motion rule can override it with `!important` from the stylesheet without any JS media check; the ring then shows full whatever the figure.
- Pulse restart without reflow: toggle the figure between classes `pulse-a`/`pulse-b` bound to two identically defined keyframes; changing the animation name restarts it.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.4-01..06 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** The warning window now has the DESIGN.md look: an opaque Fjord Panel with HUD lift that rises 10px over 0.5s, a 36px close button with hover state, a 104px Soft Coral ring (4px over a Hairline track) that drains clockwise from 12 o'clock one step per second around a 52px figure that pulses 0.4 → 1, the gold stake and 14px Mist domain line below a hairline rule, and the quiet «Avbryt økt». A 112px vignette beside the heading shows the building under construction on its lifted tile (ghost, solid clipped to `minutes/required`, scaffolding); all six forms are inline SVG, Stabbur copied from `island.js`. A `< 480px` block and a reduced-motion block (static full ring, no pulse, no rise) are CSS only. Texts and all 2.3 behaviour are unchanged. No core, shell or manifest changes.

**Files changed:**
- `extension/overlay/overlay.js` -- styles, ring, vignette with six forms, media queries, inline host reset.
- `tests/overlay.test.js` -- fake DOM `style`/class-token helpers; tests for every matrix row, stylesheet values, Stabbur vs island.js, scaffold geometry, host reset.
- `test-setup/manual-test-plan.md` -- Story 2.3 intro updated; Story 2.4 section MT-2.4-01..06.

**Review findings:** 19 (high 0, medium 2, low 15, false 2) from four layers.
- **Patched (entries; medium 2, low 5):** host inline `all: initial !important`; scaffold geometry test; Stabbur-vs-island test; hostname wrapping; heading/close clearance; narrow vignette height assertion; MT-2.4-06 wording.
- **Deferred:** none.
- **Rejected:** scaffold/clip method for flat forms (island method, Story 3.1); viewBox fit (rendered and checked); manual-plan extras (covered or unreachable); className overwrite (no other class); Code Map line numbers (spec edit); short-window overflow (rare, conflicts with wheel block); browser-only acceptance (manual plan). False: untraced colours (from island.js/mock), scaffold at frac ≥ 1 (unreachable).

**Follow-up review recommended: true** -- two medium entries patched. Named unverified risk: the new inline `all: initial !important` on the host and the narrower padding/wrapping were verified only in the fake DOM, not re-rendered in Chrome; MT-2.4-01/04 on a real blocked page settles it.

**Verification:** `npm test` -- 422 pass, 0 fail (419 before review fixes, 404 before this story). Matrix audit: every I/O row is covered by passing tests in `tests/overlay.test.js`. Implementer rendered all six types, 400/320px and forced reduced motion in headless Chrome with a stubbed `chrome` (before review patches).

**Residual risks:**
- MT-2.4-01..06 not yet run in the real extension.
- Våningshus, Låve, Fyr and Brygge forms are new designs from one-line descriptions; Story 3.1 must match the island to them (or adjust both). Brygge's ghost is faint on its sand tile and its projected-height clip cuts across the deck.
- `.line` text went from 16px to 15px (body token), not named in the spec.
