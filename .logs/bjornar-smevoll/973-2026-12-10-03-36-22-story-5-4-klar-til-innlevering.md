# Story 5.4: Klar til innlevering

## 2026-12-10 kl. 03:36 — Bjørnar Smevoll

### Oppgave
Implementere story 5-4-ready-to-hand-in med `bmad-build`, autonomt: README, testoppsett, komplett manuell testplan og versjon klar for v1.0.0-taggen, slik at sensor kan sjekke alle krav alene. Ingen push, tag eller utgivelse.

### Plan
- Spec: `.docs/implementation-artifacts/spec-5-4-ready-to-hand-in.md` (route dispatch, implementert direkte som 4.1–5.3).
- README på bokmål med alle tema fra epic-AC og «Slik leveres v1.0.0»; `manifest.version` 1.0.0.
- Testplan: bruksanvisning, ren tilstand, dekningstabeller (manuelle FR og enhetstest-FR), MT-5.4-01..04, SM-1-resultattabell.
- Testblokkliste sjekket mot planen; ny `tests/handIn.test.js` holder dokumentene konsistente.
- Gjennomgang med tre lag (blind, kanttilfeller, verifikasjonsgap).

### Resultat
- Commit `7af5c610607f6797625e6034e4a1a08180184e7d` (story) og `7f2e5ef4641afafd297b6a9f4f913b953bbec76c` (sprint-status 5-4 → review).
- Endret: `README.md`, `extension/manifest.json` (1.0.0), `test-setup/manual-test-plan.md` (+MT-5.4-01 pakket demotid, -02 SM-3, -03 SM-C1-sjekkliste, -04 README på ny PC; dekningstabeller; SM-1-tabell med 144 rader), `test-setup/test-blocklist.md` (midlertidige oppføringer), `.gitignore` (`*.crx`, `*.pem`), ny `tests/handIn.test.js`.
- Alle enhetstest-FR hadde allerede tester; ingen nye regeltester trengtes.
- Gjennomgang: 19 funn, ingen loopback; små rettelser i plan, README og test, 2 avvist som feil. `npm test` 765/765 (før: 757).
- Autonome beslutninger: versjon satt til 1.0.0 nå; utgivelsesrutinen ligger i README (ikke egen RELEASING.md); README bruker den faktiske GitHub-adressen.

### Åpne punkter
- Kjør hele den manuelle testplanen i Chrome og fyll inn «Resultater (SM-1)» (alle rader «Bestått»), inkludert MT-5.4-01 med målte tider (pakket build; Chrome nekter ofte .crx utenfor Nettmarked – noter fallback).
- MT-5.4-04: et gruppemedlem følger bare README-en på en PC/Chrome-profil uten prosjektet; rett README før taggen hvis noe mangler.
- Slå sammen `focusapp-v1` til `main`, og lag og push taggen for hånd: `git checkout main && git pull && npm test && git tag -a v1.0.0 -m "Focus App v1.0.0 (SCHEMA_VERSION 1)" && git push origin v1.0.0`.
- Sett story 5-4 til `done` i sprint-status etter menneskelig gjennomgang.
- `handIn.test.js` sjekker ikke domener skrevet i ren tekst (uten backticks/URL) i testplanen.
