---
name: Focus App
title: Focus App — Experience
status: final
created: 2026-11-16
updated: 2026-12-07
sources:
  - ../../prds/prd-FocusApp-2026-11-05/prd.md
---

# Focus App — Experience Spine

`DESIGN.md` owns how Focus App looks. This file owns how it works. Requirements are cited by their PRD numbers (FR-n, NFR-n, UJ-n) and are not repeated here. Tokens are referenced as `{colors.gold}` and similar. Where this file and a mock disagree, this file and `DESIGN.md` win.

## Foundation

- **Form factor:** Chrome on desktop, as a Manifest V3 extension (NFR-7). Keyboard and mouse. There is no touch or mobile surface in v1.
- **UI system:** none. Plain HTML, CSS and JS with no build step (NFR-8). Native form controls are styled per `DESIGN.md`.
- **Visual identity:** `DESIGN.md` (Fjordbygda: a hex-tile island in a fjord).
- **UI language:** Norwegian bokmål throughout. PRD terms are translated as follows: session → *økt*, focus minutes → *fokusminutter*, break → *pause*, blocklist → *blokkeringsliste*, warning window → *varselvindu*, reminder window → *påminnelse*, building under construction → *bygget under bygging*, streak → *dager på rad*, demo mode → *demomodus*, «Abort session» → «Avbryt økt», end-of-session choice → *valget etter økta* («Ny økt» or «Ta pause»), timer display → *hjørne* / *fullskjerm* / *skjult*. Building types: Type 1 Stabbur (60), Type 2 Naust (120), Type 3 Våningshus (180), Type 4 Låve (240), Type 5 Fyr (300), Type 6 Brygge (360; a deviation from the brief, D-4 in the PRD).
- **Stakes:** a graded course project (IBE160). Every behaviour must be demonstrable, using demo mode where needed (§7 in the PRD).

## Information Architecture

One extension tab holds everything (PRD Q4, resolved). Clicking the toolbar icon opens the Focus App tab, or focuses it if it is already open, and lands on **Byen**. With the default settings, «Start økt» is the second click (FR-1).

| Surface | Where it lives | Reached from | Purpose | PRD |
|---|---|---|---|---|
| **Byen** | Focus App tab | Toolbar icon; top-bar tab; clicking the corner timer | The island, the building under construction, the HUD panel with the current state's one action, the streak and the city summary | FR-1, FR-4, FR-6, FR-14–18, FR-22 |
| **Byggvelger** «Velg neste bygg» | HUD panel on Byen | Shown after a session or building is finished, and in idle while the pick is open | Pick the next building type out of six | FR-16 |
| **Blokkeringsliste** | Focus App tab | Top-bar tab | Add and remove blocked domains | FR-8 |
| **Innstillinger** | Focus App tab | Top-bar tab | Session and break lengths, timer display, sound, and demo mode at the bottom | FR-2, FR-3, FR-5, FR-19 |
| **Corner timer** | Content overlay in the corner of the active browser tab | Appears while a session runs, if timer display is *hjørne* | Countdown and building name. Clicking it focuses the Focus App tab | FR-3 |
| **Full-screen timer** | Its own browser window | Opens when a session starts, if timer display is *fullskjerm* | The island as a picture for a second monitor, with the building growing live and a large countdown | FR-3 |
| **Varselvindu** | Modal overlay on the blocklisted page | A blocklisted site in the active tab during a session | 10-second countdown; leave to keep the session | FR-9–11 |
| **Påminnelse** | Modal overlay on the blocklisted page | A blocklisted site between a completed session and the choice | Says the session is done and offers the choice; no penalty | FR-12 |

Navigation is the top bar: wordmark (links to Byen), then the tabs «Byen», «Blokkeringsliste», «Innstillinger», and the streak on the right. There are no other pages and no nested navigation. The overlays on web pages are never stacked: a page shows at most one Focus App overlay at a time, so the corner timer hides while the warning window or reminder window is shown. On pages where Chrome does not allow overlays (`chrome://` pages, the Chrome Web Store, the built-in PDF viewer) there is no corner timer and no warning window; the tab title still updates.

→ Composition references: `mockups/hovedvisning.html` (Byen in all seven states) and `mockups/varselvindu.html` (Varselvindu and Påminnelse: `?state=countdown`, `aborted`, `reminder`).

