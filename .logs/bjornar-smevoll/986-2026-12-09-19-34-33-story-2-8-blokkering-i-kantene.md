# Story 2.8 – blokkering som holder i kantene

## 2026-12-09 kl. 19:34 — Bjørnar Smevoll

### Oppgave
Bygge story 2.8 med `bmad-build`: herde blokkeringen etter dvale, omstart, på spesialsider, ved omlasting av utvidelsen og ved dobbel injeksjon, og fullføre den manuelle testplanen for FR-8 til FR-13.

### Plan
- Spec: [spec-2-8-blocking-holds-up-at-the-edges.md](../../.docs/implementation-artifacts/spec-2-8-blocking-holds-up-at-the-edges.md). Den ble beholdt hel (brukerens valg).
- En gjennomgang av koden viste at mye allerede var på plass: gap-steget, oppstartsrekontroll, feilet injeksjon og konstanttesten. Specen dekker bare hullene.
- Review-løkke 1 fant en feil i en frossen regel. En advarsel som kom tilbake fra bfcache kunne bli stående fast på 0. Brukeren godkjente endringen: bfcache-gjenoppretting fjerner alle vinduer. Koden ble så laget på nytt.

### Resultat
- **overlay.js:**
  - Hjerteslag hvert sekund mens et vindu vises. Det fjerner overlayet når utvidelseskonteksten er borte eller siden har fjernet verten.
  - Guarden lar en ny instans erstatte en død.
  - `pageshow` med `persisted` fjerner vinduet.
  - En frakoblet vert regnes som «ingen vindu».
- **effects.js:** `runEffects` logger bare effekttypen og feilnavnet, aldri hostname eller innholdet i en kommando.
- **Tester:** kjedede tester for gap/oppstart/countdownExpired → fersk advarsel, en personverntest med flere hostnavn, en ende-til-ende-test av oppstart, en loggtest og mange overlay-tester.
- **Testplan:** MT-2.8-01..07 er lagt til i `test-setup/manual-test-plan.md`.
- **Review:** to runder.
  - 8 små patcher i runde 2.
  - 1 punkt utsatt til `deferred-work.md`: rekkefølgen på `pageshow` og meldingen ved bfcache-gjenoppretting.
  - Resten er avvist med begrunnelse i specens Review Triage Log.
- `npm test`: 508/508 bestått.
- **Commits:**
  - `9f0a279`: story 2.8.
  - `2c08890`: sprint-status 2-8 satt til review.
- Punktet fra 2.7 om gammel påminnelse fra bfcache er løst i koden, men må bekreftes med MT-2.8-06.

### Åpne punkter
- Kjør manuelle Chrome-tester MT-2.8-01..07. Se spesielt de positive tilfellene i MT-2.8-06, som også avgjør det utsatte bfcache-punktet.
- Sett story 2-8 til `done` i sprint-status etter menneskelig gjennomgang. Epic 2 kan da avsluttes, eventuelt med retrospektiv.
