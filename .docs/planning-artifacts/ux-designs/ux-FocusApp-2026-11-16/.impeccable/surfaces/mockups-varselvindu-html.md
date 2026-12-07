---
version: 1
slug: "mockups-varselvindu-html"
primary_target: "mockups/varselvindu.html"
related_targets: []
---

# Varselvinduet og påminnelsen

Scope: the overlay Focus App draws over a blocklisted web page: the warning window during a running session, the same window after an abort, and the reminder window after a completed session. Visitor mode: Operate. Prototype only: it sits over a generic stand-in web page.
Audience and job: Ida has opened a blocked site by reflex. In under two seconds she must understand that her session is running, that she has 10 seconds, and that leaving keeps it. After an abort, she decides about a new session without being shamed. In the reminder, she makes the end-of-session choice.
States to cover: countdown (10 → 0, pulsing), after abort, reminder; reduced motion; keyboard focus on the heading.
Constraints: behaviour per EXPERIENCE.md (Varselvindu, Varselvindu after an abort, Påminnelse, Accessibility Floor). Norwegian copy as decided: «Økta di pågår» / «Forlat siden innen 10 sekunder, ellers avbrytes økta.», «Økta ble avbrutt. Vil du starte en ny?», «Økta er ferdig». No alarm, no shake, nothing drawn as broken or lost (SM-C1). Esc ignored in the countdown state.
Unresolved: whether the window plays a sound (PRD §8, spike).

## Direction contract

THESIS: The interruption is a calm fjord panel that names the stake exactly, not an alarm. It refuses the category default of a red full-screen block page with a shouting stop sign.

OWN-WORLD: The page behind is dimmed with fjord-deep at high opacity, unclickable. One centred opaque Fjord Panel with one hairline and the HUD lift. Soft Coral is the only red and lives only in the countdown figure and its ring. Gold marks the running session's pending minutes in the stake line (DESIGN.md Gold Is Live) and the single primary action. Familjen Grotesk for the countdown and heading, system UI for text, tabular figures.

STORY: Ida sees «Økta di pågår», a pulsing 10, and her naust in scaffolding with «+25 min til naustet hvis du går tilbake». She closes the tab. If she stays, the window says «Økta ble avbrutt» and offers a new session or «Nei takk».

FIRST VIEWPORT: The stand-in page fills the browser, dimmed. A 440px panel centred: left, a 112px vignette of the naust on its lifted tile in scaffolding; right, heading and line. Below a hairline rule, the countdown figure (52px, the DESIGN.md figure token) inside a thin Soft Coral ring that drains clockwise, with the stake line beside it, because the stake reads as the countdown's consequence, and the blocked domain under it; and the two abort controls set small and quiet: «Avbryt økt» as a hairline button, close as an icon button top right.

FORM: Extension of the established Fjordbygda world (hovedvisning). seed: none (pinned) — «inherit the Fjordbygda world; small, factual stake; firm but calm».

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
