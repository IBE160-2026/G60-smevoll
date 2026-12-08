# Manuell testplan — Focus App

Tester som krever Chrome og ikke kan kjøres som enhetstester. Planen vokser med hver story.

**Oppsett:** Chrome 158 eller nyere. Last inn `extension/` som utpakket utvidelse (se README). Fest ikonet til verktøylinjen.

**Format:** hver test har ID, krav, steg og forventet resultat. Noter dato, Chrome-versjon og bestått/feilet når testen kjøres.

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
