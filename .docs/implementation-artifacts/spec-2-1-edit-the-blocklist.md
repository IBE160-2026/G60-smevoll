---
title: 'Story 2.1: Edit the blocklist'
type: 'feature'
created: '2026-12-08'
baseline_revision: '717db8ac8b97bfad5c5d10712c5fafdc17b9cb5e'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The blocklist exists only as a default array in `core/state.js`: `addBlocked`/`removeBlocked` are rejected as `unknownEvent`, there is no `core/blocklist.js` rule for normalizing or matching domains, and the Focus App tab has no Blokkeringsliste view. Story 2.1 in `.docs/planning-artifacts/epics.md` (lines 570–629) defines it (FR-8, AD-14).

**Approach:** Add the pure `core/blocklist.js` (`normalize`, `matches`), accept `addBlocked`/`removeBlocked` in the reducer with the new reasons `duplicate`/`notFound`, add a «Blokkeringsliste» top-bar tab that switches the view in place, and build the view (field, preview, inline errors, sorted rows, «Fjern» + 5 s «Angre», empty state). Cover it with `node:test`, add manual tests, and create `test-setup/test-blocklist.md`.

## Boundaries & Constraints

**Always:**
- UI texts exactly as in the story: tab «Blokkeringsliste»; preview «Lagres som <domain>»; button «Legg til»; errors «<domain> er allerede på blokkeringslista.» (`duplicate`, domain = `normalize(input)`) and «Skriv et domene, for eksempel youtube.com.» (`invalidPayload`); row button «Fjern» with accessible name «Fjern <domain>»; removed row «<domain> er fjernet.» + «Angre»; empty state «Ingen sider er blokkert. Legg til en side over.». Extra texts allowed only where accessibility requires: view heading «Blokkeringsliste» and a visible field label «Legg til en side».
- `core/blocklist.js` imports nothing outside `core/` and uses no chrome/DOM/timers. `normalize(input)` returns the bare lower-case domain string, or `{ error: 'invalid' }`. Rules: non-string → invalid; trim; lower-case; any remaining whitespace → invalid; strip an optional `scheme://`; take the host (drop path/query/fragment, userinfo, port); strip one trailing `.`; strip only a leading `www.`; the result needs at least one dot, ASCII labels `[a-z0-9-]` of 1–63 chars not starting/ending with `-` (parsing through `new URL('http://' + host)` for punycode is allowed). `matches(hostname, blocklist)` is true when `hostname` equals an entry or ends with `.` + entry; `''`/non-string/non-array → false.
- Reducer: `addBlocked` and `removeBlocked` accepted in every phase, payload exactly `{ domain }` with `domain` a string, else `invalidPayload`. `addBlocked`: `normalize(domain)` fails → `invalidPayload`; `matches(normalized, blocklist)` → `duplicate`; otherwise append `normalized`, reply `{ ok: true }`, effects `[]`. `removeBlocked`: remove the entry equal to `domain` → `{ ok: true }`, effects `[]`; not present → `notFound`. A rejection returns the input state unchanged. Neither touches `warning`, `phase`, `progress`, `session` (AD-14).
- `REASONS` gains `duplicate` and `notFound` (after `unknownEvent`) in both `shared/messages.js` and the core copy in `core/reduce.js`; `NOT_BUILT` drops `addBlocked` and `removeBlocked`.
- Top bar: `<nav class="tabs">` holds «Byen» (`href="app.html"`) then «Blokkeringsliste» (`href="#blokkeringsliste"`). Click, Enter or Space on a tab (and click on the wordmark → Byen) switches the view in place with `preventDefault`, no reload: only one view visible (the other `hidden`), the current tab has `aria-current="page"` (gold fill from existing CSS), the other has none. `#blokkeringsliste` in the URL on load opens the Blokkeringsliste view; switching keeps the URL hash in sync with `history.replaceState`.
- View keeps no copy of the list beyond the latest snapshot, never writes `chrome.storage`, and sends only `addBlocked`/`removeBlocked` via the same `send` used by app.js. Rows are the snapshot's `blocklist` sorted alphabetically, re-rendered from `storage.onChanged` snapshots; the field, its preview and its message are not re-rendered on snapshots (focus and text survive).
- Field behaviour: on every input, show the preview when `normalize` succeeds (nothing otherwise) and clear any error. Submit («Legg til» or Enter in the field) sends `{ type: 'addBlocked', domain: <raw field value> }`. `{ ok: true }` → clear field, keep focus, clear preview and error. `duplicate`/`invalidPayload` → keep the text, show the matching message in an element referenced by the field's `aria-describedby`. Any other reply (including `undefined`) → keep text, log only.
- «Fjern»: marks the domain as removed locally and sends `removeBlocked` at once (no confirmation); the row renders in its sorted place as «<domain> er fjernet.» + «Angre», and «Angre» gets focus. After 5000 ms the removed row disappears; if focus was on its «Angre», focus moves to the field. «Angre» sends `addBlocked` with the same domain, drops the removed row and moves focus to the field. A non-ok `removeBlocked` reply drops the removed row (the entry shows again).
- Keyboard-only usable, gold focus ring from `theme.css` (UX-DR2), every target ≥ 24×24 px; view styled with existing tokens (`.panel`, `.btn-primary`, `.btn-secondary`/`.btn-quiet`).
- Manual tests in Norwegian in `test-setup/manual-test-plan.md` using the existing format.

