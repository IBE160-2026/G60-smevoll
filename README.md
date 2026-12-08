# G60 — Promptaren

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Medlemmer

- Bjørnar Smevoll

## Focus App (Chrome-utvidelse)

Utvidelsen ligger i `extension/` og har ingen byggesteg.

### Last inn i Chrome

1. Åpne `chrome://extensions` i Chrome 158 eller nyere.
2. Slå på **Developer mode** (Utviklermodus) øverst til høyre.
3. Klikk **Load unpacked** (Last inn upakket) og velg mappen `extension/`.
4. Klikk Focus App-ikonet i verktøylinjen for å åpne Focus App-fanen.

### Kjør testene

Krever Node.js 26 LTS. Ingen pakker skal installeres.

```sh
npm test
```

Manuelle tester i Chrome står i `test-setup/manual-test-plan.md`.
