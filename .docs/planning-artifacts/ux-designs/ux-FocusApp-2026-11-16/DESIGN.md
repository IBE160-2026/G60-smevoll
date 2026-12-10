---
name: Focus App
status: final
updated: 2026-12-07
description: A calm island of hex tiles by a Norwegian fjord that grows one building per finished goal.
colors:
  gold: "#e3b04b"
  gold-hover: "#ecc068"
  gold-ink: "#16324a"
  fjord-deep: "#16324a"
  fjord: "#21506b"
  fjord-light: "#2f6f8f"
  panel: "#122a3e"
  panel-raised: "#183650"
  panel-line: "#2c5470"
  text: "#eef3f6"
  text-muted: "#b4c8d6"
  danger: "#f0a090"
  danger-line: "#5a3a3a"
  scrim: "rgba(22,50,74,.95)"
  grass: "#7fb069"
  grass-side: "#5a8a4c"
  sand: "#e9e2cf"
  sand-side: "#b9ae92"
  rock: "#8c9a8f"
  shallow-water: "#4a98b8"
  falu-red: "#b23a2c"
  falu-red-shade: "#8e2d22"
  ochre: "#e3b04b"
  ochre-shade: "#b98a2f"
  house-white: "#f4f1ea"
  roof: "#3a3634"
  roof-shade: "#2b2827"
  window-lit: "#f2d48a"
  window-dark: "#2a3b4c"
typography:
  figure:
    fontFamily: "Familjen Grotesk, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Familjen Grotesk, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Familjen Grotesk, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1
  body:
    fontFamily: "system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  button:
    fontFamily: "system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
  label:
    fontFamily: "system-ui, Segoe UI, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
rounded:
  bar: "4px"
  sm: "6px"
  tab: "8px"
  md: "10px"
  panel: "12px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  edge: "28px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.gold-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
  button-primary-hover:
    backgroundColor: "{colors.gold-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "14px 18px"
  button-secondary-hover:
    backgroundColor: "{colors.panel-raised}"
  button-stop:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-quiet-hover:
    textColor: "{colors.text}"
  dialog-scrim:
    backgroundColor: "{colors.scrim}"
  dialog:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "24px"
    width: "440px"
  dialog-close:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.tab}"
    size: "36px"
  dialog-close-hover:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.text}"
  countdown-ring:
    textColor: "{colors.danger}"
    typography: "{typography.figure}"
    size: "104px"
  hud-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "24px"
    width: "360px"
  topbar:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    height: "64px"
    padding: "0 32px"
  nav-tab:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.tab}"
    padding: "8px 14px"
  nav-tab-active:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.gold-ink}"
  build-option:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "8px 12px 8px 8px"
  build-option-selected:
    backgroundColor: "{colors.panel-raised}"
  progress-bar:
    backgroundColor: "{colors.panel-line}"
    rounded: "{rounded.bar}"
    height: "8px"
  city-summary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  demo-badge:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
---

# Design System: Focus App

## Overview

**Visual world: «Fjordbygda»**

**Creative North Star: "The Fjord Island"**

Focus App is a calm building game, not a dashboard. The main surface is an island of flat-topped hex tiles, seen at a slant, sitting in deep fjord water under snow-capped mountain sides. Every finished goal adds one wooden building to it. The building under construction lifts out of its tile in scaffolding, with an exact progress ring around it; everything else on screen is quiet. The category default of a big ring timer over a cute card grid is refused: the timer is a figure in a panel, and the city is the picture.

The world is drawn, not illustrated: flat-shaded polygons, three tones per solid (lit face, shaded face, top), no gradients on objects, no outlines except the hairline on tile tops. Colour comes from Norwegian vernacular building: falu red, ochre yellow and white walls under dark roofs, grass with a darker extruded side, a sand shore and a grey rock point. The interface around the island is dark fjord panels with one hairline, set in Familjen Grotesk for figures and headings and the system UI face for text. Gold is the only live colour.