Known divergences in `hovedvisning.html`, where this file wins: `#first` has the heading «Ditt første bygg: stabbur»; `#finished` has the heading «Naustet står ferdig», preselects Låve and offers only «Start økt», without «Ta pause»; `#idle` shows the «new progress» variant.

## Voice and Tone

Microcopy rules. The brand posture is in `DESIGN.md` → Overview.

- Address the user as *du*. Use short, complete sentences in a neutral tone. No exclamation marks.
- Numbers are exact: «+25 min til naustet», never «nesten ferdig».
- Copy never shames, praises or rewards drifting. An aborted session is a fact, not a failure (SM-C1).
- Building names are common nouns and take the definite form in running text: «naustet», «stabburet».

| Do | Don't |
|---|---|
| «Start økt» / «+25 min til naustet» | «Kom i gang!» |
| «Økta er ferdig» | «Gratulerer! Du klarte det!» |
| «Økta di pågår. Forlat siden innen 10 sekunder, ellers avbrytes økta.» | «Stopp! Du blir distrahert!» |
| «Økta ble avbrutt. Vil du starte en ny?» | «Du mistet økta.» |
| «Det har fått plass på øya. 15 minutter gikk videre til neste bygg.» | «Nytt bygg låst opp! 🎉» |
| «Ingenting er blokkert nå.» | «Fri! Kos deg!» |
| «Lagret» | «Innstillingene ble lagret.» |
| «Fortsatte etter pause i Chrome» | «Økta ble gjenopprettet etter en feil» |

## Component Patterns

Behaviour only. The visual specs are in `DESIGN.md` → Components.

| Component | Behavioural rules |
|---|---|
| **Top bar** | The wordmark and «Byen» lead to Byen; «Blokkeringsliste» and «Innstillinger» switch the tab's view in place, with the current one marked `aria-current="page"`. The streak is text, not a control. |
| **Island** | Not interactive: no hover, focus or click on tiles or buildings. It is an image with a text alternative (see Accessibility Floor). |
| **HUD panel** | Holds at most one primary (gold) action for the current state; «Session running» has none by design, because its only action is «Stopp økt». Its content changes with the state (see State Patterns). It is `aria-live="polite"`, so state changes are announced once. |
| **Primary button** | Its second line always says what it adds («+25 min til naustet»). One click acts at once; nothing in the app asks «Er du sikker?». |
| **Secondary button** | «Ta pause · N min» and «Nei takk». Acts at once like the primary button, with N always the current break length. |
| **«Stopp økt»** | Shown only while a session runs, set apart below the action stack. Stops at once with no confirmation and counts as an abort (FR-22). The HUD goes back to idle. No end-of-session choice or reminder follows. |
| **Byggvelger** | A radio group of six rows. The current pick is preselected: the last built type, or Stabbur before the first building (FR-16). The pick is open from the moment a building is finished until the next session starts, including across a break; before the first building it is open from first use. Changing the pick moves the lifted tile and the ghost outline to the new type's place on the island at once, and minutes carried over go to the new pick. While a session runs, the picker is not shown, and the HUD names the locked type. |
| **Progress ring + bar** | Exact to the minute (`DESIGN.md` → Three-Part Ring Rule). «Seen» progress is what was visible the last time Byen was shown. The gold «new» part animates in once when Byen becomes visible, then counts as seen. |
| **Corner timer** | Shows the countdown (mm:ss) and the building name. Nothing else, and no buttons. Clicking it opens or focuses the Focus App tab. It stays in the same corner on every page and is not shown over other programs (FR-3). It hides while the warning window or reminder window is shown on the page, and disappears when the session ends or stops. |
| **Full-screen timer window** | Opens when a session starts with *fullskjerm*. It shows the island with the building under construction growing live, and the HUD with the countdown as the large figure. It has no buttons except «Lukk»; closing the window only hides the timer, and the session keeps running. When the session ends, it shows «Økta er ferdig» and the gain until the user makes the choice in the Focus App tab. |
| **Varselvindu** | Heading «Økta di pågår», the line «Forlat siden innen 10 sekunder, ellers avbrytes økta.», the countdown, and beside it the stake «+25 min til naustet hvis du går tilbake» with the blocked domain («videoside.no er på blokkeringslista.»). Modal over the dimmed page, which cannot be clicked. Focus lands on the heading, not on a button, so a reflex Enter does nothing. Esc is ignored, because closing aborts. Tab moves to «Avbryt økt» and the close button; both abort at once (FR-11). The countdown pulses once per second (see Accessibility Floor). Leaving the site (closing the tab, navigating away or switching tab) removes it, and the session continues (FR-10). Returning to a blocklisted tab later counts as opening the site again and starts a new 10-second countdown (FR-9); the tab-flip loophole is accepted for v1. |
| **Varselvindu after an abort** | The same window changes to «Økta ble avbrutt. Vil du starte en ny?» with «Start ny økt» and «Nei takk». A note says the building is unchanged («Naustet står som før, med 85 av 120 min.»). «Nei takk», the close button and Esc all close it and leave the page usable. «Start ny økt» on a blocklisted page starts a session and immediately shows a new countdown (FR-11). |
| **Påminnelse** | Modal like the warning window, but with no countdown, no red and no loss. It says «Økta er ferdig», «Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.» and «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.», and offers «Ny økt» (primary) and «Ta pause · 5 min». A break leaves the page usable. A new session turns it into the warning window (FR-12). Esc and the close button just close it; it comes back on the next blocklisted page until the choice is made. |
| **Blocklist input** | One field and «Legg til». A pasted URL is reduced to its domain (`https://www.youtube.com/watch?v=…` → `youtube.com`), and the domain is shown before saving. Duplicates and invalid entries get an inline message under the field. Each row has «Fjern», which removes it at once and shows «Angre» for about 5 seconds. Changes apply to the next page opened (FR-8). |
| **Settings fields** | Saved as soon as they change, with a short «Lagret» next to the field. There is no Save button. Out-of-range values (session 10–240, break 1–60 whole minutes) show an inline message and keep the last valid value (FR-2). A changed length applies from the next session. |
| **Demo-mode switch** | In its own section, «For presentasjon», at the bottom of Innstillinger. Text above the switch explains, without help, that 1 second counts as 1 minute, that demo mode uses its own demo city, and that turning it off brings the real city and streak back unchanged (FR-20, FR-21). While a session, break or choice is in progress, the switch is disabled with the reason shown next to it (FR-19). While demo mode is on, the top bar shows the «Demomodus · 1 sek = 1 min» badge, and the streak reads «0 dager på rad», the demo city's own. Below the switch, «Nullstill demobyen» empties the demo city at once (no confirmation, as everywhere). It is shown only while demo mode is on, and is disabled with the same reason as the switch while a session, break or choice is in progress (FR-21). |
| **Tab title** | Reflects the state: «Focus App · Byen» normally, «19 min igjen · Focus App» while a session runs (updated each minute, and each second in the last minute), «Økta er ferdig · Focus App» from completion until the choice is made, and «Pause · N min igjen · Focus App» during a break. This is the only background signal besides the sound (FR-5). There is no icon badge, popup or system notification. |

