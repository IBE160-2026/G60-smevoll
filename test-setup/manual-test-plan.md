# Manuell testplan — Focus App

Tester som krever Chrome og ikke kan kjøres som enhetstester. Planen er ferdig for v1.0.0 (Story 5.4): den dekker FR-1, FR-2, FR-3, FR-5 og FR-8 til FR-13, og har en resultattabell for SM-1 nederst.

**Oppsett:** Chrome 158 eller nyere. Last inn `extension/` som utpakket utvidelse (se README). Fest ikonet til verktøylinjen.

**Format:** hver test har ID, krav, steg og forventet resultat. Noter dato, Chrome-versjon og bestått/feilet når testen kjøres.

## Slik brukes planen

1. Les README-en og installer utvidelsen fra `extension/`.
2. Start fra en ren tilstand (under), og legg inn testsidene fra `test-setup/test-blocklist.md`.
3. Kjør testene i rekkefølge. Noen tester ber deg forkorte en økt; bruk da snarveien i innledningen til «Story 1.5» (service worker-konsollen), eller sett øktlengden til 10 minutter i «Innstillinger» når testen ikke sier noe om lengden.
4. Fyll inn tabellen «Resultater (SM-1)» nederst for hver test.

For v1.0.0 kjøres bare røyktesten (se «Røyktest for v1.0.0» under).

**Ren tilstand:** fjern utvidelsen på `chrome://extensions` («Fjern») og last inn `extension/` på nytt med «Load unpacked». Det sletter all lagret tilstand: byen, dagene på rad, innstillingene og blokkeringslista er tilbake til en ny installasjon. Oppdateringsknappen («Last inn på nytt») beholder lagret tilstand. Se også «Slik nullstilles lista (ren tilstand)» i `test-setup/test-blocklist.md`.

**Kanttilfeller som allerede er dekket:** sider uten varselvindu (MT-2.8-03, MT-2.8-04), utvidelsen lastes inn på nytt (MT-2.8-05), økta fortsetter etter at Chrome er lukket (MT-1.8-01), rutebytte i en enkeltsideapp (MT-2.5-07) og Flow 5 (MT-5.2-01).

## Røyktest for v1.0.0

For v1.0.0 kjøres bare de 13 testene under, ikke hele planen. De andre testene står som «Ikke kjørt» i tabellen «Resultater (SM-1)».

**Begrunnelse:** Planen har 144 tester, og det er alt for mange til å utføre for hånd i et AI-kurs. Røyktesten tar én test for hvert krav som bare kan testes i Chrome (FR-1, FR-2, FR-3, FR-5 og FR-8 til FR-13), pluss tre tester for selve innleveringen: presentasjon på to klikk (SM-3), README-en på en ny Chrome-profil (NFR-8) og demotiden (FR-20, PRD §8 spørsmål 5). Reglene for økter, byen, dagene på rad og demomodus dekkes allerede av enhetstestene (`npm test`).

**Det betyr:** SM-1 krever at de 13 testene i røyktesten er bestått (endret 14.12.2026, etter at v1.0.0 var merket; før gjaldt kravet alle testene i planen). Det er en bevisst prioritering. Kanttilfellene i planen er ikke sjekket i Chrome, for eksempel at PC-en sover eller Chrome lukkes midt i en økt, bare tastatur, skjermleser, 200 % zoom og smale vinduer. Testene som står som «Ikke kjørt», kan kjøres senere uten endringer.

**Slik kjøres røyktesten:** start fra en ren tilstand og legg inn testsidene fra `test-setup/test-blocklist.md`. Når en test ber deg forkorte en økt, slå på demomodus («Innstillinger» → «For presentasjon»), så tar en økt 25 sekunder. Kjør MT-5.4-04 i en ny Chrome-profil, og kjør MT-5.4-01 sist, fordi den sletter lagret tilstand. Fyll inn radene for disse testene i «Resultater (SM-1)».

| Nr. | Test | Krav | Hva testen sjekker |
|-----|------|------|--------------------|
| 1 | MT-1.5-01 | FR-1 | To klikk fra ikonet til en økt som pågår |
| 2 | MT-4.1-01 | FR-2 | Økt- og pauselengden kan endres og lagres |
| 3 | MT-4.3-01 | FR-3 | Valget av tidtakervisning |
| 4 | MT-1.7-01 | FR-5 | Lyd når økta er ferdig |
| 5 | MT-2.1-02 | FR-8 | En side legges til i blokkeringslista |
| 6 | MT-2.3-01 | FR-9 | Varselvinduet kommer innen ett sekund med alle tekstene |
| 7 | MT-2.5-01 | FR-10 | Økta fortsetter når den varslede fanen lukkes |
| 8 | MT-2.2-05 | FR-11 | Økta avbrytes etter 10 sekunder på siden |
| 9 | MT-2.7-01 | FR-12 | Påminnelsen etter en fullført økt |
| 10 | MT-2.2-04 | FR-13 | Ingen blokkering utenfor økter |
| 11 | MT-5.4-02 | SM-3 | To klikk til en økt, og et ferdig bygg i demomodus |
| 12 | MT-5.4-04 | NFR-8 | README-en holder på en ny Chrome-profil |
| 13 | MT-5.4-01 | FR-20 | Demotiden måles (kjøres sist) |

## Dekning: manuelle tester (NFR-6)

Blokkering og innstillinger testes for hånd. Tabellen viser hvilke tester som har kravet på «Krav»-linja si.

| Krav | Hva | Tester |
|------|-----|--------|
| FR-1 | Starte en økt | MT-1.1-01, MT-1.1-02, MT-1.1-04, MT-1.5-01, MT-5.4-02 |
| FR-2 | Økt- og pauselengde | MT-4.1-01, MT-4.1-02, MT-4.1-03, MT-4.1-04, MT-4.3-01 |
| FR-3 | Visning av tidtakeren | MT-4.2-03, MT-4.3-01, MT-4.3-02, MT-4.3-03, MT-4.3-04, MT-4.3-05, MT-4.3-06, MT-4.4-01, MT-4.4-02, MT-4.4-03, MT-4.4-04, MT-4.4-05 |
| FR-5 | Lyd når økta er ferdig | MT-1.7-01, MT-1.7-02, MT-1.7-03, MT-4.2-01, MT-4.2-02, MT-4.2-03 |
| FR-8 | Redigere blokkeringslista | MT-2.1-01, MT-2.1-02, MT-2.1-03, MT-2.1-04, MT-2.1-05, MT-2.1-06, MT-2.1-07, MT-2.5-08, MT-2.8-07 |
| FR-9 | Varselvinduet | MT-2.2-01, MT-2.2-02, MT-2.2-03, MT-2.3-01, MT-2.3-02, MT-2.4-01, MT-2.4-02, MT-2.4-03, MT-2.4-06, MT-2.5-04, MT-2.5-05, MT-2.5-06, MT-2.5-07, MT-2.6-06, MT-2.7-02, MT-2.8-01, MT-2.8-02, MT-2.8-03, MT-2.8-04, MT-2.8-07 |
| FR-10 | Beholde økta ved å forlate siden | MT-2.5-01, MT-2.5-02, MT-2.5-03, MT-2.5-04, MT-2.5-05, MT-2.5-06, MT-2.5-07, MT-2.5-08, MT-2.8-06, MT-2.8-07, MT-4.4-06 |
| FR-11 | Avbryte økta | MT-2.2-05, MT-2.6-01, MT-2.6-02, MT-2.6-03, MT-2.6-04, MT-2.6-05, MT-2.6-06, MT-2.6-07, MT-2.8-03, MT-2.8-04, MT-2.8-07, MT-5.4-03 |
| FR-12 | Påminnelsen | MT-2.7-01, MT-2.7-02, MT-2.7-03, MT-2.7-04, MT-2.8-06, MT-2.8-07 |
| FR-13 | Ingen blokkering utenfor økter | MT-2.2-04, MT-2.6-01, MT-2.6-02, MT-2.6-03, MT-2.7-03, MT-2.7-05, MT-2.7-06, MT-2.8-06, MT-2.8-07 |

## Dekning: enhetstester (NFR-6)

Reglene for økter, byen, dagene på rad og demomodus dekkes av enhetstester med fast `now` (`node:test`, tidssone Europe/Oslo fra `tests/setup.js`). Kjør dem med `npm test`.

| Krav | Hva | Testfiler |
|------|-----|-----------|
| FR-4 | Fullføre en økt | `tests/reduce.test.js`, `tests/demo.test.js` |
| FR-6 | Valget etter økta | `tests/reduce.test.js`, `tests/hud.test.js`, `tests/timers.test.js` |
| FR-7 | Pause og fortsette når Chrome lukkes | `tests/reduce.test.js`, `tests/demo.test.js`, `tests/hud.test.js`, `tests/background.test.js` |
| FR-14 | Vise byen | `tests/island.test.js`, `tests/islandView.test.js` |
| FR-15 | Fullføre et bygg | `tests/reduce.test.js`, `tests/buildings.test.js`, `tests/island.test.js` |
| FR-16 | Velge neste bygg | `tests/reduce.test.js`, `tests/hud.test.js`, `tests/demo.test.js` |
| FR-17 | Telle dager på rad | `tests/streak.test.js`, `tests/reduce.test.js`, `tests/time.test.js` |
| FR-18 | Vise dager på rad | `tests/streakView.test.js` |
| FR-19 | Slå demomodus av og på | `tests/demo.test.js`, `tests/settingsView.test.js`, `tests/demoBadge.test.js` |
| FR-20 | Raskere tid i demomodus | `tests/demo.test.js`, `tests/time.test.js`, `tests/demoBadge.test.js` |
| FR-21 | Egne demodata | `tests/demo.test.js`, `tests/streakView.test.js` |
| FR-22 | Stoppe en økt tidlig | `tests/reduce.test.js`, `tests/hud.test.js` |

## Story 1.1: Installer og åpne Focus App-fanen

### MT-1.1-01 — Ikonet åpner Focus App-fanen

- **Krav:** FR-1 (åpne fanen), NFR-4
- **Steg:**
  1. Lukk alle Focus App-faner.
  2. Klikk Focus App-ikonet i verktøylinjen.
- **Forventet resultat:** Én ny fane åpnes på `chrome-extension://<id>/pages/app/app.html` med fanetittel «Focus App · Byen» og ordmerket «Focus App» i topplinjen. Ingen popup vises.

### MT-1.1-02 — Andre klikk fokuserer samme fane

- **Krav:** FR-1 (én Focus App-fane)
- **Steg:**
  1. Med Focus App-fanen åpen, bytt til en annen fane i samme vindu og klikk ikonet.
  2. Åpne et nytt vindu (Ctrl+N), og klikk ikonet derfra.
  3. Tell Focus App-fanene i alle vinduer.
- **Forventet resultat:** Hvert klikk gjør den eksisterende Focus App-fanen aktiv og vinduet dens fokusert. Det finnes fortsatt bare én Focus App-fane.

### MT-1.1-03 — Fanen kan brukes innen 1 sekund

- **Krav:** NFR-4 (fanen åpnes)
- **Steg:**
  1. Klikk ikonet slik at Focus App-fanen er åpen, og åpne DevTools i fanen (F12) → **Network**-panelet.
  2. Lukk alle andre Focus App-faner. Last fanen på nytt med Ctrl+R mens Network-panelet er åpent.
  3. Les av **DOMContentLoaded** (blå verdi) og **Load** (rød verdi) nederst i Network-panelet.
- **Forventet resultat:** Siden har tittelen «Focus App · Byen», og DOMContentLoaded er under 1000 ms fra navigasjonsstart. Noter målt verdi.

### MT-1.1-04 — Ikonet virker etter at service workeren er stoppet

- **Krav:** FR-1 (åpne fanen), Konvensjoner (lyttere registreres synkront på toppnivå)
- **Steg:**
  1. Åpne `chrome://serviceworker-internals`, finn Focus App (`chrome-extension://<id>/`) og klikk **Stop**. Alternativt: `chrome://extensions` → Focus App → lenken «service worker» → DevTools, og stopp workeren derfra.
  2. Bekreft at workeren står som stoppet.
  3. Klikk Focus App-ikonet i verktøylinjen, én gang uten Focus App-fane åpen og én gang med fanen åpen i et annet vindu.
- **Forventet resultat:** Uten åpen fane åpnes én Focus App-fane som i MT-1.1-01. Med åpen fane blir den eksisterende fanen og vinduet fokusert som i MT-1.1-02, uten at en ny fane åpnes.

## Story 1.3: Service workeren kjører økter i sanntid

HUD-en kommer i Story 1.5. Til da startes økter fra konsollen, og tilstanden leses fra service workeren.

- **Fanekonsoll:** åpne Focus App-fanen, trykk F12 → **Console**. Intents sendes med `await chrome.runtime.sendMessage({ type: 'startSession' })`.
- **Service worker-konsoll:** `chrome://extensions` → Focus App → lenken «service worker». Tilstanden leses med `await chrome.storage.local.get(null)`, og alarmene med `await chrome.alarms.getAll()`.

### MT-1.3-01 — Økta fullføres med Focus App-fanen lukket

- **Krav:** FR-4 (økta fullføres i sanntid), AD-3, AD-5
- **Steg:**
  1. I service worker-konsollen: kjør `await chrome.storage.local.get(null)` og noter `phase` (skal være `'idle'`) og `progress.real.minutes`.
  2. I fanekonsollen: kjør `await chrome.runtime.sendMessage({ type: 'startSession' })`.
  3. I service worker-konsollen: kjør `await chrome.storage.local.get(null)` og `await chrome.alarms.getAll()`. Noter `session.endsAt`.
  4. Lukk Focus App-fanen. La Chrome være åpen i 25 minutter, uten å sette PC-en i dvale.
  5. Kort før `endsAt`: åpne service worker-konsollen og kjør `chrome.storage.onChanged.addListener((c) => c.phase && console.log(new Date().toISOString(), c.phase.newValue))`. La konsollen stå åpen.
  6. Etter `endsAt`: kjør `await chrome.storage.local.get(null)` i service worker-konsollen.
- **Forventet resultat:** Steg 2 svarer `{ ok: true }`. Etter steg 3 er `phase` `'running'`, `session.lengthMin` er 25, og det finnes en `end`-alarm med `scheduledTime` lik `session.endsAt` og en `heartbeat`-alarm med `periodInMinutes: 0.5`. Etter steg 5 logges en linje med `choice` innen få sekunder etter `endsAt` (sammenlign tidsstempelet med `new Date(endsAt).toISOString()`). Etter steg 6 er `phase` `'choice'`, `session` er `null`, `progress.real.minutes` er 25 høyere enn i steg 1, og `lastChoice` er `{ gainMin: 25, finishedTypes: [] }` (eller med `[1]` hvis stabburet ble ferdig). `end`-alarmen finnes ikke lenger.

### MT-1.3-02 — Pausen slutter i `idle`

- **Krav:** FR-6 (pause, ingenting starter automatisk), AD-5
- **Steg:**
  1. Fortsett fra MT-1.3-01 med `phase` `'choice'`.
  2. I fanekonsollen: kjør `await chrome.runtime.sendMessage({ type: 'chooseBreak' })`.
  3. I service worker-konsollen: kjør `await chrome.storage.local.get(null)` og `await chrome.alarms.getAll()`.
  4. Vent 5 minutter med Chrome åpen, og les tilstanden på nytt.
- **Forventet resultat:** Steg 2 svarer `{ ok: true }`. I steg 3 er `phase` `'break'`, og det finnes en `break`-alarm med `scheduledTime` lik `breakEndsAt`. Etter steg 4 er `phase` `'idle'`, `breakEndsAt` er `null`, og ingen ny økt er startet (`session` er `null`).

### MT-1.3-03 — Tilstanden overlever en omstart av Chrome i `idle`

- **Krav:** NFR-2, NFR-3 (fremgang overlever omstart), AD-17
- **Steg:**
  1. Med `phase` `'idle'`: kjør `await chrome.storage.local.get(null)` i service worker-konsollen og noter `progress.real.minutes` og `progress.real.finished`.
  2. Lukk Chrome helt (alle vinduer), og start Chrome igjen.
  3. Åpne service worker-konsollen og kjør `await chrome.storage.local.get(null)` og `await chrome.alarms.getAll()`.
- **Forventet resultat:** `schemaVersion` er 1, `phase` er `'idle'`, og `progress.real.minutes` og `progress.real.finished` er de samme som i steg 1. Tilstanden er ikke nullstilt. Det finnes en `heartbeat`-alarm og ingen `end`- eller `break`-alarm.

### MT-1.3-04 — Økta overlever at service workeren stoppes midt i økta

- **Krav:** FR-4, AD-5 (alarmer fra lagret tilstand), Konvensjoner (lyttere registreres synkront på toppnivå)
- **Steg:**
  1. Med `phase` `'idle'`: noter `progress.real.minutes` fra service worker-konsollen. I fanekonsollen: kjør `await chrome.runtime.sendMessage({ type: 'startSession' })`, og straks etter en gang til.
  2. I service worker-konsollen: kjør `await chrome.storage.local.get(null)` og noter `session.startedAt` og `session.endsAt`.
  3. Lukk Focus App-fanen og alle DevTools-vinduer for service workeren (ellers holdes den i live).
  4. Omtrent 1 minutt før `endsAt`: åpne `chrome://serviceworker-internals`, finn Focus App (`chrome-extension://<id>/`) og klikk **Stop**. Bekreft at workeren står som stoppet. Ikke send noen melding og ikke åpne Focus App-fanen etterpå.
  5. Vent til minst 1 minutt etter `endsAt`. Åpne så service worker-konsollen og kjør `await chrome.storage.local.get(null)`.
- **Forventet resultat:** I steg 1 svarer første melding `{ ok: true }` og andre `{ ok: false, reason: 'wrongPhase' }`; steg 2 viser én økt. Workeren startes igjen av alarmen alene. I steg 5 er `phase` `'choice'`, `session` er `null`, og `progress.real.minutes` er nøyaktig 25 høyere enn i steg 1 (fullført én gang, ikke to).

## Story 1.4: Byens ramme: tokens, fonter, knapper og topplinje

HUD-en og øya kommer i Story 1.5 og 1.6. Til da er verden under topplinjen tomt fjordvann.

### MT-1.4-01 — Topplinjen

- **Krav:** UX-DR1, UX-DR2, UX-DR3
- **Steg:**
  1. Last utvidelsen inn på nytt i `chrome://extensions`, og åpne Focus App-fanen med ikonet.
  2. Se på topplinjen. Høyreklikk «Focus App» → **Inspiser** → **Computed**, og les `font-family` og fonten som er brukt nederst («Rendered Fonts»).
  3. Hold musepekeren over «Byen».
- **Forventet resultat:** Topplinjen er 64 px høy, mørk fjordblå med én tynn linje under. Til venstre står en sekskant (grønn med et rødt hus) og «Focus App» satt i Familjen Grotesk («Rendered Fonts» viser Familjen Grotesk, ikke en systemfont). Deretter står én fane, «Byen», med gull bakgrunn og mørk tekst. Det finnes ingen andre faner, ingen streak og ikke noe demomerke. Fanetittelen er «Focus App · Byen». Under topplinjen fyller fjordvannet (blått, lysest litt til venstre for midten) resten av vinduet uten tomme paneler. Konsollen viser ingen feil.

### MT-1.4-02 — Fokusring og tastatur

- **Krav:** UX-DR2 (fokusring), UX-DR24 (tastatur)
- **Steg:**
  1. Åpne Focus App-fanen og last den inn på nytt med F5, uten å klikke i siden.
  2. Trykk Tab, og deretter Tab en gang til.
  3. Trykk Enter mens «Byen» har fokus.
- **Forventet resultat:** Første Tab gir ordmerket («Focus App» med sekskanten) en synlig gull ring (2 px, litt utenfor, avrundede hjørner). Andre Tab flytter ringen til «Byen». Ringen vises bare ved tastaturbruk, ikke ved museklikk. Enter laster Byen på nytt og viser samme side.

### MT-1.4-03 — Tre bredder

- **Krav:** UX-DR23 (responsiv layout)
- **Steg:**
  1. Åpne Focus App-fanen i et vindu som er bredere enn 1000 px.
  2. Åpne DevTools (F12) → enhetsverktøylinjen (Ctrl+Shift+M) → **Responsive**, og sett bredden til 900 px.
  3. Sett bredden til 500 px.
- **Forventet resultat:** I steg 1 ligger topplinjen på én rad med 32 px luft til venstre, og fjordvannet fyller resten av høyden. I steg 2 ligger topplinjen fortsatt på én rad med 16 px luft på sidene, og vannet fyller fortsatt vinduet. I steg 3 brytes topplinjen over flere rader ved behov, med luft over og under. Ingenting overlapper, og ingen bredde gir vannrett rullefelt.

### MT-1.4-04 — 200 % zoom

- **Krav:** UX-DR23 (200 % zoom), UX-DR24 (minst 24 × 24 px)
- **Steg:**
  1. Åpne Focus App-fanen i et vindu på rundt 1280 px bredde.
  2. Zoom til 200 % (Ctrl + pluss til Chrome viser 200 %).
  3. Trykk Tab gjennom topplinjen.
  4. Tilbakestill zoom med Ctrl+0.
