# Story 5.3: Lagret tilstand overlever oppdateringer

## 2026-12-10 kl. 03:27 — Bjørnar Smevoll

### Oppgave
Implementere story 5-3-stored-state-survives-updates-after-hand-in autonomt med `bmad-build` (bruker utilgjengelig): ren `core/migrate.js` og at shellen migrerer lagret tilstand ved versjonsavvik i stedet for å nullstille, slik at en oppdatering etter v1 ikke sletter byen, rekka og innstillingene.

### Plan
- Spec: [spec-5-3-stored-state-survives-updates-after-hand-in.md](../../.docs/implementation-artifacts/spec-5-3-stored-state-survives-updates-after-hand-in.md) (epic-5-context og spec 5.2 som kontekst).
- Implementert direkte (som 4.1–5.2), så review med tre underagenter (blind hunter, edge-case hunter, verification gap) i to runder med én loopback.
- Autonome beslutninger (i spec): `MIGRATIONS` nøkles på versjonen det oppgraderes *fra*; `migrate` setter selv `schemaVersion`; testvalg `{ steps, toVersion }`; `tryMigrate` returnerer `null` ved manglende vei eller feilet steg (shellen logger ut fra det); resultatet må ha alle AD-6-nøkler på toppnivå; skriv først og fjern gamle nøkler etterpå (aldri `clear()` først); fersk installasjon logges ikke; nedgradering nullstiller.

### Resultat
- Ny `extension/core/migrate.js` (`MIGRATIONS`, `hasMigrationPath`, `tryMigrate`, `migrate`), kommentar i `core/state.js`, `extension/shell/storage.js` (`loadState`, `replaceStored`, `fillSessionKeys`).
- Tester: ny `tests/migrate.test.js`, omskrevet nullstillingsdel i `tests/storage.test.js`, kommentar i `tests/background.test.js`. Manuell test MT-5.3-01 i `test-setup/manual-test-plan.md`.
- Review: loopback 1 (feil logg «migrert» når et steg feilet, asynkront steg/manglende nøkler kunne lagres), pass 2 med småpatcher (`undefined` teller som manglende, kopi ved gjeldende versjon, MT-5.3-01 sjekker lagrede data). Resten avvist, se Review Triage Log i spec.
- `npm test` 757/757 (fra 731). Commits `1f7a9b8` (story) og `bbd2d1b` (sprint-status 5-3 → review). Ikke pushet.

### Åpne punkter
- Kjør manuell Chrome-test MT-5.3-01 (omlasting beholder by, rekke, innstillinger og blokkliste).
- Sett story 5-3 til `done` i sprint-status etter menneskelig gjennomgang.
- Bekreft autonome beslutninger som ble endret i den frosne delen under review: `tryMigrate` i shellen (ikke `migrate` direkte) og formsjekk av resultatet.
- Vurder sikkerhetskopi av lagret tilstand før nullstilling når et migreringssteg feiler eller ved nedgradering (avvist i review; epikens AC krever `initialState()`).