## State Patterns

States of **Byen**. The anchors refer to the prototype (`mockups/hovedvisning.html#…`).

| State | Anchor | HUD content | Primary action | Other |
|---|---|---|---|---|
| First use | `#first` | «Øya di», empty bar for Stabbur, a short line saying that no setup is needed and which sites are blocked | «Start økt» +25 min | Picker hidden; Stabbur preselected (UJ-4). City summary «Øya er tom. Første bygg kommer etter 60 fokusminutter.» Streak «0 dager på rad» (singular «1 dag på rad») |
| Idle | `#idle` | «‹Bygg› under bygging», minutes «85 / 120 min» | «Start økt» +N min | Picker reachable while the pick is open |
| Idle with new progress | — | As idle, plus the gold gain note «+25 min siden sist» | «Start økt» | Shown once, then counts as seen |
| Session running | `#running` | «Økt pågår», countdown «18:42 igjen», pending arc on the ring | None by design | «Stopp økt» below; type locked; optional muted line «Fortsatte etter pause i Chrome» |
| Choice waiting | `#choice` | «Økta er ferdig», the gain shown on the ring and bar | «Ny økt» | «Ta pause · N min» (secondary); no time limit (FR-6) |
| Building finished | `#finished` | «Bygg ferdig, velg neste», carry-over line | «Ny økt» | This is «Choice waiting» plus the picker: «Ta pause · N min» (secondary) is offered, and the reminder window is active. One gold outline around the new building |
| Several buildings finished | — | «2 bygg står ferdig: stabbur og stabbur», then the carry-over line | «Ny økt» | As «Building finished»; every building finished since the last visit gets the gold outline (FR-15) |
| Break | `#break` | «Pause», countdown, «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.» | «Start økt nå» | Ends with the sound if it is on; nothing starts by itself. When it ends, Byen goes to Idle (with the picker if the pick is open) |
| Demo mode | `#demo` | As the other states, on the demo city | As the underlying state | «Demomodus · 1 sek = 1 min» badge in the top bar |

