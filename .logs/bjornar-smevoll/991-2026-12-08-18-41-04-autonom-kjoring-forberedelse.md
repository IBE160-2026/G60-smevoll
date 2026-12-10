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
- UX-mappa ryddet: `review-rubric.md` committet (som arkitekturens review-filer), `**/.impeccable/review/` lagt i `.gitignore`. Arbeidskopien er ren.
- Brukeren bekreftet: UI-tekstene i stories brukes som de står; Epic 6 tas ut av kjøringen; målingen av demotiming og `v1.0.0`-taggen i story 5.4 gjøres manuelt.
- GitHub CLI 2.106.1 installert med winget (ikke innlogget ennå).
- Orkestreringsplan: én underagent per story i rekkefølge; orkestratoren oppdaterer `sprint-status.yaml` og committer etter hver `done`; stopp ved første `blocked`; sesjonslogg per epic.

### Åpne punkter
- Logg inn i GitHub CLI med `gh auth login` (start terminalen på nytt først).

## 2026-12-08 kl. 18:59 — Bjørnar Smevoll

### Oppgave
Logge inn i GitHub CLI, slik at `gh` kan brukes til PR-er.

### Plan
- `gh auth login --hostname github.com --git-protocol https --web` med engangskode i nettleseren.

### Resultat
- Første forsøk via `!`-prefiks feilet (`: command not found`) – sannsynligvis et usynlig tegn (non-breaking space) foran kommandoen ved innliming.
- Innlogget som `bjsme` på github.com (token i keyring, scopes `gist`, `read:org`, `repo`), git-protokoll https. Verifisert med `gh auth status`.
- Lukket åpent punkt om `gh auth login` i `issues.md`.
- Branchen `focusapp-v1` pushet til origin for første gang (brukeren kjørte `git push -u origin focusapp-v1` selv, siden push er blokkert i settings.json); upstream satt til `origin/focusapp-v1`.

### Åpne punkter
Ingen.