Density is low. One panel speaks at a time, one primary action is offered at a time, and the island takes most of the viewport. There are no currencies, glitter, confetti or reward effects; progress is minutes, shown exactly.

**Key Characteristics:**
- Island of extruded hex tiles in fjord water is the main surface; UI floats over it in opaque dark panels.
- Gold owns every live state: new progress, the active tab, the selected option, focus, the primary action.
- One drawn form per building type, reused at every size (island, picker thumbnail).
- Tabular figures everywhere; numbers are exact minutes, never rounded into vague bars.
- Motion is slow and settling (ease-out), and is removed under reduced motion.

## Colors

A deep fjord-blue ground with vernacular wood colours on the island and a single gold that marks whatever is live.

### Primary
- **Live Gold** (`gold`): new progress since the last visit (ring arc, bar segment, «+25 min siden sist» note), the active nav tab, the selected build option border, the focus ring, text selection, the demo badge, and the primary button. As label text (600 weight) it states the stake of the running session in the warning window's countdown («+25 min til naustet hvis du går tilbake»); that stake line is its only text use in the overlays. Hover deepens to Warm Gold Light (`gold-hover`). Text on gold is Fjord Ink (`gold-ink`).

### Neutral
- **Deep Fjord** (`fjord-deep`): page ground and the outer edge of the water.
- **Fjord** (`fjord`) and **Lit Fjord** (`fjord-light`): the radial water around the island, lightest near it.
- **Fjord Panel** (`panel`): top bar, HUD panel, city summary. Opaque.
- **Raised Panel** (`panel-raised`): hover and selected fill inside panels.
- **Hairline** (`panel-line`): the single 1px border on panels, secondary buttons, build options, and the empty track of the progress bar.
- **Frost Text** (`text`) and **Mist Text** (`text-muted`): primary and secondary text on panels.
- **Soft Coral** (`danger`) with **Dusk Line** (`danger-line`): the countdown colour. It is used for the «Stopp økt» action and for the warning window's countdown figure and its draining ring, nowhere else; it is the only red in the UI. Neutral, not alarming.
- **Fjord Scrim** (`scrim`, Deep Fjord at 95% opacity): covers the host page behind the warning and reminder windows; the page underneath is not clickable.

### World materials (island only)
- **Grass** (`grass`, with two near variants `#78a962` / `#86b670` alternated per tile) over **Grass Side** (`grass-side`).
- **Shore Sand** (`sand`) over **Sand Side** (`sand-side`); sand also draws the wave strokes and the dashed ghost outline of an unbuilt building.
- **Rock** (`rock`) for the rock point; **Shallow Water** (`shallow-water`, at 55% opacity) for reserved water tiles.
- **Falu Red** (`falu-red`, shade `falu-red-shade`), **Ochre** (`ochre`, shade `ochre-shade`), **House White** (`house-white`): walls. **Roof** / **Roof Shade**: every roof.
- **Lit Window** (`window-lit`) and **Dark Window** (`window-dark`).

### Named Rules
**The Gold Is Live Rule.** Gold marks only what is happening now or what to do next: unseen gain, the running session's pending minutes, the current selection, focus, and the one primary action. It is never decoration, never a badge of achievement, never a sparkle. The ochre farmhouse wall shares the hex because it is the same vernacular pigment; on the island it is material, in the UI it is state.

**The Three-Part Ring Rule.** The progress ring and the HUD bar use the same three segments in the same order: House White for progress already seen, Live Gold for progress new since the last visit, and a thin opaque Live Gold arc (3px on the ring, a 1.5px outline on the bar) for the running session's pending minutes; low-opacity gold is avoided because it mixes to khaki over fjord blue. A white start tick sits at 12 o'clock. The ring is drawn with `pathLength="100"` so the arc is exact to the minute.

