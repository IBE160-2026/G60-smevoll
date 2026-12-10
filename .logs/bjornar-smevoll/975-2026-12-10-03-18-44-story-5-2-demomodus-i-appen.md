# Story 5.2: Demomodus i appen

## 2026-12-10 kl. 03:18 — Bjørnar Smevoll

### Oppgave
Implementere story 5-2-demo-mode-in-the-app autonomt med `bmad-build` (bruker utilgjengelig): «For presentasjon» i Innstillinger med «Demomodus»-bryter og «Nullstill demobyen», demomerket i topplinjen og Flow 5 i den manuelle testplanen.

### Plan
- Spec: [spec-5-2-demo-mode-in-the-app.md](../../.docs/implementation-artifacts/spec-5-2-demo-mode-in-the-app.md) (epic-5-context og spec 5.1 som kontekst).
- Implementert direkte (som 4.1–5.1), så review med tre underagenter (blind hunter, edge-case hunter, verification gap) og triage.
- Autonome beslutninger (i spec): epikens forslagstekst ordrett; Enter veksler bryteren i tillegg til Mellomrom; «Nullstill demobyen» skjules med `hidden` når demomodus er av; ingen «Lagret» for demokontrollene; `wrongPhase` logges ikke; ingen merke i fullskjermvinduet; pausetittel beholder hele ekte minutter.

### Resultat
- `extension/pages/app/settings.js` (ny gruppe og binder), ny `extension/pages/app/demoBadge.js`, `app.js`, `app.html`, `app.css`; tester i `tests/settingsView.test.js`, ny `tests/demoBadge.test.js`, `tests/appFrame.test.js`, `tests/app.test.js`; `test-setup/manual-test-plan.md` MT-5.2-01..05.
- Ingen endring i core/shell/overlay: visningene leste allerede `progress[activeMode]` og teller fra lagrede sluttider.
- Review pass 1: 5 småpatcher (ignorer auto-repeat Enter, fjernet `aria-live` på grunnen, kommentar, to sterkere tester, smal topplinje i MT-5.2-05), resten avvist (se Review Triage Log i spec).
- `npm test` 731/731 (fra 716). Commits `8f7351e` (story) og `0d3c8aa` (sprint-status 5-2 → review). Ikke pushet.

### Åpne punkter
- Kjør manuelle Chrome-tester MT-5.2-01..05 (særlig Flow 5 alene og låst bryter under økt/valg/pause).
- Sett story 5-2 til `done` i sprint-status etter menneskelig gjennomgang.
- Bekreft autonome beslutninger: Enter veksler bryteren, ingen «Lagret» for demokontrollene, intet merke i fullskjermvinduet.
- Fokus faller til `body` hvis bryteren/knappen har fokus når en økt startes fra en annen fane (avvist som lav i review).