- **Forventet resultat:** Ved 200 % er all tekst lesbar, ordmerket og «Byen» overlapper ikke, og siden får ikke vannrett rullefelt. Fokusringen er synlig på begge lenkene. Begge lenkene er minst 24 × 24 px.

## Story 1.5: Byens HUD: start, stopp og valg

Øya kommer i Story 1.6. Til da står HUD-panelet alene over fjordvannet. Under testing kan sesjonslengden ikke endres i UI-et ennå (Epic 4); for å slippe å vente 25 minutter kan du i service worker-konsollen kjøre `const s = await chrome.storage.local.get('session'); s.session.endsAt = Date.now() + 15000; await chrome.storage.local.set(s)` mens økta pågår, og tilsvarende for `breakEndsAt` i pausen. Endringen gjelder fra neste `tick` (alarm eller hjerteslag, inntil 30 sekunder).

### MT-1.5-01 — To klikk fra ikonet til en økt som pågår

- **Krav:** FR-1, UX-DR9 (første bruk, økt pågår), AD-11
- **Steg:**
  1. Fjern utvidelsen i `chrome://extensions` og last den inn på nytt (fersk installasjon). Lukk Focus App-fanen hvis den er åpen.
  2. Klikk på verktøylinjeikonet.
  3. Les HUD-panelet øverst til høyre.
  4. Klikk «Start økt».
- **Forventet resultat:** I steg 3 viser panelet «Øya di», tallet «0» med «/ 60 min», en tom fremdriftslinje, «Hver fullførte økt gir fokusminutter. Når bygget er ferdig, står det på øya.», den gule knappen «Start økt» med linjen «+25 min til stabburet» under, og notatet «Ingen oppsett trengs. youtube.com, tiktok.com, instagram.com og reddit.com blokkeres under økta. Du kan endre lista senere.» Etter steg 4 (andre klikk) viser panelet straks «Økt pågår», nedtellingen «25:00 igjen» (eller «24:59») som teller ned hvert sekund, «Når tiden er ute, får stabburet 25 min. Blokkerte sider gir et varsel med 10 sekunder til å snu.» og bare knappen «Stopp økt». Ingen utropstegn, ingen feil i konsollen.

### MT-1.5-02 — Stopp uten bekreftelse

- **Krav:** FR-6, UX-DR9
- **Steg:**
  1. Fra MT-1.5-01 med en økt som pågår: klikk «Stopp økt».
  2. Kjør `await chrome.storage.local.get(null)` i service worker-konsollen.
- **Forventet resultat:** Det kommer ingen bekreftelsesdialog. Panelet går med en gang tilbake til nøyaktig samme første-gangs-visning som i MT-1.5-01 steg 3 («Øya di», «0 / 60 min»), uten noe som markerer at økta ble stoppet. `phase` er `'idle'` og `progress.real.minutes` er uendret. Fanetittelen er «Focus App · Byen».

### MT-1.5-03 — Valg, pause og tilbake til hvile

- **Krav:** FR-4, FR-22, UX-DR9 (valg, pause)
- **Steg:**
  1. Start en økt og la den gå ut (eventuelt forkortet som beskrevet over).
  2. Les panelet når økta er ferdig.
  3. Klikk «Ta pause · 5 min».
  4. La pausen gå ut uten å klikke noe.
- **Forventet resultat:** I steg 2 viser panelet «Økta er ferdig», «25 / 60 min», fremdriftslinjen fylt omtrent 42 %, den gule linjen «+25 min til stabburet» (fra Story 2.7 med linjen «Blokkerte sider viser en påminnelse til du har valgt.» rett under), knappen «Ny økt» med «+25 min til stabburet» og knappen «Ta pause · 5 min». Valget venter så lenge det trengs. Etter steg 3 viser panelet «Pause», nedtelling «5:00 igjen» eller litt under, «Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.» og «Start økt nå». I steg 4 skifter panelet av seg selv til «Stabbur under bygging», «25 / 60 min» og «Start økt» uten at du klikker. Ingen ny økt starter av seg selv.

### MT-1.5-04 — «Start økt nå» i pausen

- **Krav:** FR-22, UX-DR9 (pause)
- **Steg:**
  1. Fullfør en økt og velg «Ta pause · 5 min».
  2. Klikk «Start økt nå» mens pausen pågår.
- **Forventet resultat:** Pausen avsluttes og panelet viser straks «Økt pågår» med nedtelling fra «25:00». Fanetittelen skifter til «25 min igjen · Focus App».

### MT-1.5-05 — Fanetitler

- **Krav:** UX-DR21, NFR-5
- **Steg:**
  1. Se på fanetittelen i hvile.
  2. Start en økt, og se på tittelen et par ganger mens økta pågår.
  3. Forkort økta slik at det er under ett minutt igjen, og se på tittelen.
  4. La økta gå ut. Se på tittelen.
  5. Velg «Ta pause · 5 min» og se på tittelen.
- **Forventet resultat:** Steg 1: «Focus App · Byen». Steg 2: «25 min igjen · Focus App», som går ned med ett for hvert minutt (minutter rundes opp, så «25» står til det er 24 minutter igjen). Steg 3: «N sek igjen · Focus App», som oppdateres hvert sekund. Steg 4: «Økta er ferdig · Focus App». Steg 5: «Pause · 5 min igjen · Focus App», som går ned per minutt. Ingen ikonmerke, popup eller systemvarsel vises på noe tidspunkt.

### MT-1.5-06 — HUD-en med bare tastatur

- **Krav:** UX-DR24, UX-DR22
- **Steg:**
  1. Med `phase` `'idle'`: last Focus App-fanen inn på nytt med F5 uten å klikke i siden.
  2. Trykk Tab til fokusringen har passert topplinjen. Trykk Enter på «Start økt».
  3. Trykk Tab til «Stopp økt» har fokus, og vent minst 30 sekunder (et hjerteslag) uten å trykke noe.
  4. Trykk Mellomrom på «Stopp økt».
  5. Fullfør en økt, og bruk Tab til å nå «Ny økt» og «Ta pause · 5 min». Trykk Enter på «Ta pause · 5 min».
- **Forventet resultat:** Etter ordmerket og «Byen» får «Start økt» fokus, med gull fokusring. Enter starter økta. «Stopp økt» kan nås med Tab, og fokusringen blir stående på knappen gjennom hjerteslaget mens nedtellingen fortsetter (appen flytter aldri fokus selv). Mellomrom stopper økta. I valget kommer «Ny økt» før «Ta pause · 5 min» i Tab-rekkefølgen, begge knappene er like brede som panelet, og Enter velger pause. En skjermleser leser ikke opp nedtellingen hvert sekund.

## Story 1.6: Øya med stabburet under bygging

Øya tegnes i `#island` under topplinjen, med HUD-panelet over vannet og byoppsummeringen nede til venstre. Bruk samme snarvei som i Story 1.5 for å forkorte økter. For å se en økt «senere» uten å vente: hold Focus App-fanen skjult (bytt til en annen fane i samme vindu) når økta blir ferdig, og bytt tilbake. Lagret tilstand leses med `await chrome.storage.local.get('progress')` i service worker-konsollen.

### MT-1.6-01 — Øya ved første bruk

- **Krav:** FR-14, UX-DR4, UX-DR6, UX-DR7, UX-DR11
- **Steg:**
  1. Fjern utvidelsen i `chrome://extensions`, last den inn på nytt og klikk på verktøylinjeikonet.
  2. Se på øya, ringen og byoppsummeringen.
  3. Gjør vinduet smalere enn 1000 px, og deretter smalere enn 620 px.
- **Forventet resultat:** En øy av sekskantfliser med gress, sandstrand, et grått steinnes, en grunn vannflis og granklynger ligger i fjordvannet, sentrert ved omtrent 42 % av bredden slik at HUD-panelet står over åpent vann. Flisa i midten er løftet over en mørk skygge; på den står bare den stiplede sandfargede omrisset av stabburet og bleke stillasstolper, ingen massiv del. Ringen rundt har bare det mørke sporet og en hvit startmarkering kl. 12, ingen hvit eller gull bue. Nede til venstre står «Øya er tom. Første bygg kommer etter 60 fokusminutter.» HUD-en viser ingen «siden sist»-linje. I steg 3 blir øya et bånd på 440 px (340 px under 620 px) over HUD-en og oppsummeringen, og tegnes på nytt etter et øyeblikk uten å forsvinne. Ingenting på øya kan klikkes eller få fokus.

### MT-1.6-02 — Ring og linje etter én økt sett senere

- **Krav:** FR-4, UX-DR7, UX-DR9 (hvile med ny fremdrift), AD-6 (`seen`)
- **Steg:**
  1. Fra MT-1.6-01: start en økt. Se på ringen og fremdriftslinjen mens økta pågår.
  2. Bytt til en annen fane i samme vindu, og la økta gå ut (forkortet) mens Focus App-fanen er skjult. Velg ingenting.
  3. Kjør `await chrome.storage.local.get('progress')` og noter `progress.real.seen`.
  4. Bytt tilbake til Focus App-fanen og følg med de første par sekundene.
  5. Kjør kommandoen fra steg 3 igjen etter minst 3 sekunder.
- **Forventet resultat:** I steg 1 viser både ringen og linjen under «Økt pågår»-tallet en tynn gull bue/kontur for 25 av 60 min. I steg 3 er `seen` fortsatt `{ finishedCount: 0, minutes: 0 }`. I steg 4 løfter flisa seg 14 px, og etter et halvt sekunds pause vokser en gull bue fra kl. 12 til 25 av 60 min på ringen, og det gule feltet i linjen vokser like langt (1,4 s). Stabburet er massivt nøyaktig 25/60 av høyden, resten er stiplet omriss med stillas litt over den bygde delen. I steg 5 er `seen` `{ finishedCount: 0, minutes: 25 }`. Ingen konfetti, lyd eller merke.

### MT-1.6-03 — Tredje økt fullfører det første stabburet med 15 minutter overført

- **Krav:** FR-15, UX-DR5, UX-DR7, UX-DR11
- **Steg:**
  1. Fra MT-1.6-02 (25 min): fullfør en økt til mens fanen er synlig (50 min), og velg «Ta pause · 5 min» eller «Ny økt» som du vil, men stopp eventuelle nye økter.
  2. Skjul fanen, fullfør en tredje 25-minutters økt mens den er skjult, og vis fanen igjen.
  3. Les byoppsummeringen, HUD-en og ringen. Bruk en skjermleser (Skjermleser i Windows eller ChromeVox) på øya.
- **Forventet resultat:** Etter steg 2 står ett ferdig stabbur (mørkerødt lagerhus på stolper, i flate toner uten konturer) på en landflis nær midten, og et nytt stabbur under bygging står på neste flis, løftet med stillas. Ringen viser bare en gull bue for 15 av 60 min (ingen hvit, fordi alt er nytt siden sist), og den bygde delen er 15/60 av høyden. Oppsummeringen sier «1 bygg på øya · 75 fokusminutter» med «1 bygg» i lysere tekst. Hvis fasen er hvile, viser HUD-en «+25 min siden sist» under linjen. Skjermleseren leser «1 bygg på øya: stabbur. Stabbur under bygging, 15 av 60 min.»

### MT-1.6-04 — «siden sist» vises bare én gang

- **Krav:** FR-4, UX-DR9 (hvile med ny fremdrift)
- **Steg:**
  1. Fullfør en økt mens fanen er skjult, og la fasen ende i hvile (velg pause og la den gå ut, eller sett `phase` til `idle` med snarveien fra Story 1.5).
  2. Vis fanen og vent minst 3 sekunder.
  3. Bytt til en annen fane og tilbake igjen. Last også fanen inn på nytt med F5.
- **Forventet resultat:** I steg 2 viser HUD-en den gule linjen «+25 min siden sist» rett under fremdriftslinjen, og den står der hele besøket selv etter at `seen` er oppdatert. Gevinsten står i tekst, ikke bare i farge. I steg 3 er linjen borte, ringen og linjen er helt hvite opp til minuttene, og ingenting animeres inn på nytt bortsett fra at flisa løfter seg.

### MT-1.6-05 — Redusert bevegelse

- **Krav:** NFR-5, UX-DR24
- **Steg:**
  1. Slå på «Vis animasjoner» = av i Windows (Innstillinger → Tilgjengelighet → Visuelle effekter), eller emuler `prefers-reduced-motion: reduce` i DevTools (Rendering-panelet).
  2. Fullfør en økt mens fanen er skjult, og vis fanen.
  3. Kjør `await chrome.storage.local.get('progress')` med én gang.
- **Forventet resultat:** Flisa står løftet uten bevegelse, og gull bue og gult linjefelt vises ferdig tegnet med en gang. «+N min siden sist» vises som vanlig i hvile. `seen` er allerede oppdatert til de tegnede verdiene i steg 3.

### MT-1.6-06 — Tekstalternativ for skjermleser

- **Krav:** UX-DR11, UX-DR24
- **Steg:**
  1. Med to ferdige stabbur og 15 minutter på det tredje (sett eventuelt `progress.real` direkte med `chrome.storage.local.set` i service worker-konsollen: `finished: [1, 1]`, `minutes: 15`, `seen: { finishedCount: 2, minutes: 15 }`), åpne Focus App-fanen.
  2. Naviger til øya med en skjermleser, og inspiser `#island svg` i DevTools.
  3. Tab gjennom hele siden.
- **Forventet resultat:** Skjermleseren leser øya som ett bilde: «2 bygg på øya: stabbur, stabbur. Stabbur under bygging, 15 av 60 min.» SVG-en har `role="img"` og `aria-labelledby="island-alt"` som peker på `<title>`. Fremdriftslinjen leses som fremdrift med verdi 15 av 60. Tab hopper aldri inn i øya, og øya reagerer ikke på pekeren.

## Story 1.7: Lyden når økta er ferdig

Lyden spilles av et eget offscreen-dokument som service workeren lager ved behov; ingen side i utvidelsen spiller lyd selv. Bruk snarveien fra Story 1.5 for å forkorte økter og pauser. Endringen slår inn ved neste `tick` (inntil 30 sekunder), som er innenfor grensen på 45 sekunder, så lyden skal spilles. Sjekk at høyttalerne er på og at Chrome ikke er dempet i Windows' volummikser.

### MT-1.7-01 — Lyd når økta er ferdig, med VS Code foran

- **Krav:** FR-4, FR-5, AD-12 (lyd via offscreen-dokument), UX-DR21, UX-DR22
- **Steg:**
  1. Åpne service worker-konsollen og skriv inn (uten å kjøre) `await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })`.
  2. Åpne Focus App-fanen og start en økt. Forkort den med snarveien fra Story 1.5 til om lag 15 sekunder.
  3. Bytt til VS Code (eller et annet program) slik at Chrome ligger bak, og vent til økta er ferdig.
  4. Gå straks til service worker-konsollen og kjør kommandoen fra steg 1.
  5. Vent minst ett minutt, og kjør kommandoen igjen. Velg «Ny økt», forkort den, bytt til VS Code og vent til den er ferdig.
- **Forventet resultat:** Når økta er ferdig, høres én kort, rolig tone (én tonehøyde, under ett sekund) én gang. Ingen melodi, akkord eller gjentakelse. VS Code blir liggende foran; Chrome-vinduet løftes ikke og ingen fane byttes. I steg 4 finnes ett offscreen-dokument med URL som slutter på `pages/offscreen/offscreen.html`. I steg 5 gir kommandoen `[]` (Chrome lukker dokumentet etter omtrent 30 sekunder uten lyd), og tonen høres likevel én gang når den nye økta er ferdig. Service worker-konsollen viser ingen feil fra `playSound`.

### MT-1.7-02 — Lyd når pausen er ferdig

- **Krav:** FR-5, FR-6, AD-12
- **Steg:**
  1. Fra valget etter en ferdig økt: velg «Ta pause · 5 min». Forkort pausen ved å sette `breakEndsAt` til `Date.now() + 15000` med snarveien fra Story 1.5.
  2. Bytt til et annet program og vent til pausen er ferdig.
  3. Gå tilbake til Focus App-fanen.
- **Forventet resultat:** Når pausen er ferdig, høres den samme korte tonen én gang. Ingen ny økt starter av seg selv; HUD-en viser hvile med «Start økt». Fokus flyttes ikke.

### MT-1.7-03 — Ingen lyd når lyden er slått av

- **Krav:** FR-5 (`settings.sound`), AD-12
- **Steg:**
  1. I service worker-konsollen: kjør `const s = await chrome.storage.local.get('settings'); s.settings.sound = false; await chrome.storage.local.set(s)`.
  2. Start en økt, forkort den, og vent til den er ferdig. Velg pause, forkort den, og vent til den er ferdig.
  3. Slå lyden på igjen med samme kommando og `s.settings.sound = true`.
- **Forventet resultat:** I steg 2 høres ingen lyd, verken ved øktslutt eller pauseslutt. Alt annet skjer som før: valget vises, minuttene legges til stabburet, pausen ender i hvile. Etter steg 3 spilles tonen igjen ved neste øktslutt.

### MT-1.7-04 — Fanetittel endres uten fokusflytting, merke eller varsel

- **Krav:** NFR-5, UX-DR22, UX-DR24 (lyden er aldri det eneste signalet)
- **Steg:**
  1. Åpne Focus App-fanen og start en økt. Forkort den.
  2. Bytt til en annen fane i samme vindu, slik at Focus App-fanen er skjult, men fanetittelen synlig i fanelinjen.
  3. Vent til økta er ferdig. Se på fanelinjen, verktøylinjeikonet og Windows' varslingssenter.
- **Forventet resultat:** Tittelen på den skjulte fanen blir «Økta er ferdig · Focus App», og tonen høres én gang. Den aktive fanen forblir aktiv; ingen ny fane eller nytt vindu åpnes, og ingenting får fokus. Verktøylinjeikonet har ikke noe merke (badge), ingen popup vises, og det kommer ingen Windows- eller Chrome-varsling.

### MT-1.7-05 — Ingen lyd når pausen endte mens Chrome var lukket

- **Krav:** FR-6, AD-4 (45-sekundersregelen)
- **Steg:**
  1. Start en pause (fra valget etter en økt) og forkort den til om lag 30 sekunder med snarveien fra Story 1.5.
  2. Lukk Chrome helt (alle vinduer, og sjekk at ingen Chrome-prosess kjører i bakgrunnen).
  3. Vent til minst 2 minutter etter `breakEndsAt`, og start Chrome igjen.
  4. Åpne Focus App-fanen og service worker-konsollen, og kjør `await chrome.storage.local.get(['phase', 'session', 'breakEndsAt'])`.
- **Forventet resultat:** Ingen tone høres når Chrome starter. `phase` er `'idle'`, `session` og `breakEndsAt` er `null`, og ingen økt har startet. HUD-en viser hvile med «Start økt».

## Story 1.8: Økta tåler at Chrome lukkes og PC-en sover

Mens Chrome kjører, oppdaterer `heartbeat`-alarmen `lastSeen` hvert 30. sekund. Går det mer enn 45 sekunder mellom to `tick`, var Chrome lukket eller PC-en i dvale, og slutten på økta flyttes like langt fram. Inntil ett hjerteslag (30 sekunder) kan gå tapt. Pauser flyttes aldri. Lagret tilstand leses med `await chrome.storage.local.get(['phase', 'session', 'lastSeen', 'breakEndsAt'])` i service worker-konsollen.

### MT-1.8-01 — Chrome lukkes i 2 minutter midt i en økt

- **Krav:** FR-7, AD-4 (steg 1), UX-DR9
- **Steg:**
  1. Åpne Focus App-fanen og start en økt. La den gå i et par minutter, og noter gjenstående tid i HUD-en.
  2. Kjør kommandoen over i service worker-konsollen, og noter `session.endsAt` og `session.resumed` (skal være `false`).
  3. Lukk Chrome helt (alle vinduer, og sjekk at ingen Chrome-prosess kjører i bakgrunnen).
  4. Vent 2 minutter, og start Chrome igjen.
  5. Åpne Focus App-fanen (klikk verktøylinjeikonet) og se på HUD-en.
  6. Kjør kommandoen over i service worker-konsollen igjen.
- **Forventet resultat:** Gjenstående tid er den samme som da Chrome ble lukket, med høyst 30 sekunders avvik (ett hjerteslag), ikke 2 minutter mindre. HUD-en viser fortsatt «Økt pågår» og, rett over «Stopp økt», den dempede linjen «Fortsatte etter pause i Chrome». Linjen står der til økta er ferdig eller stoppet. Ingen popup, varsling eller annen melding vises. I steg 6 er `session.resumed` `true`, og `session.endsAt` er om lag 2 minutter senere enn verdien fra steg 2.

### MT-1.8-02 — PC-en sover i 2 minutter midt i en økt

