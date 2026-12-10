# Story 3.1: Alle seks byggene på øya

## 2026-12-09 kl. 21:54 — Bjørnar Smevoll

### Oppgave
Brukeren kjørte `bmad-help` og ba deretter om å fortsette med neste påkrevde steg: `bmad-build` på story 3.1 («All six buildings on the island»), slik at øya tegner alle seks byggtypene på hver sin plass. Story 2.6–2.8 står fortsatt i `review` til de manuelle testene er kjørt.

### Plan
- Kompilerte `epic-3-context.md` og skrev spec [spec-3-1-all-six-buildings-on-the-island.md](../../.docs/implementation-artifacts/spec-3-1-all-six-buildings-on-the-island.md). Brukeren beholdt hele specen (~2100 tokens) og godkjente.
- Implementasjonen ble skrevet av en subagent og deretter gjennomgått av tre reviewere (blind, kanttilfeller, verifikasjonshull).
- Review-runde 1 fant to hensikts-hull som brukeren avgjorde:
  - bryggene dybdesorteres i stedet for å tegnes øverst;
  - en brygge går bare ut i vann diagonalt, og brygge nr. 2 står på `[0,2]` med vann `[-1,3]`.
- Koden ble så bygget på nytt fra den endrede specen, og runde 2 ga tre små rettinger.

### Resultat
- `extension/pages/shared/island.js`:
  - alle seks formene, portet plan for plan fra `overlay.js`;
  - `place(finished, pick)` erstatter `slotsFor`: naust på stranda, første fyr på fjellknausen, brygge med egen reservert vannflis, resten fra midten og utover;
  - `buildingThumbnail(type, size)` for velgeren i 3.2;
  - fargetokenet `doorDark`.
- `overlay.js`: bare kommentaren og `doorDark`-tokenet er endret.
- Tester: `place`-matrisen, dybde og plassering for bryggene, tre ute av byggeflis, og paritet mellom øya og varselvinduet (plan, farger og stillas for alle seks typene).
- Manuell testplan: nytt avsnitt MT-3.1-01..05.
- `npm test`: 522/522 passerer.
- Commits: `1f457cd` (story) og `91be1a2` (sprint-status: 3-1 → `review`, epic-3 → `in-progress`).
- Review-loggen ligger i specens Review Triage Log. Ingenting er utsatt til `deferred-work.md`.

### Åpne punkter
- Kjør manuelle Chrome-tester MT-3.1-01..05 (særlig dybden på bryggene og bygningsbildet i varselvinduet for alle seks typene).
- Sett story 3-1 til `done` i sprint-status etter menneskelig gjennomgang.
- Kjent visuell svakhet: fra brygge nr. 3 og utover, mens brygga er under bygging, kan den løftede flisa dekke trær eller bygg rett foran. Å rette det krever en endring i den frosne specen (to `.lift`-elementer eller ny retningsrekkefølge).
- Varselvinduet viser fast flistype per byggtype (sand for naust og brygge, fjell for fyr). Øya setter derimot naust nr. 2, fyr nr. 2 og reservebrygger på gress, så flisene stemmer ikke helt. Å rette det krever et nytt felt i meldingen til varselvinduet.
- UX-DR5 i `epics.md` sier fortsatt at brygga tegnes etter alle fliser. Oppdater ordlyden til dybdesortering (brukerens beslutning).
- Story 3.2: miniatyrbildet av brygga er alltid uspeilet, mens øya kan vise den speilet.
