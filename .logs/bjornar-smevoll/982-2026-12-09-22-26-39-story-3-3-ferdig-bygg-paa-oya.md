# Story 3.3: Et ferdig bygg står på øya

## 2026-12-09 kl. 22:26 — Bjørnar Smevoll

### Oppgave
Implementere story 3-3-a-finished-building-stands-on-the-island fra ende til ende med `bmad-build` (plan, implementering, tester, innebygd review, spec og sprint-status), uten at brukeren var tilgjengelig.

### Plan
- Spec: [spec-3-3-a-finished-building-stands-on-the-island.md](../../.docs/implementation-artifacts/spec-3-3-a-finished-building-stands-on-the-island.md). Sjekkpunkt 1 ble godkjent automatisk.
- Beslutninger tatt her:
  - D1: «Bygg ferdig»-tilstanden viser ikke tall, stolpe eller gevinstnotat, som i mockupen. Det holder også panelhøyden nede.
  - D2: påminnelseslinja står sist, under knappene, og ikke rett ved velgeren. Det løser punktet fra 3.2 om at «… til du har valgt» kunne misforstås.
  - D3: gullomrisset ligger på toppen av flisa, før bygget. For brygga ligger det rundt bryggepunktet.
- Implementering i en underagent, deretter review med tre lag: blind, edge case og verifikasjonsgap.

### Resultat
- `hud.js`: valgtilstanden med ferdige bygg viser «Bygg ferdig, velg neste» eller «N bygg står ferdig: …», så linja om overførte minutter (0, 1 og N), velgeren, «Ny økt», «Ta pause · B min» og påminnelsen.
- `island.js`:
  - ett statisk gullomriss på 3px rundt hvert bygg som er ferdig siden besøkets utgangspunkt
  - `progressParts` regner alle minutter som nye etter nye ferdigstillelser
- Tester:
  - `reduce`: naust 110+25 og brygge 335+25
  - `island`: omriss og ny ringregel
  - `hud`: «Bygg ferdig»-tilstanden
- Manuell testplan: MT-3.3-01..06.
- Review: én runde med 4 små rettelser (to tester som låser den nye `progressParts`-regelen og to tekstrettelser i MT). Ingenting ble utsatt.
- `npm test`: 567 av 567 består.
- Commits: `6f9ed59` (story) og `b276780` (sprint-status 3-3 → review).

### Åpne punkter
- Kjør manuelle Chrome-tester MT-3.3-01..06, og sjekk størrelsen på omrisset (0,86 av flisa) mot mockupen.
- Sett story 3-3 til `done` i sprint-status etter menneskelig gjennomgang.
- «Det har fått plass på øya.» står i entall også når flere bygg er ferdige («De» ville vært riktig). Teksten følger epic-AC-en ordrett, så en endring krever endret AC.
- Fanetittelen er fortsatt «Økta er ferdig · Focus App» i «Bygg ferdig»-tilstanden. Vurder om den skal følge overskriften.