- **Krav:** FR-7, AD-4 (steg 1), UX-DR9
- **Forutsetning:** Testen krever ekte hvile der Chromes tidtakere stopper. Bærbare PC-er med Modern Standby (S0ix) kan la hjerteslaget fortsette i «Hvilemodus», så ingen pause oppdages; bruk da Dvalemodus (hibernate), eller noter resultatet som ikke aktuelt.
- **Steg:**
  1. Åpne Focus App-fanen og start en 25-minutters økt. La den gå i et par minutter, og noter gjenstående tid i HUD-en.
  2. Kjør kommandoen over i service worker-konsollen, og noter `session.endsAt` og `session.resumed` (skal være `false`).
  3. Sett PC-en i dvale (Start → Av/på → Hvilemodus) med Chrome åpent.
  4. Vent 2 minutter, og vekk PC-en.
  5. Gå til Focus App-fanen og se på HUD-en. Vent inntil 30 sekunder hvis tiden ikke har rettet seg ennå. Kjør kommandoen over igjen.
- **Forventet resultat:** Som i MT-1.8-01: gjenstående tid er den samme som før dvalen (± 30 sekunder), HUD-en viser «Fortsatte etter pause i Chrome», og ingen popup vises. I steg 5 er `session.resumed` `true`, og `session.endsAt` er om lag 2 minutter senere enn verdien fra steg 2. Økta blir ferdig om lag 2 minutter senere enn opprinnelig, og da legges nøyaktig 25 min til stabburet.

### MT-1.8-03 — Pausen ender mens Chrome er lukket

- **Krav:** FR-6, AD-4 (pauser flyttes aldri)
- **Steg:**
  1. Fullfør en økt og velg «Ta pause · 5 min». Forkort pausen til om lag 30 sekunder med snarveien fra Story 1.5.
  2. Lukk Chrome helt.
  3. Vent til minst 2 minutter etter `breakEndsAt`, og start Chrome igjen.
  4. Åpne Focus App-fanen og kjør kommandoen over i service worker-konsollen.
- **Forventet resultat:** Ingen tone høres. `phase` er `'idle'` og `breakEndsAt` er `null`; pausen ble ikke forlenget. HUD-en viser hvile med «Start økt», og ingen ny økt har startet av seg selv. Linjen «Fortsatte etter pause i Chrome» vises ikke.

### MT-1.8-04 — En hel økt med Chrome åpent, men uten bruk

- **Krav:** FR-7, AD-4 (hjerteslag hindrer falske pauser)
- **Steg:**
  1. Åpne Focus App-fanen og start en 25-minutters økt. Noter klokkeslettet.
  2. La Chrome stå åpent uten å bruke PC-en (sørg for at PC-en ikke går i dvale; skjermen kan slå seg av).
  3. Midt i økta: kjør kommandoen over i service worker-konsollen og noter `session.resumed`.
  4. Se på HUD-en underveis og når økta er ferdig.
- **Forventet resultat:** Linjen «Fortsatte etter pause i Chrome» vises aldri. Økta blir ferdig 25 minutter etter start (innen få sekunder), tonen høres, og nøyaktig 25 min legges til stabburet. I steg 3 er `session.resumed` `false`.

## Story 2.1: Rediger blokkeringslista

Blokkeringslista redigeres i visningen «Blokkeringsliste» i Focus App-fanen. Testsidene står i `test-setup/test-blocklist.md`. Lagret liste leses med `await chrome.storage.local.get('blocklist')` i service worker-konsollen. Blokkering av sider kommer i Story 2.2; her testes bare redigeringen.

### MT-2.1-01 — Fanen «Blokkeringsliste» bytter visning uten ny innlasting

- **Krav:** FR-8, UX-DR3
- **Steg:**
  1. Åpne Focus App-fanen. Klikk «Blokkeringsliste» i topplinjen.
  2. Se på adresselinjen, fanene og om siden lastes på nytt (ingen blinking, ingen lasteindikator i fanen).
  3. Klikk «Byen». Klikk «Blokkeringsliste» igjen, og klikk så ordmerket «Focus App».
  4. Last siden på nytt (F5) mens adressen slutter på `#blokkeringsliste`.
- **Forventet resultat:** I steg 1 vises overskriften «Blokkeringsliste», feltet «Legg til en side», knappen «Legg til» og lista over sider sortert alfabetisk (instagram.com, reddit.com, tiktok.com, youtube.com), hver med «Fjern». Øya og HUD-en er skjult. Fanen «Blokkeringsliste» har gull bakgrunn, «Byen» har det ikke, og adressen slutter på `#blokkeringsliste`. Siden lastes ikke på nytt. I steg 3 kommer Byen tilbake med øya i riktig størrelse, «Byen» har gull bakgrunn og `#blokkeringsliste` er borte fra adressen, både via «Byen» og via ordmerket. I steg 4 åpnes Blokkeringsliste-visningen direkte.

### MT-2.1-02 — Lim inn en hel adresse

- **Krav:** FR-8, AD-14
- **Steg:**
  1. Åpne Blokkeringsliste-visningen og klikk i feltet.
  2. Lim inn `https://no.wikipedia.org/wiki/Fjord` og se under feltet.
  3. Slett feltet og lim inn `https://www.Wikipedia.org/wiki/Fjord`. Trykk Enter.
  4. Kjør kommandoen over i service worker-konsollen.
- **Forventet resultat:** I steg 2 står «Lagres som no.wikipedia.org» under feltet. I steg 3 står «Lagres som wikipedia.org» før Enter. Etter Enter er feltet tomt, markøren står fortsatt i feltet, forhåndsvisningen er borte, og wikipedia.org står i lista i alfabetisk rekkefølge med «Fjern». I steg 4 slutter `blocklist` med `'wikipedia.org'`. Fjern wikipedia.org igjen etter testen.

### MT-2.1-03 — Et domene som allerede er på lista

- **Krav:** FR-8, AD-14, UX-DR22
- **Steg:**
  1. Lim inn `https://www.youtube.com/shorts/abc` i feltet og trykk Enter.
  2. Skriv en bokstav i feltet.
  3. Tøm feltet, skriv `m.youtube.com` og klikk «Legg til».
- **Forventet resultat:** I steg 1 står «Lagres som youtube.com» før Enter. Etter Enter står teksten igjen i feltet, og under det står «youtube.com er allerede på blokkeringslista.». Lista er uendret. Med skjermleser (Skjermleser i Windows: Ctrl+Win+Enter) leses meldingen opp sammen med feltet. I steg 2 forsvinner meldingen. I steg 3 vises «youtube.com er allerede på blokkeringslista.» igjen, fordi youtube.com også dekker m.youtube.com.

### MT-2.1-04 — Ugyldig oppføring

- **Krav:** FR-8, UX-DR22
- **Steg:**
  1. Skriv `youtube` i feltet og trykk Enter.
  2. Tøm feltet og klikk «Legg til» med tomt felt.
  3. Skriv `you tube.com` og trykk Enter.
- **Forventet resultat:** Ingen forhåndsvisning vises for noen av dem. Hver gang står teksten igjen i feltet, og under det står «Skriv et domene, for eksempel youtube.com.». Lista er uendret.

### MT-2.1-05 — «Fjern» og «Angre»

- **Krav:** FR-8, UX-DR18
- **Steg:**
  1. Klikk «Fjern» ved reddit.com.
  2. Klikk «Angre» innen 5 sekunder.
  3. Klikk «Fjern» ved reddit.com igjen, og vent 5 sekunder uten å flytte fokus.
  4. Kjør kommandoen over i service worker-konsollen. Legg til reddit.com igjen etter testen.
- **Forventet resultat:** I steg 1 kommer ingen bekreftelse; raden blir straks til «reddit.com er fjernet.» med knappen «Angre» på samme plass i lista, og «Angre» har gull fokusring. I steg 2 står reddit.com i lista igjen med «Fjern», og markøren står i feltet. I steg 3 forsvinner raden etter 5 sekunder, og fokus flytter til feltet. I steg 4 mangler `'reddit.com'` i `blocklist`.

### MT-2.1-06 — Tom liste

- **Krav:** FR-8, UX-DR24
- **Steg:**
  1. Fjern alle sidene med «Fjern» og vent 5 sekunder etter den siste.
  2. Legg til `youtube.com` igjen.
- **Forventet resultat:** I steg 1 står «Ingen sider er blokkert. Legg til en side over.» der lista var. I steg 2 forsvinner teksten og youtube.com vises. Legg til tiktok.com, instagram.com og reddit.com igjen etter testen (eller nullstill som i `test-setup/test-blocklist.md`).

### MT-2.1-07 — Bare tastatur

- **Krav:** FR-8, UX-DR2, UX-DR3
- **Steg:**
  1. Last Focus App-fanen på nytt og bruk bare tastaturet. Tab til «Blokkeringsliste» og trykk Mellomrom. Tab tilbake til «Byen» og trykk Enter, og deretter til «Blokkeringsliste» med Enter.
  2. Tab til feltet, skriv `aftenposten.no` og trykk Enter.
  3. Tab videre til «Fjern» ved aftenposten.no og trykk Enter. Trykk Enter på «Angre».
  4. Fjern aftenposten.no med tastaturet og vent 5 sekunder.
- **Forventet resultat:** Hvert element som får fokus har gull fokusring, og ingen klikkflate er mindre enn 24 × 24 px. Mellomrom og Enter bytter visning uten at siden lastes på nytt. I steg 2 legges aftenposten.no til og fokus blir i feltet. I steg 3 får «Angre» fokus straks, og etter «Angre» står fokus i feltet. I steg 4 flytter fokus til feltet når raden forsvinner. Skjermleseren leser «Fjern»-knappene som «Fjern aftenposten.no», «Fjern instagram.com» osv.

## Story 2.2: Blokkerte sider oppdages under en økt

Her testes at blokkerte sider oppdages, ikke hvordan varselvinduet ser ut. Testene ble skrevet for Story 2.2, der varselet var en enkel boks med «Økta di pågår» og sekundene som er igjen; utseendet testes i Story 2.3 og 2.4. Testsidene står i `test-setup/test-blocklist.md`. Varselet leses med `await chrome.storage.session.get('warning')` i service worker-konsollen.

Merk: Testene ble skrevet før Story 2.5. Fra Story 2.5 fjernes varselet når den varslede fanen lukkes, går til en side som ikke er blokkert, eller når man bytter til en annen fane, og økta fortsetter (se Story 2.5 under). Å laste den varslede siden på nytt beholder varselet med samme frist. Fra Story 2.3 er boksen erstattet av varselvinduet (se Story 2.3 under); der testene her sier «boksen», gjelder det varselvinduet.

### MT-2.2-01 — En blokkert side under en økt viser varselet

- **Krav:** FR-9, NFR-4
- **Steg:**
  1. Start en økt i Byen.
  2. Åpne en ny fane og gå til `https://www.youtube.com/`.
  3. Se på siden det første sekundet, og deretter på tallet i boksen i noen sekunder.
  4. Klikk «Stopp» i Byen før tallet når 0.
- **Forventet resultat:** I steg 2 kommer en boks med «Økta di pågår» og tallet 10 innen ett sekund. Tallet teller ned ett tall i sekundet. `warning` i service worker-konsollen inneholder bare `tabId` og `deadline`, ingen adresse. Etter «Stopp» i steg 4 forsvinner boksen, og Byen viser Idle. Gjør det samme med `https://m.youtube.com/`: boksen vises også der. Med `https://www.wikipedia.org/` vises ingenting.

### MT-2.2-02 — En blokkert fane åpnet før økta varsler først når man bytter til den

- **Krav:** FR-9, FR-22
- **Steg:**
  1. Uten aktiv økt: åpne `https://www.reddit.com/` i én fane og `https://www.wikipedia.org/` i en annen. La wikipedia-fanen være aktiv.
  2. Gå til Focus App-fanen og start en økt. Vent 15 sekunder.
  3. Bytt til reddit-fanen.
- **Forventet resultat:** I steg 1 og 2 vises ingen boks noe sted, og økta fortsetter etter 15 sekunder. I steg 3 vises boksen med «Økta di pågår» og 10 innen ett sekund. Stopp økta etterpå.

### MT-2.2-03 — Å bytte til et annet program viser ingenting

- **Krav:** FR-9, FR-22
- **Steg:**
  1. Start en økt. La `https://www.wikipedia.org/` være aktiv fane.
  2. Bytt til et annet program (for eksempel Notisblokk) med Alt+Tab, og tilbake til Chrome.
  3. Åpne et popup-vindu fra en side, eller utviklerverktøy i eget vindu, og gå tilbake.
- **Forventet resultat:** Ingen boks vises noe sted, og økta fortsetter. Stopp økta etterpå.

### MT-2.2-04 — Ingenting skjer i Idle eller under en pause

- **Krav:** FR-13, NFR-1
- **Steg:**
  1. Uten aktiv økt (Idle): åpne `https://www.youtube.com/` og `https://www.tiktok.com/`, og bytt mellom fanene.
  2. Start en økt, la den gå ferdig (eller bruk demomodus), og velg pause.
  3. Under pausen: åpne `https://www.instagram.com/` og bytt til youtube-fanen.
- **Forventet resultat:** Ingen boks vises i steg 1 eller 3. (Fra Story 2.7 viser blokkerte sider en rolig påminnelse mens valget i steg 2 venter, se MT-2.7-01; den forsvinner når pausen velges.) `warning` i service worker-konsollen er `null`, og service worker-konsollen viser ingen feilmeldinger fra disse fanene.

### MT-2.2-05 — Å bli på siden i 10 sekunder avbryter økta

- **Krav:** FR-11
- **Steg:**
  1. Merk deg minuttene i Byen. Start en økt.
  2. Åpne `https://www.youtube.com/` i aktiv fane og bli der til tallet når 0.
  3. Gå til Focus App-fanen.
- **Forventet resultat:** Når tallet når 0, endres boksen innen ett sekund til «Økta ble avbrutt» (fra Story 2.6, se MT-2.6-01). Byen viser Idle, minuttene er de samme som før økta, og ingen lyd spilles. `warning` er `null`.

## Story 2.3: Varselvinduet over en blokkert side

Her testes selve varselvinduet: tekstene, at siden bak ikke kan klikkes, fokus, tastatur og skjermleser. Ringen, bygningsbildet, smal visning og redusert bevegelse testes i Story 2.4 under. Testsidene står i `test-setup/test-blocklist.md`.

Merk: Fra Story 2.7 forsvinner ikke vinduet hvis økta blir ferdig mens tallet teller ned; det samme vinduet endres til påminnelsen «Økta er ferdig» (se MT-2.7-05). Fra Story 2.6 avbryter «Avbryt økt» og lukkeknappen økta straks, og vinduet endres til «Økta ble avbrutt» (se MT-2.6-02 og MT-2.6-03). Når en test her sier at økta avbrytes ved 0, vises den samme meldingen. Fra Story 2.5 fjerner det varselet å forlate den varslede fanen.

### MT-2.3-01 — Varselvinduet kommer innen ett sekund med alle tekstene

- **Krav:** FR-9, NFR-4, UX-DR12
- **Steg:**
  1. Merk deg hvilken bygning som bygges og øktlengden i Byen. Start en økt.
  2. Åpne en ny fane og gå til `https://www.youtube.com/`.
  3. Les vinduet og se på tallet i noen sekunder.
  4. Klikk «Stopp» i Byen før tallet når 0.
  5. Start en ny økt og gå til `https://www.wikipedia.org/` i en ny fane. Stopp økta etterpå.
- **Forventet resultat:** Innen ett sekund dekkes hele siden av en mørk blå flate, og midt på står et vindu med «Økta di pågår», «Forlat siden innen 10 sekunder, ellers avbrytes økta.», tallet 10 i korallrødt, «+25 min til stabburet hvis du går tilbake» i gull (minuttene og bygningen fra steg 1, i bestemt form) og «youtube.com er på blokkeringslista.». Nederst står knappen «Avbryt økt», og øverst til høyre en lukkeknapp med X. Tallet teller ned ett tall i sekundet. Ingen tekst viser «undefined». Etter «Stopp» i steg 4 forsvinner vinduet. I steg 5 vises ingenting på wikipedia-siden.

### MT-2.3-02 — Siden bak vinduet kan ikke klikkes

- **Krav:** FR-9, UX-DR12
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/`.
  2. Mens vinduet vises: klikk på en video, en lenke og søkefeltet på den mørke flaten rundt vinduet. Prøv også å rulle med musehjulet.
  3. Stopp økta i Byen.
- **Forventet resultat:** I steg 2 skjer ingenting på siden: ingen video starter, ingen lenke åpnes og søkefeltet får ikke markør. Vinduet blir stående og tallet teller videre.

### MT-2.3-03 — Fokus står på overskriften, og Enter gjør ingenting

- **Krav:** UX-DR22, UX-DR24
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/` med tastaturet (Ctrl+L, skriv adressen, Enter).
  2. Trykk Enter straks vinduet vises, og deretter Mellomrom og bokstaven `k`.
  3. La tallet gå til 0.
- **Forventet resultat:** Når vinduet vises, står fokus på overskriften «Økta di pågår» (uten gull fokusring). Enter, Mellomrom og `k` gjør ingenting: vinduet blir stående, ingen knapp trykkes, siden ruller ikke og ingen video starter. Nedtellingen går videre, og ved 0 avbrytes økta som i MT-2.2-05.

### MT-2.3-04 — Esc ignoreres

- **Krav:** UX-DR22
- **Steg:**
  1. Start en økt og åpne `https://www.reddit.com/`.
  2. Trykk Esc flere ganger mens tallet teller ned.
  3. Stopp økta i Byen før tallet når 0.
- **Forventet resultat:** Vinduet blir stående etter hver Esc, tallet teller videre uten opphold, og ingenting skjer på siden bak.

### MT-2.3-05 — Tab og Shift+Tab går bare mellom «Avbryt økt» og lukkeknappen

- **Krav:** UX-DR22, UX-DR24
- **Steg:**
  1. Start en økt og åpne `https://www.instagram.com/`.
  2. Trykk Tab fire ganger, og deretter Shift+Tab to ganger.
  3. Klikk på den mørke flaten utenfor vinduet, og trykk Tab igjen.
  4. Flytt fokus til «Avbryt økt» og trykk Enter.
  5. Trykk «Nei takk». Start en ny økt i Byen, gå tilbake til instagram-fanen (last den på nytt om nødvendig), flytt fokus til lukkeknappen og trykk Mellomrom.
- **Forventet resultat:** I steg 2 går fokus «Avbryt økt» → lukkeknappen → «Avbryt økt» → lukkeknappen, og tilbake med Shift+Tab; fokus kommer aldri til siden bak eller adresselinjen. Begge knappene har synlig gull fokusring. I steg 3 havner fokus på «Avbryt økt» igjen. I steg 4 og 5 trykkes knappene: økta avbrytes straks, og vinduet endres til «Økta ble avbrutt» (Story 2.6).

### MT-2.3-06 — Skjermleseren hører bare 10, 5 og 0 sekunder

- **Krav:** UX-DR22, UX-DR24
- **Steg:**
  1. Slå på en skjermleser (NVDA på Windows eller VoiceOver på macOS).
  2. Start en økt og åpne `https://www.tiktok.com/`.
  3. Lytt til hele nedtellingen uten å trykke noe.
  4. Gjenta med en ny økt, men bytt til tiktok-fanen fra en annen fane, og stopp økta i Byen etter 7 sekunder.
- **Forventet resultat:** Skjermleseren leser vinduet som en dialog med navnet «Økta di pågår» og beskrivelsen «Forlat siden innen 10 sekunder, ellers avbrytes økta.». Under nedtellingen leses bare «10 sekunder igjen.», «5 sekunder igjen.» og «0 sekunder igjen.», ikke hvert tall. Lukkeknappen leses som «Lukk og avbryt økta». Når tallet når 0, avbrytes økta som i Story 2.2: vinduet blir til meldingen «Økta ble avbrutt», fokus flyttes til den overskriften, og skjermleseren sier «Økta ble avbrutt.». I steg 4 står fokus på overskriften når vinduet vises. Tallet starter på 10 hvis vinduet kommer straks; da leses «10 sekunder igjen.» og, når tallet passerer 5, «5 sekunder igjen.». Har tallet allerede startet under 10, leses aldri «10 sekunder igjen.», og «5 sekunder igjen.» leses bare hvis tallet passerer 5 før du stopper. Etter «Stopp» forsvinner vinduet.

## Story 2.4: Nedtellingsringen, bygningsbildet og smal visning

Her testes utseendet på varselvinduet: panelet som løfter seg inn, ringen rundt tallet, bildet av bygningen under bygging, smal visning og redusert bevegelse. Oppførselen (tekster, tastatur, skjermleser) er testet i Story 2.3 og skal være uendret. Testsidene står i `test-setup/test-blocklist.md`. Stopp økta i Byen etter hver test, før tallet når 0, med mindre testen sier noe annet.

### MT-2.4-01 — Vinduet ser likt ut på alle blokkerte sider

- **Krav:** FR-9, UX-DR12, UX-DR15
- **Steg:**
  1. Start en økt i Byen.
  2. Åpne `https://www.youtube.com/` i en ny fane og se på vinduet mens det kommer.
  3. Stopp økta. Gjenta steg 1–2 med `https://www.reddit.com/` og `https://www.instagram.com/`.
  4. Hold musepekeren over lukkeknappen og over «Avbryt økt».
