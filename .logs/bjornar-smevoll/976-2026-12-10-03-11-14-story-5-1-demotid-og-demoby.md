# Story 5.1: Demotid og egen demoby i kjernen

## 2026-12-10 kl. 03:11 — Bjørnar Smevoll

### Oppgave
Implementere story 5-1-demo-time-and-a-separate-demo-city-in-the-core med `bmad-build` fra ende til ende (plan, implementasjon, test, review, spec og sprint-status), autonomt uten brukeren. Første story i Epic 5.

### Plan
- Laget `.docs/implementation-artifacts/epic-5-context.md` etter mønsteret i epic-4-context.md.
- Spec: [spec-5-1-demo-time-and-a-separate-demo-city-in-the-core.md](../../.docs/implementation-artifacts/spec-5-1-demo-time-and-a-separate-demo-city-in-the-core.md) (route dispatch, implementert direkte som 4.1–4.4).
- Bygge `setDemoMode`/`resetDemo` i `core/reduce.js` og legge inn egne tester for alle demoreglene.
- Review med tre lag (blind hunter, edge case hunter og verification gap), så triage.

### Resultat
- `extension/core/reduce.js`: `NOT_BUILT` er nå tom. `setDemoMode { mode }` godtas bare i `idle`, og bare med `mode` lik `'real'`/`'demo'` (ellers `invalidPayload`). Den endrer bare `activeMode` og gir samme objekt tilbake når modusen alt er aktiv. `resetDemo` godtas bare i `idle` med demo på (ellers `wrongPhase`) og tømmer bare `progress.demo`. En faktisk endring sender `hideAll()`.
- Tidsreglene (unitMs, ingen streak i demo, 10 s varsel og 45 s gap/lyd i sanntid) var allerede riktige og er nå låst av tester.
- `tests/demo.test.js` er ny med 21 tester. `tests/reduce.test.js` er justert for at `NOT_BUILT` er tom.
- Review, ett pass: hideAll ved modusbytte/nullstilling (gammel avbruddsprompt kunne vise feil by) og flere skjerpede tester. Resten ble avvist med begrunnelse i triage-loggen. Ingenting ble utsatt.
- `npm test`: 716/716 bestått (før: 695).
- Commits: 85dbd66 (story), 033e509 (sprint-status: 5-1 → review, epic-5 → in-progress). Ingenting er pushet.

### Åpne punkter
- Sett story 5-1 til `done` i sprint-status etter menneskelig gjennomgang.
- Beslutningen om å sende `hideAll` ved modusbytte/nullstilling ble tatt uten brukeren (står i spec); bekreft den ved gjennomgang.