**Never:** No `pageShown`/listener/overlay/warning work (Story 2.2+). No new state fields, no `SCHEMA_VERSION` change, no shell, manifest or storage changes. No «Innstillinger» tab or streak. No confirmation dialogs. No change to `sprint-status.yaml`; no `.logs/` writes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| normalize valid | `'YouTube.com '`, `'https://www.youtube.com/shorts/abc?x=1'`, `'www.reddit.com/r/x'`, `'reddit.com:443'`, `'reddit.com.'`, `'m.youtube.com'`, `'youtu.be'` | `youtube.com`, `youtube.com`, `reddit.com`, `reddit.com`, `reddit.com`, `m.youtube.com`, `youtu.be` | — |
| normalize invalid | `''`, `'   '`, `'youtube'`, `'you tube.com'`, `'http://'`, `'localhost'`, `42` | `{ error: 'invalid' }` | — |
| matches | list `['youtube.com']`; `youtube.com`, `www.youtube.com`, `m.youtube.com` / `notyoutube.com`, `youtube.com.evil.net`, `youtu.be`, `''` | true ×3 / false ×4 | — |
| add pasted URL | default list, `addBlocked { domain: 'https://Wikipedia.org/wiki/X' }` | `blocklist` ends with `wikipedia.org`, `{ ok: true }`, effects `[]` | — |
| add duplicate | `www.youtube.com` or `m.youtube.com` | state unchanged | `duplicate` |
| add invalid | `'youtube'`, `''`, missing `domain`, `domain: 5`, extra field | state unchanged | `invalidPayload` |
| remove | `removeBlocked { domain: 'reddit.com' }` in any phase | entry gone, `{ ok: true }` | — |
| remove missing | `removeBlocked { domain: 'example.com' }` | state unchanged | `notFound` |
| warning untouched | running with `warning` set, add/remove | `warning`, `phase`, `session`, `progress` identical | — |
| view reject | field `www.youtube.com`, reply `duplicate` | text kept, «youtube.com er allerede på blokkeringslista.» linked by `aria-describedby` | — |
| view empty | snapshot `blocklist: []` | «Ingen sider er blokkert. Legg til en side over.» | — |

</intent-contract>

## Code Map