### Contrast
Measured on Fjord Panel (`panel`): Frost Text 13.2:1, Mist Text 8.5:1, Live Gold 7.4:1, Soft Coral 7.1:1; Fjord Ink on Live Gold 6.7:1. Targets are WCAG AA: 4.5:1 for text, 3:1 for large text, focus indicators and UI parts. Overlays shown over third-party pages do not depend on the host page's colours: they rely on the 95% Fjord Scrim and an opaque panel.

## Typography

**Display Font:** Familjen Grotesk (self-hosted, weights 500–700, with system-ui fallback)
**Body Font:** system UI stack (system-ui, Segoe UI, Roboto, sans-serif)

**Character:** A sturdy, slightly quirky grotesk carries the figures and the names of things; the platform face carries everything you read. The pairing keeps the game warm without making the instructions feel themed.

### Hierarchy
- **Figure** (700, 52px, line-height 1, -0.02em): the one big number in the HUD (minutes «85 / 120 min», countdown «18:42 igjen»). Its unit is set in body face at 17px/500 in Mist Text. In the warning window it is the seconds countdown in Soft Coral, centred in its ring (44px under 480px).
- **Headline** (700, 26px, 1.15, -0.01em): HUD heading, e.g. «Naust under bygging», «Økt pågår»; also the warning and reminder window heading («Økta di pågår», «Økta ble avbrutt»), 22px under 480px.
- **Title** (700, 20px, 1): wordmark; the streak figure uses the same face at 24px.
- **Body** (400, 15px, 1.5): leads and running text in panels.
- **Button** (600, 16px; primary 17px; quiet 15px): button labels; the primary's sub-line («+25 min til naustet») is 13px/500 at 85% opacity.
- **Label** (400–600, 13–14px): notes, option minutes, the gain note (600, gold), the city summary. The warning window's stake line is the gold label at 600 and body size (15px); overlay notes are 14px Mist Text.

### Named Rules
**The Tabular Rule.** `font-variant-numeric: tabular-nums` is set on the body and inherited everywhere, so counting minutes never shifts layout.

**The Grotesk Is For Figures And Names Rule.** Familjen Grotesk sets numbers, headings and the wordmark only. Sentences, buttons and labels use the system face.

## Layout

The island is the viewport: an SVG filling the area below a 64px top bar, with the island centred at about 42% of the width so the HUD panel (360px wide, 28px from the top and right edges) sits over open water, not over buildings. The city summary pins to the bottom left (28px, 24px). Panel internals stack on a 16px gap with 24px padding; action groups use 10px; picker rows 8px.

Spacing steps in use: 4, 8, 12, 16, 24, 28 (viewport edge inset), 32 (top bar side padding).

Responsive: below 1000px the world becomes a column, the island a fixed 440px band, and the HUD and summary flow under it with 16px gutters. Below 620px the top bar wraps, the streak drops to its own row, and the island shrinks to 340px.

Overlays (warning and reminder windows): the scrim fills the viewport with 16px inner padding and centres one dialog of at most 440px. Inside, a head row sets the 112px vignette beside the heading and line (16px gap), then the content stacks on a 20px gap; the countdown row sits below a hairline rule with 20px above it, ring and stake line 18px apart. Below 480px the dialog padding drops to 20px and its gap to 16px, the vignette to 80px (12px gap), and the ring to 88px.

## Elevation & Depth

Depth lives in the world, not in the chrome. Tiles are extruded 16px with a darker side; buildings are three-tone solids; the tile under construction lifts 14px above the island with a soft dark ellipse shadow on the water beneath it. The UI layer is flat and opaque, separated from the world by its fill and a hairline. The HUD panel alone carries one soft ambient drop to lift it off the water; the warning and reminder dialog takes the same drop over its scrim. Over third-party pages the depth is the Fjord Scrim (Deep Fjord at 95%, no blur) with one opaque panel on it.