Other states:

| State | Surface | Treatment |
|---|---|---|
| Session completed with the tab hidden | Tab title; sound | The title changes; the sound plays if it is on. Otherwise nothing interrupts (UJ-1 edge case). The result waits in the «Choice waiting» state. |
| Session resumed after Chrome closed or the PC slept | Byen | The HUD shows the muted line «Fortsatte etter pause i Chrome» until the session ends. No popup. If the active tab is blocklisted, a new warning countdown starts (FR-7). |
| Session completes during a warning countdown | Varselvindu | The window turns into the reminder window in place (FR-11). |
| Empty blocklist | Blokkeringsliste | «Ingen sider er blokkert. Legg til en side over.» |
| Demo switch locked | Innstillinger | The switch is disabled, with a reason such as «Kan endres når ingen økt eller pause pågår.» |
| Page that does not allow overlays | Chrome's own pages, Web Store, PDF viewer | No corner timer and no warning window; the tab title still updates |
| Focus | All surfaces | `DESIGN.md` focus ring on every focusable element; the native outline is never removed without replacement. |

## Interaction Primitives

- Click or Enter/Space acts. There is no drag, long-press, swipe or hover-only action.
- **No confirmation dialogs anywhere.** Aborting, stopping and removing act at once; removing a blocklist entry offers «Angre» instead.
- At most one primary action is visible at a time.
- The app never moves focus away from what the user is doing in another tab. Only the warning window and the reminder window take focus, and only inside the blocklisted page.
- **Banned:** system notifications, toolbar icon badges, confetti or reward effects, celebratory sounds beyond the one end-of-session sound, streak-loss warnings, and anything that rewards opening the warning window (SM-C1, NFR-5).

## Accessibility Floor

Behavioural. Visual contrast targets are in `DESIGN.md` → Colors.

- **Keyboard:** everything works with the keyboard alone, in reading order: top bar, HUD, picker, city summary. The picker is a native radio group (arrow keys move the pick).
- **Screen readers:** the HUD is a polite live region, so each state change is announced once. The island SVG has a text alternative that lists the buildings («4 bygg på øya: stabbur, naust, …»). The progress bar is a real `progressbar` with min, max and current minutes. The warning window is `role="alertdialog"` with its heading as the label, and the countdown is announced at 10, 5 and 0 seconds, not every second.
- **Blinking:** the warning countdown pulses once per second in step with the number, well under 3 flashes per second. With `prefers-reduced-motion` it is steady red, and only the number changes.
- **Reduced motion:** removes the tile lift, the ring and bar animation and the blink. The final states are shown at once.
- **Colour is never the only signal:** the gain is also written («+25 min siden sist»), and the countdown is also a number.
- **Sound** is never the only signal: the title and the state on Byen carry the same information.
- **Targets:** at least 24×24 px, and the primary actions are full-width in the HUD.
- **Zoom:** usable at 200% browser zoom through the responsive layout in `DESIGN.md` → Layout.

## Inspiration & Anti-patterns

- **Lifted from calm city-builders:** the city as a living picture you return to, which grows only through what you did.
- **Lifted from the Pomodoro technique:** fixed-length sessions with chosen breaks (25/5 by default).
- **Rejected — mobile-game rewards:** coins, chests, glitter and reward spam (NFR-5).
- **Rejected — punishing focus apps:** dead trees and broken streak alarms. Aborting is neutral, and the city never loses a building.
- **Rejected — the productivity dashboard:** a big central ring timer over cards and charts. The timer is a figure in a panel; the island is the picture.

## Key Flows

The protagonist is Ida, as in the PRD's journeys (UJ-1 to UJ-4).

### Flow 1 — A completed session (UJ-1: Ida, spare-time programming, VS Code beside Chrome)

1. Ida clicks the Focus App icon. The tab opens on Byen, idle: «Naust under bygging · 85 / 120 min».
2. She clicks «Start økt · +25 min til naustet». The HUD changes to «Økt pågår · 25:00 igjen», and the corner timer appears in her browser.
3. She works in VS Code. By reflex she opens youtube.com. The warning window «Økta di pågår» appears over the page within a second, with the heading focused and «10» pulsing red.
4. She closes the tab within the 10 seconds. The warning window is gone, and the session continues.
5. The timer reaches zero while Byen is in the background. The sound plays, and the tab title changes to «Økta er ferdig · Focus App».
6. **Climax:** She switches to the Focus App tab. The gold arc grows on the ring around the naust, and the scaffolding rises: «110 / 120 min», «+25 min siden sist».
7. She clicks «Ta pause · 5 min». The HUD shows «Pause» and «Ingenting er blokkert nå.»