- **Forventet resultat:** På alle tre sidene ser vinduet likt ut, uansett sidens egne farger og skrifter: hele siden dekkes av en mørk blå flate, og midt på står et mørkt blått panel (høyst 440 px bredt) med tynn kantlinje, runde hjørner og en myk skygge under. Panelet glir et lite stykke opp på plass når det kommer. Øverst til høyre står en lys grå X. Til venstre for «Økta di pågår» står et lite bilde av bygningen du bygger, på en løftet flis. Under en tynn skillelinje står tallet i korallrødt midt i en korallrød ring, og ved siden av står innsatsen i gull og «youtube.com er på blokkeringslista.» (eller reddit.com/instagram.com) i lys grå under. «Avbryt økt» er en stille knapp med grå tekst og tynn kant, venstrestilt. Ved hover får X-en en lysere bakgrunn og hvit farge, og «Avbryt økt» får hvit tekst og lysere kant. Korallrødt brukes bare på tallet og ringen.

### MT-2.4-02 — Ringen tømmes med klokka, og tallet pulserer

- **Krav:** FR-9, UX-DR15
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/`.
  2. Følg ringen og tallet fra 10 til 0 uten å gjøre noe.
- **Forventet resultat:** Ved 10 er ringen helt full. Hvert sekund forsvinner en tidel av ringen, jevnt over ett sekund, og det tomme stykket vokser med klokka fra klokka 12. Ved 5 er halve ringen igjen (venstre halvdel), og ved 0 er ringen borte og bare det grå sporet står igjen. Tallet blinker mykt opp (fra svakt til fullt) hver gang det skifter. Ved 0 avbrytes økta som i MT-2.2-05.

### MT-2.4-03 — Et vindu som kommer sent, starter med riktig ring

- **Krav:** FR-9, UX-DR15
- **Steg:**
  1. Start en økt og åpne `https://www.reddit.com/`.
  2. Når tallet viser 8, last siden på nytt (F5).
- **Forventet resultat:** Etter omlasting kommer vinduet tilbake med samme frist: tallet viser omtrent 7, og ringen er omtrent 70 % full med det tomme stykket fra klokka 12 og med klokka. Ringen starter ikke full og løper ned, den står riktig med en gang og fortsetter å tømmes ett steg i sekundet.

### MT-2.4-04 — Smal visning under 480 px

- **Krav:** UX-DR12, UX-DR15
- **Steg:**
  1. Start en økt og åpne `https://www.instagram.com/`.
  2. Åpne DevTools (F12) på siden, slå på enhetsverktøylinjen (Ctrl+Shift+M) og sett bredden til 400 px (Responsive).
  3. Se på vinduet. Sett deretter bredden til 320 px.
- **Forventet resultat:** Ved 400 px er panelet strammere: mindre luft rundt innholdet og mellom delene, bygningsbildet er mindre (80 px), ringen er mindre (88 px), tallet og overskriften er mindre. Ingenting går utenfor panelet eller skjermen, og det er ingen vannrett rulling; lange linjer brytes. Lukkeknappen dekker ikke overskriften. Også ved 320 px får alt plass.

### MT-2.4-05 — Redusert bevegelse: ringen står full og stille

- **Krav:** UX-DR22
- **Steg:**
  1. Åpne DevTools på en vanlig side, gå til Rendering (Ctrl+Shift+P, skriv «Rendering») og sett «Emulate CSS media feature prefers-reduced-motion» til `reduce`.
  2. Start en økt og åpne `https://www.youtube.com/` i samme fane. Sett emuleringen i den fanens DevTools hvis den ikke følger med.
  3. Følg vinduet fra 10 til 0.
- **Forventet resultat:** Panelet står rett på plass uten å gli opp. Ringen er helt full og står stille hele tiden. Tallet skifter fra 10 ned til 0 uten å blinke. Bare tallet endrer seg. Ved 0 avbrytes økta som vanlig, og meldingen «Økta ble avbrutt» vises uten animasjon; knappene skifter farge straks ved hover.

### MT-2.4-06 — Bygningsbildet for stabburet

- **Krav:** FR-9, UX-DR12
- **Steg:**
  1. Sørg for at stabburet er bygningen som bygges i Byen (en ny installasjon starter med det), og at det har noen minutter, for eksempel etter én fullført økt. Merk deg minuttene (for eksempel 15 av 60 min) og hvordan stabburet ser ut på øya i Byen.
  2. Start en økt og åpne `https://www.tiktok.com/`.
  3. Se nøye på bildet til venstre for «Økta di pågår», og sammenlign med stabburet på øya i Byen.
- **Forventet resultat:** Bildet viser et lite mørkerødt stabbur på stolper på en løftet gressflis med en mørk skygge under. Bygningen er tegnet i tre flate toner (lys side, mørk side, mørkt tak). Den nedre delen er tegnet ferdig, like høyt som fremdriften (ved 15 av 60 min den nederste fjerdedelen), resten er en stiplet sandfarget omriss, og lyse stillasstolper står litt høyere enn det ferdige. Formen og fargene er de samme som på øya i Byen. De andre fem bygningene (naust, våningshus, låve, fyr og brygge) sjekkes mot øya i Story 3.1.

## Story 2.5: Forlat siden for å beholde økta

Her testes at økta fortsetter når du forlater den blokkerte siden innen 10 sekunder, og at nedtellingen ikke starter på nytt når du blir på den blokkerte siden. Testsidene står i `test-setup/test-blocklist.md`. Varselet leses med `await chrome.storage.session.get('warning')` i service worker-konsollen (`chrome://extensions` → Focus App → «service worker»). Stopp økta i Byen etter hver test, med mindre testen sier noe annet.

Merk, kjente begrensninger som er akseptert:
- Å gi fokus til et annet Chrome-vindu der den aktive fanen ikke er blokkert, regnes som å forlate siden (som fanebyttet i MT-2.5-06), selv om den blokkerte siden fortsatt er synlig i det første vinduet.
- Bytter den varslede fanen fra én blokkert side til en annen uten full lasting, står navnet på den første siden fortsatt i «… er på blokkeringslista.», fordi nedtellingen er uendret. Etter omlasting vises det nye navnet.

### MT-2.5-01 — Å lukke den varslede fanen beholder økta

- **Krav:** FR-10
- **Steg:**
  1. Start en økt i Byen og merk deg sluttidspunktet økta viser.
  2. Åpne `https://www.youtube.com/` i en ny fane. Vent til vinduet viser omtrent 7.
  3. Lukk fanen (Ctrl+W).
  4. Vent minst 10 sekunder til, og gå til Focus App-fanen.
- **Forventet resultat:** Etter steg 3 er `warning` `null` i service worker-konsollen. Økta avbrytes ikke når den gamle fristen går ut. Byen viser fortsatt økta som pågår, med samme sluttidspunkt som i steg 1.

### MT-2.5-02 — Å gå til en side som ikke er blokkert, beholder økta

- **Krav:** FR-10
- **Steg:**
  1. Start en økt og merk deg sluttidspunktet.
  2. Åpne `https://www.youtube.com/` i en ny fane. Mens vinduet teller ned, skriv `https://www.wikipedia.org/` i adressefeltet i samme fane og trykk Enter.
  3. Vent minst 10 sekunder, og gå til Focus App-fanen.
- **Forventet resultat:** Vinduet forsvinner når wikipedia lastes, og kommer ikke tilbake. `warning` er `null`. Økta fortsetter etter den gamle fristen, med samme sluttidspunkt i Byen.

### MT-2.5-03 — Å bytte til en fane som ikke er blokkert, beholder økta

- **Krav:** FR-10
- **Steg:**
  1. Åpne `https://www.wikipedia.org/` i én fane. Start en økt.
  2. Åpne `https://www.reddit.com/` i en ny fane. Mens vinduet teller ned, klikk på wikipedia-fanen.
  3. Vent minst 10 sekunder på wikipedia-fanen, og gå deretter til Focus App-fanen (ikke via reddit-fanen).
- **Forventet resultat:** Etter steg 2 er `warning` `null`. Økta avbrytes ikke når den gamle fristen går ut, og Byen viser at økta fortsatt pågår med samme sluttidspunkt.

### MT-2.5-04 — Å bytte til en annen blokkert fane flytter nedtellingen dit

- **Krav:** FR-9, FR-10
- **Steg:**
  1. Uten aktiv økt: åpne `https://www.tiktok.com/` i én fane. Start en økt.
  2. Åpne `https://www.youtube.com/` i en ny fane. Når vinduet viser omtrent 6, klikk på tiktok-fanen.
  3. Bli på tiktok-fanen til tallet der viser omtrent 3 (da har youtube-fanens gamle frist gått ut). Kjør `await chrome.storage.session.get('warning')` i service worker-konsollen, og stopp deretter økta i Byen før tallet når 0.
- **Forventet resultat:** På tiktok-fanen kommer vinduet med tallet 10 innen ett sekund (ikke 6), med «tiktok.com er på blokkeringslista.». `warning` har `tabId` til tiktok-fanen og en ny `deadline`. Vinduet på youtube-fanen er fjernet: bare én nedtelling finnes, og økta avbrytes ikke når youtube-fanens gamle frist går ut.

### MT-2.5-05 — Et annet program en kort stund er ikke å forlate siden

- **Krav:** FR-9, FR-10
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/`.
  2. Når vinduet viser omtrent 8, bytt til et annet program (for eksempel VS Code) med Alt+Tab. Vent 3 sekunder og bytt tilbake til Chrome.
  3. Se på tallet.
- **Forventet resultat:** Tallet har fortsatt å telle ned mens Chrome ikke var i fokus: det viser omtrent 5 etter steg 2, ikke 10, og det fortsetter i samme takt. Nedtellingen starter ikke på nytt. `warning.deadline` er den samme som før steg 2. Hvis du ikke forlater siden, avbrytes økta ved 0 som i MT-2.2-05.

### MT-2.5-06 — Tilbake til den forlatte blokkerte fanen gir nye 10 sekunder

- **Krav:** FR-9, FR-10
- **Steg:**
  1. Åpne `https://www.wikipedia.org/` i én fane. Start en økt.
  2. Åpne `https://www.youtube.com/` i en ny fane. Når vinduet viser omtrent 5, klikk på wikipedia-fanen.
  3. Vent 2 sekunder, og klikk tilbake til youtube-fanen.
- **Forventet resultat:** I steg 3 kommer vinduet tilbake med tallet 10, ikke 3, og `warning.deadline` er ny. Dette er et kjent smutthull som er akseptert: å bytte fram og tilbake gir en ny nedtelling. Stopp økta før tallet når 0.

### MT-2.5-07 — Å bytte side på YouTube beholder nedtellingen

- **Krav:** FR-9, FR-10
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/` i en ny fane.
  2. Når tallet viser omtrent 8, lim inn `https://www.youtube.com/watch?v=dQw4w9WgXcQ` i adressefeltet i samme fane og trykk Enter (vinduet dekker siden, så en video kan ikke klikkes).
  3. Når tallet viser omtrent 6, trykk Tilbake i nettleseren for å gå tilbake til YouTube-forsiden.
  4. Når tallet viser omtrent 4, last siden på nytt (F5).
- **Forventet resultat:** Etter steg 2, 3 og 4 står vinduet over siden med samme frist: tallet fortsetter fra der det var, uten å starte på 10 og uten å blinke eller hoppe (etter omlasting i steg 4 bygges vinduet på nytt og viser omtrent 3). `warning.deadline` endrer seg ikke gjennom testen. Stopp økta før tallet når 0.

### MT-2.5-08 — Endringer i blokkeringslista gjelder neste side som vises

- **Krav:** FR-8, FR-10
- **Steg:**
  1. Start en økt og åpne `https://www.youtube.com/`.
  2. Mens vinduet teller ned, gå til Focus App-fanen og klikk «Blokkeringsliste». Kjør `await chrome.storage.session.get('warning')` i service worker-konsollen.
  3. Klikk «Fjern» ved youtube.com, og gå tilbake til youtube-fanen. Vent minst 10 sekunder.
  4. Legg youtube.com til igjen i «Blokkeringsliste», og gå tilbake til youtube-fanen.
- **Forventet resultat:** Å gå til Focus App-fanen i steg 2 er i seg selv å forlate siden: `warning` blir `null`, og vinduet på youtube-fanen er borte. I steg 3 kommer ikke noe nytt vindu, og økta fortsetter. I steg 4 varsler youtube-fanen igjen med et nytt vindu som starter på 10. Regelen at fjerning alene ikke avbryter en pågående nedtelling, kan ikke nås gjennom brukergrensesnittet uten å forlate siden, og dekkes derfor av enhetstesten i `tests/reduce.test.js`.

## Story 2.6: Avbryt og tilby en ny økt

Her testes avbruddet og meldingen etterpå: at samme vindu endres på stedet til «Økta ble avbrutt», at tonen er nøytral, og at «Start ny økt», «Nei takk», lukkeknappen og Esc virker. Testsidene står i `test-setup/test-blocklist.md`. Tilstanden leses i service worker-konsollen (`chrome://extensions` → Focus App → «service worker») med `await chrome.storage.local.get(['phase', 'session'])` og `await chrome.storage.session.get('warning')`. Eksemplene under gjelder stabburet med 25 min økt; bruk bygningen og tallene Byen viser.

### MT-2.6-01 — Å bli på siden i 10 sekunder endrer vinduet til «Økta ble avbrutt»

- **Krav:** FR-11, FR-13, UX-DR13
- **Steg:**
  1. Merk deg bygningen og minuttene i Byen (for eksempel «15 av 60 min» på stabburet). Start en økt.
  2. Åpne `https://www.youtube.com/` i en ny fane og bli der til tallet når 0.
  3. Les vinduet. Gå deretter til Focus App-fanen uten å klikke i vinduet.
- **Forventet resultat:** Innen ett sekund etter 0 endres det samme vinduet (det forsvinner ikke og blinker ikke) til «Økta ble avbrutt» med «Vil du starte en ny?» under. Bildet av bygningen står fortsatt til venstre. Under står «Stabburet står som før, med 15 av 60 min.», en gull knapp «Start ny økt» med «+25 min til stabburet» under, en stille knapp «Nei takk» og en X øverst til høyre. Det er ingen nedtelling, ingen ring, ingen korallrød farge og ingen tekst om å miste noe. Ingen lyd spilles. Byen viser Idle med de samme minuttene som i steg 1, og ingenting i Byen markerer avbruddet. `phase` er `idle`, `session` og `warning` er `null`.

### MT-2.6-02 — «Avbryt økt» avbryter straks

- **Krav:** FR-11, FR-13
- **Steg:**
  1. Merk deg minuttene i Byen. Start en økt.
  2. Åpne `https://www.reddit.com/` og klikk «Avbryt økt» mens tallet viser omtrent 8.
  3. Gå til Focus App-fanen.
- **Forventet resultat:** Uten bekreftelse endres vinduet straks på stedet til «Økta ble avbrutt» med tekstene fra MT-2.6-01. Tallet teller ikke videre. Byen viser Idle med uendrede minutter, og ingen lyd spilles.

### MT-2.6-03 — Lukkeknappen avbryter straks

- **Krav:** FR-11, FR-13
- **Steg:**
  1. Start en økt og åpne `https://www.instagram.com/`.
  2. Klikk X-en øverst til høyre mens tallet teller ned.
  3. Hold musepekeren over X-en i det nye vinduet.
- **Forventet resultat:** Vinduet endres straks til «Økta ble avbrutt» som i MT-2.6-02, og Byen viser Idle. X-en har nå verktøytipset «Lukk» (ikke «Lukk og avbryt økta»).

### MT-2.6-04 — «Nei takk» lukker meldingen, og siden kan brukes

- **Krav:** FR-11, UX-DR13
- **Steg:**
  1. Start en økt, åpne `https://www.youtube.com/` og klikk «Avbryt økt».
  2. Klikk «Nei takk».
  3. Rull på siden, klikk på en video og trykk `k`.
- **Forventet resultat:** Meldingen forsvinner straks, og den mørke flaten er borte. Siden kan rulles og klikkes som vanlig, og tastene virker på siden igjen. Ingen ny økt startes, og Byen viser fortsatt Idle. Ingen melding vises på nytt når du laster siden på nytt.

### MT-2.6-05 — Esc lukker meldingen

- **Krav:** FR-11, UX-DR22
- **Steg:**
  1. Start en økt, åpne `https://www.tiktok.com/` og la tallet gå til 0.
  2. Trykk Esc når «Økta ble avbrutt» vises.
- **Forventet resultat:** Meldingen forsvinner straks, uten at noe sendes eller startes. Byen viser Idle. (Under nedtellingen gjør Esc fortsatt ingenting, se MT-2.3-04.)

### MT-2.6-06 — «Start ny økt» på en blokkert side gir et nytt varsel med 10

- **Krav:** FR-11, FR-9, NFR-4
- **Steg:**
  1. Start en økt, åpne `https://www.youtube.com/` og klikk «Avbryt økt».
  2. Klikk «Start ny økt» i meldingen. Klikk gjerne flere ganger raskt.
  3. Gå til Focus App-fanen og stopp økta.
- **Forventet resultat:** Innen ett sekund etter klikket startes en ny økt, og meldingen erstattes av et nytt varselvindu «Økta di pågår» med tallet 10 (siden du fortsatt er på en blokkert side). Bare én ny økt startes selv om du klikker flere ganger. Byen viser en pågående økt med ny sluttid.

### MT-2.6-07 — «Start ny økt» etter at en økt allerede er startet i Byen

- **Krav:** FR-11
- **Steg:**
  1. Legg to Chrome-vinduer side om side: Focus App-fanen i det ene, `https://www.reddit.com/` i det andre.
  2. Start en økt i Byen, klikk i reddit-vinduet og klikk «Avbryt økt». La meldingen «Økta ble avbrutt» stå.
  3. Klikk «Start økt» i Byen-vinduet (ikke i reddit-vinduet).
  4. Klikk «Start ny økt» i meldingen i reddit-vinduet.
- **Forventet resultat:** Etter steg 3 står meldingen fortsatt i reddit-vinduet. Klikket i steg 4 gir også reddit-vinduet fokus, så rekkefølgen kan variere, og begge utfall er riktige:
  - Klikket kommer først: startforespørselen avvises fordi en økt allerede pågår (`wrongPhase` i service worker-konsollen), og meldingen lukkes. Like etter kommer et nytt varselvindu «Økta di pågår» med 10 for økta fra steg 3.
  - Fokusbyttet kommer først: det nye varselvinduet «Økta di pågår» med 10 erstatter meldingen før klikket lander. Da er meldingen erstattet, og klikket treffer ikke «Start ny økt».
  I begge tilfeller startes ingen ekstra økt: Byen viser fortsatt økta fra steg 3 med samme sluttid. Stopp økta etterpå.

### MT-2.6-08 — Skjermleser og tastatur i meldingen

- **Krav:** UX-DR22, UX-DR24
- **Steg:**
  1. Slå på en skjermleser (NVDA på Windows eller VoiceOver på macOS).
  2. Start en økt med tastaturet, åpne `https://www.youtube.com/` og la tallet gå til 0.
  3. Trykk Tab fire ganger, og deretter Shift+Tab to ganger.
  4. Trykk Enter mens fokus står på «Nei takk».
  5. Start en ny økt, åpne `https://www.youtube.com/` igjen og trykk «Avbryt økt» med tastaturet mens tallet teller ned.
- **Forventet resultat:** Når meldingen kommer, står fokus på overskriften «Økta ble avbrutt», og skjermleseren sier «Økta ble avbrutt.». Dialogen leses med navnet «Økta ble avbrutt» og beskrivelsen «Vil du starte en ny?». I steg 3 går fokus «Start ny økt» → «Nei takk» → lukkeknappen → «Start ny økt», og tilbake med Shift+Tab; fokus kommer aldri til siden bak. Alle tre knappene har synlig gull fokusring. Lukkeknappen leses som «Lukk», og «Start ny økt» leses med «+25 min til stabburet». Enter på overskriften gjør ingenting. I steg 4 lukkes meldingen. I steg 5 skjer det samme som i steg 2: fokus flyttes til overskriften «Økta ble avbrutt», og skjermleseren sier «Økta ble avbrutt.».

### MT-2.6-09 — Meldingen i et smalt vindu

- **Krav:** UX-DR13, UX-DR15
- **Steg:**
  1. Gjør Chrome-vinduet smalere enn 480 px (eller bruk enhetsvisning i utviklerverktøyene med bredde 375 px).
  2. Start en økt, åpne `https://www.youtube.com/` og klikk «Avbryt økt».
- **Forventet resultat:** «Økta ble avbrutt» vises med mindre innrykk og mindre bilde, som varselvinduet i smal visning. «Start ny økt» og «Nei takk» går over hele panelets bredde under hverandre, all tekst er lesbar og ingenting er kuttet av eller går utenfor panelet. X-en overlapper ikke overskriften.

## Story 2.7: Påminnelsen etter en fullført økt

Her testes påminnelsen som vises på blokkerte sider etter en fullført økt, til Ida har valgt ny økt eller pause: tekstene, knappene, at den kommer tilbake etter lukking, og at et varsel som pågår når økta blir ferdig, endres på stedet. Testsidene står i `test-setup/test-blocklist.md`. Forkort økta med snarveien fra Story 1.5. Tilstanden leses i service worker-konsollen med `await chrome.storage.local.get(['phase', 'progress'])` og `await chrome.storage.session.get('warning')`. Eksemplene under gjelder stabburet med 25 min økt og 5 min pause; bruk bygningen og tallene Byen viser.

