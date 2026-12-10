---
version: 1
slug: "mockups-hovedvisning-html"
primary_target: "mockups/hovedvisning.html"
related_targets: []
---

# Hovedvisningen (Byen)

Scope: the main view of the Focus App extension tab (one tab holds start, city and settings). Visitor mode: Operate.
Audience and job: Ida opens the tab to start a session in two clicks (icon, then «Start økt»), and to see her city and the building under construction grow.
States to cover: idle/ready (default), new progress not yet seen, session running, end-of-session choice waiting, break running, building just finished, first use (empty island, Type 1 preselected), demo mode on.
Constraints: Norwegian (bokmål) UI; plain HTML/CSS/JS; no currencies, rewards spam or glitter; nothing rewards triggering the warning window; streak is a number next to the city.
Unresolved: building names and art for Type 1–5 (proposed in build, confirmed by the user); warning window, reminder window and settings come later and inherit this world.

## Direction contract

THESIS: The city is a calm building game, not a dashboard: an island of hex tiles by a Norwegian fjord that grows one building per finished goal. It refuses the category default of a big ring timer over a cute card grid.

OWN-WORLD: Deep fjord blue ground (#16324a to #2f6f8f), grass tiles with a darker extruded side, sand shore, flat-shaded wooden houses in falu red, ochre yellow and white with dark roofs. Gold (#e3b04b) owns every live state. Panels are dark fjord glass with one hairline. Familjen Grotesk for figures and headings, system UI for text, tabular figures everywhere.

STORY: Ida sees her island first, then the building in scaffolding and how far it has come, understands one session adds exactly 25 min to it, and presses «Start økt».

FIRST VIEWPORT: Top bar (wordmark, Byen/Blokkeringsliste/Innstillinger, streak right). The island fills the viewport left and centre, the scaffolded tile lifted with a gold exact progress ring. A HUD panel top right: type, 85/120 min, bar with unseen gain in gold, primary «Start økt · +25 min til bygget», secondary «Velg neste bygg». Small city summary bottom left.

FORM: Grounded candidate 6 of 7 (hex-tile Nordic village builder), seed:894ba1fca6c38721. Signature move: the building under construction lifts out of the island in scaffolding, its exact gold ring filling as minutes arrive; raises from streaming wall (focus lift), labanotation (exact length), j-card (start says what it adds), exposure record (tabular figures), Emigre (one drawn form per type everywhere).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