Failure: if she opens a blocklisted site after step 5 but before choosing, the reminder window appears instead, with no countdown, and offers the same choice (FR-12).

Edge: with the timer display set to *fullskjerm*, step 2 also opens the full-screen timer window, which she drags to her second monitor; the island there grows live and shows «Økta er ferdig» at step 5 (FR-3).

### Flow 2 — The session is lost (UJ-2: Ida, a tired day)

1. During a session, Ida opens YouTube. The warning window appears with the countdown.
2. She stays. The countdown reaches zero.
3. **Climax:** The window changes in place to «Økta ble avbrutt. Vil du starte en ny?» with «Start ny økt» and «Nei takk». Nothing is said about loss, and nothing is taken from the city.
4. She clicks «Nei takk». The window closes, and YouTube works as normal.

Edge: «Start ny økt» while still on YouTube starts the session and shows a new 10-second countdown at once (FR-11).

### Flow 3 — A building is finished (UJ-3: Ida, some weeks in)

1. A session completes and brings the naust past 120 minutes.
2. Ida opens the Focus App tab.
3. **Climax:** The naust stands finished on the shore with one gold outline around its tile. The HUD says «Bygg ferdig, velg neste» and «Det har fått plass på øya. 15 minutter gikk videre til neste bygg.»
4. The picker is open with Naust preselected. She picks «Fyr · 300 min» and sees the ghost outline on the rock point.
5. She clicks «Ny økt · +25 min til fyret». The pick is now locked.

Edges (UJ-3): if she does not pick, Naust is built again. If the session carried enough minutes to finish more than one building, every one of them gets the gold outline and the HUD names them all (FR-15). She can also choose «Ta pause» here; the pick stays open through the break.

### Flow 4 — First session (UJ-4: Ida, installation day)

1. Ida installs the extension and clicks the icon. Byen shows a small island with spruces, an empty Stabbur ghost and an empty ring. The HUD says that no setup is needed and that YouTube, TikTok, Instagram and Reddit are blocked during the session.
2. She clicks «Start økt». A session with the defaults starts (25 min, corner timer, sound on).
3. **Climax:** The session ends, the sound plays, and the first white-and-gold arc appears around the stabbur. The streak in the top bar reads «1 dag på rad».
4. Later she opens «Innstillinger», sets the session to 45 minutes and sees «Lagret». In «Blokkeringsliste» she pastes a long YouTube Shorts URL; it becomes `youtube.com`, which is already on the list, and she is told so.

Edge: if her first session is stopped or aborted, the island and the empty Stabbur ghost stay as they were, and «Start økt» is offered again; nothing marks the abort.

### Flow 5 — The examiner tries demo mode alone (SM-3)

1. The examiner loads the extension unpacked from the README and opens Focus App. The real city is empty.
2. They open «Innstillinger» and scroll to «For presentasjon». The text explains that 1 second counts as 1 minute and that the demo city is separate.
3. They turn on demo mode. The «Demomodus · 1 sek = 1 min» badge appears in the top bar, and Byen shows the demo city.
4. They start a session. It takes 25 seconds. On the way they open youtube.com and see the warning window, whose countdown still runs in real time (FR-20).
5. **Climax:** After a few sessions, the stabbur is finished and stands on the island with its gold outline. A building took about a minute.
6. They choose «Ta pause · 5 min», which takes 5 seconds in demo mode, and wait for the break to end, because the switch is locked during a choice and during a break (FR-19).
7. They turn demo mode off. The real city and streak come back unchanged (FR-21).

Failure: if they try to turn demo mode off during a session, a break or a waiting choice, the switch is disabled with the reason shown next to it.

## Open Items

- Blokkeringsliste, Innstillinger, the corner timer and the full-screen timer have no mock; they will be built from this file and `DESIGN.md` (a spine-only choice, logged).
- ~~Whether the warning window plays a sound~~ Decided 2026-12-07: it does, behind its own switch in Innstillinger («Lyd når varselvinduet vises»), off by default (PRD §8, question 1; architecture AD-12).
