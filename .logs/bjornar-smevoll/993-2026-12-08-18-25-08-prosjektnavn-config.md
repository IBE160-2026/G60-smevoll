# Prosjektnavn i BMad-config

## 2026-12-08 kl. 18:25 — Bjørnar Smevoll

### Oppgave
Kjørte `bmad-help` for å finne neste steg (sprint planning). Før det ba brukeren om å rette `project_name` i BMad-configen. Den sto som `TCGBuilder`, som er et annet prosjekt.

### Plan
- Finne alle forekomster av `TCGBuilder` under `_bmad/`.
- Bytte til `FocusApp` (samme skrivemåte som mappenavnene i `.docs/planning-artifacts/`).
- Sjekke med `resolve_config.py`.

### Resultat
- `project_name` er endret fra `TCGBuilder` til `FocusApp` i `_bmad/config.toml`, `_bmad/core/config.yaml`, `_bmad/bmm/config.yaml` og `_bmad/cis/config.yaml`.
- `uv run _bmad/scripts/resolve_config.py` gir nå `"project_name": "FocusApp"`.
- Config-endringene er committet i `3f40699` («Set BMad project_name to FocusApp»), på brukerens forespørsel.
- Pushet `ux-focusapp` til `origin` (`1f636ee..a316355`), med config-commiten og loggcommitene.
- Lukket punktet fra 2026-11-05 (prd-focusapp) om `project_name`.
- Status fra `bmad-help`: alt i planleggingen er ferdig (brief, PRD, UX, arkitektur, epics). Neste steg er `bmad-sprint-planning`, og det står allerede i `issues.md`.

### Åpne punkter
- Gjenstår: `review-rubric.md` og `.impeccable/review/` i UX-mappa er ikke sporet i git. Avgjør om de skal committes, ignoreres eller slettes.
