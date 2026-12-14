# Refleksjonsrapport

## 2026-12-14 kl. 15:53 — Bjørnar Smevoll

### Oppgave
Gå gjennom `reflection-report-template.md` punkt for punkt og lage refleksjonsrapporten i markdown. Ingenting skulle skrives til fil før brukeren sa fra.

### Plan
- Gå gjennom hvert punkt i chatten: Claude foreslo tekst ut fra brukerens svar og repoet, brukeren valgte og rettet.
- Skrive rapporten til fil da alle punktene var godkjent.
- Underveis: hente ut prompter til vedlegg, og endre SM-1 slik at røyktesten er kravet.

### Resultat
- `reflection-report.md`: alle punktene 1–8 og kildeliste, ca. 2650 ord.
- `vedlegg-prompter.md`: 232 oppføringer fra 16 økter (16.11–14.12). Denne rapportøkten er ikke med.
- SM-1 i PRD-en (med `.memlog.md`), README og testplanen krever nå bare røyktesten på 13 tester, datert endring etter v1.0.0. `npm test`: 765/765 bestått.
- Rapporten, vedlegget og endringene over er ikke committet.

### Åpne punkter
- Rapporten nevner ikke at den selv er skrevet med hjelp fra Claude Code; vurder å si det (jf. 5.2 om åpenhet).
- Rapporten er ca. 2650 ord, under forventet 3000–5000.
- Les gjennom `vedlegg-prompter.md` før den committes.
- Rapport, vedlegg og endringene i PRD/README/testplan må pushes for at faglærer skal se dem.
