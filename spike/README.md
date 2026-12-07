# Technical prototype (spike)

This is a throwaway Chrome extension. It answers three open questions in the PRD (§8) before the architecture step:

| Question | What the spike tests |
|---|---|
| **Q2. Blocking feasibility** | Can the warning window appear over a blocklisted page within 1 second (FR-9, NFR-4)? This covers a new page, a route change inside a single-page app such as YouTube, and switching to an already open tab. |
| **Q5. Timer accuracy in MV3** | Does session timing stay correct even though Chrome stops the background script when it is idle, and Chrome alarms fire at most every 30 seconds? This includes demo mode, where 1 second counts as 1 minute (FR-20), and closing Chrome or putting the PC to sleep (FR-7). |
| **Q1. Warning sound** | Can the extension play a sound without the user clicking anything first? |

The design being tested:
- A session is stored as an end time on the clock, not as a counter that ticks down.
- A heartbeat alarm runs every 30 seconds. A gap longer than 45 seconds means Chrome was closed or the PC slept, and the session is pushed forward by that gap.
- The warning window is injected into the page when the page is committed, not after it has loaded.
- Sound is played from an offscreen document, a hidden extension page Chrome allows for playing audio.

This is not the product. The code will not be reused as it is.

> **Correction (2026-12-07, architecture step):** this README assumes Chrome's alarms can't fire sooner than 30 seconds in a packed extension. Chrome's current documentation says alarms fire at most once per second, with no difference between packed and unpacked extensions. The 30-second limit came from older copies of the documentation. So the caveat about tests 7 and 8 and the Q5 advice below are out of date. Demo-mode timing needs no extra mechanism. A packed-build check is in the product's manual test plan. See `.docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/`.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `spike/` folder.
3. Pin the extension and click its icon. The prototype tab opens. It shows the state, settings, measurements and a log.

## Test plan

Write the result in the table below. When you are done, click **Kopier logg som JSON** and save the log as `spike/results.json`.

| # | Scenario | Expected | Result |
|---|---|---|---|
| 1 | Session length 2 min. Start a session, then open `youtube.com` in a new tab. | The warning appears in under 1 s. Check «Fra navigering til varsel» under Målinger. | |
| 2 | Open YouTube again. Leave the site within 10 s (close the tab, go to another site, or switch tab). | The window disappears. The log shows `kept`, and the session keeps running. | |
| 3 | Open YouTube and wait 10 s. Then click «Start ny økt». | The log shows `abort` («countdown reached zero»). The window asks about a new session. After the click, a new 10 s countdown starts at once. | |
| 4 | Click «Avbryt økt», then the × button, each in a new session. | Each aborts at once. | |
| 5 | Open YouTube **before** starting a session. Start the session in another tab, then switch to the YouTube tab. | The warning appears when you switch (source `tab-switch`). | |
| 6 | With a warning showing on YouTube, click a video so the page changes route without reloading. | The countdown keeps running and does not restart. | |
| 7 | Session length 1 min. Close the prototype tab and do nothing until the session ends. | The log shows `complete` with source `alarm-end` and a delay. Note the delay. The end sound plays. | |
| 8 | Demo mode on, length 25 (25 s). Start, close the prototype tab, and wait. | Note the delay on `complete`. Is it close to 0, or near 30 s (Chrome's minimum alarm interval)? | |
| 9 | Demo mode, 25 s. Open YouTube and let it end while the warning countdown runs. | The warning window turns into the reminder window in place («Økta er ferdig»). | |
| 10 | After a finished session, open YouTube. Press Esc, then open YouTube again. Click «Ta pause». | The reminder appears with no countdown. Esc closes it. It comes back on the next visit. During the break, nothing is blocked. | |
| 11 | Session length 10 min. Start, close Chrome completely for 2 min, then open Chrome again. | The log shows `gap` of about 120 s, and the end time moved about 2 min later (FR-7). | |
| 12 | Session length 10 min. Start, put the PC to sleep for 2 min, then wake it. | Same as 11. | |
| 13 | Turn on «Lyd ved varsel» and open YouTube with no click on the page first. | Do you hear the tone? The log shows `sound: warning` with `running`. Compare with «AudioContext i innholdsskript» under Målinger. | |
| 14 | Turn on the computer's reduced-motion setting (Windows: Settings → Accessibility → Visual effects → Animation effects off) and open YouTube. | The countdown number changes without pulsing. | |

## What to decide from the results

- **Q2:** If the median time from navigation to warning is under 1000 ms and none of the overlays failed to load, FR-9 stands as written. Otherwise, try a content script declared at `document_start` before changing FR-9.
- **Q5:** Be careful with this result. Chrome does not enforce the 30-second minimum alarm interval on unpacked extensions, so tests 7 and 8 can look better than the published extension would. Treat the 30 s minimum as real for anything that ships. If `complete` in demo mode lands about 30 s late, the architecture needs a faster way to finish sessions in demo mode. One option is to let the open tab, or the overlay, finish the session from the stored end time. The end time itself is still correct.
- **Q1:** If the offscreen sound plays without a click, the warning sound is technically possible. Whether it should play is a product decision for the group.