### MT-2.7-01 — Påminnelsen etter en fullført økt

- **Krav:** FR-12, UX-DR9, UX-DR14
- **Steg:**
  1. Merk deg minuttene i Byen (for eksempel 0 av 60 min). Start en økt, forkort den, og vent til Byen viser «Økta er ferdig».
  2. Les panelet i Byen.
  3. Åpne `https://www.youtube.com/` i en ny fane.
- **Forventet resultat:** I steg 2 står linjen «Blokkerte sider viser en påminnelse til du har valgt.» rett under «+25 min til stabburet». I steg 3 dekkes siden innen ett sekund av den mørke flaten med et vindu: «Økta er ferdig», «Stabburet fikk 25 min og står på 25 av 60 min. Velg ny økt eller pause.», bildet av stabburet til venstre, notatet «Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.», en gull knapp «Ny økt» med «+25 min til stabburet» under, en stille knapp «Ta pause · 5 min» og en X øverst til høyre. Det er ingen nedtelling, ingen ring, ingen korallrød farge og ingen tekst om tap. `warning` er `null`, og ingen adresse er lagret. Ble et bygg ferdig i økta, står det «… og står ferdig. Velg ny økt eller pause.» og bildet viser det ferdige bygget. Med `https://www.wikipedia.org/` vises ingenting.

### MT-2.7-02 — «Ny økt» gir et varsel med 10

- **Krav:** FR-12, FR-9
- **Steg:**
  1. Fra MT-2.7-01: klikk «Ny økt» i påminnelsen på youtube-siden. Klikk gjerne flere ganger raskt.
  2. Gå til Focus App-fanen og stopp økta.
- **Forventet resultat:** Påminnelsen forsvinner og erstattes straks av et nytt varselvindu «Økta di pågår» med tallet 10 (et kort blink mellom dem er akseptert). Bare én økt startes. Byen viser en pågående økt, og påminnelseslinjen er borte.

### MT-2.7-03 — «Ta pause» i alle faner

- **Krav:** FR-12, FR-13
- **Steg:**
  1. Fullfør en økt (forkortet). Åpne `https://www.youtube.com/` i én fane og `https://www.reddit.com/` i en annen, og bytt mellom dem slik at begge har vist påminnelsen.
  2. Klikk «Ta pause · 5 min» i påminnelsen på reddit-fanen.
  3. Rull og klikk på siden, og bytt til youtube-fanen. Se så på Byen.
  4. Stopp pausen med «Start økt nå», og stopp økta. Fullfør så en ny økt (forkortet), og åpne `https://www.youtube.com/` slik at påminnelsen vises. Legg Focus App-fanen og youtube-fanen i hvert sitt vindu side om side, og klikk «Ta pause · 5 min» i Byen (ikke i påminnelsen).
- **Forventet resultat:** Etter steg 2 forsvinner påminnelsen i alle faner, og den mørke flaten er borte. Siden kan rulles og klikkes som vanlig, og tastene virker. Youtube-fanen viser ingen påminnelse. Byen viser «Pause» med nedtelling, og linjen «Blokkerte sider viser en påminnelse til du har valgt.» er borte. I steg 4 forsvinner påminnelsen på youtube-fanen straks etter klikket i Byen, uten at du rører den, og siden kan brukes som vanlig. Byen viser «Pause», og påminnelseslinjen er borte.

### MT-2.7-04 — Påminnelsen kommer tilbake etter lukking

- **Krav:** FR-12, UX-DR14
- **Steg:**
  1. Fullfør en økt (forkortet) og åpne `https://www.youtube.com/`.
  2. Klikk X-en (verktøytips «Lukk»).
  3. Bytt til en annen fane og tilbake til youtube-fanen.
  4. Trykk Esc i påminnelsen. Klikk deretter en annen video på YouTube (sidebytte uten ny innlasting), og last siden på nytt.
- **Forventet resultat:** I steg 2 og 4 forsvinner påminnelsen straks, uten at noe sendes eller startes; Byen viser fortsatt «Økta er ferdig». I steg 3 kommer påminnelsen tilbake. I steg 4 kommer den tilbake ved sidebyttet og ved ny innlasting. Mens påminnelsen står åpen, bygges den ikke på nytt ved sidebytter: fokus blir der det var.

### MT-2.7-05 — Økta blir ferdig mens tallet teller ned

- **Krav:** FR-13, AD-4
- **Steg:**
  1. Merk deg minuttene i Byen. Start en økt.
  2. Ha denne kommandoen klar i service worker-konsollen: `const s = await chrome.storage.local.get('session'); s.session.endsAt = Date.now() + 2000; await chrome.storage.local.set(s)`.
  3. Åpne `https://www.youtube.com/` i en ny fane. Kjør kommandoen mens tallet viser omtrent 8.
  4. Se på vinduet til det endrer seg, og gå så til Focus App-fanen.
- **Forventet resultat:** Senest når tallet når 0, endres det samme vinduet (det forsvinner ikke og blinker ikke) til påminnelsen «Økta er ferdig» med tekstene fra MT-2.7-01. Det står aldri «Økta ble avbrutt». Byen viser «Økta er ferdig», og minuttene er 25 høyere enn i steg 1. `warning` er `null`.

### MT-2.7-06 — Ingenting i pause eller hvile

- **Krav:** FR-13, NFR-1
- **Steg:**
  1. Uten aktiv økt (hvile): åpne `https://www.youtube.com/` og `https://www.tiktok.com/`, og bytt mellom fanene.
  2. Fullfør en økt, velg «Ta pause · 5 min», og bytt mellom de samme fanene under pausen.
- **Forventet resultat:** Ingen påminnelse eller varsel vises i steg 1 eller under pausen i steg 2. `warning` er `null`, og service worker-konsollen viser ingen feil.

### MT-2.7-07 — Skjermleser og tastatur i påminnelsen

- **Krav:** UX-DR22, UX-DR24
- **Steg:**
  1. Slå på en skjermleser (NVDA på Windows eller VoiceOver på macOS).
  2. Fullfør en økt (forkortet) og åpne `https://www.youtube.com/` med tastaturet.
  3. Trykk Enter med en gang, mens fokus står på overskriften.
  4. Trykk Tab fire ganger, og deretter Shift+Tab to ganger.
  5. Trykk Esc.
- **Forventet resultat:** Når påminnelsen kommer, står fokus på overskriften «Økta er ferdig», og skjermleseren sier «Økta er ferdig.». Dialogen leses med navnet «Økta er ferdig» og linjen om bygget som beskrivelse. I steg 3 gjør Enter ingenting. I steg 4 går fokus «Ny økt» → «Ta pause · 5 min» → lukkeknappen → «Ny økt», og tilbake med Shift+Tab; fokus kommer aldri til siden bak. Alle tre knappene har synlig gull fokusring. Lukkeknappen leses som «Lukk», og «Ny økt» leses med «+25 min til stabburet». I steg 5 lukkes påminnelsen uten at noe startes.

### MT-2.7-08 — Påminnelsen i et smalt vindu

- **Krav:** UX-DR14, UX-DR15
- **Steg:**
  1. Gjør Chrome-vinduet smalere enn 480 px (eller bruk enhetsvisning i utviklerverktøyene med bredde 375 px).
  2. Fullfør en økt (forkortet) og åpne `https://www.youtube.com/`.
- **Forventet resultat:** «Økta er ferdig» vises med mindre innrykk og mindre bilde, som varselvinduet i smal visning. Den lange linjen og notatet brytes, «Ny økt» og «Ta pause · 5 min» går over hele panelets bredde under hverandre, og ingenting er kuttet av eller går utenfor panelet. X-en overlapper ikke overskriften.

## Story 2.8: Blokkering som holder i kantene

Her testes blokkeringen i kanttilfellene: dvale og omstart midt i en nedtelling, sider der vinduet ikke kan vises, at utvidelsen lastes inn på nytt mens et vindu står åpent, sider som hentes fra tilbake/fram-bufferen, og til slutt en hel gjennomkjøring av FR-8 til FR-13. Testsidene står i `test-setup/test-blocklist.md`. Forkort økta med snarveien fra Story 1.5. Tilstanden leses i service worker-konsollen med `await chrome.storage.local.get(['phase', 'session'])` og `await chrome.storage.session.get('warning')`. MT-1.8-01 til -04 dekker dvale og omstart uten blokkert fane; de gjelder fortsatt.

### MT-2.8-01 — PC-en sover midt i en nedtelling

- **Krav:** FR-7, FR-9, AD-4 (steg 1), NFR-4
- **Forutsetning:** Som i MT-1.8-02: testen krever ekte hvile der Chromes tidtakere stopper. Med Modern Standby (S0ix) bruker du Dvalemodus (hibernate), eller noterer resultatet som ikke aktuelt.
- **Steg:**
  1. Start en økt i Byen. Åpne `https://www.youtube.com/` i en ny fane og la den fanen være aktiv.
  2. Mens tallet i varselvinduet viser omtrent 8, sett PC-en i dvale (Start → Av/på → Hvilemodus eller Dvalemodus) med Chrome åpent.
  3. Vent minst 1 minutt, og vekk PC-en. Lås opp og se på youtube-fanen.
  4. Kjør kommandoene over i service worker-konsollen.
- **Forventet resultat:** Økta er ikke avbrutt. Senest 1 sekund etter at Chrome våkner, starter et nytt varselvindu på youtube-fanen fra 10 (tok opplåsingen noen sekunder, viser tallet tilsvarende mindre, men aldri det gamle tallet fra før dvalen). Det står bare ett vindu på siden. I steg 4 er `phase` `'running'`, `session.resumed` er `true`, og `warning.deadline` er om lag 10 sekunder etter at PC-en våknet. Byen viser «Økt pågår» og «Fortsatte etter pause i Chrome».

### MT-2.8-02 — Chrome lukkes midt i en nedtelling

- **Krav:** FR-7, FR-9, AD-4 (steg 1), AD-17, NFR-4
- **Forutsetning:** I `chrome://settings/onStartup` er «Fortsett der du slapp» valgt, slik at fanene åpnes igjen. Focus App-fanen er åpen før Chrome lukkes.
- **Steg:**
  1. Start en økt i Byen (Focus App-fanen blir stående åpen). Åpne `https://www.youtube.com/` i en ny fane og la den fanen være aktiv.
  2. Mens tallet viser omtrent 8, lukk Chrome helt (alle vinduer, og sjekk at ingen Chrome-prosess kjører i bakgrunnen).
  3. Vent minst 1 minutt, og start Chrome igjen. Youtube-fanen er den aktive fanen når vinduet åpnes.
  4. Kjør kommandoene over i service worker-konsollen.
- **Forventet resultat:** Som i MT-2.8-01: økta er ikke avbrutt, og senest 1 sekund etter at youtube-siden er lastet, viser den et nytt varselvindu som starter fra 10. Det står bare ett vindu på siden. I steg 4 er `phase` `'running'`, `session.resumed` er `true`, og `warning.deadline` er om lag 10 sekunder etter at youtube-siden er lastet. Byen viser «Økt pågår» og «Fortsatte etter pause i Chrome».

### MT-2.8-03 — En side der vinduet ikke kan vises (Chrome Nettmarked)

- **Krav:** FR-9, FR-11, AD-9, NFR-6 (kjent begrensning)
- **Steg:**
  1. Åpne «Blokkeringsliste» i Focus App-fanen, legg til `chromewebstore.google.com` og kontroller at den står på lista. Oppføringen er midlertidig og står ikke i `test-setup/test-blocklist.md`; den må fjernes etter testen (steg 5).
  2. Åpne service worker-konsollen (`chrome://extensions` → Focus App → «service worker»). Start en økt i Byen.
  3. Åpne `https://chromewebstore.google.com/` i en ny fane, og vent minst 12 sekunder uten å forlate siden.
  4. Se på tittelen til Focus App-fanen underveis, og les service worker-konsollen.
  5. Fjern den midlertidige oppføringen `chromewebstore.google.com` med «Fjern». Etter testen står den ikke på lista.
- **Forventet resultat:** Ingen vindu vises over Nettmarkedet, og siden virker som vanlig. Konsollen viser «overlay: injection failed in tab N» (N er et tall) uten adresse eller vertsnavn, én gang per forsøk. Økta avbrytes etter 10 sekunder fordi Ida ble på siden: Byen viser hvile, og minuttene er uendret. Dette er en kjent begrensning; forlater Ida siden innen 10 sekunder, fortsetter økta. Tittelen til Focus App-fanen fortsetter å oppdateres hele tiden mens økta pågår.

### MT-2.8-04 — En PDF på en blokkert side

- **Krav:** FR-9, FR-11, AD-9 (kjent begrensning)
- **Steg:**
  1. Legg til `w3.org` i «Blokkeringsliste», og kontroller at den står på lista. Oppføringen er midlertidig og står ikke i `test-setup/test-blocklist.md`; den må fjernes etter testen (steg 3).
  2. Start en økt i Byen, og åpne `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf` i en ny fane. Vent minst 12 sekunder uten å forlate fanen.
  3. Fjern den midlertidige oppføringen `w3.org` med «Fjern». Etter testen står den ikke på lista.
- **Forventet resultat:** Forventet er det samme som i MT-2.8-03: PDF-visningen tar ikke imot vinduet, PDF-en vises uten vindu, service worker-konsollen viser «overlay: injection failed in tab N» uten adresse, og økta avbrytes etter 10 sekunder med uendrede minutter. Tittelen til Focus App-fanen fortsetter å oppdateres mens økta pågår. Vises likevel et varselvindu over PDF-en (Chrome-versjonen tillater det), noter det som et funn med Chrome-versjonen, og sjekk i stedet at vinduet oppfører seg som på en vanlig blokkert side (nedtelling fra 10, «Avbryt økt» virker, å forlate fanen lukker det).

### MT-2.8-05 — Utvidelsen lastes inn på nytt mens et vindu står åpent

- **Krav:** AD-8, AD-20, NFR-1
- **Steg:**
  1. Legg to Chrome-vinduer side om side: vindu A med Focus App-fanen og en fane med `https://www.youtube.com/`, vindu B med `chrome://extensions`. Åpne utviklerverktøyene (F12) på youtube-fanen og velg «Console».
  2. Varsel: start en økt i Byen, og gå til youtube-fanen så varselvinduet vises. Klikk i vindu B, og klikk oppdateringsknappen (sirkelpilen) på Focus App-kortet mens tallet teller ned.
  3. Se på youtube-fanen i ett sekund uten å klikke i vindu A. Klikk deretter i youtube-fanen.
  4. Avbrutt: start en økt, klikk «Avbryt økt» i varselvinduet så «Økta ble avbrutt» vises, og gjenta steg 2 (oppdateringsknappen) og 3. Trykk deretter Mellomrom og piltastene på siden, og skriv i søkefeltet til YouTube.
  5. Påminnelse: fullfør en økt (forkortet), gå til youtube-fanen så «Økta er ferdig» vises, og gjenta steg 2 og 3. Velg «Ta pause · 5 min» i Byen etterpå.
- **Forventet resultat:** I steg 2, 4 og 5 forsvinner vinduet fra youtube-fanen innen om lag 1 sekund etter oppdateringen, uten at noe sendes (økta avbrytes ikke av dette, og ingen ny økt startes). Siden er brukbar: i steg 4 scroller Mellomrom og piltastene siden, og teksten havner i søkefeltet. Konsollen på youtube-fanen viser ingen feil fra Focus App (for eksempel ingen «Extension context invalidated»). Når youtube-fanen får fokus igjen i steg 3, vises nøyaktig ett vindu: et nytt varsel som starter fra 10 når økta pågår, ingenting etter avbrudd (hvile), og én påminnelse når økta er ferdig. Det står aldri to vinduer oppå hverandre.

### MT-2.8-06 — Tilbake-knappen henter ikke fram et gammelt vindu

- **Krav:** FR-10, FR-12, FR-13, AD-8
- **Forutsetning:** Siden må kunne lagres i tilbake/fram-bufferen. Sjekk det i utviklerverktøyene → «Application» → «Back/forward cache» → «Test back/forward cache» på youtube-siden. Er siden ikke egnet, bruk `https://www.reddit.com/` i stedet; er ingen av dem egnet, noter testen som ikke aktuell (siden lastes da på nytt, og testen sier ingenting om bufferen).
- **Steg:**
  1. Påminnelse: fullfør en økt (forkortet). Åpne `https://www.youtube.com/` i en ny fane, og vent til «Økta er ferdig» vises.
  2. Skriv `https://www.wikipedia.org/` i adressefeltet på den samme fanen og trykk Enter.
  3. Gå til Focus App-fanen og klikk «Ta pause · 5 min» i Byen.
  4. Gå tilbake til fanen med Wikipedia og klikk Tilbake-knappen (eller Alt+Venstre).
  5. Varsel: stopp pausen med «Start økt nå», og åpne `https://www.youtube.com/` på den samme fanen så varselvinduet vises. Gå innen 10 sekunder til `https://www.wikipedia.org/` på samme fane.
  6. Gå til Focus App-fanen og klikk «Stopp økt». Gå tilbake til fanen og klikk Tilbake-knappen.
  7. Tilbake under en økt: start en økt i Byen. Åpne `https://www.youtube.com/` i en ny fane, og gå innen 10 sekunder til `https://www.wikipedia.org/` i samme fane. Klikk Tilbake-knappen.
  8. Tilbake i valget: stopp økta, start en ny og fullfør den (forkortet). Åpne `https://www.youtube.com/` i en ny fane så påminnelsen vises, og gå til `https://www.wikipedia.org/` i samme fane. Klikk Tilbake-knappen. Velg «Ta pause · 5 min» i Byen etterpå.
- **Forventet resultat:** I steg 4 vises youtube-siden uten påminnelse, og ingenting sendes (Byen viser fortsatt pausen). I steg 5 forsvinner varselet når Wikipedia lastes, og økta fortsetter. I steg 6 vises youtube-siden uten varsel og uten nedtelling, og Byen viser hvile. Ingen fane viser noe vindu etter steg 4 eller 6. I steg 7 vises innen 1 sekund ett nytt varselvindu som starter fra 10. I steg 8 kommer påminnelsen «Økta er ferdig» tilbake innen 1 sekund. Vises ikke noe vindu i steg 7 eller 8, noter det som et funn (med hvilken side og om den kom fra bufferen). Konsollen viser ingen feil.

### MT-2.8-07 — Hele gjennomkjøringen av FR-8 til FR-13

- **Krav:** FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, NFR-4, NFR-6
- **Forutsetning:** `youtu.be` står ikke på lista. Har du lastet testlista fra `test-setup/test-blocklist.md`, fjern `youtu.be` med «Fjern» først (eller nullstill lista som beskrevet i «Slik nullstilles lista» der).
- **Steg:**
  1. Blokkeringsliste: legg til `https://youtu.be/dQw4w9WgXcQ`. Kontroller at `youtu.be` står på lista etterpå (den blir stående; den er en del av testlista). Gå tilbake til Byen.
  2. Varsel: start en økt, og åpne `https://www.youtube.com/` i en ny fane.
  3. Forlat: innen 10 sekunder, gå til `https://www.wikipedia.org/` i samme fane.
  4. Avbryt: åpne `https://www.reddit.com/` i samme fane, og vent til tallet når 0.
  5. «Start ny økt»: klikk «Start ny økt» i vinduet. Gå så innen 10 sekunder til `https://www.wikipedia.org/` i samme fane.
  6. Fullfør: forkort økta, vent til Byen viser «Økta er ferdig», og åpne `https://www.youtube.com/` i en ny fane.
  7. «Ta pause»: klikk «Ta pause · 5 min» i påminnelsen. Åpne `https://www.reddit.com/` i en ny fane.
  8. Les begge storage-områdene i service worker-konsollen med `await chrome.storage.local.get(null)` og `await chrome.storage.session.get(null)`.
- **Forventet resultat:** Steg 1: forhåndsvisningen viser «Lagres som youtu.be», og youtu.be står i lista i alfabetisk rekkefølge. Steg 2: varselvinduet «Økta di pågår» med 10 vises innen 1 sekund. Steg 3: vinduet forsvinner, økta fortsetter, og gjenstående tid i Byen er uendret. Steg 4: et nytt varsel starter fra 10 på reddit; ved 0 endres vinduet på stedet til «Økta ble avbrutt», og minuttene i Byen er uendret. Steg 5: et nytt varsel med 10 vises straks på reddit (ny økt), og det forsvinner når Wikipedia lastes; Byen viser «Økt pågår». Steg 6: påminnelsen «Økta er ferdig» vises innen 1 sekund, og minuttene har økt med øktlengden. Steg 7: påminnelsen forsvinner, Byen viser pausen, og reddit vises uten vindu. Steg 8: ingen adresse eller vertsnavn som ble besøkt (`www.youtube.com`, `www.reddit.com`, `wikipedia.org`) finnes noe sted; bare oppføringene i `blocklist` er lagret. Service worker-konsollen viser ingen adresser.

