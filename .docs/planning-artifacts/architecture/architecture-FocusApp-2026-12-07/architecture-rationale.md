---
title: Focus App — architecture decisions and rationale
created: 2026-12-07
companion: ARCHITECTURE-SPINE.md
---

# Focus App — Architecture Decisions and Rationale

This document explains *why* Focus App is built the way it is. The rules themselves are in `ARCHITECTURE-SPINE.md`, which the group follows when building. Each decision there has an ID (AD-1 to AD-20), and this document refers to those IDs. Every decision was logged as it was made in `.memlog.md` in the same folder.

**In short:**

- One part of the extension, the background script, is the only one that changes data. All rules are one pure function that can be unit-tested without Chrome (section 3).
- Sessions are stored as the clock time they end, so no time is lost when Chrome pauses the extension (section 4).
- The stored data has one fixed shape, with real and demo progress kept apart and no web addresses stored (section 5).
- The warning overlay is injected only during a session and decides nothing by itself (section 6).
- An independent review found and fixed several gaps, including one wrong technical claim (sections 4 and 8).

## 1. Starting point

Focus App is a Chrome extension (Manifest V3) that shows a 10-second warning when the user opens a blocklisted site during a focus session. Completed sessions add focus minutes to a small city built from six building types. The requirements are in the PRD (`prd-FocusApp-2026-11-05`), and the behaviour and look are in the UX documents (`EXPERIENCE.md`, `DESIGN.md`).

Several constraints were already fixed before architecture started:

- **No server and no login.** Everything is stored in the browser (NFR-2).
- **No build step.** The examiner loads the folder with "Load unpacked" and needs no keys or accounts (NFR-8).
- **Testability.** The rules for sessions, the city, the streak and demo mode must be covered by unit tests (NFR-6).
- **Privacy.** Sites are compared with the blocklist only during a session, and browsing history is never stored (NFR-1).

A throwaway prototype (`spike/`) was built and tested before this step. It showed that:

- the warning window appears 319–808 ms after a blocklisted site starts loading (limit: 1 s);
- session timing based on stored end times is accurate to a few milliseconds;
- closing Chrome and putting the PC to sleep can be detected;
- the extension can play a sound without the user clicking first.

## 2. The central problem: many parts, one state

A Chrome extension is not one program. Focus App runs in several places at once:

- the background script (a *service worker* that Chrome stops after 30 seconds of idleness);
- the Focus App tab, with its three views;
- the full-screen timer window;
- an overlay injected into web pages (warning, reminder, corner timer);
- a hidden page that plays sound.

All of these care about the same state: is a session running, how many minutes does the building have, what is the blocklist.

The prototype showed what happens when several places write that state. A handler that played a sound saved an older copy of the state, and the session phase was lost. With a group of students building different parts in parallel, this kind of conflict would happen again and again.

## 3. Decision: one writer, rules as a pure function (AD-1, AD-2, AD-3)

**Chosen:** only the background script writes state. All rules live in one pure function, `reduce(state, event, now)`. Given the current state, an event and the current time, it returns the new state, a list of side effects to perform, and a reply to the sender. The code around it (the *shell*) translates Chrome events into rule events, saves the result and performs the side effects. All other parts only display state and send requests.

This pattern is known as *functional core, imperative shell*.

**Alternatives considered:**

| Alternative | Why it was not chosen |
|---|---|
| Each part owns its own piece of state | Fewer files at first. But the rules spread across the code base, unit tests would need a fake Chrome, and the race from the prototype comes back. |
| An extension framework (WXT or Plasmo) with a state library | They give a ready project structure. But they need a build step, which conflicts with NFR-8 and the UX decision. They also add patterns the group would have to learn. |

**Why:**

- **Testing is cheap.** The pure function never touches Chrome or the clock, so every rule can be tested in Node with plain input and output. That is exactly what NFR-6 asks for.
- **Work splits cleanly.** One person can own the rules while others build the views, because the views only need to know the stored data shape (AD-6) and the message list (AD-11).
- **Safe ordering.** Every event goes through one queue: load, check time, apply, save, then side effects. Two events can never overwrite each other.

## 4. Decision: time as end times (AD-4, AD-5)

Chrome stops the background script when it is idle, so a counter that counts down in memory would lose time. Instead, a session is stored as the clock time when it ends. Any part can compute the remaining time from that, and nothing is lost when the script sleeps.

A heartbeat runs every 30 seconds. If it finds that more than 45 seconds have passed since the last one, Chrome was closed or the PC slept, and the session end is moved forward by that gap. This is FR-7: the session pauses instead of counting down while Chrome is away. The prototype detected gaps of 160 s (Chrome closed) and 94 s (PC asleep).

The order of each time check is fixed: gap first, then the warning deadline, then completion. Otherwise a session could complete, or a warning abort it, while Chrome was closed. The reviewers found this; see section 8.

### A correction: the 30-second alarm limit

