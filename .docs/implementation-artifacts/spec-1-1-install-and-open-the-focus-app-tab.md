---
title: 'Story 1.1: Install and open the Focus App tab'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_revision: '912bc604d7524e50b924247ad9e2e69e02709787'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/ARCHITECTURE-SPINE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The repo has no product code yet: no scaffold, no shared contracts (state shape, message/event/effect names) and no way to open the app. Every later Epic 1 story needs these files, names and folder rules to exist first.

**Approach:** Create the build-step-free Structural Seed (root `package.json`, `extension/`, `tests/`, `test-setup/`), the contract modules (`core/state.js`, `core/events.js`, `core/effects.js`, `shared/storageKeys.js`, `shared/messages.js`), a module service worker whose toolbar click runs the `focusApp` handler (find-or-create the single Focus App tab), a minimal `pages/app/app.html`, toolbar icons drawn from the wordmark, unit tests guarding the contracts and dependency table, a README stub and the first manual test cases.

## Boundaries & Constraints

**Always:**
- UI texts exactly as in the story: manifest `name` «Focus App»; app tab title «Focus App · Byen». UI text is Norwegian bokmål (`<html lang="nb">`).
- ES2022 modules, no build step, no `dependencies`/`devDependencies`, Node built-ins only in tests (`node:test`, `node:assert`, `node:fs`, `node:path`, `node:url`).
- Dependency table: `core/` → `core/` only; `shared/` → nothing; `shell/` → `core/`, `shared/`, `shell/`; `pages/` → `shared/`, `pages/shared/`, files in its own `pages/<x>/` folder, and only `core/buildings.js|blocklist.js|streak.js|time.js` (never `core/reduce.js`); `overlay/overlay.js` → nothing. Bare specifiers (packages) are always violations.
- All Chrome listeners registered synchronously at top level of `shell/background.js`; static `import` only. Failed Chrome calls caught and logged with `console.error` only.
- camelCase file names; tests named `*.test.js`.

**Never:**
- No reducer (`core/reduce.js`), queue, storage writes, timers, offscreen or overlay logic — those are Stories 1.2+. No effect handlers besides `focusApp`.
- No `content_scripts`, `web_accessible_resources`, `default_popup`, popup, badge or notification.
- No HUD/top bar/styling in `app.html` beyond a minimal usable page (Story 1.4 builds the frame). No invented UI copy beyond «Focus App».
- Do not edit `spike/` or `.docs/implementation-artifacts/sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First click | No tab whose URL starts with `chrome.runtime.getURL('pages/app/app.html')` | `chrome.tabs.create({ url })` once | Rejection caught, `console.error` |
| Second click | One such tab exists (any window, possibly with `#hash`) | `tabs.update(tab.id, { active: true })` and `windows.update(tab.windowId, { focused: true })`; no create | Rejection caught, `console.error` |
| Several app tabs (e.g. user duplicated) | Two matching tabs | Focus the first; no create | — |
| Dependency violation | e.g. `shared/x.js` imports `../core/state.js` | `tests/dependencies.test.js` fails naming file and import | — |

</intent-contract>

## Code Map

- `spike/manifest.json`, `spike/background.js` -- throwaway prototype; read-only reference for MV3 shape. Not reused.
- `.docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/hovedvisning.html:112` -- wordmark SVG (26×26 viewBox): hex `13,1 24,7.5 24,18.5 13,25 2,18.5 2,7.5` fill `#7fb069`; house walls `8,17 13,19.5 13,12 8,9.5` `#8e2d22`, `13,19.5 18,17 18,9.5 13,12` `#b23a2c`; roof `7,10 13,13 13,6 10,4` `#16324a`, `13,13 19,10 16,4 13,6` `#2c3d52`. Source for icons.
- ARCHITECTURE-SPINE.md AD-6 (state table), AD-11 (13 intents, 5 commands), AD-18 (events), AD-19 (effects incl. `hideAll { exceptTabId? }`), Structural Seed -- authoritative names.
- `README.md` -- existing Norwegian group README; append a section, keep existing content.
- `.gitignore` -- no changes needed (does not ignore `extension/`, `tests/`, PNGs).
- Node v26.7.0 is installed locally.

## Tasks & Acceptance