- `extension/core/reduce.js:12-31,36-50,182-187` -- core `REASONS` copy, `NOT_BUILT`, `ACCEPTED_IN`, `PAYLOAD_FIELDS`, `reject`/`accept`/`hasExactFields`; `reduceIntent` clones with `structuredClone` before mutating. Add the two intents here.
- `extension/core/state.js:28` -- default `blocklist` already equals the AC list. Read-only (test it).
- `extension/shared/messages.js:38-43` -- `REASONS`; `INTENTS` already has `addBlocked`/`removeBlocked`.
- `extension/shell/background.js` -- forwards any `INTENTS` message to the queue and replies with the reducer result. No change. Story 1.3 note: effects finish before the queue replies; these intents emit no effects, but any later handler that triggers a follow-up event must enqueue it without awaiting.
- `extension/pages/app/app.html` -- top bar (`nav.tabs` with one «Byen» link) and `<main class="world">`. Add the second tab and a sibling, initially `hidden`, Blokkeringsliste view container (e.g. `<main class="blocklist-page" id="blocklist" hidden>`). No inline scripts/styles (CSP test).
- `extension/pages/app/app.js` -- registers views on `subscribe(draw)`, defines `send`. Add the blocklist view to `views` and wire the in-place navigation (new `pages/app/nav.js` or equivalent in its own folder).
- `extension/pages/app/hud.js` -- pattern to follow: pure model/markup helpers + `createXView({ root, doc, send, ... })` returning `(snapshot) => void`; `escapeHtml`; key-compare before replacing `innerHTML`.
- `extension/pages/app/app.css` -- `.tabs a[aria-current="page"]` gold fill exists; add view layout (panel width, rows, messages); respect the 1000/620 px media queries.
- `extension/pages/shared/theme.css` -- tokens, `.btn*`, `.panel`, global `:focus-visible` gold ring. Read-only.
- `tests/dependencies.test.js` -- pages may import `core/blocklist.js`; core only core.
- `tests/reduce.test.js:100,142-151` -- core purity test (no `window`/`document`/timers identifiers in core); `NOT_BUILT` list test to update; `assertRejected` helper, `stateIn(phase)`, `PHASES`.
- `tests/contracts.test.js:27` -- reasons list to extend.
- `tests/appFrame.test.js:30-45` -- asserts exactly one nav link and «no Blokkeringsliste» in the frame; update to two tabs.
- `tests/app.test.js` -- loads real `app.js` with fake `document`/`chrome`; `getElementById` returns fakes for `hud`/`island`/`summary` and `null` otherwise — the new wiring must tolerate that or the fakes must be extended.
- `tests/focusApp.test.js:68` -- already expects `app.html#blokkeringsliste` URLs to be the app tab.
- `test-setup/manual-test-plan.md` -- Norwegian, `### MT-<story>-NN — title`, **Krav**, **Steg**, **Forventet resultat**; last section Story 1.8.

## Tasks & Acceptance

**Execution:**
- `extension/core/blocklist.js` -- new: `normalize`, `matches` per Always -- AD-14 single match rule.
- `extension/shared/messages.js`, `extension/core/reduce.js` -- reasons, `NOT_BUILT`, `addBlocked`/`removeBlocked` handling per Always -- FR-8, AD-11.
- `extension/pages/app/app.html`, `extension/pages/app/app.js`, new `extension/pages/app/nav.js` -- second tab and in-place view switching per Always -- UX-DR3.
- New `extension/pages/app/blocklist.js` + `extension/pages/app/app.css` -- Blokkeringsliste view per Always -- UX-DR18/22/24.
- `tests/blocklist.test.js` (new), `tests/reduce.test.js`, `tests/contracts.test.js`, `tests/state.test.js` -- every matrix row for `normalize`, `matches`, default list, `addBlocked`/`removeBlocked` accepted and every rejection in every phase with fixed `now`, warning/phase/progress untouched.
- `tests/blocklistView.test.js` (new), `tests/nav.test.js` (new), `tests/appFrame.test.js`, `tests/app.test.js` -- view with fake DOM + mocked timers: preview, submit → intent, ok clears and keeps focus, both rejection texts + `aria-describedby`, sorted rows and «Fjern <domain>» names, «Fjern» → removed row + focused «Angre», 5 s expiry → focus to field, «Angre» → `addBlocked`, empty state; nav: tabs, `aria-current`, Enter/Space/click switch without reload, hash on load.
- `test-setup/manual-test-plan.md` -- `## Story 2.1: Rediger blokkeringslista` with MT-2.1-01 tab switch, -02 pasted URL, -03 duplicate, -04 invalid entry, -05 «Fjern» + «Angre» (and 5 s expiry), -06 empty state, -07 keyboard only.
- `test-setup/test-blocklist.md` -- new, Norwegian: the four defaults, `youtu.be` as separate entry, `m.youtube.com` (covered by youtube.com), `wikipedia.org` (never blocked); how to load (fresh install defaults, add extras via Blokkeringsliste paste + «Legg til») and reset (remove and load the extension again); note that later stories refer to it and Story 5.4 verifies/extends it.

