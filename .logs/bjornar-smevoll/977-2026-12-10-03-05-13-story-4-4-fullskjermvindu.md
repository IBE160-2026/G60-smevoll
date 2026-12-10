# Story 4.4: Fullskjermvinduet

## 2026-12-10 kl. 03:05 — Bjørnar Smevoll

### Oppgave
Implementere story 4-4-the-full-screen-timer-window med `bmad-build` fra ende til ende (plan, implementering, tester, innebygd review, spec og sprint-status), autonomt uten brukeren tilgjengelig. «Fullskjerm» i «Tidtaker under økta» skulle til nå bare skjule hjørnetidtakeren.

### Plan
- Spec: [spec-4-4-the-full-screen-timer-window.md](../../.docs/implementation-artifacts/spec-4-4-the-full-screen-timer-window.md) (epic-kontekst epic-4-context.md, kontinuitet fra spec 4.3).
- Reducer: `openFullscreen` ved godtatt `startSession` med «Fullskjerm», og ved reell endring til `'fullscreen'` mens økta går (etter `checkActiveTab`).
- Shell: finn vinduet på URL eller lag ett popup-vindu med `focused: false`; samtidige kall deler én kjøring.
- Ny side `pages/fullscreen/`: øya fra `pages/shared/island.js` og en HUD med nedtelling, ring og stolpe der den ventende buen og bygget vokser per hele minutt; «Økta er ferdig», «Pause» og ro; bare «Lukk». Leser kun lagring, sender ingenting.
- Review med tre lag (blind, kanttilfeller, verifiseringshull).

### Resultat
- Commit `6b12dd7` (Story 4.4: The full-screen timer window): `extension/core/reduce.js`, `extension/shell/effects.js`, `extension/pages/shared/island.js` (`growPending`), ny `extension/pages/shared/clock.js` (`formatClock` flyttet, re-eksportert fra `hud.js`), nye `extension/pages/fullscreen/fullscreen.{html,css,js}` og `fullscreenView.js`, tester (`tests/fullscreen.test.js` ny, `reduce`, `effects`, `island`), MT-4.4-01..07 i `test-setup/manual-test-plan.md`, spec og `deferred-work.md`.
- Commit `f678864`: sprint-status 4-4-the-full-screen-timer-window → `review`.
- Beslutninger tatt autonomt (står i spec): overskrifter per fase; gull bare for siste gevinst i valget; vokser med `lengthMin − ceil(gjenstår / enhet)`; full høyde men stillas til økta er ferdig; løft én gang per lasting og gull-animasjon én gang ved valget; statisk tittel «Focus App · Tidtaker»; standard vindusstørrelse; et åpent vindu røres ikke; siden lenker `../app/app.css`.
- Review: én runde, 16 funn; rettet gevinsttekst uten fallback, ingen gjentatt gull-animasjon etter tom lesing, tester for animasjon og klipphøyde, MT-4.4-02/04/07 presisert; ett punkt utsatt. `npm test` 695/695.

### Åpne punkter
- Kjør manuelle Chrome-tester MT-4.4-01..07 (særlig at vinduet ikke tar fokus fra en varselnedtelling, og at fokus i vinduet ikke redder økta).
- Sett story 4-4 til `done` i sprint-status etter menneskelig gjennomgang.
- Vinduet lukkes aldri av utvidelsen: bytter man fra «Fullskjerm» til «Hjørne»/«Skjult» midt i økta, står det til «Lukk» (to tidtakere / tidtaker selv med «Skjult»), og et minimert vindu forblir minimert (utsatt i `deferred-work.md`).
