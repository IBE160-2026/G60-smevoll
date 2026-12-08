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
- **Forventet resultat:** Én ny fane åpnes på `chrome-extension://<id>/pages/app/app.html` med fanetittel «Focus App · Byen» og overskriften «Focus App». Ingen popup vises.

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