**Acceptance Criteria:**
- Given a fresh clone, when `npm test` runs, then all old and new tests pass.
- Given the Focus App tab, when Ida clicks «Blokkeringsliste», then the view switches without a reload, the tab carries `aria-current="page"`, and the wordmark or «Byen» brings back Byen.
- Given the list, when Ida pastes `https://www.youtube.com/shorts/abc` then presses Enter, then the preview read «Lagres som youtube.com» and the field shows «youtube.com er allerede på blokkeringslista.» with the text kept.

## Spec Change Log

## Review Triage Log

### 2026-12-08 — Review pass
- verdicts: 34 findings — high 0, medium 7, low 23, false 4, maybe-false 0
- findings:
  - `[medium]` `[patch]` (blind) duplicate message for `m.youtube.com` names the typed subdomain, not the covering entry; MT-2.1-03 and test-blocklist.md expect «youtube.com er allerede på blokkeringslista.» — `errorText` now names the first stored entry that covers `normalize(value)` (fallback `normalize(value)`); test added. The spec's «domain = normalize(input)» was imprecise: for every non-subdomain case both are the same, and only the covering entry makes the sentence true.
  - `[medium]` `[patch]` (blind) `renderRows` replaces `innerHTML`, so a focused «Angre»/«Fjern» in another row loses focus on a timer expiry or snapshot redraw — `renderRows` re-focuses the same row button after redraw; fake DOM now drops `activeElement` on replaced children; test added.
  - `[low]` `[patch]` (blind) no in-flight guard: a double Enter shows a duplicate error under the cleared field — `submit()` ignores a reply when the field no longer holds the submitted value; test added.
  - `[low]` `[reject]` (blind) a rejected «Angre» re-add is only logged — needs a parent domain added within 5 s or a send failure; a fix adds new error UI for a rare path.
  - `[low]` `[reject]` (blind) brief row flicker between «Angre» and the storage update — cosmetic, sub-second; fix needs pending-state tracking.
  - `[low]` `[patch]` (blind) `matches` does not lower-case or strip a trailing dot from the hostname (`youtube.com.` bypass in Story 2.2) — both done before comparing; tests added.
  - `[low]` `[reject]` (blind) adding a parent keeps an existing child entry — behaviour not specified by the story; the child was added explicitly and staying blocked after the parent is removed is defensible.
  - `[low]` `[patch]` (blind) `aria-live` error region was `display: none` while empty, so it may not be announced — `.blocklist-message:empty` removed from the hide rule.
  - `[low]` `[reject]` (blind) page title and focus stay put on view switch — the story asks for neither; focus staying on the activated tab is the normal tab pattern.
  - `[low]` `[patch]` (blind) nav test name claims back-button support although `replaceState` adds no history entries — renamed to "hashchange (typed URL) follows the hash".
  - `[low]` `[reject]` (blind) non-ASCII domains are shown as punycode — rare for this user group; display conversion adds code.
  - `[low]` `[reject]` (blind) `normalize` accepts IPv4/numeric/extension hosts — within the story's rules (has a dot, valid labels); harmless entries.
  - `[false]` `[reject]` (blind) test-blocklist.md lacks a wikipedia check and a cheaper reset — the story prescribes exactly this reset (remove and load again), and the wikipedia check belongs to the later stories that use the file.
  - `[low]` `[reject]` (blind) new `tests/app.test.js` tests depend on order — same style as the existing file (module loaded once with shared fakes); all tests pass in order.
  - `[medium]` `[patch]` (edge) subdomain duplicate names the wrong domain — same root cause and fix as the first blind row.
  - `[low]` `[patch]` (edge) double Enter → duplicate error under empty field — same fix as the blind in-flight row.
  - `[low]` `[patch]` (edge) edit during a pending ok reply clears the preview and pulls focus — same fix (reply ignored when the field changed).
  - `[low]` `[patch]` (edge) edit during a pending rejected reply shows the old value's error — same fix.
  - `[low]` `[reject]` (edge) rejected «Angre» is silent — same as the blind row; rare, fix adds UI.
  - `[low]` `[patch]` (edge) a removed domain re-added through the field still shows «… er fjernet.» for up to 5 s — an ok add from the field drops the removed row for that domain; test added.
  - `[low]` `[patch]` (edge) trailing-dot hostname not matched — same fix as the blind `matches` row.
  - `[low]` `[reject]` (edge) redundant child entry after adding a parent — same as the blind row.
  - `[medium]` `[patch]` (edge) while Blokkeringsliste is shown, the hidden island counts as visible, sends `markSeen` and plays the gain unseen — `createVisit` takes `shown()`; app.js passes `!byenRoot.hidden`; test: no `markSeen` while the list is shown, sent 1900 ms after switching back.
  - `[false]` `[reject]` (edge) missing `#blocklist` leaves a blank page — `app.html` always has the element; unreachable.
  - `[low]` `[patch]` (edge) Ctrl/Cmd/Shift/Alt + Enter switches in place unlike a modified click — keydown returns early with modifiers; test added.
  - `[medium]` `[patch]` (verification-gap) subdomain duplicate message untested — test for `m.youtube.com` added with the fix above.
  - `[medium]` `[patch]` (verification-gap, other) wrong duplicate message for subdomains — same as above.
  - `[low]` `[patch]` (verification-gap, other) re-added domain shown as removed — same fix as the edge row.
  - `[false]` `[reject]` (intent) templated strings diverge from the literal story text — the story's `youtube.com` is plainly the example domain (one «Fjern youtube.com» per row); wording and punctuation match exactly.
  - `[low]` `[reject]` (intent) heading «Blokkeringsliste» and label «Legg til en side» are not in the story — needed for an accessible field name and view heading; no story text was changed.
  - `[medium]` `[patch]` (intent) subdomain duplicate message contradicts the manual docs — same fix as the first row.
  - `[low]` `[reject]` (intent) automated tests use a fake DOM rather than real Chrome — the story assigns browser behaviour to the manual plan (MT-2.1-01..07).
  - `[false]` `[reject]` (intent) the Story 1.3 deadlock note is not exercised — this story adds no effects, so no handler enqueues a follow-up event.
  - `[low]` `[reject]` (intent) conditional focus after 5 s and exact-match `removeBlocked` are one reading among several — both are defensible; moving focus only from «Angre» avoids stealing focus, and rows only send stored values.

