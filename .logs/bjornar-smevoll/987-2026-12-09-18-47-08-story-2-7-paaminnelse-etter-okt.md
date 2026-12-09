# Story 2.7 – påminnelse etter fullført økt

## 2026-12-09 kl. 18:47 — Bjørnar Smevoll

### Oppgave
Bygge story 2.7 med `bmad-build`: et rolig påminnelsesvindu på blokkerte sider etter en fullført økt, til Ida velger ny økt eller pause.

### Plan
- Spec: [spec-2-7-the-reminder-window-after-a-completed-session.md](../../.docs/implementation-artifacts/spec-2-7-the-reminder-window-after-a-completed-session.md). Brukeren godkjente den hel (ikke delt) til tross for størrelsen.
- Implementasjon via subagent, deretter tre parallelle reviewere (blind, edge-case, verification-gap) og triage.

### Resultat
- **reduce.js:** ny `reminderCommand`. `pageShown` i `choice` viser påminnelsen på blokkerte sider. Fullføring under nedtelling gjør varselet om til påminnelsen på stedet (`hideAll(A)` + `overlay(A)`, uten `checkActiveTab`).
- **overlay.js:**
  - Ny `reminder`-modus med «Økta er ferdig», «Ny økt» og «Ta pause».
  - Samme payload to ganger gjør ingenting, og `hide` fjerner vinduet.
  - Felles hjelpere er trukket ut fra 2.6.
- **hud.js:** ny linje i Byen i Valg-tilstanden.
- **Tester og testplan:** nye og oppdaterte tester i reduce, overlay, hud og background. Manuelle tester MT-2.7-01..08 er lagt til.
- **Review:** 13 funn.
  - 3 små patcher i tester og testplan.
  - 1 utsatt til `.docs/implementation-artifacts/deferred-work.md`: mulig gammel påminnelse i bfcache- eller forkastede faner, passer til 2.8.
  - Resten er avvist med begrunnelse i specens Review Triage Log.
- `npm test`: 487/487 bestått.
- **Commits:**
  - `c82efb7`: story 2.7.
  - `b36e472`: sprint-status 2-7 satt til review.

### Åpne punkter
- Kjør manuelle Chrome-tester MT-2.7-01..08.
- Sett story 2-7 til `done` i sprint-status etter menneskelig gjennomgang.
- Påminnelseslinjen gir hele øktgevinsten til siste ferdige bygg. Eksempel: Stabbur på 50/60 pluss en økt på 25 min gir «Stabburet fikk 25 min», selv om bare 10 min gikk dit. Ta det opp med gruppen og vurder ny ordlyd.
- Undersøk om en bfcache-gjenopprettet eller forkastet fane beholder en gammel påminnelse (se deferred-work.md, story 2.8).
