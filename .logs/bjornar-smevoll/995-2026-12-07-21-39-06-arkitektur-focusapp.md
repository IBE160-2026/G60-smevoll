# Arkitektur-focusapp

## 2026-12-07 kl. 21:39 — Bjørnar Smevoll

### Oppgave
Kjøre `bmad-architecture` for Focus App: et arkitekturdokument som epics, stories og bygging skal følge, pluss et begrunnelsesdokument til innlevering i emnet. Demomodus under Chromes alarmgrense skulle avklares, varsellyden skulle kunne slås av og på uten omarbeid, og de middels og lave funnene fra PRD-reviewen skulle gjennomgås.

### Plan
- Coaching-modus. Seks beslutninger ble lagt fram med alternativer, og brukeren valgte:
  1. Én skriver: tjenestearbeideren eier all tilstand, og reglene er én ren funksjon.
  2. Demotiming.
  3. Lagring og demobyen.
  4. Overlegg og meldinger.
  5. Stack og tester: `node --test`, ingen avhengigheter.
  6. Fem review-funn fra PRD-en.
- Fire uavhengige reviewere: input-avstemming, rubrikk, teknisk verifisering og adversarial. Funnene er rettet i dokumentet.
- Beslutningslogg: `.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/.memlog.md`.

### Resultat
- **Nye filer** i `.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/`:
  - `ARCHITECTURE-SPINE.md` (status `final`, AD-1 til AD-20);
  - `architecture-rationale.md`, begrunnelsesdokumentet til innleveringen, pusset med struktur- og språkreview (6 rettelser);
  - `.memlog.md`;
  - `reviews/` med fire reviewrapporter og avstemmingen.
- **Korrigert påstand:** Chromes nåværende dokumentasjon sier at alarmer kan gå én gang i sekundet, ikke hvert 30. sekund. Jeg hadde oppgitt 30-sekundersgrensen ut fra eldre kilder, og den tekniske revieweren fant feilen. Brukeren valgte å droppe keep-awake. Alarmer alene holder også for demomodus, og den manuelle testplanen får en sjekk i pakket bygg.
- **Kildedokumenter oppdatert**, hver med memlog-oppføring:
  - PRD: §8 Q5 er rettet og løst, risikolinja i §0 er oppdatert, og FR-21 har fått to nye punkter (demobyen beholdes til den nullstilles, og streaken i demomodus er 0).
  - `EXPERIENCE.md`: «Nullstill demobyen» og demostreak.
  - `spike/README.md`: rettelse om 30 s.
- **Linter:** `lint_spine.py` gir 0 funn.
- **Committet** i `0f7e0e1` etter brukerens ønske: arkitekturmappa og endringene i PRD, UX og spike. Pushet til `origin/ux-focusapp` etter brukerens ønske.
- Lukker punktene om demomodusens presisjon og om gjennomgang av middels/lave review-funn.

### Åpne punkter
- Gruppen avgjør om varselvinduet skal ha lyd (allerede i issues; AD-12 gjør det til en standardverdi).
- Gruppen bekrefter driftsreglene i arkitekturen: testene må passere før sammenslåing til `main`, CI er utsatt, innleveringen er en git-tag, og `minimum_chrome_version` er 158.
- Neste BMAD-steg: `bmad-create-epics-and-stories` (eller `bmad-spec` for å ta inn arkitekturen som følgedokument).
