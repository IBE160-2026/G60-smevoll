# G60 — Promptaren

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Medlemmer

- Bjørnar Smevoll

## Focus App (Chrome-utvidelse)

Focus App er en Chrome-utvidelse som hjelper deg å holde fokus i økter på for eksempel 25 minutter. Mens en økt pågår, får du et varselvindu med 10 sekunders nedtelling hvis du åpner et nettsted på blokkeringslista. Forlater du siden i tide, fortsetter økta. Blir du værende, avbrytes den. Hver fullført økt gir fokusminutter til et bygg på en liten øy, og når bygget har fått nok minutter, står det ferdig i byen din. Appen teller også hvor mange dager på rad du har fullført minst én økt. Det finnes ingen poeng, mynter eller annen belønning enn byen og rekka.

Utvidelsen ligger i mappen `extension/` og har ingen byggesteg.

### Dette trenger du

- Google Chrome på en PC eller Mac (ikke mobil), versjon 158 eller nyere. Se versjonen på `chrome://settings/help`.
- Node.js 26 LTS, bare for å kjøre enhetstestene. Selve utvidelsen trenger ikke Node.js.

Du trenger ingen nøkler, kontoer, server eller betalt tjeneste. Alt lagres lokalt i Chrome.

### Installer utvidelsen

1. Hent koden: klon repoet (`git clone https://github.com/IBE160-2026/G60-smevoll.git`), eller last det ned som ZIP fra GitHub (**Code** → **Download ZIP**) og pakk det ut.
2. Åpne `chrome://extensions` i Chrome.
3. Slå på **Developer mode** (Utviklermodus) øverst til høyre.
4. Klikk **Load unpacked** (Last inn upakket) og velg mappen `extension/` i repoet (ikke selve repomappen).
5. Klikk puslespillikonet i verktøylinjen og fest **Focus App** (nålen), slik at ikonet alltid vises.
6. Klikk Focus App-ikonet. Focus App-fanen åpnes i Byen. Klikk «Start økt» for å starte en økt.

Utvidelsen skal stå uten feil på `chrome://extensions` (ingen rød «Errors»-knapp).

**Inkognito støttes ikke.** Focus App virker ikke i inkognitovinduer, og nettsteder blokkeres ikke der. Ikke slå på «Tillat i inkognitomodus».

### Personvern

Ingenting om nettlesingen din lagres eller sendes noe sted. Utvidelsen sjekker adressen til siden du ser på mot blokkeringslista bare mens en økt pågår, eller mellom en fullført økt og valget etterpå. Adressen lagres ikke. Det som lagres lokalt i Chrome, er økta, byen, dagene på rad, blokkeringslista og innstillingene.

### Kjør enhetstestene

Krever Node.js 26 LTS. Ingen pakker skal installeres. Fra repomappen:

```sh
npm test
```

Testene dekker reglene for økter, byen, dagene på rad og demomodus (FR-4, FR-6, FR-7 og FR-14 til FR-22). Hvilke testfiler som dekker hvilket krav, står i tabellen «Enhetstester» i `test-setup/manual-test-plan.md`.

### Demomodus

Demomodus er for presentasjoner: der teller 1 sekund som 1 minutt, så en økt på 25 minutter tar 25 sekunder og et stabbur (60 minutter) blir ferdig etter tre slike økter, litt over ett minutt. Demomodus bruker en egen demoby, og den vanlige byen og dagene på rad kommer tilbake uendret når du slår den av.

Slik finner du den: Focus App-fanen → «Innstillinger» → nederst under «For presentasjon» → bryteren «Demomodus». Bryteren kan bare brukes når ingen økt, pause eller valg pågår. «Nullstill demobyen» tømmer demobyen og vises bare mens demomodus er på.

### Manuell testplan og testblokkeringsliste

Blokkering og innstillinger (FR-1 til FR-3, FR-5 og FR-8 til FR-13) testes for hånd i Chrome:

- `test-setup/manual-test-plan.md` er den manuelle testplanen, med nummererte tester, en dekningstabell per krav og en tabell for resultatene (SM-1). For v1.0.0 er bare røyktesten på 13 tester kjørt (se «Røyktest for v1.0.0» i planen).
- `test-setup/test-blocklist.md` lister nettstedene testene bruker, hvordan de legges inn i «Blokkeringsliste», og hvordan du kommer tilbake til en ren tilstand.

Ren tilstand: fjern utvidelsen på `chrome://extensions` («Fjern») og last inn `extension/` på nytt med «Load unpacked». Det sletter all lagret tilstand. Oppdateringsknappen («Last inn på nytt») beholder lagret tilstand.

### Slik leveres v1.0.0

Innleveringen merkes med git-taggen `v1.0.0`. Taggen er alltid `v` + `version` i `extension/manifest.json`.

1. Alle endringer er slått sammen til `main` (fra arbeidsgrenen, for eksempel `focusapp-v1`), og `npm test` består på `main` (SM-2).
2. Røyktesten i `test-setup/manual-test-plan.md` (avsnittet «Røyktest for v1.0.0», 13 tester) er kjørt i Chrome, og radene for disse testene i resultattabellen (SM-1) er fylt ut og sjekket inn. De 13 radene skal være «Bestått»; en «Feilet» rettes og testes på nytt før taggen. De andre testene står som «Ikke kjørt». Planen har 144 tester, og det er alt for mange til å utføre for hånd i et AI-kurs. SM-1 krever derfor bare at røyktesten er bestått (endret 14.12.2026, etter at v1.0.0 var merket; før gjaldt kravet alle testene). Begrunnelsen står i testplanen.
3. Taggen finnes ikke fra før: `git tag -l v1.0.0` skal ikke vise noe.
4. `version` i `extension/manifest.json` er `1.0.0`.
5. Noter `SCHEMA_VERSION` fra `extension/core/state.js` (nå `1`) i tag-meldingen.
6. Lag taggen på `main` og push den:

   ```sh
   git checkout main
   git pull
   npm test
   git tag -a v1.0.0 -m "Focus App v1.0.0 (SCHEMA_VERSION 1)"
   git push origin v1.0.0
   ```

**Etter taggen:** enhver endring i formen på den lagrede tilstanden (AD-6) skal øke `SCHEMA_VERSION` i `extension/core/state.js` og legge til et migreringssteg med egen test i `extension/core/migrate.js` (Story 5.3). Ellers mister brukere byen sin ved neste oppdatering.
