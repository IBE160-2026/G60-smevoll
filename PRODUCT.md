# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain HTML, CSS and JavaScript, packaged as a Chrome extension (Manifest V3). No build step: the examiner loads the folder with "Load unpacked" (PRD NFR-8). Chosen by the user 2026-12-06.

## Users

Anyone doing concentrated work at a PC (a job, school, or spare-time learning) who drifts to distracting sites by reflex, without deciding to. The reference persona is Ida, teaching herself programming in her spare time, often working in VS Code with Chrome alongside.

Secondary audiences for v1: the project group, the teacher and the examiner, who see the product in a live demo (demo mode) and judge it as a graded course project (IBE160, Høgskolen i Molde).

## Product Purpose

Focus App catches the reflex to drift at the moment it happens, instead of relying on the user to lock things down beforehand. During a focus session, opening a blocklisted site shows a warning window with a 10-second countdown to leave before the session is lost. Every completed session adds focus minutes to a city the user builds one building at a time.

Success for v1: every requirement can be demonstrated, a session starts in two clicks, and a building is finished in a live demo using demo mode.

## Positioning

Drifting is treated as a reflex, not a lack of willpower. The app does not hard-block; it interrupts at the moment of the reflex and gives a short, fair chance to turn back. Progress is a single, calm unit (focus minutes) shown as a growing city, with no currencies, store or accounts.

## Operating Context

- Used alongside real work: Ida is usually in another program or another tab. Interruptions must be rare and earned; a finished session with timer hidden and sound off deliberately shows nothing.
- Surfaces (from the PRD): the extension UI (start session, city, settings), the warning window over a blocklisted page, the reminder window after a completed session, and the timer display (full screen, corner window in the browser, or hidden).
- Whether the extension UI is one tab or a popup plus a tab is an open UX decision (PRD Q4).
- Demo mode runs a separate demo city at 1 second = 1 minute for presentations.

## Capabilities and Constraints

- Source of truth: `.docs/planning-artifacts/prds/prd-FocusApp-2026-11-05/prd.md` (FR-1 to FR-22, NFR-1 to NFR-8). Terms follow its glossary.
- Chrome on desktop only, Manifest V3. Everything is stored locally; no login, no server, browsing history is never stored.
- Extension opens and is usable within 1 second; the warning window appears within 1 second.
- Session 10–240 min (default 25), break 1–60 min (default 5). Default blocklist: youtube.com, tiktok.com, instagram.com, reddit.com.
- Six building types, confirmed in UX 2026-12-06: Stabbur 60, Naust 120, Våningshus 180, Låve 240, Fyr 300 and Brygge 360 focus minutes. Brygge is a user-added sixth type, a deviation from the PRD's five (FR-15); the PRD must be updated.
- Streak is a number shown next to the city; it does not affect the city.
- Undecided: whether the warning window plays a sound (PRD Q1), and whether blocking within 1 second is feasible in MV3 (PRD Q2, pending a technical spike).

## Brand Commitments

- Name: Focus App.
- UI language: Norwegian (bokmål). PRD terms are translated consistently (e.g. "Abort session" → «Avbryt økt»).
- Tone after an abort is neutral: no shaming.

## Evidence on Hand

No real users, testimonials, metrics or art exist yet. Do not fabricate any. Building art must be made for the project.

## Product Principles

1. Catch the reflex, respect the work. Interrupt only on a blocklisted site, and stay silent otherwise.
2. Never reward drifting. Nothing makes triggering the warning window attractive (PRD SM-C1).
3. Light by design. Focus minutes are the only progress unit; no coins, gems, store or accounts.
4. Two clicks to focus. Starting a session must never need setup.
5. Fair and neutral. Losing a session is stated plainly, with an easy way to start again.

## Accessibility & Inclusion

No product-specific requirement established beyond a sensible baseline. Note: the PRD specifies a countdown "blinking red"; this must respect reduced-motion preferences and must not rely on color alone.
