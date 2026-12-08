# Autonom kjøring – forberedelse

## 2026-12-08 kl. 18:41 — Bjørnar Smevoll

### Oppgave
Forberede en autonom kjøring av alle epics og stories med goal-kommandoen (én underagent per story via `bmad-build-auto`, uten menneske i løkka): kartlegge hva som må på plass, og lage gren og allowlist.

### Plan
- Sjekket CLI-verktøy: Node 26.7, npm 12, uv 0.12, git 2.55, Python 3.12 og Chrome finnes; `gh` mangler.
- Leste `bmad-build-auto`: stopper ved uren arbeidskopi eller gren som ikke passer, committer lokalt og pusher aldri, oppdaterer ikke `sprint-status.yaml` selv.
- Laget sjekkliste over forutsetninger (se Åpne punkter).

### Resultat
- Ny gren `focusapp-v1` fra `ux-focusapp`.
- `.claude/settings.json` med allowlist (Edit/Write, `node`, `npm test`, `uv run`, lesende og committende git-kommandoer) og nekteliste (`git push`, `git tag`, `git reset --hard`, `git clean`, bytte til `main`, `rm -rf`). Committet på `focusapp-v1`.
- Orkestreringsplan: én underagent per story i rekkefølge; orkestratoren oppdaterer `sprint-status.yaml` og committer etter hver `done`; stopp ved første `blocked`; sesjonslogg per epic.

### Åpne punkter
- Avgjør ved autonom kjøring: bruke UI-tekstene i stories som de står, ta Epic 6 ut av kjøringen, og la måling av demotiming og `v1.0.0`-taggen i story 5.4 være manuelt.
- Valgfritt: installer GitHub CLI (`winget install GitHub.cli`, `gh auth login`) hvis pull requests skal lages automatisk.