### Shadow Vocabulary
- **HUD lift** (`box-shadow: 0 18px 40px -12px rgba(5,15,25,.6)`): the HUD panel and the warning/reminder dialog only.
- **Tile lift** (ellipse fill `#0c2233` at 35% opacity under the lifted tile): the building under construction.

### Named Rules
**The Solid Fjord Panel Rule.** "Fjord glass" is rendered as opaque dark fjord panels (`panel`) with one 1px hairline (`panel-line`). No backdrop blur, no translucency, no frosted effect. The solidity is deliberate: decorative blur is banned, and a solid panel keeps text contrast fixed over any part of the island.

## Shapes

Two families. The world is pure geometry: flat-topped hexagons (radius 58, squashed to 0.56 for the slant), gabled houses built from planes, square towers and piers, triangular spruces, with no rounding at all. The UI is softly rounded: 12px panels, 10px buttons, options and the summary, 8px nav tabs, 6px focus ring and small controls, 4px on the progress bar, full pill only on the demo badge. Borders are always a single 1px hairline.

## Components

Reference renderings (paths relative to the UX run folder): `mockups/hovedvisning.html` (Byen) and `mockups/varselvindu.html` (Varselvindu, Påminnelse). Where a rendering and this file disagree, DESIGN.md wins.

### Buttons
Few and plain; one gold action per state.
- **Shape:** gently rounded (10px), full width in the HUD action stack.
- **Primary:** gold fill, Fjord Ink text, 16px 18px padding, 17px label with a second line saying exactly what the session adds («Start økt / +25 min til naustet»). Hover lifts to `gold-hover`; active nudges down 1px.
- **Secondary:** transparent with a hairline border and Frost Text («Ta pause · 5 min»); hover shows a Mist border and Raised Panel fill.
- **Stop:** small, left-aligned, set 28px below the content, Soft Coral text and Dusk Line border («Stopp økt»); hover brings the border to Soft Coral.
- **Quiet:** small hairline button for a step back that must stay available but not invite («Avbryt økt»): transparent, Mist Text, hairline border, 10px 16px padding, 15px label, left-aligned, not full width; hover gives Frost Text and a Mist border.
- **Disabled:** 45% opacity, not-allowed cursor.
- **Focus:** 2px gold outline, 3px offset, 6px radius, on every focusable element.

### Navigation
Top bar on Fjord Panel with a hairline below: hex wordmark (a grass hex carrying a falu-red house) and «Focus App» in the title style, then tabs «Byen», «Blokkeringsliste», «Innstillinger». Tabs are Mist Text with 8px radius; hover gives Frost Text on Raised Panel; the current tab is a gold fill with Fjord Ink. The streak («6 dager på rad») sits right, figure in grotesk 24px.

### Cards / Containers
- **HUD panel:** 360px, 12px radius, Fjord Panel fill, hairline, 24px padding, HUD lift shadow. It holds headline, figure, bar, one note and the action stack. Content changes by state; the panel is announced with `aria-live="polite"`.
- **City summary:** small pill-like plate (10px radius, 10px 16px padding) in Mist Text with the count in Frost Text: «4 bygg på øya · 745 fokusminutter».

### Progress bar
8px track in Hairline, 4px radius, carrying the same three segments as the ring (seen white, new gold, pending as an opaque gold outline). It is a real `progressbar` with min, max and current minutes.

### Build picker
A fieldset «Velg neste bygg» of six option rows: 56px drawn thumbnail of the building, name, and minutes in Mist Text. Rows have a hairline and 10px radius; hover fills Raised Panel; the checked row gets a gold border on Raised Panel. The native radio is visually hidden and focus is shown on the row.

### Building types (signature)
One drawn form per type, used identically on the island and in the picker:

| Type | Minutes | Form |
|---|---|---|
| Stabbur | 60 | Small dark-red storehouse raised on posts |
| Naust | 120 | Long falu-red boathouse, white-framed gable door |
| Våningshus | 180 | Two-storey ochre farmhouse, lit upper windows |
| Låve | 240 | Large falu-red barn with an earth ramp (låvebru) |
| Fyr | 300 | White and red stacked lighthouse with a lit lantern |
| Brygge | 360 | Plank pier on piles reaching into the water |

