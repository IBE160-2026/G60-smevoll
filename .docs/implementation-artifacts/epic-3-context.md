# Epic 3 Context: The city grows

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

When a building reaches its required minutes it stands finished on the island with one gold outline. Leftover minutes carry over and can finish several buildings in a row. Ida picks the next of six types in Byggvelger, and the pick locks once a session starts. All six building forms and their placement rules are drawn, and the streak of consecutive days is counted and shown in the top bar. Epic 1 built only the Stabbur on the island with a fixed pick. This epic turns the island into a city that grows from focus minutes alone, with no reward noise and no streak pressure.

## Stories

- Story 3.1: All six buildings on the island
- Story 3.2: Pick the next building
- Story 3.3: A finished building stands on the island
- Story 3.4: The streak

## Requirements & Constraints

- Types: 1 Stabbur 60, 2 Naust 120, 3 Våningshus 180, 4 Låve 240, 5 Fyr 300, 6 Brygge 360 min. Any type can be built any number of times.
- Completion adds the full session length. While minutes cover the pick's requirement, the loop finishes another building of the *picked* type, so several can finish in a row, and the remainder carries over. A pick change never finishes a building; only the next completion does.
- Pick: default is `1` before the first building, then the last built type, because finishing never changes `pick`. The pick can be changed until a session starts, then stays locked until that building finishes. Stop and abort leave the lock in place. Before the first building the picker is hidden and Stabbur is fixed. This is a deliberate UX deviation from the PRD wording.
- Streak: a local calendar day with at least one completed session adds one. A full day with none resets it to 0. Today counts as unbroken until local midnight. A session crossing midnight counts for the day it ends. Stopped, aborted and warning-aborted sessions never count, and neither do demo sessions.
- Focus minutes are the only progress unit (no currencies). Nothing celebrates: no confetti, glow, sound, badge or praise, and no streak-loss warnings.
- Testing: every core rule gets `node:test` tests with a fixed `now` (TZ Europe/Oslo from `tests/setup.js`). Placement and streak edge cases include 40 buildings per type, month and year boundaries, a leap day and DST days. Browser behaviour goes into `test-setup/manual-test-plan.md`.

## Technical Decisions

- **`core/buildings.js`:** one type table plus `requiredMinutes(type)` (from 1.2), and `availableTypes(progress)` → `[1..6]` always. It is the only availability check and the hook for the optional skill tree. Pages may import it.
- **`shared/text.js`:** three name forms per type: display name, indefinite lower-case, definite. These already exist from 1.2 and are verified, not extended. Core returns no display strings; types are numbers 1–6 in data.
- **`pickBuilding { type }`:** accepted in any phase when `pickLocked` is false. Sets `progress[activeMode].pick`, emits no effects, and re-picking the same type is `ok`. Rejections: `wrongPhase` while locked; `outOfRange` for a number not in `availableTypes` (0, 7, 2.5); `invalidPayload` for a missing or non-number value. A rejected intent changes nothing. `startSession` sets `pickLocked = true`.
- **Completion loop:** each finish appends to `finished`, subtracts the requirement and sets `pickLocked = false`. The step writes `lastChoice = { gainMin, finishedTypes }` (`[]` if nothing finished) and adds today's date to `streakDates` in real mode only. The reducer reads and writes only `progress[activeMode]`.
- **`pages/shared/island.js`:** shared by Byen and the full-screen window. One exported form function per type renders both the island building and a standalone thumbnail (56px picker). The pure, DOM-free `place(finished, pick)` returns one tile per finished building in order, then the tile under construction. It is deterministic, never shares a tile, and never moves a placed building when later ones finish or the pick changes. It never uses a reserved water tile as land, falls back in a fixed order, and grows the island outward when slots run out.
- **Forms drawn twice:** `overlay/overlay.js` imports nothing, so the six forms are also inlined there for the vignette. A comment in each file names the other copy, and both must change together.
- **`core/streak.js`:** `streak(dates, today)` on local `YYYY-MM-DD` strings is the only streak computation. It tolerates unsorted and duplicate dates and never throws. Views call it with the page's local date on `progress[activeMode].streakDates`, so demo mode later shows its own streak with no extra code.
- **Seen tracking:** only Byen sends `markSeen { finishedCount, minutes }`. With new finishes, the "new" gain is the sum of `requiredMinutes` over the new finishes, plus `minutes`, minus `seen.minutes`. The ring's seen part is 0 and its gold new part is all of `minutes`. Without new finishes the Epic 1 rule (`minutes − seen.minutes`) holds.