**Execution:**
- `package.json` -- create: `name` `focus-app`, `private: true`, `"type": "module"`, `scripts.test` = `node --test --import ./tests/setup.js tests/`; no dependency fields.
- `tests/setup.js` -- set `process.env.TZ = 'Europe/Oslo'`.
- `extension/manifest.json` -- MV3, `name` «Focus App», `version` `0.1.0`, `minimum_chrome_version` `"158"`, permissions exactly the six, `host_permissions` `["<all_urls>"]`, `background { service_worker: "shell/background.js", type: "module" }`, `action { default_title: "Focus App", default_icon {16,32,48,128} }`, top-level `icons` same set; nothing else forbidden.
- `extension/assets/icons/icon16.png|icon32.png|icon48.png|icon128.png` (+ `icon.svg` source) -- rasterize the wordmark SVG (anti-aliased, transparent background) with a throwaway Node script kept outside the repo.
- `extension/shared/storageKeys.js` -- export `STORAGE_KEYS` (frozen name→name map of the 11 AD-6 keys) and `STORAGE_AREA` (key → `'local'|'session'`, `warning` → `session`).
- `extension/core/state.js` -- export `SCHEMA_VERSION = 1` and `initialState()` returning a fresh object with exactly the story's values (fresh arrays/objects per call).
- `extension/shared/messages.js` -- export frozen `INTENTS` (13), `COMMANDS` (5), `OFFSCREEN_TARGET = 'offscreen'`, `REASONS` (`wrongPhase`, `outOfRange`, `invalidPayload`, `unknownEvent`); values equal the names.
- `extension/core/events.js` -- export `EVENTS` (tick, startup, pageShown, tabRemoved + 13 intents, defined locally since core may not import shared), `PAGE_SHOWN_VIA` (`load`,`history`,`activate`,`recheck`), and constructors `tick()`, `startup()`, `pageShown(tabId, hostname, via)`, `tabRemoved(tabId)`.
- `extension/core/effects.js` -- export `EFFECTS` (7, list order = AD-19) and constructors `overlay(tabId, command)`, `hide(tabId)`, `hideAll(exceptTabId)`, `checkActiveTab()`, `playSound(sound)`, `openFullscreen()`, `focusApp()`, each returning `{ type, ...payload }`.
- `extension/shell/effects.js` -- export `APP_PATH = 'pages/app/app.html'` and async `focusApp()` per I/O matrix (query `chrome.tabs.query({})`, match `tab.url` starting with the app URL); whole body in try/catch → `console.error`.
- `extension/shell/background.js` -- static import of `focusApp`; top-level `chrome.action.onClicked.addListener(() => { focusApp(); })`.
- `extension/pages/app/app.html` -- `<!doctype html>`, `lang="nb"`, UTF-8, `<title>Focus App · Byen</title>`, `<main><h1>Focus App</h1></main>`; no scripts.
- `extension/pages/fullscreen/.gitkeep`, `pages/offscreen/.gitkeep`, `pages/shared/.gitkeep`, `overlay/.gitkeep`, `test-setup/` -- keep empty seed folders in git.
- `tests/dependencies.test.js` -- walk `extension/**/*.js`, extract static `import … from '…'`, `import '…'`, `export … from '…'` and `import('…')` specifiers, resolve relative to the file, check the table; include a self-test that the checker flags synthetic violations (shared→core, pages→core/reduce.js, bare package, overlay→anything) and allows legal ones.
- `tests/state.test.js` -- `initialState()` deep-equals the story's object; returns fresh copies; `STORAGE_KEYS` values set equals `Object.keys(initialState())`; `warning` → `session`, all others → `local`.
- `tests/contracts.test.js` -- 13 intents / 5 commands / 4 reasons / offscreen target exact; `EVENTS` = 4 base + every intent in `INTENTS`; effect list and constructor outputs; manifest fields per the manifest AC (exact permission set, no forbidden keys, icon files exist).
- `tests/focusApp.test.js` -- stub `globalThis.chrome` (runtime.getURL, tabs.query/update/create, windows.update); verify create-when-none, focus-when-exists (incl. `#hash` URL), and that a rejecting call is caught and logged (no throw).
- `test-setup/manual-test-plan.md` -- case format (ID, requirement, steps, expected result); cases MT-1.1-01 icon opens the tab titled «Focus App · Byen», MT-1.1-02 second click (from another tab and another window) focuses the same tab, MT-1.1-03 tab usable within 1 second.
- `README.md` -- append a Norwegian section: load `extension/` via `chrome://extensions` → Developer mode → «Load unpacked»; run `npm test` with Node.js 26 LTS.

