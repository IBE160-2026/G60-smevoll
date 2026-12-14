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
- `vedlegg-prompter.md`: 282 innslag fra 17 økter (16.11–14.12), også rapportøkten. «AI» er endret til «KI» i brukerens prompter og svar.
- Setning om at rapporten er laget med hjelp fra Claude Code er lagt inn i 2.2.
- SM-1 i PRD-en (med `.memlog.md`), README og testplanen krever nå bare røyktesten på 13 tester, datert endring etter v1.0.0. `npm test`: 765/765 bestått.
- Committet og pushet til main: SM-1-endringene og malen (340af3d), vedlegget uten studentnummer (85ae20a). Rapporten pushes ikke; den lastes opp til skolen (repoet er offentlig).
- Lenkene i punkt 8 i rapporten er byttet til fulle GitHub-lenker; alle 8 målene finnes på origin/main.

### Åpne punkter
- Rapporten er ca. 2650 ord, under forventet 3000–5000.
- Last opp rapporten til skolen.
- Les gjennom `vedlegg-prompter.md` (pushet til offentlig repo).
