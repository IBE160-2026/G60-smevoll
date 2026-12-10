# Menneskelig gjennomgang

## 2026-12-10 kl. 17:18 — Bjørnar Smevoll

### Oppgave
Menneskelig gjennomgang (`bmad-walkthrough`) av storyene som sto på `review`, slik at de kan settes til `done`.

### Plan
- Gå gjennom storyene i rekkefølge, eldste først.
- Fortsetter [epic-3-5-autonom-kjoring](972-2026-12-10-03-37-03-epic-3-5-autonom-kjoring.md).

### Resultat
- **2-6** ble gått helt gjennom, og brukeren testet den i Chrome. Brukeren godkjente designet: en sen «Avbryt» uten varsel avslutter økta stille, og «Start ny økt» starter med en gang.
- **2-7** ble gått gjennom. I Chrome så brukeren at når påminnelsen ble lukket med X på youtube, forsvant den også på reddit. Koden har ikke ment det slik: X fjerner bare lokalt og sender ingenting, og når en fane aktiveres skal det sendes en ny `showReminder`. Brukeren sa at det er slik de vil ha det, valgte å ikke endre noe, og godkjente.
- **2-8 til 5-4** ble godkjent uten gjennomgang, etter brukerens eget valg. Godkjenningen dekker også beslutningene agentene tok tidligere: 5-1 lukker overlays ved modusbytte/nullstilling, 5-2 (Enter veksler bryteren, ingen «Lagret», intet merke i fullskjermvinduet), 5-3 endret beslutninger i den frosne delen og `tryMigrate`, og 4-4 der fullskjermvinduet aldri lukker seg selv (utsatt).
- Alle storyene 2-6 til 5-4 og epicene 2–5 står nå som `done` i sprint-status (commit `dd96bd7` og `0d5194e`).
- Punktene «sett story … til `done`» og «bekreft autonome beslutninger» i issues er lukket.

### Åpne punkter
- 2-7: X lukker påminnelsen på alle faner, og ingen vet hvorfor. Brukeren vil ha det slik, men koden er ikke laget for det, og MT-2.7-04 venter fortsatt at påminnelsen kommer tilbake, så testplanen sier imot det ønskede. Finn årsaken, og gjør oppførselen bevisst eller oppdater MT-2.7-04.
- Disse står fortsatt åpne i issues: hele manuell testplan og SM-1-tabellen, README-test på ny PC, sammenslåing til `main`, tag v1.0.0 og push, og om Epic 6 skal bygges.