## Design Notes

- The reducer normalizes `addBlocked` itself (never trusts the page's preview), so the stored list stays normalized (AD-6 `blocklist`). `removeBlocked` matches the exact stored entry since rows only ever send stored values.
- Removed-row state is the only view-local state: a `Map(domain → timer)`; render the union of `blocklist` and removed domains, sorted, with removed domains drawn as the «er fjernet» row even if the snapshot still contains them.

## Verification

**Commands:**
- `npm test` (project root) -- expected: all tests pass, 0 failures.

**Manual checks (if no CLI):**
- MT-2.1-01..07 in `test-setup/manual-test-plan.md` (run by the group in Chrome).

## Auto Run Result

Status: done

**Summary:** Ida can now edit her blocklist (FR-8, AD-14). `core/blocklist.js` owns `normalize` (bare lower-case domain or `{ error: 'invalid' }`) and `matches` (entry or subdomain; hostname lower-cased, one trailing dot stripped). The reducer accepts `addBlocked`/`removeBlocked` in every phase with the new reasons `duplicate`/`notFound`, emits no effects and never touches `warning`, `phase`, `session` or `progress`. The top bar has «Blokkeringsliste» after «Byen»; tabs and the wordmark switch the view in place (`aria-current`, `#blokkeringsliste` hash via `replaceState`). The view shows the «Lagres som …» preview, inline errors linked with `aria-describedby`, sorted rows with «Fjern <domain>», the «… er fjernet.» row with a focused «Angre» for 5 s, and the empty state. Byen no longer counts as seen while the list view replaces it.

**Files changed:**
- `extension/core/blocklist.js` -- new: `normalize`, `matches`.
- `extension/core/reduce.js` -- `addBlocked`/`removeBlocked`, reasons, `NOT_BUILT` trimmed.
- `extension/shared/messages.js` -- `duplicate`, `notFound` reasons.
- `extension/pages/app/app.html`, `app.js`, `app.css` -- second tab, hidden list slot, wiring, view styles.
- `extension/pages/app/nav.js` -- new: in-place view switching.
- `extension/pages/app/blocklist.js` -- new: the Blokkeringsliste view.
- `extension/pages/app/visit.js` -- optional `shown()` so a hidden Byen is not marked seen.
- `tests/blocklist.test.js`, `tests/blocklistView.test.js`, `tests/nav.test.js`, `tests/fakeDom.js` -- new tests and a small fake DOM.
- `tests/reduce.test.js`, `tests/contracts.test.js`, `tests/state.test.js`, `tests/appFrame.test.js`, `tests/app.test.js` -- updated/extended.
- `test-setup/manual-test-plan.md` -- MT-2.1-01..07.
- `test-setup/test-blocklist.md` -- new: test sites, loading and reset.
- `.docs/implementation-artifacts/epic-2-context.md` -- compiled Epic 2 context.

**Review findings:** 34 (high 0, medium 7, low 23, false 4) from four layers.
- **Patched (9 entries; medium 3, low 6):** duplicate message names the covering entry (`m.youtube.com` → «youtube.com er allerede på blokkeringslista.»); focus restored on row buttons after redraws; late add replies ignored when the field changed; re-add through the field drops the removed row; `matches` lower-cases and strips a trailing dot; error live region kept in layout; Byen not marked seen while hidden; modified Enter/Space keep the browser default; nav test renamed.
- **Deferred:** none.
- **Rejected:** silent failed «Angre» (rare, new UI); flicker after «Angre» (cosmetic); child entry kept after adding a parent (unspecified, defensible); title/focus on view switch (not asked); punycode display (rare); IP/numeric hosts accepted (within rules); test order dependence in app.test.js (existing style); heading/label texts (needed for accessibility); fake DOM instead of Chrome (manual plan covers it); D1/D2 readings (defensible). False: test-blocklist reset/wikipedia (story prescribes it); missing `#blocklist` (unreachable); templated strings (example domain); deadlock note (no effects added).

**Follow-up review recommended: true** -- patched entries: high 0, medium 3, low 6. Unverified risk: the focus-restore and hidden-Byen visit fixes are checked only against the home-made fake DOM (`tests/fakeDom.js`), not in real Chrome.

**Verification:** `npm test` -- 332 pass, 0 fail (276 before this story). Matrix audit: every I/O row is covered by passing tests in `tests/blocklist.test.js`, `tests/reduce.test.js` and `tests/blocklistView.test.js`.

**Residual risks:**
- MT-2.1-01..07 have not been run in Chrome (focus behaviour, 24×24 targets, gold ring, screen-reader announcement of the inline error).
- The reset instructions in `test-setup/test-blocklist.md` (remove + load unpacked resets, reload keeps state) are reasoned, not tested.
- The tab title stays «Focus App · Byen» (or the HUD countdown) on the list view; unspecified.