During the architecture session, the AI assistant running the BMAD architecture workflow stated that Chrome alarms in a packed extension cannot fire sooner than 30 seconds after they are set. A 25-second demo session (demo mode counts 1 second as 1 minute) would then finish too late in front of the examiner. The group chose to keep the background script awake during demo sessions to work around it.

The independent review checked this claim against Chrome's current documentation and found it out of date. The current documentation says alarms fire at most once per second, with no difference between packed and unpacked extensions. The 30-second limit came from older copies of the documentation. It was also repeated in the prototype's README and the PRD.

**Result:** the keep-awake mechanism was dropped (the group's decision, after the correction). Alarms alone end sessions and breaks on time. A packed-build check of demo timing is in the manual test plan to confirm it. The PRD and the prototype README were corrected.

**Lesson:** a technical claim that a decision depends on should be checked against the current source, not remembered. The review step exists for this reason.

## 5. Decision: what is stored, and where (AD-6, AD-7, AD-16)

- **Two storage areas.** Durable data (settings, blocklist, session, city) is in `chrome.storage.local`. The running warning (which tab, and when it runs out) is in `chrome.storage.session`, which Chrome empties when it closes. A tab number from before a restart is meaningless, so it should never come back.
- **One fixed data shape.** The spine lists every stored field. Storage is the only way the views learn about state, so this shape is the contract between the person who writes the rules and the people who build the views.
- **Real and demo progress kept apart.** Each mode has its own city, pick and streak. The rules only ever touch the active mode's progress. That makes it impossible to add demo minutes to the real city by mistake (FR-21).
- **The streak as a list of dates.** The streak is computed from the dates with a completed session instead of being stored as a number. A stored counter could drift from its rule; a list of dates cannot. No session history is stored, only dates.
- **No web addresses stored.** A web address is reduced to its domain in memory, compared with the blocklist and forgotten (NFR-1). The prototype's test log stored hostnames; the product must not.

Two product questions came up here, and the group decided them:

- In demo mode, the streak shows the demo city's own streak, which is always 0.
- The demo city keeps its progress until the user resets it.

Both were added to the PRD (FR-21) and to `EXPERIENCE.md`.

## 6. Decision: the overlay on web pages (AD-8, AD-9, AD-10, AD-19, AD-20)

- **Injected on demand.** The overlay script is put into the active tab only while a session runs or the end-of-session choice waits. The alternative was a script declared to run on every page all the time. It might be slightly faster, but our code would then run on every page the user ever opens, and the prototype already met the 1-second limit without it.
- **One script, one mode at a time.** Warning, reminder, the "aborted" prompt and the corner timer live in one script, which shows at most one of them. `EXPERIENCE.md` says overlays never stack.
- **The overlay decides nothing.** The 10-second deadline is stored state, and the rules decide when it has passed. The overlay only displays it. A frozen or closed page can therefore never cause an abort.
- **The overlay gets its data in the message.** Injected scripts cannot read the extension's session storage. So each command carries what the overlay shows: deadline, building name, minutes.
- **Injection is awaited before the message.** Injection takes up to about 0.8 s. If the "show warning" message were sent before the script was ready, it would be lost.

## 7. Smaller decisions from the PRD review

The PRD review had left some findings for the architecture step. The group decided them as follows:

| Finding | Decision |
|---|---|
| Blocklist edited during a session | Checked only when a page is opened or a tab is switched to. Removing a site does not stop a running countdown. Deliberate self-bypass is accepted: the product targets the reflex, not determined evasion. |
| Settings changed during a session | Timer display and sound apply at once. Session and break length apply from the next one. |
| Changing the building pick when carried-over minutes already cover the new type | Buildings finish only when a session completes, never on a pick change. |
| Skill-tree stretch goal | No code now. One function decides which building types can be picked; the skill tree would plug in there. |
| Incognito | Not supported; the README says so. |
| Warning sound | Still the group's product decision. It is one setting. Dropping it means changing a default value, and nothing else. |

## 8. Review

The finished draft was checked by four independent reviewers before it was approved:

- **Input check:** do the PRD and UX documents land in the architecture?
- **Quality rubric:** is every dimension covered, and are the rules consistent?
- **Technology check:** is every technical claim confirmed against Chrome's current documentation?
- **Adversarial review:** can two parts follow every rule and still not fit together?

Their main findings, all fixed in the spine:

- A session started or resumed on an already open blocklisted page would never warn. Fixed by re-checking the active tab when a session starts or resumes (AD-19).
- A warning that spanned PC sleep would abort the session, although FR-7 says it should pause. Fixed by the tick order in AD-4.
- The list of rule events, the stored data shape and the overlay messages were named but not defined. Two people could have built them differently. Fixed with fixed lists and tables (AD-6, AD-18, AD-19, AD-20).
- The 30-second alarm limit was out of date. See section 4 for the correction.

The full reviews are in `reviews/`.

## 9. Stack

- **Extension:** plain JavaScript (ES modules), Manifest V3, no build step and no libraries. Tested on Chrome 158.
- **Tests:** Node 26 LTS with its built-in test runner. It needs no installed packages, which keeps the setup simple on every group member's PC.
