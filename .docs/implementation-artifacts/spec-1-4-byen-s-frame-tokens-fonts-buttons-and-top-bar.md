---
title: "Story 1.4: Byen's frame: tokens, fonts, buttons and top bar"
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_revision: 'd236fb7fcea58a2fedc2c320ff9eab4110490128'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/DESIGN.md'
warnings: ['oversized']
deferred:
  - summary: >-
      Familjen Grotesk woff2 files ship in extension/assets/fonts without the SIL OFL licence text.
    evidence: |-
      The OFL requires the licence to accompany redistributed font files. The repo already carried the same files in the UX mockups without a licence; Story 1.4 copies them into the extension. Add OFL.txt with the upstream copyright line from the font's source repository.
    location: >-
      extension/assets/fonts/
    severity: medium
---

<intent-contract>

## Intent

**Problem:** The Focus App tab (`pages/app/app.html`) is a bare `<h1>`: no design tokens, fonts, button set, top bar, layout or way for views to read state. Stories 1.5 (HUD) and 1.6 (island) need this frame to build on.

**Approach:** Add one shared stylesheet with every DESIGN.md frontmatter token as a CSS custom property plus the self-hosted Familjen Grotesk, base rules, focus ring and button classes; an app stylesheet with the top bar and responsive world layout (empty slots for HUD and city summary); a page module that hands full storage snapshots to views and a once-per-second clock helper; and the app entry wiring them. Unit-test against DESIGN.md and stubbed `chrome`; extend the manual test plan.

## Boundaries & Constraints