**Acceptance Criteria:**
- Given a fresh clone with Node.js 26, when `npm test` runs, then all tests pass with no installed packages.
- Given Chrome 158 with `extension/` loaded unpacked and no app tab, when the toolbar icon is clicked, then one tab opens on `pages/app/app.html` titled «Focus App · Byen»; a second click from any tab/window focuses that tab and its window instead of opening another.
- Given `shell/background.js`, when inspected, then `chrome.action.onClicked` is registered synchronously at top level with only static imports, and the click calls `focusApp` from `shell/effects.js`.

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 33 findings — high 0, medium 7, low 14, false 12, maybe-false 0
- findings:
  - `[medium]` `[patch]` (verification-gap) toolbar wiring in `shell/background.js` only checked by regex on source; a listener that never calls `focusApp` passes — added `tests/background.test.js` that stubs `chrome`, imports the worker, fires the captured `onClicked` callback and asserts create/focus calls.
  - `[medium]` `[patch]` (verification-gap, other) a tab still loading has only `pendingUrl`, so a second click opens a duplicate tab — match now uses `t.url || t.pendingUrl`; new test with a pendingUrl-only tab.
  - `[false]` `[reject]` (verification-gap, other) icon PNGs missing from the diff — the review diff excluded binaries; the four PNGs exist, are not ignored, and are committed with this story.
  - `[false]` `[reject]` (blind) icon PNGs missing from the diff — same refutation as above.
  - `[low]` `[reject]` (blind) `icon.svg` is an orphan with no regeneration note — the spec asks for it as the wordmark source; drift needs a deliberate icon change, which is rare.
  - `[medium]` `[patch]` (blind) overlapping `focusApp()` calls on a fast double click both create a tab — added a module-level in-flight promise cleared in `finally`; test asserts two concurrent calls create one tab.
  - `[low]` `[reject]` (blind) `tabs.query({})` + prefix also matches `app.html?x` / `app.htmlfoo` — no such extension URLs exist; prefix match is the spec's documented choice for `#hash` URLs.
  - `[medium]` `[patch]` (blind) listener wiring only regex-checked — same root cause as the first row; fixed by `tests/background.test.js`.
  - `[low]` `[patch]` (blind) manual plan lacks a click after the service worker has stopped — added MT-1.1-04.
  - `[low]` `[patch]` (blind) MT-1.1-03 has no measurable threshold — now measured in DevTools Network (DOMContentLoaded < 1000 ms).
  - `[low]` `[reject]` (blind) comment stripper can eat code when a string contains `/*` or `//` — unlikely in extension code; fix needs a tokenizer.
  - `[low]` `[patch]` (blind) redundant `file === 'overlay/overlay.js' ||` in `checkImport` — reduced to `top === 'overlay'`.
  - `[false]` `[reject]` (blind) redundant `permissions.length` assertion / missing optional-permission check — a redundant assertion causes no bad outcome; optional permissions are not in the story.
  - `[low]` `[patch]` (blind) no `engines` field though README requires Node 26 — added `"engines": { "node": ">=26" }`.
  - `[low]` `[patch]` (blind) app tab shows a generic favicon — added `<link rel="icon">` to the wordmark icon; no new text.
  - `[low]` `[patch]` (blind) "rejected update" test asserts too little — now asserts `tabs.update` ran and `create` did not.
  - `[medium]` `[patch]` (edge) pendingUrl tab not matched — same root cause as the verification-gap pendingUrl row; same fix.
  - `[medium]` `[patch]` (edge) concurrent `onClicked` calls both create — same root cause as the blind concurrency row; same fix.
  - `[low]` `[reject]` (edge) tab closed between query and update only logs — a sub-millisecond race; fix adds a fallback branch.
  - `[low]` `[reject]` (edge) several app tabs focus the first, not one in the current window — only one app tab is expected; fix adds a branch.
  - `[false]` `[reject]` (edge) `hideAll(null)` carries `exceptTabId: null` — no caller passes null; the constructor's contract is "omitted = undefined".
  - `[low]` `[patch]` (edge) extractor misses imports written without whitespace — patterns loosened; self-test cases added.
  - `[low]` `[patch]` (edge) extractor misses dynamic import with a template literal — backticks accepted; self-test case added.
  - `[false]` `[reject]` (edge) strings containing comment markers hide imports — duplicate of the blind row; rejected there (low, recorded once as false here to avoid double counting the same claim).
  - `[low]` `[reject]` (edge) `scripts.test` differs from the story's literal `node --test --import ./tests/setup.js tests/` — the literal command fails on Node 26.7 (`tests/` treated as a module path, verified locally); the glob is the working equivalent. Fix would be editing the spec/story wording: rejected per rule, recorded as an open item for the story and architecture spine.
  - `[false]` `[reject]` (edge) PNGs absent so a fresh clone fails — they are committed with this story.
  - `[medium]` `[patch]` (edge) fast second click contradicts the AC — same root cause as the pendingUrl and concurrency rows; same fixes.
  - `[false]` `[reject]` (intent) opening behaviour verified only by stubs and an unrun manual plan — the story's own AC prescribes the manual test plan for browser behaviour (NFR-6); running it is a human step recorded under Auto Run Result.
  - `[false]` `[reject]` (intent) icon appearance unchecked — icon128.png was inspected visually and shows the grass hex with the falu-red house.
  - `[false]` `[reject]` (intent) test command string differs — duplicate of the edge row above; handled there.
  - `[false]` `[reject]` (intent) added `<h1>Focus App</h1>` and action `default_title` «Focus App» — both repeat the story's own name «Focus App»; no invented copy.
  - `[false]` `[reject]` (intent) URL filtering done in JS instead of in the query — the AC says find the tab by its URL with `chrome.tabs.query`, which this does.
  - `[false]` `[reject]` (intent) README and manual plan in Norwegian — the story fixes content, not language; README was already Norwegian.