## Story 3.1: Alle seks byggene på øya

Øya tegner nå alle seks byggene: stabbur, naust, våningshus, låve, fyr og brygge. Naust står på stranda, det første fyret på fjellknausen og brygga på en strandflis med brygga ut over sin egen grunne vannflis. Resten fyller grønne flis fra midten og utover. Velgeren for neste bygg kommer først i Story 3.2, så byggetypen settes her direkte i lagringen. Lim inn denne i service worker-konsollen for å laste byen med ett bygg av hver type og fyret under bygging:

```js
const s = await chrome.storage.local.get('progress');
Object.assign(s.progress.real, { finished: [1, 2, 3, 4, 5, 6], pick: 5, minutes: 90, seen: { finishedCount: 6, minutes: 90 }, pickLocked: true });
await chrome.storage.local.set(s);
```

Fasen må være hvile (`idle`) når fiksturen lastes; stopp en eventuell økt først. Lagret tilstand leses med `await chrome.storage.local.get('progress')`.

### MT-3.1-01 — De seks formene

- **Krav:** FR-14, FR-15, UX-DR4, UX-DR5, NFR-6
- **Steg:**
  1. Last fiksturen over, og åpne Focus App-fanen (Byen).
  2. Se på hvert bygg, og zoom Chrome til 200 % (Ctrl + pluss) og tilbake til 100 %.
  3. Inspiser `#island svg` i DevTools, og søk etter `Gradient` og `class="building"`.
- **Forventet resultat:** Seks ferdige bygg står på øya: et lite mørkerødt stabbur på stolper, et langt rødt naust med hvit innrammet gavldør, et toetasjes okergult våningshus med opplyste vinduer i andre etasje, en stor rød låve med låvebru opp til låvedøra, et hvitt og rødt fyr med opplyst lanterne, og en plankebrygge på påler. Alle er flate, tretonede former uten konturer eller fargeoverganger, og de ser like ut ved 100 % og 200 %. DevTools finner ingen `Gradient` og nøyaktig seks `class="building"`.

### MT-3.1-02 — Plassering

- **Krav:** FR-15, UX-DR5, UX-DR6
- **Steg:**
  1. Med fiksturen lastet, se på hvor byggene står.
  2. Last fiksturen på nytt med `finished: [1, 1, 1, 1, 1, 1]` og `pick: 1` (resten likt), og deretter med `finished: [2, 2, 2, 5, 5, 6, 6, 6]` og `pick: 3`.
- **Forventet resultat:** Med fiksturen står stabburet midt på øya, naustet på sandstranda nederst, våningshuset og låven på grønne flis rett ved midten, fyret på den grå fjellknausen øverst til høyre og brygga på sandstranda nede til høyre. Fyret under bygging står på en grønn flis ved siden av midten, løftet med skygge, stillas og stiplet omriss. Trær står bare på flis uten bygg. Med seks stabbur står alle på grønne flis fra midten og utover, og strand, fjell og vann er tomme. I siste variant får det tredje naustet og det andre fyret grønne flis, og hver av de tre bryggene har sin egen vannflis, som alltid ligger på skrå (aldri rett opp eller rett ned på skjermen). Ingen bygg står på vann, og ingen to bygg deler flis. Ingen brygge ligger oppå et tre, et bygg eller en flis som står foran den (lenger ned på skjermen); det som står foran, dekker brygga.

### MT-3.1-03 — Brygga over vannet

- **Krav:** FR-15, UX-DR5
- **Steg:**
  1. Med fiksturen lastet, se nøye på brygga.
  2. Last fiksturen med `finished: [1, 2, 3, 4, 5]` og `pick: 6`, `minutes: 120`, `seen: { finishedCount: 5, minutes: 120 }`.
  3. Slå på redusert bevegelse (Rendering-panelet i DevTools: `prefers-reduced-motion: reduce`), last siden på nytt, og slå det av igjen.
- **Forventet resultat:** Brygga ligger ut over den grunne, blågrønne vannflisa til høyre for stranda, og ingen flis bak den (lenger opp på skjermen) dekker noen del av den. I steg 2 er brygga under bygging: strandflisa er løftet med skygge under, brygga står ut over vannflisa med stiplet omriss, en tredjedel ferdig del og stillas, og ringen står midt over brygga. I steg 3 står flisa løftet uten bevegelse.

### MT-3.1-04 — Tekstalternativ og byoppsummering

- **Krav:** UX-DR11, UX-DR24
- **Steg:**
  1. Med fiksturen lastet, naviger til øya med en skjermleser, og inspiser `<title id="island-alt">` i DevTools.
  2. Les byoppsummeringen nede til venstre.
- **Forventet resultat:** Skjermleseren leser «6 bygg på øya: stabbur, naust, våningshus, låve, fyr, brygge. Fyr under bygging, 90 av 300 min.» Byoppsummeringen viser «6 bygg på øya · 1350 fokusminutter». Tab hopper aldri inn i øya.

### MT-3.1-05 — Bygningsbildet i varselvinduet stemmer med Byen

- **Krav:** AD-20, FR-15, UX-DR4
- **Forutsetning:** Testlista fra `test-setup/test-blocklist.md` er lastet.
- **Steg:** Gjør dette for hver byggetype `t` fra 1 til 6:
  1. Stopp en eventuell økt. I service worker-konsollen: kjør fiksturen med `finished: []`, `pick: t`, `pickLocked: false` og `minutes` lik en tredjedel av kravet (20, 40, 60, 80, 100 eller 120), med `seen` satt til `{ finishedCount: 0, minutes }` med samme tall.
  2. Se på bygget under bygging i Byen.
  3. Start en økt i Byen, og åpne `https://www.youtube.com/` i en ny fane.
  4. Sammenlign bygningsbildet til venstre i varselvinduet med Byen, og gå tilbake til `https://www.wikipedia.org/` i samme fane innen 10 sekunder. Stopp økta.
- **Forventet resultat:** For hver type viser varselvinduet samme form som Byen (stabbur, naust, våningshus, låve, fyr, brygge), med samme stiplede omriss, samme ferdige tredjedel nedenfra og stillas. Flisa i vinduet er grønn for stabbur, våningshus og låve, sand for naust og brygge, og grå fjell for fyret. Ingen form er beskåret. Brygga kan vises speilvendt på øya sammenlignet med varselvinduet, fordi bare øya snur brygga mot sin egen vannflis; formen, fargene og stillaset er ellers de samme.

## Story 3.2: Velg neste bygg

Byggvelgeren «Velg neste bygg» vises i Byen-panelet etter at et bygg er ferdig, så lenge valget ikke er låst: i hvile, i valget etter en økt og i pausen. Den er skjult første gang og mens en økt pågår. Når en økt starter, låses valget til bygget står ferdig. Lim inn denne i service worker-konsollen for å laste en by med ett ferdig naust, fyret valgt og valget åpent:

```js
const s = await chrome.storage.local.get('progress');
Object.assign(s.progress.real, { finished: [2], pick: 5, minutes: 15, seen: { finishedCount: 1, minutes: 15 }, pickLocked: false });
await chrome.storage.local.set(s);
```

Fasen må være hvile (`idle`) når fiksturen lastes; stopp en eventuell økt først. Lagret tilstand leses med `await chrome.storage.local.get('progress')`.

### MT-3.2-01 — Velgeren med fiksturen

- **Krav:** FR-16, UX-DR10, AD-1
- **Steg:**
  1. Last fiksturen over, og åpne Focus App-fanen (Byen).
  2. Les panelet til høyre ovenfra og ned.
- **Forventet resultat:** Panelet viser «Fyr under bygging», «15» «/ 300 min», så «Velg neste bygg» med seks rader i rekkefølgen Stabbur · 60 min, Naust · 120 min, Våningshus · 180 min, Låve · 240 min, Fyr · 300 min, Brygge · 360 min, hver med et lite bilde av bygget til venstre. Raden Fyr har gull kant på hevet bakgrunn; de andre har en tynn kant. Under velgeren står «Start økt» med «+25 min til fyret». Ingen radioknapper synes. Ingen tekst om låsing vises.

### MT-3.2-02 — Velge med musa

- **Krav:** FR-16, UX-DR10, AD-2
- **Steg:**
  1. Med fiksturen lastet, hold musa over raden Låve, og klikk den.
  2. Les panelet, se på øya, og les lagret tilstand.
  3. Klikk raden Stabbur.
- **Forventet resultat:** Steg 1: raden får hevet bakgrunn ved hover. Etter klikket har Låve gull kant, og bare den. Steg 2: overskriften er «Låve under bygging», tallet «15» «/ 240 min», knappen sier «+25 min til låven», og den løftede flisa på øya viser låven under bygging med stiplet omriss; ringen viser den nye andelen med én gang, uten at gullbuen vokser fram. `progress.real.pick` er 4, og `finished` og `minutes` er uendret. Steg 3: «Stabbur under bygging», «15» «/ 60 min». Selv om 15 minutter er mindre enn kravet, blir ingenting ferdig av et bytte; heller ikke hvis `minutes` hadde vært over kravet.

### MT-3.2-03 — Velge med tastaturet

- **Krav:** FR-16, UX-DR10, UX-DR22, NFR-6
- **Steg:**
  1. Med fiksturen lastet, trykk Tab til fokus står i velgeren.
  2. Trykk pil ned tre ganger, så pil opp én gang.
  3. Trykk Tab én gang til.
- **Forventet resultat:** Steg 1: raden Fyr får en 2 px gull fokusring rundt hele raden. Steg 2: hvert pilslag flytter både valget og fokusringen (Brygge, Stabbur, Naust, så tilbake til Stabbur), og panelet og øya følger valget hver gang. Fokus blir i velgeren etter hvert bytte, så piltastene fortsetter å virke. Steg 3: fokus går til «Start økt».

### MT-3.2-04 — Skjult første gang og mens økta pågår

- **Krav:** FR-16, UX-DR2
- **Steg:**
  1. Last fiksturen med `finished: []`, `pick: 1`, `minutes: 0`, `seen: { finishedCount: 0, minutes: 0 }`, `pickLocked: false`.
  2. Last fiksturen over (med naustet ferdig), velg Fyr, og klikk «Start økt».
  3. Les lagret tilstand i service worker-konsollen, og kjør i DevTools-konsollen til Byen-fanen: `await chrome.runtime.sendMessage({ type: 'pickBuilding', buildingType: 1 })`.
- **Forventet resultat:** Steg 1: «Øya di» vises uten velger og uten tekst om låsing. Steg 2: «Økt pågår» vises uten velger, med «Fyret er låst til det står ferdig. Etterpå velger du neste bygg.» over «Stopp økt». Steg 3: `pickLocked` er `true`, og meldingen får svaret `{ ok: false, reason: 'wrongPhase' }`; `pick` er fortsatt 5.

### MT-3.2-05 — Låsnoten etter en stoppet økt

- **Krav:** FR-16, UX-DR2
- **Steg:**
  1. Fortsett fra MT-3.2-04 steg 2, og klikk «Stopp økt».
  2. Les panelet.
- **Forventet resultat:** Panelet viser «Fyr under bygging» uten velger, og under «Start økt» står «Fyret er låst til det står ferdig. Etterpå velger du neste bygg.». Minuttene er uendret.

### MT-3.2-06 — Velgeren i valget og pausen etter et ferdig bygg

- **Krav:** FR-16, UX-DR2, AD-13
- **Steg:**
  1. Last fiksturen med `finished: [2]`, `pick: 1`, `minutes: 59`, `seen: { finishedCount: 1, minutes: 59 }`, `pickLocked: false`. Sett så øktlengden til 1 minutt i service worker-konsollen: `const t = await chrome.storage.local.get('settings'); t.settings.lengthMin = 1; await chrome.storage.local.set(t)`. Start en økt i Byen.
  2. Når økta er ferdig etter 1 minutt, les panelet.
  3. Velg Naust, og klikk «Ta pause · 5 min».
  4. Sett øktlengden tilbake til 25: `const u = await chrome.storage.local.get('settings'); u.settings.lengthMin = 25; await chrome.storage.local.set(u)`.
- **Forventet resultat:** Steg 2: stabburet står ferdig på øya, `progress.real.minutes` er 0, og panelet viser velgeren med Stabbur valgt (sist bygde type). Fra Story 3.3 heter tilstanden «Bygg ferdig, velg neste», og «Blokkerte sider viser en påminnelse til du har valgt.» står nederst, under knappene (se MT-3.3-01). Steg 3: knappene sier «+1 min til naustet», og pausen viser fortsatt velgeren med Naust valgt. Steg 4: knappen sier «+25 min til naustet».

## Story 3.3: Et ferdig bygg står på øya

Når en fullført økt gjør ferdig minst ett bygg, viser Byen-panelet «Bygg ferdig, velg neste» med linja om minuttene som gikk videre, og hvert bygg som er ferdig siden sist Byen var synlig, får ett gullomriss på flisa. Omrisset er ikke animert, og det er likt med redusert bevegelse. Testene bruker øktlengde 1 minutt. Sett den i service worker-konsollen før hver test, og sett den tilbake til 25 etterpå:

```js
const t = await chrome.storage.local.get('settings'); t.settings.lengthMin = 1; await chrome.storage.local.set(t);
```

Last så fiksturen i hver test med denne malen, med verdiene testen gir (fasen må være hvile, `idle`):

```js
const s = await chrome.storage.local.get('progress');
Object.assign(s.progress.real, { finished: [1], pick: 2, minutes: 134, seen: { finishedCount: 1, minutes: 134 }, pickLocked: false });
await chrome.storage.local.set(s);
```

Minuttene kan ligge over kravet i fiksturen; ingenting blir ferdig før neste fullførte økt.

### MT-3.3-01 — Ett ferdig bygg

- **Krav:** FR-4, FR-15, UX-DR6, UX-DR9, UX-DR10
- **Steg:**
  1. Last fiksturen som i malen (`finished: [1]`, `pick: 2`, `minutes: 134`), åpne Byen, og klikk «Start økt». Bli i Byen-fanen.
  2. Når økta er ferdig etter 1 minutt, les panelet ovenfra og ned, og se på øya.
  3. Les lagret tilstand.
- **Forventet resultat:** Steg 2: overskriften er «Bygg ferdig, velg neste». Under den står «Det har fått plass på øya. 15 minutter gikk videre til neste bygg.». Det er ikke noe tall, ingen fremdriftslinje og ingen gullnote i panelet. Så kommer «Velg neste bygg» med Naust valgt, «Ny økt» med «+1 min til naustet», «Ta pause · 5 min», og nederst «Blokkerte sider viser en påminnelse til du har valgt.». På øya står naustet ferdig på strandflisa med ett 3 px gullomriss rundt seg; stabburet har ikke noe omriss. Fremdriftsringen rundt den nye byggeplassen er gull for alle 15 minuttene, uten hvit del. Ingen konfetti, glød, lyd utover sluttlyden, merke eller ros. Steg 3: `finished` er `[1, 2]`, `minutes` er 15, `pickLocked` er `false`, og `lastChoice` er `{ gainMin: 1, finishedTypes: [2] }`.

### MT-3.3-02 — Flere bygg i én økt

- **Krav:** FR-4, FR-15, UX-DR9
- **Steg:**
  1. Last fiksturen med `finished: [1]`, `pick: 1`, `minutes: 179`, `seen: { finishedCount: 1, minutes: 179 }`, `pickLocked: false`, og start en økt i Byen.
  2. Når økta er ferdig, les panelet og tell omrissene på øya.
- **Forventet resultat:** Overskriften er «3 bygg står ferdig: stabbur, stabbur og stabbur», og linja under er «Det har fått plass på øya.» alene (0 minutter gikk videre). Øya har fire stabbur; de tre nye har hvert sitt gullomriss, det første har ikke noe. Fremdriftsringen rundt byggeplassen er tom.

### MT-3.3-03 — Minuttene som gikk videre: 0, 1 og N

- **Krav:** FR-15, UX-DR9
- **Steg:**
  1. Kjør som MT-3.3-01 med `minutes: 119` (og `seen.minutes: 119`).
  2. Kjør igjen med `minutes: 120`.
  3. Kjør igjen med `minutes: 134`.
- **Forventet resultat:** Steg 1: «Det har fått plass på øya.» uten andre setning. Steg 2: «Det har fått plass på øya. 1 minutt gikk videre til neste bygg.». Steg 3: «… 15 minutter gikk videre til neste bygg.». Overskriften er «Bygg ferdig, velg neste» hver gang.

### MT-3.3-04 — Omrisset etter en økt som ble ferdig i en skjult fane

- **Krav:** FR-4, AD-6, UX-DR7, NFR-5
- **Steg:**
  1. Last fiksturen som i malen, åpne Byen, og klikk «Start økt».
  2. Bytt til en annen fane som ikke er blokkert, og vent til økta er ferdig.
  3. Gå tilbake til Byen-fanen og se på øya og panelet.
  4. Slå på redusert bevegelse i operativsystemet, last fiksturen på nytt, og gjør steg 1–3 én gang til.
- **Forventet resultat:** Steg 3: naustet har ett gullomriss, og omrisset kommer ikke inn med animasjon. Panelet viser «Bygg ferdig, velg neste» med velgeren, Naust valgt. Fremdriftsringen er gull for alle 15 minuttene. Steg 4: omrisset ser likt ut, i samme posisjon og tykkelse. Slå av redusert bevegelse igjen etterpå.

### MT-3.3-05 — Omrisset er borte ved neste besøk

- **Krav:** UX-DR7, AD-6
- **Steg:**
  1. Fortsett fra MT-3.3-04 steg 3 med omrisset synlig. Vent noen sekunder (markSeen er sendt).
  2. Bytt til en annen fane og så tilbake til Byen.
- **Forventet resultat:** Steg 1: omrisset blir stående så lenge Byen er synlig, også etter at `progress.real.seen.finishedCount` er blitt 2. Steg 2: omrisset er borte, og naustet står uten omriss som de andre byggene.

### MT-3.3-06 — Velgeren gjennom pausen og inn i hvile

- **Krav:** FR-16, UX-DR10, AD-13
- **Steg:**
  1. Sett pauselengden til 1 minutt i service worker-konsollen: `const b = await chrome.storage.local.get('settings'); b.settings.breakMin = 1; await chrome.storage.local.set(b)`. Kjør MT-3.3-01 til «Bygg ferdig, velg neste» vises, velg Låve, og klikk «Ta pause · 1 min».
  2. Les pausepanelet.
  3. Vent til pausen er over, bytt til en annen fane og tilbake til Byen, og les panelet i hvile.
  4. Klikk «Start økt».
- **Forventet resultat:** Steg 2: «Pause» med velgeren, Låve valgt, og «Start økt nå» med «+1 min til låven». Steg 3: «Låve under bygging», «15» «/ 240 min», velgeren med Låve valgt, og «Start økt» med «+1 min til låven». Ingen «+N min siden sist»-note vises. Steg 4: velgeren forsvinner, og «Låven er låst til det står ferdig. Etterpå velger du neste bygg.» vises. Sett øktlengden tilbake til 25 og pauselengden tilbake til 5 etterpå.

## Story 3.4: Dager på rad

Toppfeltet viser til høyre hvor mange dager på rad du har fullført minst én økt: «N dager på rad», «1 dag på rad» og «0 dager på rad». Tallet står i grotesk 24 px, teksten i vanlig skrift. Det er ren tekst: ikke gull, ikke klikkbart, ikke med i tab-rekkefølgen, og det kommer aldri noen advarsel om å miste rekka. Testene bruker øktlengde 1 minutt som i Story 3.3 (sett den tilbake til 25 etterpå). Lagrede datoer kan leses i service worker-konsollen med `(await chrome.storage.local.get('progress')).progress.real.streakDates`.

Tilbakestill datoene før en test slik:

```js
const s = await chrome.storage.local.get('progress');
s.progress.real.streakDates = [];
await chrome.storage.local.set(s);
```

### MT-3.4-01 — Første fullførte økt gir «1 dag på rad»

- **Krav:** FR-17, FR-18, UX-DR3, UX-DR22
- **Steg:**
  1. Tilbakestill datoene og åpne Byen. Les toppfeltet til høyre.
  2. Trykk Tab gjennom toppfeltet, og klikk på teksten.
  3. Klikk «Start økt» og bli i Byen-fanen til økta er ferdig.
  4. Bytt til Blokkeringsliste.
- **Forventet resultat:** Steg 1: «0 dager på rad». Steg 2: fokus hopper over teksten, og et klikk gjør ingenting. Steg 3: uten å laste siden på nytt viser toppfeltet «1 dag på rad», og `streakDates` inneholder dagens dato én gang. Ingen konfetti, glød, ros eller ekstra lyd. Steg 4: toppfeltet viser fortsatt «1 dag på rad».

### MT-3.4-02 — En stoppet eller avbrutt økt endrer ikke rekka

- **Krav:** FR-17, NFR-5
- **Steg:**
  1. Sett `streakDates` til gårsdagens dato alene (for eksempel `['2026-12-08']` hvis i dag er 2026-12-09), og åpne Byen.
  2. Start en økt og klikk «Stopp» før den er ferdig.
  3. Start en økt, åpne en blokkert side, og klikk «Avbryt økt» i varselvinduet.
  4. Start en økt, åpne en blokkert side, og la nedtellingen gå ut.