Placement: Naust and Brygge go on shore tiles; Fyr goes on the rock point. Brygge reaches into a reserved shallow-water tile that never becomes land, and is drawn after all tiles so no land tile covers it as the island grows. Other types fill land slots from the centre outward; unbuilt land carries spruce clusters.

### Building under construction (signature)
The current tile lifts 14px out of the island (0.9s ease-out on arrival). On it, the finished part of the building is drawn solid, clipped to exactly the progress fraction of its height; above it the remaining form is a dashed sand ghost outline, and pale scaffolding poles run to just above the built height. Around it sits the three-part ring (radius 76, 9px stroke over a 13px dark track), whose gold gain arc animates in over 1.4s after a 0.5s delay. A just-finished building gets one 3px gold ellipse around its tile, nothing more.

### Warning and reminder dialog
A calm interruption over a blocked page, not an alarm.
- **Scrim:** Fjord Scrim over the whole host page; the page is not clickable.
- **Panel:** at most 440px wide, opaque Fjord Panel, hairline, 12px radius, HUD lift, 24px padding (20px under 480px), 20px gap. It arrives with a 10px rise over 0.5s ease-out, removed under reduced motion.
- **Close:** 36px icon button top right (12px inset, 8px radius), authored SVG X in Mist Text; hover gives Frost Text on Raised Panel.
- **Vignette:** the building under construction on its lifted tile in scaffolding, 112px (80px under 480px), drawn with the same forms as the island.
- **Heading:** headline token (22px under 480px), with a Mist Text line under it; in the reminder that line states the total plainly («Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.»), with no gold.
- **Actions:** the standard button set; the countdown state offers only the quiet «Avbryt økt», the after-states one gold primary over one secondary.

### Countdown ring (signature)
The warning window's seconds countdown: the figure in Soft Coral centred in a 104px ring (88px under 480px), a 4px Soft Coral stroke over a Hairline track that drains clockwise from 12 o'clock, one step per second (1s linear). The figure gives one soft opacity pulse (0.4 to 1) per second. Under reduced motion the ring stays full and only the number changes. The stake line sits beside it in gold, the blocked domain under it in 14px Mist Text.

### Pending surfaces
Blokkeringsliste, Innstillinger, the corner timer and the full-screen timer have no mock yet. They inherit the panel, button and form tokens above and are built from EXPERIENCE.md.

## Do's and Don'ts

### Do:
- **Do** keep gold for live state and the single primary action (`gold` on `gold-ink`).
- **Do** draw ring and bar with the same three segments: white seen, gold new, thin opaque gold outline for pending, start tick at 12 o'clock.
- **Do** use opaque Fjord Panel surfaces with one 1px hairline for every UI layer over the island.
- **Do** set every number in tabular figures, with minutes exact.
- **Do** say on the primary button exactly what the action adds («+25 min til naustet»).
- **Do** draw buildings as flat-shaded three-tone solids from the world palette, one form per type, the same at every size.
- **Do** honour `prefers-reduced-motion` by removing the lift and ring transitions.

### Don't:
- **Don't** add currencies, coins, glitter, confetti, bursts or any reward effect; a finished building gets one gold outline and its place on the island.
- **Don't** use backdrop blur or translucent glass on panels.
- **Don't** put a big ring timer at the centre of the screen; the ring belongs to the building under construction. The one named exception is the warning window's countdown ring (Soft Coral, 4px over a Hairline track, 104px, 88px on narrow screens, draining clockwise from 12 o'clock; full and static under reduced motion).
- **Don't** use gold as decoration or to celebrate; if nothing is live, nothing is gold.
- **Don't** let a land tile cover the Brygge; its water tile stays water.
- **Don't** add gradients or outlines to buildings; shading is by flat face tone only.