## Design Notes

`core/events.js` cannot import `shared/messages.js` (core → core only), so the intent names are duplicated there; `tests/contracts.test.js` enforces that both lists match, the same pattern AD-20 uses for the overlay. Tab lookup filters `tabs.query({})` by URL prefix instead of a match pattern, because match patterns do not cover `chrome-extension://` reliably and later stories may add a hash to the app URL.

## Verification

**Commands:**
- `npm test` (from project root) -- expected: all tests pass, 0 failures.
- `node -e "JSON.parse(require('fs').readFileSync('extension/manifest.json','utf8'))"` -- expected: no error.

**Manual checks (if no CLI):**
- Load `extension/` unpacked in Chrome 158+ and run MT-1.1-01..03 (human; cannot be automated in this run).

## Auto Run Result

Status: done

**Summary:** Created the build-step-free Focus App scaffold (MV3 extension in `extension/`, Node `node:test` suite in `tests/`, `test-setup/`), the shared contracts (AD-6 state + storage keys, AD-11 messages, AD-18 events, AD-19 effects), a module service worker whose toolbar click runs `focusApp` (find-or-focus-or-create the single Focus App tab), a minimal `pages/app/app.html` titled «Focus App · Byen», wordmark toolbar icons, a README section and manual test cases MT-1.1-01..04.

**Files changed:**
- `package.json` -- ESM, `engines.node >=26`, test script only, no dependencies.
- `extension/manifest.json` -- MV3 manifest per AC (name «Focus App», Chrome 158, six permissions, `<all_urls>`, module worker, icons, no popup).
- `extension/assets/icons/icon.svg`, `icon16/32/48/128.png` -- wordmark icons (grass hex, falu-red house).
- `extension/core/state.js`, `core/events.js`, `core/effects.js` -- `initialState()`/`SCHEMA_VERSION`, event list + constructors, effect list + constructors.
- `extension/shared/storageKeys.js`, `shared/messages.js` -- key/area map; intents, commands, offscreen target, reasons.
- `extension/shell/background.js`, `shell/effects.js` -- top-level `onClicked` listener; `focusApp` with pendingUrl matching and in-flight guard.
- `extension/pages/app/app.html` -- `lang="nb"`, title «Focus App · Byen», favicon.
- `extension/{pages/fullscreen,pages/offscreen,pages/shared,overlay}/.gitkeep` -- seed folders.
- `tests/setup.js`, `tests/{dependencies,state,contracts,focusApp,background}.test.js` -- 30 unit tests.
- `test-setup/manual-test-plan.md` -- MT-1.1-01..04 (Norwegian).
- `README.md` -- Norwegian section on «Load unpacked» and `npm test`.

**Review findings:** 33 findings (high 0, medium 7, low 14, false 12). Patched: 3 medium entries (toolbar wiring runtime test; pendingUrl match; double-click in-flight guard) and 9 low items (MT-1.1-03 threshold, MT-1.1-04, redundant overlay check, `engines`, favicon, stronger rejected-update test, two import-pattern gaps). Deferred: none. Rejected: 12 false (refutations in the triage log) and 5 low (orphan `icon.svg`; prefix match on impossible URLs; comment-marker-in-string stripping; tab closed between query and update; several app tabs; test script wording — see below).

**Deviation from story/spec text:** `scripts.test` is `node --test --import ./tests/setup.js "tests/**/*.test.js"`, not the literal `... tests/`. The literal command fails on Node 26.7 (verified locally: `tests` is loaded as a module path and the run fails). The story 1.1 AC in `epics.md` and the Structural Seed in `ARCHITECTURE-SPINE.md` should be updated by a human.

**Follow-up review recommended: true** -- 3 medium entries were patched (counts: high 0, medium 3, low 9 patched). Specific unverified risk: the `focusApp` in-flight guard and `pendingUrl` matching are verified only against a stubbed `chrome`; real Chrome behaviour on a fast double click and after the service worker is stopped is unconfirmed until MT-1.1-02/04 are run.

**Verification:** `npm test` -- 30 pass, 0 fail (Node 26.7.0). Manifest parses as JSON. A deliberate dependency violation was shown to fail the dependency test. icon128.png inspected visually. Manual Chrome cases MT-1.1-01..04 not run (requires a human with Chrome 158+).

**Residual risks:** dependency test finds imports by regex, not a parser (strings containing comment markers could hide an import); manual test plan not yet executed.