- **Forventet resultat:** Steg 1: «1 dag på rad» (i dag teller som ubrutt til midnatt). Etter steg 2, 3 og 4: fortsatt «1 dag på rad», og `streakDates` er uendret.

### MT-3.4-03 — Rekka oppdateres over midnatt med fanen åpen

- **Krav:** FR-17, FR-18, AD-16
- **Steg:**
  1. Sett `streakDates` til gårsdagens og dagens dato. Still Windows-klokka til 23:58 samme dag (slå av automatisk tid), og åpne Byen.
  2. La fanen stå åpen og synlig over midnatt, og vent til 00:01.
  3. Still klokka fram til 23:58 neste dag, bytt fane og tilbake, og vent til etter midnatt igjen.
  4. Slå på automatisk tid igjen.
- **Forventet resultat:** Steg 1: «2 dager på rad». Steg 2: fortsatt «2 dager på rad» uten omlasting (den nye dagen teller som ubrutt). Steg 3: «2 dager på rad» før midnatt; etter midnatt, uten at noen økt er fullført den dagen, «0 dager på rad». Ingen melding om at rekka er brutt.

### MT-3.4-04 — En økt som går over midnatt teller for dagen den slutter

- **Krav:** FR-17, AD-16
- **Steg:**
  1. Tilbakestill datoene, sett øktlengden til 5 minutter, slå av automatisk tid i Windows, still klokka til 23:57, og start en økt i Byen. Les toppfeltet.
  2. Vent til økta er ferdig etter midnatt, uten å laste siden på nytt.
- **Forventet resultat:** Steg 1: «0 dager på rad». Steg 2: `streakDates` inneholder bare den nye datoen, og toppfeltet viser «1 dag på rad» uten omlasting. Sett øktlengden tilbake til 25 og slå på automatisk tid igjen.

### MT-3.4-05 — Smalt vindu og 200 % zoom

- **Krav:** UX-DR23, NFR-6
- **Steg:**
  1. Gjør vinduet smalere enn 620 px.
  2. Gjør vinduet bredt igjen og zoom til 200 % (Ctrl + +).
- **Forventet resultat:** Steg 1: toppfeltet brytes, og «N dager på rad» står på en egen rad under ordmerket og fanene. Steg 2: teksten er hel og lesbar, ikke kuttet eller over fanene. Zoom tilbake til 100 % etterpå.

## Story 4.1: Økt- og pauselengde

Toppfeltet har en tredje fane, «Innstillinger», som bytter visning i samme fane. Der står «Øktlengde» (10–240 min) og «Pauselengde» (1–60 min) som tallfelt i hele minutter. En endring lagres når feltet sender `change` (Enter, når du forlater feltet, eller pilene i feltet), og «Lagret» vises ved feltet i omtrent 2 sekunder. Det finnes ingen Lagre-knapp og ingen bekreftelse. Lagrede verdier kan leses i service worker-konsollen med `(await chrome.storage.local.get('settings')).settings`.

### MT-4.1-01 — Endre begge lengdene og se «Lagret»

- **Krav:** FR-2, UX-DR3, UX-DR19, UX-DR24
- **Steg:**
  1. Åpne Focus App og klikk «Innstillinger» i toppfeltet. Trykk deretter Tab fra «Blokkeringsliste» og Enter på «Innstillinger» for å se at tastaturet virker.
  2. Skriv 45 i «Øktlengde» og trykk Enter.
  3. Skriv 10 i «Pauselengde» og trykk Tab ut av feltet.
  4. Gå til Byen.
- **Forventet resultat:** Steg 1: «Innstillinger» har gull bakgrunn og `aria-current="page"`, adressen slutter på `#innstillinger`, feltene viser 25 og 5 med «min» bak. Steg 2 og 3: «Lagret» vises ved feltet du endret i omtrent 2 sekunder og forsvinner, ingen dialog vises, og `settings` i konsollen viser `lengthMin: 45` og `breakMin: 10`. Steg 4: «Start økt» har undertekst «+45 min til ‹bygget›».

### MT-4.1-02 — Verdier utenfor området beholder den gamle verdien

- **Krav:** FR-2, UX-DR19, UX-DR22
- **Steg:**
  1. Skriv 5 i «Øktlengde» og trykk Enter. Trykk Tab ut av feltet.
  2. Gjenta med 300, 12,5 og et tomt felt.
  3. Skriv 0 og deretter 61 i «Pauselengde» og trykk Enter for hver.
  4. Skriv 30 i «Øktlengde» og trykk Enter.
- **Forventet resultat:** Steg 1–2: under feltet står «Velg et helt tall fra 10 til 240.», feltet får rød kant, ingen «Lagret» vises, og når feltet mister fokus viser det den forrige gyldige verdien igjen. Steg 3: «Velg et helt tall fra 1 til 60.». `settings` i konsollen er uendret etter hvert forsøk. Steg 4: meldingen forsvinner og «Lagret» vises.

### MT-4.1-03 — Endringen gjelder fra neste økt og neste pause

- **Krav:** FR-2, AD-15
- **Steg:**
  1. Sett øktlengden til 25 og pauselengden til 5. Start en økt i Byen.
  2. Mens økta går, sett «Øktlengde» til 45 i Innstillinger, og gå tilbake til Byen.
  3. Stopp økta og start en ny.
  4. Sett øktlengden til 10, start en økt og vent til den er ferdig. Klikk «Ta pause · 5 min». Sett så «Pauselengde» til 10 i Innstillinger.
  5. Start en økt, vent til den er ferdig, og klikk «Ta pause».
- **Forventet resultat:** Steg 2: nedtellingen og den ventende buen i Byen er uendret (25-minuttersøkta). Steg 3: den nye økta teller ned fra 45:00. Steg 4: pausen teller fortsatt ned fra 5 minutter. Steg 5: valget etter økta viser «Ta pause · 10 min», og pausen teller ned fra 10:00. Sett lengdene tilbake til 25 og 5 etterpå.

### MT-4.1-04 — Verdien overlever at Chrome startes på nytt, og følger andre faner

- **Krav:** FR-2, NFR-2, NFR-3
- **Steg:**
  1. Sett «Øktlengde» til 40 og «Pauselengde» til 8.
  2. Åpne `app.html#innstillinger` i en ekstra fane ved siden av, og sett «Øktlengde» til 35 der. Se på den første fanen.
  3. Lukk Chrome helt og åpne den igjen. Åpne Focus App og gå til Innstillinger.
- **Forventet resultat:** Steg 2: den første fanen viser 35 uten omlasting, og Byen der viser «+35 min til ‹bygget›». Steg 3: feltene viser 35 og 8. Sett lengdene tilbake til 25 og 5 etterpå.

### MT-4.1-05 — Toppfeltet med tre faner mellom 620 og 1000 px

- **Krav:** UX-DR3, UX-DR23
- **Steg:**
  1. Gjør vinduet omtrent 1000 px bredt, deretter 700 px og 630 px, og se på toppfeltet i hver bredde.
  2. Gjør vinduet smalere enn 620 px.
  3. Zoom til 200 % i et bredt vindu.
- **Forventet resultat:** Steg 1: ordmerket, de tre fanene og «N dager på rad» står på én rad når de får plass; hvis de ikke får plass, står «N dager på rad» på en egen rad under, uten at noe overlapper eller kuttes. Steg 2: som i MT-3.4-05, rekka på egen rad. Steg 3: alt er lesbart og fanene kan nås med Tab. Zoom tilbake til 100 % etterpå.

## Story 4.2: Lydbrytere

Innstillinger har en gruppe «Lyd» under lengdefeltene med to brytere: «Lyd når økta eller pausen er ferdig» (på fra start) og «Lyd når varselvinduet vises» (av fra start). Hver bryter er en avkrysningsboks med `role="switch"`; den lagres med en gang, og «Lagret» vises ved den i omtrent 2 sekunder. Lagrede verdier leses i service worker-konsollen med `(await chrome.storage.local.get('settings')).settings`. Bruk snarveien fra Story 1.5 for å forkorte økter og pauser, sidene i `test-setup/test-blocklist.md` for varselet, og sjekk at høyttalerne er på.

### MT-4.2-01 — Bryterne, standardverdier og tastatur

- **Krav:** FR-5, FR-6, UX-DR19, UX-DR24
- **Steg:**
  1. På en ny installasjon (eller etter at begge er satt tilbake): åpne Innstillinger.
  2. Trykk Tab til «Lyd når økta eller pausen er ferdig» og trykk mellomrom. Trykk mellomrom igjen.
  3. Klikk på teksten «Lyd når varselvinduet vises». Klikk igjen.
- **Forventet resultat:** Steg 1: rekkefølgen er «Øktlengde», «Pauselengde», så «Lyd» med de to bryterne. Sluttlyd er på, varsellyd er av. Steg 2: bryteren har gull fokusring, skifter for hvert mellomrom, og «Lagret» vises ved den hver gang; `sound` i konsollen følger. Steg 3: klikk på teksten skifter bryteren og viser «Lagret»; `warningSound` følger. Ingen dialog, ingen Lagre-knapp. En skjermleser leser bryterne som «bryter, på/av».

### MT-4.2-02 — Sluttlyd av, så på igjen

- **Krav:** FR-5, AD-12, AD-15
- **Steg:**
  1. Slå av «Lyd når økta eller pausen er ferdig». Start en økt, forkort den til om lag 15 sekunder og vent til den er ferdig.
  2. Velg pause, forkort den, og vent til den er ferdig.
  3. Start en ny økt og forkort den. Mens den går: slå lyden på igjen i Innstillinger. Vent til økta er ferdig.
- **Forventet resultat:** Steg 1 og 2: ingen lyd, men fanetittelen og Byen endres som før (valget etter økta, så hvile). Steg 3: den korte sluttonen høres én gang når økta er ferdig.

### MT-4.2-03 — Lyd av og tidtakeren skjult: bare fanetittelen signaliserer slutten

- **Krav:** FR-3, FR-5, NFR-6
- **Steg:**
  1. Slå av sluttlyden. Sett tidtakeren til skjult i service worker-konsollen: `const s = await chrome.storage.local.get('settings'); s.settings.timerDisplay = 'hidden'; await chrome.storage.local.set(s)` (bryteren for tidtakeren kommer i Story 4.3).
  2. Start en økt i Focus App-fanen, forkort den, og bytt til en annen fane. Vent til økta er ferdig.
- **Forventet resultat:** Ingen lyd og ingen tidtaker på siden. Fanetittelen til Focus App-fanen viser at økta er ferdig. Sett `timerDisplay` tilbake til `'corner'` og slå lyden på igjen etterpå.

### MT-4.2-04 — Varsellyd: av som standard, på spiller én gang

- **Krav:** FR-6, AD-12, SM-C1
- **Steg:**
  1. Med «Lyd når varselvinduet vises» av: start en økt og åpne `https://www.youtube.com/`. Gå tilbake til en ikke-blokkert fane før tallet når 0.
  2. Slå på varsellyden. Åpne YouTube-fanen igjen og la tallet telle i noen sekunder. Last siden på nytt mens tallet teller.
  3. Bytt til en ikke-blokkert fane og tilbake til YouTube.
  4. La tallet nå 0, og klikk «Start ny økt» i varselvinduet mens du står på YouTube.
  5. Stopp økta. Mens ingen økt går, og under en pause, åpne YouTube.
- **Forventet resultat:** Steg 1: varselet vises uten lyd. Steg 2: én kort, myk tone innen ett sekund etter at varselet vises; ingen ny tone per sekund eller når siden lastes på nytt (samme nedtelling). Steg 3: tonen høres én gang igjen (ny nedtelling). Steg 4: ingen tone når økta avbrytes; én tone når den nye økta viser et nytt varsel. Steg 5: ingen tone. Etter en ferdig økt viser en blokkert side påminnelsen uten varsellyd.

### MT-4.2-05 — Varsellyden er nøytral (SM-C1)

- **Krav:** FR-6, SM-C1
- **Steg:**
  1. Med begge lydene på: utløs varselet (MT-4.2-04 steg 2), og la en forkortet økt bli ferdig.
- **Forventet resultat:** Varseltonen er én lav, dempet tone under ett sekund, tydelig forskjellig fra (lavere og kortere enn) sluttonen. Ingen melodi, stigende toner, akkord eller fanfare; den oppleves som en nøytral beskjed, ikke en belønning.

## Story 4.3: Hjørnetidtakeren

Innstillinger har en radiogruppe «Tidtaker under økta» mellom «Lengde» og «Lyd» med «Hjørne» (standard), «Fullskjerm» og «Skjult». Med «Hjørne» viser vanlige nettsider en liten, mørk plate nederst til høyre med gjenværende tid (`m:ss`, eller `t:mm:ss` fra én time) og navnet på bygget. Platen er én knapp som åpner Focus App. «Fullskjerm» skjuler hjørnetidtakeren og åpner fullskjermvinduet (Story 4.4, se MT-4.4). Lagret verdi: `(await chrome.storage.local.get('settings')).settings.timerDisplay` i service worker-konsollen. Bruk snarveien fra Story 1.5 for å forkorte økter, og sidene i `test-setup/test-blocklist.md`.

### MT-4.3-01 — Radiogruppen, standardverdi og tastatur

- **Krav:** FR-2, FR-3, UX-DR19, UX-DR24
- **Steg:**
  1. Åpne Innstillinger.
  2. Trykk Tab til radiogruppen og bruk pil ned og pil opp.
  3. Klikk på teksten «Hjørne».
- **Forventet resultat:** Steg 1: rekkefølgen er «Øktlengde», «Pauselengde», «Tidtaker under økta» med «Hjørne», «Fullskjerm», «Skjult», så «Lyd». «Hjørne» er valgt. Steg 2: valget flytter seg med piltastene, fokusringen er gull, og «Lagret» vises under gruppen for hvert valg; `timerDisplay` i konsollen følger. Steg 3: «Hjørne» er valgt og lagret. Ingen Lagre-knapp, ingen dialog.

### MT-4.3-02 — Tidtakeren vises ved fanebytte og teller riktig

- **Krav:** FR-3, AD-9, AD-20
- **Steg:**
  1. Med «Hjørne»: start en økt i Focus App-fanen.
  2. Bytt til en fane med en vanlig nettside (f.eks. `https://no.wikipedia.org/`). Følg med i ti sekunder.
  3. Klikk en lenke på siden (ny side i samme fane). Bytt så til en annen vanlig fane.
  4. Sammenlign tiden med Byen i Focus App-fanen.
- **Forventet resultat:** Steg 2: innen ett sekund vises platen nederst til høyre med tiden (f.eks. «24:51») og navnet på bygget (f.eks. «Stabbur»), og tiden teller ned hvert sekund. Den bruker systemskrift og har ingen andre knapper. Steg 3: platen kommer tilbake på den nye siden og på den andre fanen innen ett sekund. Steg 4: samme tid som Byen (høyst ett sekunds forskjell). Focus App-fanen viser aldri platen.

### MT-4.3-03 — Skjult under varselet, tilbake etterpå

- **Krav:** FR-3, AD-9
- **Steg:**
  1. Med platen synlig: åpne `https://www.youtube.com/` i den aktive fanen.
  2. Gå tilbake (Tilbake-knappen) til en ikke-blokkert side før tallet når 0.
  3. Åpne YouTube igjen, og bytt til en annen, ikke-blokkert fane før tallet når 0.
- **Forventet resultat:** Steg 1: bare varselvinduet vises; ingen plate samtidig. Steg 2: varselet forsvinner, og platen vises igjen på siden. Steg 3: platen vises på den andre fanen; YouTube-fanen har ingenting.

### MT-4.3-04 — «Skjult» og «Fullskjerm» midt i økta

- **Krav:** FR-3, AD-15
- **Steg:**
  1. Med en økt i gang og platen synlig på en vanlig fane: åpne Innstillinger i et eget vindu ved siden av, og velg «Skjult». Klikk så i vinduet med den vanlige fanen.
  2. Bytt mellom noen vanlige faner.
  3. Velg «Hjørne» igjen i Innstillinger-vinduet, og klikk i vinduet med den vanlige fanen. Gjør det samme med «Fullskjerm».
- **Forventet resultat:** Steg 1: platen forsvinner senest når vinduet med siden får fokus (endringen sjekker bare den aktive fanen i det sist brukte vinduet; andre faner oppdateres når de blir aktive). Steg 2: ingen plate på noen fane. Steg 3: med «Hjørne» kommer platen tilbake når vinduet får fokus; med «Fullskjerm» forsvinner den igjen, og fullskjermvinduet åpnes (MT-4.4-02). Økta og tiden er uendret hele veien.

### MT-4.3-05 — Klikk eller tastatur åpner appen

- **Krav:** FR-3, UX-DR16, UX-DR24
- **Steg:**
  1. Med platen synlig: klikk på den.
  2. Gå tilbake til en vanlig fane. Trykk Tab til platen (etter sidens egne lenker) og trykk Enter. Gjenta med mellomrom.
  3. Lukk Focus App-fanen, gå til en vanlig fane og klikk på platen.
- **Forventet resultat:** Steg 1 og 2: Focus App-fanen kommer fram på Byen. Platen har gull fokusring, og en skjermleser leser «Åpne Focus App, ‹tid› igjen». Siden under får tastene som før når platen ikke har fokus. Steg 3: en ny Focus App-fane åpnes.

### MT-4.3-06 — Ingen plate der den ikke hører hjemme

- **Krav:** FR-3, AD-9, NFR-6
- **Steg:**
  1. Med en økt i gang: åpne `chrome://extensions`, Chrome Nettmarked og en PDF-fil i Chrome.
  2. Se i service worker-konsollen.
  3. La en forkortet økt bli ferdig mens en vanlig fane er aktiv. Stopp også en økt mens platen vises.
  4. Lukk Chrome midt i en økt, vent minst ett minutt, og åpne den igjen.
- **Forventet resultat:** Steg 1: ingen plate på noen av sidene. Steg 2: ingen feilmeldinger om dette (mislykket innsetting av tidtakeren er forventet). Steg 3: platen forsvinner ved 0:00 og når økta stoppes; ingen plate i valget, under pausen eller når ingen økt går. Steg 4: platen viser den forskjøvne sluttiden (samme som Byen), ikke den gamle.

## Story 4.4: Fullskjermvinduet

Med «Fullskjerm» i «Tidtaker under økta» åpner en økt et eget Chrome-vindu (popup) med øya og en HUD: navnet på bygget, nedtellingen som stort tall og ringen og stolpen med den ventende buen som vokser for hvert hele minutt. Eneste knapp er «Lukk». Vinduet tar aldri fokus når det åpnes. Det leser bare lagret tilstand og sender ingenting. Bruk demomodus eller snarveien fra Story 1.5 for å forkorte økter, og sidene i `test-setup/test-blocklist.md`.

### MT-4.4-01 — Vinduet åpnes når økta starter

- **Krav:** FR-3, AD-15, AD-19
- **Steg:**
  1. Velg «Fullskjerm» i Innstillinger. Start en økt fra Byen.
  2. Stopp økta, og start en ny mens vinduet fortsatt er åpent.
  3. Lukk vinduet med «Lukk». Velg «Hjørne», start en økt, stopp den. Velg «Skjult», start en økt.
- **Forventet resultat:** Steg 1: ett nytt vindu med øya og «Stabbur under bygging», «25:00 igjen» som teller ned; Focus App-fanen beholder fokus. Steg 2: ingen nye vinduer; det åpne vinduet blir der det er og får ikke fokus. Steg 3: med «Hjørne» og «Skjult» åpnes ikke noe vindu. Med «Skjult» er det ingen tidtaker noe sted (ingen plate, intet vindu); bare fanetittelen i Focus App-fanen viser tiden.

### MT-4.4-02 — Bytte til «Fullskjerm» midt i økta

- **Krav:** FR-3, AD-15
- **Steg:**
  1. Med «Hjørne» og en økt i gang: velg «Fullskjerm» i Innstillinger.
  2. Velg «Hjørne» og så «Fullskjerm» igjen uten å lukke vinduet.
  3. Uten økt (i ro, i valget eller i pausen): velg «Fullskjerm».
- **Forventet resultat:** Steg 1: vinduet åpnes med samme tid som Byen, uten å ta fokus. Hjørneplaten forsvinner når fanen med den blir aktiv. Steg 2: fortsatt bare ett vindu. Steg 3: ingenting åpnes før neste økt starter. Merk: utvidelsen lukker aldri vinduet selv; bytter du bort fra «Fullskjerm» midt i økta, står vinduet til du trykker «Lukk».

### MT-4.4-03 — Bygget vokser mens økta går

- **Krav:** FR-3, AD-13, UX-DR6, UX-DR7
- **Steg:**
  1. Start en økt med «Fullskjerm» (demomodus: ett minutt er ett sekund). Følg med i vinduet i noen minutter.
  2. Sammenlign med Byen.
  3. Med så mange minutter på bygget at økta fullfører det: se på vinduet mot slutten av økta.