**Always:**
- UI texts exactly as in the story: wordmark «Focus App», nav tab «Byen». Tab title stays «Focus App · Byen». `lang="nb"`.
- Tokens in `extension/pages/shared/theme.css` `:root`: `--color-<key>` for every `colors` key (value identical to DESIGN.md), `--radius-<key>` for every `rounded` key, `--space-<key>` for every `spacing` key, and per `typography` style `--type-<style>-family|size|weight|line` plus `-tracking` when `letterSpacing` is given. Family is `var(--font-display)` (`"Familjen Grotesk", system-ui, sans-serif`) when DESIGN.md names Familjen Grotesk, else `var(--font-ui)` (`system-ui, "Segoe UI", Roboto, sans-serif`).
- `body` sets `font-variant-numeric: tabular-nums` and the body type style. `--font-display` is used only by figure/headline/title rules, headings and `.wordmark`.
- Two `@font-face` rules (weight `500 700`, `font-display: swap`, mockup's unicode ranges) pointing at `extension/assets/fonts/familjen-grotesk-latin.woff2` and `…-latin-ext.woff2`, byte-identical copies of `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/fonts/`.
- Focus: `:focus-visible { outline: 2px solid var(--color-gold); outline-offset: 3px; border-radius: var(--radius-sm) }`. No stylesheet under `extension/pages/` sets `outline: none` or `outline: 0`.
- Shared button classes per DESIGN.md Components/Buttons: `.btn` (button type, 10px radius, `:active` 1px nudge), `.btn-primary` (gold/gold-ink, 17px, 16px 18px, hover `gold-hover`) with `.btn-sub` second line (block, 13px/500, 85% opacity), `.btn-secondary`, `.btn-stop` (28px top margin, left-aligned, danger text, danger-line border), `.btn-quiet`, `.btn:disabled` (45% opacity, not-allowed). Plus `.panel` (panel fill, hairline, 12px radius, 24px padding) and `--shadow-hud`.
- Top bar (`extension/pages/app/app.css`): `<header class="topbar">` 64px, panel fill, 1px hairline below, 0 32px padding; wordmark link to `app.html` = 26px hex SVG (`aria-hidden`, polygons from mockup) + «Focus App» in title style; `<nav>` with exactly one link «Byen» (`href="app.html"`, `aria-current="page"`, gold fill, gold-ink text, 8px radius, 8px 14px padding; other tabs Mist Text, hover Frost Text on panel-raised).
- Layout per UX-DR23: body is a column filling the viewport; `<main class="world">` fills the rest with the fjord water background and holds `#island` (fills the world), `#hud` (`section.panel.hud`, `aria-live="polite"`, absolute 28px top/right, 360px, HUD lift) and `#summary` (bottom-left 28px/24px, 10px radius, 10px 16px padding). `#hud` and `#summary` are hidden while empty. Below 1000px: world is a column, island a 440px band, HUD and summary flow below with 16px gutters, top bar padding 0 16px. Below 620px: top bar `height:auto`, wraps, 12px 16px padding; island 340px. Every control ≥24×24px.
- `extension/pages/shared/snapshot.js` exports `subscribe(render, storage = chrome.storage)`: reads `storage.local.get(null)` and `storage.session.get(null)`, merges them into one object, calls `render(snapshot)`; on every `storage.onChanged` does the same full re-read. Only the newest read may render (a slower older read that resolves later is dropped). A failed read is logged with `console.error` and renders nothing. It keeps no snapshot between calls, never writes storage, returns an `unsubscribe()` that removes the listener. Also exports pure `remainingMs(endAt, now)` = `max(0, endAt - now)` and `everySecond(callback)` that calls `callback(Date.now())` once per second via `setInterval` and returns a stop function.
- `extension/pages/app/app.js` (module, loaded by app.html): `subscribe(snapshot => views.forEach(v => v(snapshot)))` with `views` an empty array that Stories 1.5/1.6 fill.
- Dependency table and AD-1 unchanged: pages import only `shared/`, `pages/shared/`, own folder, allowed `core/` helpers.

**Never:**
- No streak, no demo badge, no «Blokkeringsliste»/«Innstillinger» tabs, no HUD content, island drawing, city summary text, tab-title changes or intents (Stories 1.5, 1.6, 2.1, 3.x, 4.1). No new UI text beyond «Focus App» and «Byen» (no `aria-label` on wordmark or nav). No changes to `core/`, `shell/`, `shared/`, manifest. No inline scripts or styles (MV3 CSP). No edits to `sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Load | local `{phase:'idle',…}`, session `{warning:null}` | `render` once with merged object containing both | — |
| Change | `onChanged` fires (any area) | full re-read of both areas, `render` again with fresh merged object | — |
| Out-of-order reads | read A starts, change → read B starts, B resolves, then A | only B renders | — |
| Read fails | `local.get` rejects | `console.error`, no render, later changes still re-read | logged |
| Unsubscribe | `unsubscribe()` then `onChanged` | listener removed, no further render | — |
| Remaining | `remainingMs(10_000, 4_000)` / `(1_000, 5_000)` | `6000` / `0` | — |
| Clock | `everySecond(cb)`, 3 s pass, stop, 2 s more | `cb` called 3 times with current ms, then never | — |

</intent-contract>

## Code Map

- `extension/pages/app/app.html` -- today `<main><h1>Focus App</h1></main>`, title «Focus App · Byen», icon link `../../assets/icons/icon32.png`. Rewrite into frame; keep `lang="nb"`, title, icon.
- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/hovedvisning.html` lines 8–102, 136–157 -- reference CSS (font-face, focus, topbar, world, hud, btn, summary, media queries) and the wordmark SVG polygons. DESIGN.md wins on conflict.
- `DESIGN.md` (root, identical to the UX run copy) -- frontmatter `colors`, `typography`, `rounded`, `spacing`; Components → Buttons/Navigation; Layout.
- `tests/contracts.test.js:91` -- asserts app.html `lang="nb"` and title; must keep passing.
- `tests/dependencies.test.js` -- import rules; `pages/app/app.js → ../shared/snapshot.js` is allowed.
- `tests/storageWrites.test.js` -- scans `pages/` for storage writes; snapshot.js must pass.
- `test-setup/manual-test-plan.md` -- Norwegian, `### MT-<story>-NN — title` with **Krav**, **Steg**, **Forventet resultat**; MT-1.1-01 expects «overskriften «Focus App»» (now the wordmark).

## Tasks & Acceptance

**Execution:**
- `extension/assets/fonts/familjen-grotesk-latin.woff2`, `…-latin-ext.woff2` -- copy from mockups `fonts/` -- self-hosting.
- `extension/pages/shared/theme.css` -- tokens, font-faces, base (`box-sizing`, margins, body, `::selection` gold), type-style classes `.t-figure/.t-headline/.t-title/.t-body/.t-label/.t-button`, focus ring, buttons, `.panel`, `prefers-reduced-motion` transition removal -- UX-DR1/2.
- `extension/pages/app/app.css` -- top bar, world, slots, responsive rules -- UX-DR3/23/24.
- `extension/pages/app/app.html` -- link both stylesheets, header/nav/main markup per Boundaries, `<script type="module" src="app.js">`.
- `extension/pages/shared/snapshot.js` -- `subscribe`, `remainingMs`, `everySecond` -- AD-1/AD-4/AD-11.
- `extension/pages/app/app.js` -- wire `subscribe` to the views list.
- `tests/theme.test.js` -- parse DESIGN.md frontmatter; every colour/radius/spacing/type token present with the right value; body tabular-nums; `--font-display` used only in allowed selectors; font files byte-identical and `@font-face` URLs resolve; button classes and focus ring present; no `outline: none|0` in any `pages/` CSS.
- `tests/appFrame.test.js` -- app.html: stylesheets and `app.js` linked and exist; wordmark text «Focus App» linking to `app.html`; nav has exactly one link «Byen» with `aria-current="page"`; no «Blokkeringsliste», «Innstillinger», streak or demo text; `#hud` has `aria-live="polite"`; `#summary` and `#island` present; no inline `<script>`/`style=`.
- `tests/snapshot.test.js` -- every I/O matrix row with stubbed storage and `mock.timers`.
- `test-setup/manual-test-plan.md` -- MT-1.1-01 expected text → wordmark; add `## Story 1.4` MT-1.4-01 topplinje, -02 fokusring og tastatur, -03 tre bredder (>1000, <1000, <620), -04 200 % zoom (Norwegian).

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given the extension loaded unpacked, when the Focus App tab opens, then the top bar shows the hex wordmark, «Focus App» in Familjen Grotesk and the gold «Byen» tab, the area below is fjord water filling the viewport, and Tab moves wordmark → «Byen» with a visible gold ring (MT-1.4-01..02).
- Given the window narrowed below 1000px and 620px or zoomed to 200%, when the tab is viewed, then nothing overlaps or scrolls horizontally and the top bar wraps below 620px (MT-1.4-03..04).

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 38 findings — high 0, medium 4, low 24, false 10, maybe-false 0
- findings:
  - `[false]` `[reject]` (intent) snapshot reaches an empty `views` list; `remainingMs`/`everySecond` have no callers — no view exists yet; Stories 1.5/1.6 add them (epic dependency order), the mechanism is what this story ships.
  - `[false]` `[reject]` (intent) "never writes storage" only implicit — `tests/storageWrites.test.js` scans every file under `pages/` for writes.
  - `[false]` `[reject]` (intent) flat merge / ignoring keys untested — `STORAGE_AREA` puts each key in one area, so no collision is reachable; ignoring keys is each view's job.
  - `[low]` `[patch]` (intent) focus ring radius overridden by `.btn` (10px) and `.tabs a` (8px) — added `.btn:focus-visible` and `.tabs a:focus-visible` with `--radius-sm`, tests updated.
  - `[false]` `[reject]` (intent) links do not act on Space — native link semantics; Enter activates links, buttons (Story 1.5) take Space natively.
  - `[false]` `[reject]` (intent) targets ≥24×24 untested — tab links are ~38px tall with 14px side padding, the wordmark ≥26px; MT-1.4-04 checks it.
  - `[low]` `[reject]` (intent) responsive and zoom rules have no automated test — no DOM/browser in the test stack; covered by MT-1.4-03/04 as the story requires.
  - `[false]` `[reject]` (intent) grotesk-only rule checked by selectors — that is the rule's observable form in CSS; MT-1.4-01 checks rendering.
  - `[false]` `[reject]` (intent) no button labels shipped — the AC asks for the button set "as shared classes"; labels belong to Stories 1.5+.
  - `[low]` `[reject]` (intent) NFR-4 not addressed — MT-1.1-03 already checks open time; this story adds only two small stylesheets and two fonts.
  - `[medium]` `[patch]` (edge) `render` throwing inside floating `read()` gives an unhandled rejection — `render` wrapped in try/catch with `console.error('Focus App: render failed')`, test added.
  - `[medium]` `[patch]` (edge) one throwing view stops later views — `app.js` runs each view in its own try/catch.
  - `[low]` `[reject]` (edge) failed first read never retried — needs a failing `chrome.storage.get`, which is rare; retry adds timers and state.
  - `[low]` `[reject]` (edge) newest read fails while an older succeeded, older dropped — rare double failure; fixing adds success tracking; next change re-reads.
  - `[false]` `[reject]` (edge) session key shadows local key — keys are disjoint by `STORAGE_AREA`.
  - `[low]` `[reject]` (edge) `remainingMs(undefined)` gives NaN — views call it only with a stored end time in the matching phase; guard adds branches.
  - `[low]` `[reject]` (edge) HUD taller than a short wide viewport — HUD is empty in this story; absolute overflow makes the page scroll, nothing is lost; Story 1.5 owns HUD height.
  - `[false]` `[reject]` (edge) summary stretches under the HUD — summary text is one short line («N bygg på øya · M fokusminutter»), far narrower than the space left of a 360px HUD above 1000px.
  - `[low]` `[reject]` (edge) `aria-live` region hidden while empty may miss the first announcement — initial content on load is not announced anyway; later state changes happen while it is rendered.
  - `[low]` `[patch]` (edge) disabled buttons change on hover — hover selectors now `:hover:not(:disabled)`, test added.
  - `[low]` `[reject]` (edge) `findRule` undefined gives TypeError instead of assertion — still a failing test; cosmetic.
  - `[low]` `[reject]` (edge) test bans every `aria-label` — enforces this story's "no new UI text"; later stories update the test with their text.
  - `[low]` `[reject]` (edge) literal "Familjen Grotesk" outside the var not caught — only `--font-display` and `@font-face` spell it; adding parsing is low value.
  - `[low]` `[reject]` (edge) `outline-style: none` / `outline-width: 0` not caught — no such rule exists; widening the regex is low value.
  - `[low]` `[reject]` (edge) `cssHelpers` drops `@media` wrappers — base rules come first in both files; low value.
  - `[low]` `[reject]` (blind) newer read fails, older dropped — same as the edge row.
  - `[low]` `[reject]` (blind) no retry after a failed first read — same as the edge row.
  - `[medium]` `[patch]` (blind) render errors become unhandled rejections — same root cause as the edge rows; patched there.
  - `[false]` `[reject]` (blind) merge lets session override local — keys disjoint by `STORAGE_AREA`.
  - `[low]` `[reject]` (blind) `everySecond` first tick after 1s and drifts — views render immediately on each snapshot and compute from `Date.now()`, so no drift accumulates; at most a skipped repaint.
  - `[false]` `[reject]` (blind) `aria-live` on the whole HUD — mandated by Story 1.5's AC and DESIGN.md (HUD panel is `aria-live="polite"`).
  - `[low]` `[reject]` (blind) frame test regexes too broad — same as the edge `aria-label` row.
  - `[low]` `[patch]` (blind) MT-1.4-02 clicks the water before Tab — step 1 now reloads with F5 without clicking.
  - `[low]` `[patch]` (blind) `body { overflow-x: hidden }` hides overflow the manual tests look for — declaration removed; test asserts no `overflow-x` on body.
  - `[low]` `[reject]` (blind) wordmark SVG uses literal colours, `#2c3d52` not a token — copied verbatim from the approved mockup; a small fixed icon.
  - `[low]` `[reject]` (blind) token test checks one direction; parser skips unknown lines — DESIGN.md frontmatter is simple maps; extra tokens (`--shadow-hud`, `--ease-out`) are intentional.
  - `[medium]` `[defer]` (blind) no OFL licence shipped with the Familjen Grotesk fonts — pre-existing: the repo already carries the same fonts in the mockups without a licence; adding the exact OFL text and copyright line needs the font's upstream source.
  - `[low]` `[reject]` (blind) font-copy test reads planning docs — the byte-identical check is required by the spec; moving the mockups would be a deliberate change.

## Design Notes

- Byen link is a plain `href="app.html"`: reloading costs nothing because pages hold no state; Story 2.1 may switch views in place.
- Empty `#hud`/`#summary` use `:empty { display: none }` so the frame shows no blank panels before 1.5/1.6 fill them.
- The snapshot module merges `local` then `session` (keys never overlap per AD-6).

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-1.4-01..04 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Built Byen's frame (UX-DR1–3, UX-DR22–24, AD-1, AD-11). One shared stylesheet holds every DESIGN.md colour, type, radius and spacing token as a CSS custom property, the self-hosted Familjen Grotesk (used only for figures, headings and the wordmark), `tabular-nums` on `body`, the 2px gold focus ring and the shared button set. The Focus App tab now has the 64px top bar with the hex wordmark «Focus App» and one «Byen» tab (`aria-current="page"`, gold fill), a fjord-water world filling the viewport with empty slots for the HUD and city summary, and responsive rules below 1000px and 620px. A page module hands full snapshots of both storage areas to views at load and on every change, never writes, and offers `remainingMs`/`everySecond` for countdowns. UI texts are exactly «Focus App» and «Byen».

**Files changed:**
- `extension/assets/fonts/familjen-grotesk-latin.woff2`, `…-latin-ext.woff2` -- byte-identical copies of the mockup fonts.
- `extension/pages/shared/theme.css` -- tokens, font faces, base, type classes, focus ring, buttons, panel, reduced motion.
- `extension/pages/app/app.css` -- top bar, world, HUD/summary slots, responsive rules.
- `extension/pages/app/app.html` -- frame markup, stylesheet and module links.
- `extension/pages/app/app.js` -- subscribes and runs each view in its own try/catch.
- `extension/pages/shared/snapshot.js` -- `subscribe`, `remainingMs`, `everySecond`.
- `tests/theme.test.js`, `tests/appFrame.test.js`, `tests/snapshot.test.js`, `tests/cssHelpers.js` -- new tests and a small CSS/frontmatter parser.
- `test-setup/manual-test-plan.md` -- MT-1.1-01 updated; MT-1.4-01..04 added (Norwegian).

**Review findings:** 38 (high 0, medium 4, low 24, false 10).
- **Patched:** 1 medium entry (render/view errors now caught and logged; 3 member rows) and 4 low entries (6px focus radius on buttons and tabs, no hover on disabled buttons, MT-1.4-02 starts from a reload, `overflow-x: hidden` removed so the scrollbar checks are real).
- **Deferred:** 1 medium -- no SIL OFL licence file ships with the fonts (pre-existing in the mockups).
- **Rejected:** the rest, each with its reason in the triage log -- rare storage-read failures (no retry, older read dropped), NaN from a missing end time, HUD height and live-region timing owned by Story 1.5, test-regex breadth, literal SVG colours from the mockup, one-direction token check; false: wiring to views that do not exist yet, merge collisions (keys disjoint), Space on links, target size, `aria-live` placement (mandated).

**Follow-up review recommended: false** -- patched entries: high 0, medium 1, low 4.

**Verification:** `npm test` -- 158 pass, 0 fail (Node 26.7.0). Matrix audit: every I/O matrix row is covered by a passing test in `tests/snapshot.test.js`.

**Residual risks:**
- Nothing was run in Chrome; MT-1.4-01..04 must be run by the group.
- The fonts need an OFL licence file (deferred).
- Reduced motion disables all transitions with `!important`; Story 1.6 must not wait on `transitionend`.
- `#island` is an empty `div`; Story 1.6 draws its SVG (with its text alternative) inside it.