## UX & Interaction Patterns

- **Forms:** flat-shaded three-tone solids from the world palette, no gradients or outlines, identical at every size. Stabbur is a small dark-red storehouse on posts. Naust is a long falu-red boathouse with a white-framed gable door. Våningshus is a two-storey ochre house with lit upper windows. Låve is a large falu-red barn with a låvebru ramp. Fyr is a white and red lighthouse with a lit lantern. Brygge is a plank pier on piles.
- **Placement:** Naust goes on a shore tile and the first Fyr on the rock point. Brygge goes on a shore tile reaching into its own reserved shallow-water tile, drawn after all land tiles so no land tile ever covers it. Stabbur, Våningshus and Låve fill land slots from the centre outward. Spruces stand only on unbuilt land.
- **Under construction (any type):** the tile lifts 14px with an ellipse shadow. The solid part is clipped to `minutes/required` of the form's height, with a dashed sand ghost above and scaffolding to just above the built height. Under reduced motion the tile shows in its final position with no animation.
- **Finished outline:** one 3px gold ellipse around every building at index ≥ `seen.finishedCount`. It stays while Byen stays visible, even after `markSeen`, and is gone the next time Byen becomes visible. It looks the same under reduced motion.
- **Island stays non-interactive.** Text alternative: «4 bygg på øya: stabbur, stabbur, våningshus, brygge», singular «1 bygg på øya: naust». Summary: «N bygg på øya · M fokusminutter», where M is the sum of finished requirements plus `minutes`.
- **Byggvelger «Velg neste bygg»:** a native radio fieldset with six rows: thumbnail, name, and «· 60 min» in Mist Text. The checked row gets a gold border on Raised Panel. The radio is visually hidden and focus shows on the row. Arrow keys move the pick and each change sends `pickBuilding`; the checked row is rendered only from storage. A pick change moves the lifted tile, ghost and ring at once, shows the figure against the new requirement («15 / 300 min»), and every primary sub-line names the new pick in definite form («+25 min til fyret»).
- **When the picker shows:** after a finish, through choice and break, and in idle until a session starts. It is hidden in First use and while running. Hidden in idle when `pickLocked` is true, where the HUD shows «Naustet er låst til det står ferdig. Etterpå velger du neste bygg.».
- **Choice HUD:** headline «Bygg ferdig, velg neste», or «2 bygg står ferdig: stabbur og stabbur» / «3 bygg står ferdig: stabbur, naust og stabbur». Carry-over line «Det har fått plass på øya. N minutter gikk videre til neste bygg.», with «1 minutt …» for N = 1 and only the first sentence for N = 0. «Ny økt» is the only primary; «Ta pause · N min» is secondary.
- **Streak:** plain text on the right of the top bar: «N dager på rad», «1 dag på rad», «0 dager på rad». The figure is Familjen Grotesk 24px. It is not focusable, not clickable and not gold. It updates on `storage.onChanged`, at local midnight and on `visibilitychange`. Below 620px it drops to its own row, and it stays readable at 200% zoom.
- Copy: bokmål, *du*, neutral, exact numbers, definite building names in running text, no exclamation marks.

## Cross-Story Dependencies

- 3.1 (form functions, thumbnail export, `place`, fixture state loadable via the service-worker console) precedes 3.2, which reuses the thumbnails, and 3.3, which draws outlines on placed tiles.
- 3.2 (`availableTypes`, `pickBuilding`, picker) precedes 3.3, which shows the picker in choice and break states.
- 3.4 is independent of 3.1–3.3. It relies on the completion step from 1.2 that already adds `streakDates`.
- Builds on Epic 1: reducer, completion loop, `markSeen` and seen ring/bar, Byen HUD and top bar, island renderer with the Stabbur. Builds on Epic 2: the overlay vignette, which 3.1 checks against Byen for all six types using `test-setup/test-blocklist.md`.
- Later: Epic 4's full-screen window reuses `island.js`. Epic 5's demo city uses `progress.demo` with no streak dates, so its streak is always 0. Epic 6's skill tree plugs into `availableTypes`.