- **Forventet resultat:** Steg 1: for hvert hele minutt vokser den gule ventende buen på ringen og den stiplede delen av stolpen, og bygget bygges litt høyere. Klokka teller hvert sekund. Steg 2: samme gjenstående tid som Byen (høyst ett sekunds forskjell). Steg 3: bygget når full høyde, men står med stillas til økta er ferdig.

### MT-4.4-04 — «Lukk» lar økta gå videre

- **Krav:** FR-3, UX-DR24
- **Steg:**
  1. Med en økt i gang: trykk Tab i vinduet til «Lukk» og trykk Enter.
  2. Se på Byen.
- **Forventet resultat:** Steg 1: «Lukk» har gull fokusring, og vinduet lukkes. Steg 2: økta går videre med samme tid; ingenting annet er endret. Neste økt med «Fullskjerm» åpner vinduet igjen. Lukkes Chrome midt i en økt, åpnes vinduet ikke på nytt før neste økt starter (eller du velger «Fullskjerm» på nytt); det er forventet.

### MT-4.4-05 — «Økta er ferdig», pause og ro

- **Krav:** FR-3, UX-DR17
- **Steg:**
  1. La en forkortet økt bli ferdig med vinduet åpent.
  2. Velg «Ta pause» i Focus App-fanen. La pausen gå ut.
  3. Gjenta med nok minutter til at bygget blir ferdig.
- **Forventet resultat:** Steg 1: vinduet viser «Økta er ferdig», «+25 min» med den gylne delen på ring og stolpe, og «Velg ny økt eller pause i Focus App-fanen.». Gevinsten i Byen er ikke brukt opp (Byen viser fortsatt sin gylne animasjon når du ser på den). Steg 2: «Pause» med nedtelling, så bygget med «‹minutter› / ‹krav› min» og ingen nedtelling. Steg 3: det ferdige bygget står på øya med gull ring rundt.

### MT-4.4-06 — Fokus i vinduet under et varsel er ikke å forlate siden

- **Krav:** FR-10, AD-18, AD-19
- **Steg:**
  1. Med vinduet åpent og en økt i gang: åpne YouTube i en vanlig fane. Klikk i fullskjermvinduet mens tallet teller ned.
  2. Gjenta, men la tallet nå 0.
  3. Avbryt en økt (la varselet gå ut), og klikk «Start ny økt» i vinduet på den blokkerte siden.
- **Forventet resultat:** Steg 1: varselet blir stående og teller videre; vinduet får aldri et varsel eller en plate. Steg 2: økta avbrytes ved 0 som vanlig (å klikke i vinduet redder den ikke). Steg 3: den nye nedtellingen på YouTube-siden beholder fokus; fullskjermvinduet tar ikke fokus.

### MT-4.4-07 — Smalt, lavt vindu og redusert bevegelse

- **Krav:** UX-DR4, UX-DR24, NFR-6
- **Steg:**
  1. Gjør vinduet smalere enn 1000 px (prøv også under 600 px), og så bredt men lavt (under 520 px høyt).
  2. Slå på «Reduser bevegelse» i operativsystemet, og åpne vinduet på nytt (start en økt). La en økt bli ferdig.
- **Forventet resultat:** Steg 1: øya og HUD-en er lesbare; under 1000 px ligger HUD-en under øya og siden kan rulles, i et lavt, bredt vindu blir HUD-en kompakt og kan rulles. «Lukk» kan alltid nås med Tab. Steg 2: ingen løfteanimasjon og ingen animert gull bue ved «Økta er ferdig»; sluttilstanden vises med en gang. Den ventende buen vokser fortsatt ett steg per minutt (det er tilstand, ikke animasjon).


## Story 5.2: Demomodus i appen

«For presentasjon» er siste del av Innstillinger: en forklaring, bryteren «Demomodus» og, bare mens demomodus er på, knappen «Nullstill demobyen». I demomodus teller 1 sekund som 1 minutt, demobyen er egen, og topplinjen viser merket «Demomodus · 1 sek = 1 min» i alle tre visningene. Begge kontrollene kan bare brukes når ingen økt, pause eller valg pågår. Ingen av dem spør om bekreftelse. Bruk standardinnstillingene (25 min økt, 5 min pause) og sidene i `test-setup/test-blocklist.md`.

### MT-5.2-01 — Flow 5: sensoren prøver demomodus alene (SM-3)

- **Krav:** FR-19, FR-20, FR-21, UX-DR3, UX-DR20, SM-3
- **Forberedelse:** en vanlig by med noe fremgang og dager på rad (for eksempel et ferdig stabbur, 85 / 120 min på naustet og noen dager på rad). Noter tallene i Byen og topplinjen.
- **Steg:**
  1. Last inn `extension/` som utpakket utvidelse (se README), eller bruk den som er installert. Åpne Focus App-fanen, klikk «Innstillinger» og rull ned til «For presentasjon».
  2. Les teksten over bryteren. Slå på «Demomodus» med et klikk.
  3. Gå til Byen. Klikk «Start økt».
  4. Åpne `https://www.youtube.com/` i en ny fane mens økta går. Se på nedtellingen, og lukk fanen før den når 0.
  5. La økta bli ferdig (omtrent 25 sekunder). Velg «Ny økt» to ganger til, og la hver økt bli ferdig.
  6. Velg «Ta pause · 5 min», og vent til pausen er over.
  7. Gå til Innstillinger og slå av «Demomodus». Gå til Byen.
- **Forventet resultat:** Steg 1: «For presentasjon» er den siste delen, under lydbryterne. Steg 2: teksten sier at 1 sekund teller som 1 minutt, at demomodus bruker en egen demoby, og at den vanlige byen og dagene på rad kommer tilbake når du slår den av; ingen spørsmål om bekreftelse. Merket «Demomodus · 1 sek = 1 min» (gull tekst, pilleform) vises i topplinjen i Innstillinger, Blokkeringsliste og Byen, og rekka viser «0 dager på rad». Steg 3: Byen viser demobyen: tom øy («Øya di», «0 / 60 min») før start; knappen sier «Start økt» / «+25 min til stabburet». Nedtellingen starter på «0:25 igjen», fanetittelen viser «25 sek igjen · Focus App», og økta slutter etter omtrent 25 sekunder. Steg 4: varselvinduet teller 10 ekte sekunder og viser stabburet og demobyens minutter; å lukke fanen beholder økta. Steg 5: etter tredje økt står stabburet ferdig (75 ≥ 60) med én gull ring, og 15 minutter går videre til neste bygg. Steg 6: pausen varer omtrent 5 sekunder, og bryteren er låst til den er over. Steg 7: merket forsvinner, og Byen, bysammendraget og rekka viser den vanlige byen nøyaktig som før (samme bygg, samme minutter, samme antall dager på rad).

### MT-5.2-02 — Låst under økt, pause og valg

- **Krav:** FR-19, UX-DR20, UX-DR24
- **Steg:**
  1. Med demomodus på: start en økt i Byen og gå til Innstillinger mens den går.
  2. La økta bli ferdig og se på Innstillinger mens valget venter.
  3. Velg «Ta pause» og se på Innstillinger under pausen. Vent til pausen er over uten å laste siden på nytt.
  4. Med en skjermleser (for eksempel NVDA eller Skjermleser i Windows): gå til bryteren mens den er låst.
- **Forventet resultat:** Steg 1–3: både «Demomodus» og «Nullstill demobyen» er grået ut og kan ikke klikkes eller nås med Tab, og «Kan endres når ingen økt eller pause pågår.» står rett under bryteren. Ingen feilmelding eller dialog. Når pausen er over, blir begge kontrollene brukbare igjen av seg selv, og grunnen forsvinner. Steg 4: skjermleseren leser grunnen som beskrivelse av bryteren.

### MT-5.2-03 — «Nullstill demobyen»

- **Krav:** FR-21
- **Steg:**
  1. Med demomodus av: se på «For presentasjon».
  2. Slå på demomodus. Gi demobyen litt fremgang (minst én fullført økt), og vent til den står i ro (velg pause og vent den ut).
  3. Klikk «Nullstill demobyen». Gå til Byen.
  4. Slå av demomodus.
- **Forventet resultat:** Steg 1: «Nullstill demobyen» vises ikke. Steg 2: knappen vises under bryteren. Steg 3: ingen bekreftelse; Byen viser den tomme demobyen («Øya di», «0 / 60 min»). Steg 4: den vanlige byen og rekka er uendret.

### MT-5.2-04 — Demomodus overlever at Chrome startes på nytt

- **Krav:** FR-21, AD-6
- **Steg:**
  1. Slå på demomodus og fullfør én demoøkt. Velg pause og vent den ut.
  2. Lukk Chrome helt, og åpne Chrome og Focus App-fanen igjen.
- **Forventet resultat:** Demomodus er fortsatt på, merket vises, og demobyen har samme fremgang som før omstarten. Bryteren i Innstillinger står på.

### MT-5.2-05 — Bare tastatur og 200 % zoom

- **Krav:** UX-DR24
- **Steg:**
  1. Sett zoom til 200 %. Åpne Innstillinger og gå med Tab gjennom hele siden.
  2. Når «Demomodus» har fokus: trykk Mellomrom. Trykk så Enter.
  3. Med demomodus på: Tab til «Nullstill demobyen» og trykk Enter.
  4. Med demomodus på: gjør vinduet smalere enn 1000 px og så smalere enn 620 px, og se på topplinjen i alle tre visningene.
- **Forventet resultat:** Steg 1: rekkefølgen er feltene, radioknappene, lydbryterne, «Demomodus» og (bare i demomodus) «Nullstill demobyen». Hver kontroll har gull fokusring på 2 px og er minst 24×24 px; ingenting er kuttet av. Steg 2: Mellomrom slår demomodus på, Enter slår den av igjen; merket kommer og går. Steg 3: demobyen tømmes. Demomodus vises alltid med tekst i merket, ikke bare med farge. Steg 4: merket og rekka er lesbare og går over til en ny linje i stedet for å flyte over; merket er aldri kuttet av.

## Story 5.3: Lagret tilstand overlever oppdateringer

Når utvidelsen startes, sammenligner service workeren lagret `schemaVersion` med `SCHEMA_VERSION`. Er de like, lastes tilstanden som den er. Ved en annen versjon kjøres `core/migrate.js`; uten migreringsvei lagres `initialState()`. Selve migreringsreglene er dekket av enhetstestene i `tests/migrate.test.js` og `tests/storage.test.js`. Her sjekkes bare at en vanlig oppdatering eller omlasting ikke sletter noe.

### MT-5.3-01 — Omlasting beholder byen, rekka og innstillingene

- **Krav:** NFR-3, AD-17
- **Steg:**
  1. Fullfør minst én ekte økt slik at byen har fremgang og rekka er minst 1. Endr øktlengden i Innstillinger og legg til ett nettsted i blokklista.
  2. Åpne `chrome://extensions` og trykk «Last inn på nytt» (oppdater-pilen) på Focus App. Åpne Focus App-fanen igjen.
  3. Last inn utvidelsen på nytt én gang til. Åpne så service workerens konsoll («Inspiser visninger: service worker») på nytt, siden omlastingen lukker den gamle, og kjør `await chrome.storage.local.get(null)`.
- **Forventet resultat:** Steg 2: byen, rekka, øktlengden og blokklista er som før omlastingen. Steg 3: `schemaVersion` er 1, og `progress.real` har samme fremgang som i steg 1.

## Story 5.4: Klar til innlevering

Testene her sjekker det som bare kan sjekkes i Chrome før innleveringen: demotiden i en pakket utvidelse (PRD §8 spørsmål 5), en presentasjon på to klikk (SM-3), at ingenting belønner varselvinduet (SM-C1), og at README-en holder på en PC som aldri har hatt prosjektet (NFR-8).

### MT-5.4-01 — Demotiden i en pakket utvidelse

- **Krav:** FR-20, SM-3, PRD §8 spørsmål 5
- **Forutsetning:** demomodus er av, og standardinnstillingene gjelder (25 min økt, 5 min pause, lyd på). Steg 2 fjerner den utpakkede utvidelsen, og da slettes all lagret tilstand (byen, dagene på rad, innstillingene og blokkeringslista). Kjør derfor testen sist, eller start fra en ren tilstand etterpå. Slett gamle `extension.crx` og `extension.pem` ved siden av `extension/` før steg 1, ellers nekter Chrome å pakke uten nøkkel. Filene skal ikke sjekkes inn (de står i `.gitignore`).
- **Merk:** Chrome på Windows og Mac nekter ofte å installere en `.crx` som ikke kommer fra Chrome Nettmarked. Da gjelder avsnittet «Hvis Chrome ikke vil installere den pakkede utvidelsen» under, og det er et vanlig utfall, ikke en feil i testen.
- **Steg:**
  1. Åpne `chrome://extensions` med utviklermodus på. Klikk **Pack extension** (Pakk utvidelse), velg mappen `extension/` som rotmappe, la feltet for privat nøkkel stå tomt, og klikk **Pack extension**. Chrome lager `extension.crx` og `extension.pem` ved siden av mappen.
  2. Fjern den utpakkede Focus App («Fjern»). Dra `extension.crx` inn på `chrome://extensions` og godta installasjonen. Kontroller at Focus App står som slått på, uten feil.
  3. Åpne Focus App-fanen → «Innstillinger» → «For presentasjon», og slå på «Demomodus».
  4. Åpne service workerens konsoll («Inspiser visninger: service worker») og lim inn: `chrome.storage.onChanged.addListener((c) => { if (c.phase) console.log(Date.now(), c.phase.newValue); });`
  5. Gå til Byen og klikk «Start økt». Vent til Byen viser «Økta er ferdig».
  6. Klikk «Ta pause · 5 min». Vent til pausen er over og Byen viser «Start økt» igjen.
  7. Regn ut tidene fra konsollen: økta = tallet ved `choice` minus tallet ved `running`; pausen = tallet ved `idle` minus tallet ved `break`. Skriv dem inn under.
  8. Fjern den pakkede utvidelsen og last inn `extension/` på nytt med «Load unpacked».
- **Forventet resultat:** Økta slutter 25 s ± 2 s etter start (24 000–27 000 ms), og pausen 5 s ± 2 s etter at den startet (3 000–7 000 ms). Sluttlyden spilles begge gangene.
- **Hvis Chrome ikke vil installere den pakkede utvidelsen** (for eksempel «Apps, extensions, and user scripts cannot be added from this website», eller den blir slått av fordi den ikke er fra Chrome Nettmarked): skriv ned feilmeldingen og Chrome-versjonen, fjern det som ble installert, last inn `extension/` på nytt med «Load unpacked», kjør steg 3–7 på den utpakkede utvidelsen i stedet, og skriv i resultatet at målingen er gjort på den utpakkede utvidelsen og hvorfor. Testen er ikke bestått uten en målt tid. Ligger en målt tid utenfor grensene (for eksempel fordi Chrome venter minst 30 sekunder på alarmer i en pakket utvidelse), er testen «Feilet»: skriv ned begge tidene og hvilket bygg som ble målt, slik at gruppen kan avgjøre PRD §8 spørsmål 5.
- **Målt:**

  | | Verdi |
  |---|---|
  | Bygg som ble målt (pakket / utpakket, og hvorfor) | Utpakket. Chrome nektet den pakkede utvidelsen: «This extension is not listed in the Chrome Web Store and may have been added without your knowledge.» |
  | Økta: `running` → `choice` (ms) | 25 010 (1796925470288 → 1796925495298) |
  | Pausen: `break` → `idle` (ms) | 5 013 (1796925497375 → 1796925502388) |
  | Chrome-versjon og dato | 158, 10.12.2026 |

### MT-5.4-02 — To klikk til en økt, og et ferdig bygg i demomodus (SM-3)

- **Krav:** FR-1, FR-15, FR-20, SM-3
- **Forutsetning:** demomodus er på, demobyen er nullstilt med «Nullstill demobyen», og standardinnstillingene gjelder. Lukk alle Focus App-faner.
- **Steg:**
  1. Klikk Focus App-ikonet i verktøylinjen (klikk 1).
  2. Klikk «Start økt» i Byen (klikk 2).
  3. La økta bli ferdig. Klikk «Ny økt» to ganger til, og la hver økt bli ferdig.
- **Forventet resultat:** Steg 1: Focus App-fanen åpnes i Byen (eller den åpne fanen får fokus), med merket «Demomodus · 1 sek = 1 min». Steg 2: økta går, og nedtellingen starter på «0:25 igjen»; ingen annen klikk eller innstilling trengs. Steg 3: etter den tredje økta (omtrent 75 sekunder til sammen) står stabburet ferdig på øya (75 ≥ 60), og 15 minutter går videre til neste bygg. Den vanlige byen er uendret når demomodus slås av.

### MT-5.4-03 — Ingenting belønner varselvinduet (SM-C1)

- **Krav:** SM-C1, FR-11, NFR-5
- **Steg:**
  1. Med standardinnstillingene: start en økt, åpne `https://www.youtube.com/`, og vent til økta avbrytes. Les teksten i vinduet. Klikk «Nei takk».
  2. Gå gjennom Byen, Blokkeringsliste og Innstillinger, topplinjen og Focus App-ikonet i verktøylinjen.
  3. Se i Innstillinger hva «Lyd når varselvinduet vises» står på. Slå den på, start en ny økt i Byen, åpne `https://www.youtube.com/` igjen og lytt. Lukk fanen før nedtellingen når 0, stopp økta med «Stopp økt», og slå lyden av igjen.
  4. Les lagret tilstand i service workerens konsoll med `await chrome.storage.local.get(null)` og `await chrome.storage.session.get(null)`.
- **Forventet resultat:** Kryss av hvert punkt i lista under. Testen er bestått bare hvis alle punktene stemmer.
  - [ ] Ingen tall for hvor mange varsler som er vist, finnes noe sted (ikke i Byen, i topplinjen, i Innstillinger eller i lagret tilstand).
  - [ ] Et varsel endrer ikke byen eller rekka utover selve avbruddet: økta gir 0 minutter, og rekka er som før.
  - [ ] «Lyd når varselvinduet vises» er av som standard, og lyden er en kort nøytral tone, ikke en feiring.
  - [ ] Ingen systemvarsler (Windows-varsler) vises, og Focus App-ikonet får ikke noe merke med tall eller farge.
  - [ ] Ingen konfetti, ingen animasjon som feirer, og ingen merker eller prestasjoner for varsler.
  - [ ] Teksten etter avbruddet («Økta ble avbrutt», «Vil du starte en ny?») sier ingenting om tap.

### MT-5.4-04 — README på en ny PC

- **Krav:** NFR-8, NFR-4, NFR-7, SM-2
- **Forutsetning:** en PC som aldri har hatt prosjektet, med en ny Chrome-profil (Chrome → profilikonet → «Legg til») og Node.js 26 LTS. Testeren følger bare `README.md`, uten hjelp.
- **Steg:**
  1. Følg «Installer utvidelsen» i README-en steg for steg.
  2. Se på Focus App på `chrome://extensions`.
  3. Klikk Focus App-ikonet og mål som i MT-1.1-03.
  4. Følg «Kjør enhetstestene» i README-en.
- **Forventet resultat:** Steg 2: utvidelsen er slått på, uten feil. Steg 3: Focus App-fanen åpnes i Byen og kan brukes innen 1 sekund. Steg 4: `npm test` består uten feil. Mangler et steg i README-en, skriv det ned og rett README-en før taggen.

## Resultater (SM-1)

SM-1 er nådd når de 13 testene i røyktesten er bestått. Fyll inn én rad per test når planen kjøres. Skriv «Bestått» eller «Feilet»; ved «Feilet», skriv hva som skjedde i kommentaren. MT-5.4-01 har i tillegg sin egen tabell for målte tider.

| Test | Resultat | Dato | Chrome-versjon | Tester | Kommentar |
|------|----------|------|----------------|--------|-----------|
| MT-1.1-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.1-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.1-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.1-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.3-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.3-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.3-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.3-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.4-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.4-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.4-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.4-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.5-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-1.5-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.5-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.5-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.5-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.5-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.6-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.7-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-1.7-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.7-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.7-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.7-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.8-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.8-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.8-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-1.8-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-02 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.1-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.1-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.2-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.2-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.2-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.2-04 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.2-05 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.3-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.3-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.3-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.3-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.3-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.3-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.4-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.5-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.5-08 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-08 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.6-09 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-2.7-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.7-08 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-2.8-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.1-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.1-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.1-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.1-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.1-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.2-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.3-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.4-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.4-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.4-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.4-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-3.4-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.1-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-4.1-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.1-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.1-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.1-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.2-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.2-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.2-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.2-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.2-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.3-01 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-4.3-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.3-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.3-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.3-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.3-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-06 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-4.4-07 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.2-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.2-02 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.2-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.2-04 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.2-05 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.3-01 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.4-01 | Bestått | 10.12.2026 | 158 | BS | Målt på utpakket utvidelse fordi Chrome nektet den pakkede. Økta 25 010 ms, pausen 5 013 ms (se «Målt» under MT-5.4-01). |
| MT-5.4-02 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
| MT-5.4-03 | Ikke kjørt | | | | Ikke med i røyktesten for v1.0.0 (se «Røyktest for v1.0.0») |
| MT-5.4-04 | Bestått| 10.12.2026 | 158 | BS | Test funket som antatt |
