# Vedlegg: Prompter til Claude Code

Hentet fra lokale samtalelogger. Eldre logger var ikke lenger tilgjengelige. I promptene og svarene mine er «AI» endret til «KI». Studentnummeret er fjernet.

## Økt 1 – 16.11.2026 20:18

**Prompt** (16.11 20:18)

````text
continue
````

**Svar på spørsmål fra KI** (16.11 20:22)

````text
Spørsmål: FR-2 (Focus App PRD): the draft assumes session and break lengths are whole minutes from 1 to 120. Is that right?
Svar: Different limits
````

**Svar på spørsmål fra KI** (16.11 20:22)

````text
Spørsmål: FR-6: when a break ends, the draft assumes the end sound plays (if on) and nothing starts on its own. The user starts the next session from the extension. Is that right?
Svar: Keep as drafted
````

**Svar på spørsmål fra KI** (16.11 20:22)

````text
Spørsmål: D-2: the warning window has no close control, and 'Abort session' is the only way to dismiss it apart from leaving the site. The brief says closing the window aborts. Keep the deviation?
Svar: Follow the brief
````

**Svar på spørsmål fra KI** (16.11 20:22)

````text
Spørsmål: Should a running session be stoppable from the extension itself (outside the warning window)?
Svar: Yes, counts as abort
````

**Prompt** (16.11 20:23)

````text
1. minimum 10 minutes. max 240
2. alongside
````

**Prompt** (16.11 20:24)

````text
breaks 1 to 60 is fine
````

**Prompt** (16.11 20:26)

````text
add NFR-8, leave the tab choice to UX
````

**Prompt** (16.11 20:28)

````text
checklist plus the tough reviewer
````

**Svar på spørsmål fra KI** (16.11 20:35)

````text
Spørsmål: Tabs (FR-9/10, critical): the PRD doesn't say what triggers the warning when blocklisted sites sit in background tabs, are already open when a session starts, or several are open at once. Proposed rule: the warning appears only when a blocklisted site is in the tab you're looking at (including tabs opened earlier, as soon as you switch to them). One countdown at a time; 'leaving' means switching away from that tab or navigating it elsewhere. OK?
Svar: Yes, visible tab only
````

**Svar på spørsmål fra KI** (16.11 20:35)

````text
Spørsmål: Closing Chrome (FR-7, critical): closing Chrome during the 10-second countdown currently pauses the session instead of aborting it, which gives an easy way to dodge the penalty. What should happen?
Svar: Pause as now
````

**Svar på spørsmål fra KI** (16.11 20:35)

````text
Spørsmål: Timer runs out during the countdown (H-1): the session ends while the warning countdown is running (likely in the live demo with 25-second sessions). FR-4 says completed, FR-11 says aborted. Which wins?
Svar: Completed wins
````

**Svar på spørsmål fra KI** (16.11 20:35)

````text
Spørsmål: Break and pending choice (C-3): can the user start a new session from the extension during a break or while the end-of-session choice is waiting, and what happens to a break if Chrome closes?
Svar: Start anytime; break runs on
````

**Svar på spørsmål fra KI** (16.11 20:37)

````text
Spørsmål: Blocklist matching (FR-8, high): the defaults are brand names. Proposed rule: each entry is a domain, and it also matches its subdomains (youtube.com covers www.youtube.com and m.youtube.com). Defaults become youtube.com, tiktok.com, instagram.com, reddit.com. OK?
Svar: Domain + subdomains
````

**Svar på spørsmål fra KI** (16.11 20:37)

````text
Spørsmål: Demo mode switched mid-way (FR-19, high): what happens if demo mode is turned on or off while a session, break or pending choice is in progress?
Svar: Only when idle
````

**Svar på spørsmål fra KI** (16.11 20:37)

````text
Spørsmål: Leftover minutes (FR-15, high): a 240-minute session on a 60-minute building leaves 180 minutes over. Can one session finish several buildings in a row?
Svar: Yes, chain buildings
````

**Svar på spørsmål fra KI** (16.11 20:37)

````text
Spørsmål: Streak display (FR-17, high): read literally, the streak shows 0 every morning until the first session. Proposed: the streak stays at yesterday's value during today, and is reset only once a whole day has passed with no completed session. OK?
Svar: Yes, reset after a missed day
````

**Prompt** (16.11 20:38)

````text
a, go through the two findings
````

**Svar på spørsmål fra KI** (16.11 20:40)

````text
Spørsmål: Skill tree vs FR-16: the brief's stretch goal locks building types behind a skill tree, but FR-16 makes all five types available from the start. How should the PRD handle it?
Svar: Note it in FR-16
````

**Svar på spørsmål fra KI** (16.11 20:40)

````text
Spørsmål: SM-C1 counter-metric ('number of warnings should not be pushed up') can't be measured because nothing about warnings is stored. What should happen to it?
Svar: Reword as design rule
````

**Prompt** (16.11 20:40)

````text
continue with all of it
````

**Prompt** (16.11 20:43)

````text
push it when you're done
````

**Prompt** (16.11 20:45)

````text
start the UX with bmad-ux
````

**Prompt** (16.11 21:29)

````text
er filene pushet til github?
````

**Prompt** (16.11 21:31)

````text
avslutter for i kveld
````

## Økt 2 – 30.11.2026 20:41

**Prompt** (30.11 20:41)

````text
continue
````

**Svar på spørsmål fra KI** (30.11 20:50)

````text
Spørsmål: Which sources should the FocusApp UX build on? (Candidates found in .docs/planning-artifacts: brief, teacher feedback, PRD 2026-11-05, old PRD 2026-09-15.)
Svar: PRD 2026-11-05 (final)
````

**Svar på spørsmål fra KI** (30.11 20:50)

````text
Spørsmål: What's at stake with this UX work? Last session's guess was a graded course project where design counts for 10%.
Svar: Graded course project (Recommended)
````

**Svar på spørsmål fra KI** (30.11 20:50)

````text
Spørsmål: How do you want to work through the UX?
Svar: Coaching path
````

**Prompt** (30.11 21:57)

````text
push to github
````

## Økt 3 – 06.12.2026 12:20

**Prompt** (06.12 12:20)

````text
hvor langt har vi kommet?
````

**Prompt** (06.12 19:28)

````text
hvor ligger prd'en på github?
````

**Prompt** (06.12 19:29)

````text
lag en pull request til main
````

**Prompt** (06.12 19:32)

````text
hvordan har du klart å pushe tidligere?
````

**Prompt** (06.12 19:33)

````text
push
````

**Prompt** (06.12 19:35)

````text
ser ingen "create a pull request"
````

**Prompt** (06.12 19:37)

````text
da har jeg logget inn og trykket på create pull request
````

**Prompt** (06.12 19:38)

````text
push
````

**Prompt** (06.12 19:49)

````text
hvordan slår man den sammen?
````

**Prompt** (06.12 19:52)

````text
slått sammen nå
````

**Prompt** (06.12 19:53)

````text
ja
````

**Prompt** (06.12 20:01)

````text
Set up Impeccable for me by running this and following the steps it prints: curl -fsSL https://impeccable.style/prompts/agent-setup.md
````

**Prompt** (06.12 20:21)

````text
fortsett ved bruk av impaccable
````

**Svar på spørsmål fra KI** (06.12 22:34)

````text
Spørsmål: Hvilket språk skal brukergrensesnittet i Focus App ha (knapper, varselvindu, meldinger)? PRD-en bestemmer det ikke.
Svar: Norsk (bokmål)
````

**Svar på spørsmål fra KI** (06.12 22:34)

````text
Spørsmål: Hva skal utvidelsen bygges med? Prosjektet har ingen kode ennå, og arkitekturen er ikke bestemt.
Svar: Ren HTML/CSS/JS
````

**Svar på spørsmål fra KI** (06.12 22:34)

````text
Spørsmål: Impeccable vil ha PRODUCT.md og DESIGN.md i roten av prosjektet. BMAD-økten har DESIGN.md og EXPERIENCE.md i UX-mappa. Hvor skal den gjeldende versjonen ligge?
Svar: Rot + kopi til UX-mappa
````

**Svar på spørsmål fra KI** (06.12 22:36)

````text
Spørsmål: Hvilken flate skal vi designe først? Den setter den visuelle verdenen som de andre arver.
Svar: Hovedvisningen (Recommended)
````

**Svar på spørsmål fra KI** (06.12 22:36)

````text
Spørsmål: Hvor skal hovedvisningen ligge (PRD-ens åpne spørsmål 4)?
Svar: Én fane
````

**Svar på spørsmål fra KI** (06.12 22:36)

````text
Spørsmål: Hva ville fått et pent resultat til å føles feil for Focus App? Velg alt som passer.
Svar: Barnslig / mobilspill, Straffende / stressende, Kjedelig / produktivitetsverktøy, For mye å lese
````

**Svar på spørsmål fra KI** (06.12 22:52)

````text
Spørsmål: Hva slags spillfølelse vil du ha i Focus App?
Svar: Byggespill / city builder
````

**Svar på spørsmål fra KI** (06.12 22:52)

````text
Spørsmål: Gjelder fortsatt «ikke mobilspill», altså ingen glitter, mynter eller belønningsspam (PRD-en forbyr også valuta)?
Svar: Ja, det gjelder
````

**Prompt** (06.12 22:55)

````text
where is the new mockups?
````

**Prompt** (06.12 22:57)

````text
da har jeg valgt
````

**Prompt** (06.12 23:07)

````text
Ser bra ut, navnene er fine. Ønsker også at det legges til ett bygg til, brygge, den skal plasseres nært vannet, og landbrikkene vil ikke dekkebrygge når øya bokser videre
````

**Svar på spørsmål fra KI** (06.12 23:07)

````text
Spørsmål: Hvor mange fokusminutter skal brygga kreve? PRD-en har i dag fem byggtyper (60–300 min), så dette blir en sjette type og et avvik fra PRD-en som må føres inn der.
Svar: 360 min
````

**Prompt** (06.12 23:14)

````text
ja, commit og push
````

**Prompt** (06.12 23:16)

````text
avslutt økt
````

## Økt 4 – 07.12.2026 18:23

**Prompt** (07.12 18:23)

````text
continue
````

**Svar på spørsmål fra KI** (07.12 18:25)

````text
Spørsmål: When a session ends while the Focus App tab is in the background, what should signal it (besides the optional sound)? The PRD says that with the sound off and the timer hidden, nothing should interrupt.
Svar: Tab title only (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:25)

````text
Spørsmål: The warning window's 10-second countdown 'blinks red' (FR-9). How should the blinking behave, given photosensitivity and reduced motion?
Svar: Slow pulse, steady if reduced (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:25)

````text
Spørsmål: Where does demo mode live? It must be 'out of the way' and can be switched only when no session, break or end-of-session choice is in progress (FR-19).
Svar: Bottom of Innstillinger (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:25)

````text
Spørsmål: What should the corner timer (the default timer display) contain, and what happens when you click it?
Svar: Countdown only, click opens tab (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:26)

````text
Spørsmål: In the warning window, both the close button and «Avbryt økt» abort the session at once. What should happen with keyboard focus and Escape when the window appears?
Svar: Focus on message, Esc ignored (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:26)

````text
Spørsmål: What does the full-screen timer (meant for a second monitor) show?
Svar: Island + big countdown (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:26)

````text
Spørsmål: How does adding a site to the blocklist work?
Svar: Forgiving input (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:26)

````text
Spørsmål: How are changes in Innstillinger (lengths, timer display, sound) saved?
Svar: Instantly, quiet confirm (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:28)

````text
Spørsmål: Demo mode has no journey in the PRD, only SM-3, which is a live demo at the presentation. Who runs it, and how? I'll write it as a key flow.
Svar: Examiner on their own
````

**Svar på spørsmål fra KI** (07.12 18:28)

````text
Spørsmål: When Chrome reopens and a paused session resumes automatically (FR-7), should the user be told?
Svar: Quiet note in HUD (Recommended)
````

**Prompt** (07.12 18:31)

````text
yes
````

**Svar på spørsmål fra KI** (07.12 18:32)

````text
Spørsmål: Full-screen timer window (FR-3): what happens when you close it during a session?
Svar: Only hides the timer (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:32)

````text
Spørsmål: Reminder window (after a completed session, before the choice): what do Esc and the close button do?
Svar: Close; returns on next site (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:32)

````text
Spørsmål: What should the tab title show while a session runs?
Svar: Countdown (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:32)

````text
Spørsmål: How should a screen reader announce the warning window's 10-second countdown?
Svar: At 10, 5 and 0 s (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:40)

````text
Spørsmål: Warning window message while the countdown runs (heading + line):
Svar: «Økta di pågår»
````

**Svar på spørsmål fra KI** (07.12 18:40)

````text
Spørsmål: Wording after an abort (the window stays and asks about a new session):
Svar: «Økta ble avbrutt» (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:40)

````text
Spørsmål: Empty blocklist and locked demo switch: keep the proposed wording?
Svar: Keep both (Recommended)
````

**Prompt** (07.12 18:42)

````text
commit it first, then start finalize
````

**Svar på spørsmål fra KI** (07.12 18:43)

````text
Spørsmål: Run review subagents on DESIGN.md + EXPERIENCE.md before finishing? They run in parallel and cost tokens.
Svar: Rubric walker (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:43)

````text
Spørsmål: Which surfaces should get mockups now? Only the main view has one. Mocks would be built with Impeccable in the Fjordbygda world, then DESIGN.md is extended with their components.
Svar: Warning + reminder window (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:44)

````text
Spørsmål: Should the warning window show what's at stake: the building under construction and the minutes this session would add?
Svar: Small, factual (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:44)

````text
Spørsmål: How hard should the warning window feel against the page behind it?
Svar: Firm but calm (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:49)

````text
Spørsmål: If Ida leaves a blocklisted tab within the 10 seconds and later switches back to it, what happens? This decides whether flipping tabs every 9 seconds is a loophole.
Svar: New 10 s countdown (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:49)

````text
Spørsmål: FR-15: one session can finish more than one building (carried-over minutes). How should Byen show that?
Svar: All outlined, HUD counts (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:49)

````text
Spørsmål: FR-19 locks the demo switch while an end-of-session choice is waiting, so the examiner in Flow 5 must pick «Ta pause» and wait 5 s before turning demo mode off. Keep that?
Svar: Keep PRD lock (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:49)

````text
Spørsmål: The two spec files use different names for the visual world: EXPERIENCE.md says «Fjordbygda», DESIGN.md says «The Fjord Island». Which should both use?
Svar: Fjordbygda (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:51)

````text
Spørsmål: How should Impeccable's documenter update DESIGN.md (root, then copied to the UX folder) with the new warning-window components and the rubric's DESIGN.md findings (warning colour, contrast targets, «Fjordbygda» name, canonical heading names, mock links, pending surfaces)?
Svar: Merge (Recommended)
````

**Svar på spørsmål fra KI** (07.12 18:55)

````text
Spørsmål: The last finalize step is a prose and structure polish of DESIGN.md + EXPERIENCE.md with bmad-review, which runs two more review subagents. Run it before marking both files final?
Svar: Skip, finalize now (Recommended)
````

**Prompt** (07.12 19:01)

````text
/compact husk hva vi har gjort
````

**Prompt** (07.12 19:02)

````text
/bmad-help
````

**Prompt** (07.12 19:45)

````text
yes
````

**Svar på spørsmål fra KI** (07.12 19:46)

````text
Spørsmål: Six building types conflicts with the brief ("five building types") and the PRD's earlier decision (five types, 1–5 hours). I plan to record Brygge as deviation D-4 in §1.1 with a reason. What is the reason to give the examiner?
Svar: Visual variety
````

**Svar på spørsmål fra KI** (07.12 19:46)

````text
Spørsmål: FR-9 says the countdown is "blinking red". The UX documents chose one soft pulse per second, and a steady countdown under reduced motion. Bring the PRD wording in line too?
Svar: Yes, align (Recommended)
````

**Prompt** (07.12 19:48)

````text
continue with next step
````

**Prompt** (07.12 19:57)

````text
what is next?
````

**Prompt** (07.12 20:37)

````text
commit
````

**Prompt** (07.12 20:37)

````text
yes, heard the sound and pulsing stopped
````

**Prompt** (07.12 20:43)

````text
architecture/technology.md is something the teacher gave us to use if we wanted to. Should i use it?
````

**Prompt** (07.12 20:44)

````text
yes, move it and commit
````

**Prompt** (07.12 20:45)

````text
yes run bmad-architectuer in a fresh session
````

**Prompt** (07.12 20:46)

````text
it is the groups decision
````

**Prompt** (07.12 20:46)

````text
bmad-help
````

**Prompt** (07.12 20:47)

````text
/compact husk hva vi har gjort
````

**Prompt** (07.12 20:52)

````text
kjør bmad-architecture
````

**Svar på spørsmål fra KI** (07.12 20:56)

````text
Spørsmål: How should we work through the Focus App architecture?
Svar: Coaching (Recommended)
````

**Svar på spørsmål fra KI** (07.12 20:56)

````text
Spørsmål: Who reads the architecture besides the build step? Is the architecture document the only thing you need?
Svar: Document + course hand-in
````

**Prompt** (07.12 21:04)

````text
A
````

**Prompt** (07.12 21:05)

````text
A
````

**Prompt** (07.12 21:08)

````text
1. 0
2. keep progress until reset
````

**Prompt** (07.12 21:08)

````text
A
````

**Prompt** (07.12 21:10)

````text
A
````

**Prompt** (07.12 21:11)

````text
accept
````

**Svar på spørsmål fra KI** (07.12 21:18)

````text
Spørsmål: Chrome's current docs say alarms can fire 1 second out, not 30 seconds as I told you earlier. Given that, what should we do about demo-mode timing (Decision 2, AD-5)?
Svar: Drop keep-awake (Recommended)
````

**Svar på spørsmål fra KI** (07.12 21:18)

````text
Spørsmål: The 30-second claim also appears in PRD §8 Q5 and spike/README.md. Should I correct them as part of this run?
Svar: Yes, correct both (Recommended)
````

**Svar på spørsmål fra KI** (07.12 21:37)

````text
Spørsmål: For the course hand-in, what format should the write-up with the reasons be?
Svar: Markdown document (Recommended)
````

**Svar på spørsmål fra KI** (07.12 21:37)

````text
Spørsmål: Your demo-mode answers (the demo streak shows 0; the demo city keeps its progress until a reset button is pressed) aren't in the PRD or EXPERIENCE.md yet. Add them?
Svar: Yes, add to both (Recommended)
````

**Prompt** (07.12 21:41)

````text
commit
````

**Prompt** (07.12 21:42)

````text
push
````

## Økt 5 – 07.12.2026 22:23

**Prompt** (07.12 22:23)

````text
/bmad-help
````

**Prompt** (07.12 22:24)

````text
start epics and stories
````

**Prompt** (07.12 22:25)

````text
looks good
````

**Prompt** (07.12 22:33)

````text
1. Keep it.
2. optinal final epic
3. ok
````

**Prompt** (07.12 22:37)

````text
ser bra ut, bruk subagenter
````

**Prompt** (07.12 22:49)

````text
i accept a-f
````

**Prompt** (07.12 23:20)

````text
continye
````

**Prompt** (07.12 23:23)

````text
update the three small updates
````

**Prompt** (07.12 23:24)

````text
commit and push
````

**Prompt** (07.12 23:25)

````text
/bmad-help
````

## Økt 6 – 08.12.2026 18:10

**Prompt** (08.12 18:10)

````text
bmad-help
````

**Prompt** (08.12 18:24)

````text
fix the project_name in the config first
````

**Prompt** (08.12 18:28)

````text
commit the config changes
````

**Prompt** (08.12 18:28)

````text
push it
````

## Økt 7 – 08.12.2026 18:30

**Prompt** (08.12 18:30)

````text
bmad-help
````

**Prompt** (08.12 18:30)

````text
start splint planning
````

**Prompt** (08.12 18:34)

````text
commit sprint-status.yaml and push
````

**Prompt** (08.12 18:37)

````text
Jeg ønsker å bruke goal kommandoen for å gjennomføre alle epics og stories autonomisk uten human in the loop. men før vi kan gjøre det, må vi klargjøre hva jeg må gjøre i forkan, blandt annet sørge for at nødvendig cli programmer er på plass. lag en liste over hva jeg må gjøre, slik at du kan gjennonføre alle stories automatisk (du skal da bruke sub agenter for hver story)
````

**Prompt** (08.12 18:40)

````text
ja, lag grenen og allowlisten
````

**Prompt** (08.12 18:42)

````text
1. Gjør det du mener er best
2. ok
3. ok
````

**Prompt** (08.12 18:44)

````text
kjør en epic per goal
````

**Prompt** (08.12 18:52)

````text
hvilke cli programmer anbefaler du?
````

**Prompt** (08.12 18:54)

````text
installer github cli
````

**Prompt** (08.12 18:56)

````text
<bash-input> gh auth login</bash-input>
````

**Prompt** (08.12 18:56)

````text
<bash-stdout></bash-stdout><bash-stderr>/usr/bin/bash: line 2: gh: command not found
</bash-stderr>
````

**Prompt** (08.12 18:57)

````text
<bash-input>quit</bash-input>
````

**Prompt** (08.12 18:57)

````text
<bash-stdout></bash-stdout><bash-stderr>/usr/bin/bash: line 2: quit: command not found
</bash-stderr>
````

## Økt 8 – 08.12.2026 18:57

**Prompt** (08.12 18:57)

````text
<bash-input>  "/c/Program Files/GitHub CLI/gh.exe" auth login --hostname github.com --git-protocol https --web</bash-input>
````

**Prompt** (08.12 18:57)

````text
<bash-stdout></bash-stdout><bash-stderr>/usr/bin/bash: line 2:  : command not found
</bash-stderr>
````

**Prompt** (08.12 18:58)

````text
continue
````

**Prompt** (08.12 19:10)

````text
/compact husk hva vi har gjort og hva vi skal ghøre
````

**Prompt** (08.12 19:12)

````text
bmad-help
````

**Prompt** (08.12 19:28)

````text
commit og push
````

**Prompt** (08.12 19:31)

````text
<bash-input> git push -u origin focusapp-v1</bash-input>
````

**Prompt** (08.12 19:31)

````text
<bash-stdout>remote: 
remote: Create a pull request for 'focusapp-v1' on GitHub by visiting:        
remote:      https://github.com/IBE160-2026/G60-smevoll/pull/new/focusapp-v1        
remote: 
To https://github.com/IBE160-2026/G60-smevoll.git
 * [new branch]      focusapp-v1 -&gt; focusapp-v1
branch 'focusapp-v1' set up to track 'origin/focusapp-v1'.</bash-stdout><bash-stderr></bash-stderr>
````

**Prompt** (08.12 19:32)

````text
forklar /goal
````

**Prompt** (08.12 19:37)

````text
start autonom kjøring med /goal fra story 1.1
````

**Prompt** (08.12 19:38)

````text
<pasted_content id="0687">
/goal Run the stories in .docs/implementation-artifacts/sprint-status.yaml in order, starting from 1-1, for epics 1–5 (epic 6 left out). Per story: start a fresh subagent that runs the bmad-build-auto skill for exactly that story, using the UI texts in the story as written. When the story is done, the orchestrator (not the subagent) marks it done in sprint-status.yaml and commits locally on focusapp-v1 with a message naming the story; show `git log --oneline -1` in the output. When an epic is finished, write a session log for that epic with the sesjonslogg skill. In 5-4, leave the demo timing and the v1.0.0 tag to Bjørnar and note it as an open item. The goal is met when every story in epics 1–5 is done in sprint-status.yaml and that is shown by printing the file's development_status in the output. Stop right away (the goal counts as finished) if a story ends as blocked: mark it blocked, give the reason, and write a session log. Stop anyway after 60 turns.
</pasted_content id="0687">
````

## Økt 9 – 09.12.2026 06:22

**Prompt** (09.12 06:22)

````text
/bmad-help
````

**Prompt** (09.12 16:53)

````text
yes, resume bmad-build
````

**Prompt** (09.12 18:06)

````text
push it
````

**Prompt** (09.12 18:06)

````text
<bash-input>git push</bash-input>
````

**Prompt** (09.12 18:06)

````text
<bash-stdout>To https://github.com/IBE160-2026/G60-smevoll.git
   f0ca9cd..0bc5119  focusapp-v1 -&gt; focusapp-v1</bash-stdout><bash-stderr></bash-stderr>
````

**Prompt** (09.12 18:19)

````text
/bmad-help
````

**Prompt** (09.12 18:23)

````text
yes, build story 2.7
````

**Prompt** (09.12 18:26)

````text
/compact husk hva vi holder på med
````

**Prompt** (09.12 18:36)

````text
/bmad-help
````

**Prompt** (09.12 18:37)

````text
keep, approve and continue
````

**Prompt** (09.12 18:49)

````text
start story2.8
````

**Prompt** (09.12 19:02)

````text
keep it whole
````

**Prompt** (09.12 19:03)

````text
approve and continue
````

**Prompt** (09.12 19:24)

````text
do as you recomend
````

**Prompt** (09.12 19:48)

````text
is it ok to compact now?
````

**Prompt** (09.12 19:48)

````text
can i also clear?
````

## Økt 10 – 09.12.2026 19:49

**Prompt** (09.12 19:49)

````text
/bmad-help
````

**Prompt** (09.12 19:51)

````text
run the manual chrome test
````

**Prompt** (09.12 19:52)

````text
1. how do i turn on claude in chrome?
````

**Prompt** (09.12 19:56)

````text
/chrome
````

**Prompt** (09.12 19:56)

````text
claude --chrome
````

## Økt 11 – 09.12.2026 19:56

**Prompt** (09.12 19:56)

````text
claude --chrome
````

## Økt 12 – 09.12.2026 19:58

**Prompt** (09.12 19:58)

````text
/bmad-help
````

**Prompt** (09.12 20:00)

````text
continue with next required step
````

**Svar på spørsmål fra KI** (09.12 20:08)

````text
Spørsmål: The story 3.1 spec (island: all six building forms, placement rules, Brygge piers, thumbnail, overlay parity tests, manual test plan) is about 2,100 tokens, above the 1,600 guideline. Larger specs risk the implementer losing detail. Split it or keep it whole?
Svar: Keep full spec (Recommended)
````

**Svar på spørsmål fra KI** (09.12 20:08)

````text
Spørsmål: Spec for story 3.1: .docs/implementation-artifacts/spec-3-1-all-six-buildings-on-the-island.md. One choice of mine you may want to check: extra Nausts and Fyrs go on ordinary grass slots once the two shore tiles and the rock are taken, and extra Bryggas go on the first free edge tile that has open water next to it. How do you want to proceed?
Svar: Approve and continue
````

**Svar på spørsmål fra KI** (09.12 20:37)

````text
Spørsmål: Review of story 3.1 found a depth bug in the Brygge (pier). Today all piers are drawn last, on top of everything. That stops land behind a pier from covering it, but a pier also paints over trees, buildings and tiles standing in front of it. Example: the 3rd Brygge lands near the island centre and covers the tile below it. How should piers be layered?
Svar: Depth-sorted (Recommended)
````

**Svar på spørsmål fra KI** (09.12 20:37)

````text
Spørsmål: A pier can't line up with water straight above or below its tile in this slanted view, so it ends up on a diagonal across the tile edge. Today that happens for the 2nd Brygge (sand tile [0,2] with water [0,3]) and for some fallback spots. What should happen?
Svar: Diagonal water only (Recommended)
````

**Prompt** (09.12 22:01)

````text
push
````

**Prompt** (09.12 22:02)

````text
add permission
````

**Svar på spørsmål fra KI** (09.12 22:02)

````text
Spørsmål: The shared project settings (.claude/settings.json, committed for the whole group) explicitly deny `git push`. A deny rule always wins over an allow, so a personal allow in settings.local.json won't work — the deny itself has to change. What do you want?
Svar: Change shared deny to ask
````

**Prompt** (09.12 22:03)

````text
is it safe to clear?
````

## Økt 13 – 09.12.2026 22:04

**Prompt** (09.12 22:04)

````text
bmad-help
````

**Prompt** (09.12 22:06)

````text
/goal continue with required steps, use agents so you dont fill up context
````

**Prompt** (10.12 06:25)

````text
bmad-walkthrough
````

**Prompt** (10.12 06:34)

````text
start with the oldest and go in order
````

**Prompt** (10.12 16:52)

````text
1. ends quietly
2. yes
````

**Prompt** (10.12 16:54)

````text
next
````

**Prompt** (10.12 16:56)

````text
how do i test the site?
````

**Prompt** (10.12 17:03)

````text
det funker gå videre
````

**Prompt** (10.12 17:08)

````text
next
````

**Prompt** (10.12 17:10)

````text
next
````

**Prompt** (10.12 17:14)

````text
closing with x closes on both sites.
````

**Prompt** (10.12 17:16)

````text
number 1 is what happened, and is what i want
````

**Prompt** (10.12 17:17)

````text
dont change, approve everytghing
````

**Prompt** (10.12 17:19)

````text
push
````

**Prompt** (10.12 17:19)

````text
is it safe to clear?
````

## Økt 14 – 10.12.2026 17:20

**Prompt** (10.12 17:20)

````text
/bmad-help
````

**Prompt** (10.12 17:37)

````text
show me step by step what i need to do
````

**Prompt** (10.12 17:56)

````text
Det er alt for mange manuelle tester, har ikke mulighet til å teste
````

**Prompt** (10.12 17:59)

````text
ja, legg til og marker resten som ikke kjørt og legg til begrunnelse
````

**Prompt** (10.12 18:43)

````text
Da har jeg gjort alle manuelle testene og notert i tabellen. Det er ingen pauseknapp nar man er i en aktiv økt, fjern dette fra prd-en
````

**Prompt** (10.12 18:46)

````text
jeg har lagret
````

**Prompt** (10.12 18:55)

````text
hvordan gjør jeg dette?  Åpne konsollen til service workeren («Inspiser visninger: service worker») og lim inn:
   chrome.storage.onChanged.addListener((c) => { if (c.phase) console.log(Date.now(), c.phase.newValue); });
````

**Prompt** (10.12 18:56)

````text
får feilmeldingen: Warning: Don’t paste code into the DevTools Console that you don’t understand or haven’t reviewed yourself. This could allow attackers to steal your identity or take control of your computer. Type "allow pasting" below and press Enter to allow pasting.
````

**Prompt** (10.12 18:58)

````text
<pasted_content id="3fb0">
1796925470288 'running'
VM69:1 1796925495298 'choice'
VM69:1 1796925497375 'break'
VM69:1 1796925502388 'idle'
</pasted_content id="3fb0">
````

**Prompt** (10.12 19:00)

````text
da er testen ferdig
````

**Prompt** (10.12 19:00)

````text
commit og pusj
````

**Prompt** (10.12 19:02)

````text
is it safe to clear?
````

## Økt 15 – 10.12.2026 19:03

**Prompt** (10.12 19:03)

````text
Read issues.md and the roeyktest-v1 log, then create the PR from focusapp-v1 to main.
````

**Prompt** (10.12 19:05)

````text
Skriv det som avvik at alle teste ikke er gjort, begrunn med at det er alt for mange tester å utføre manuelt i et KI kurs
````

**Prompt** (10.12 19:07)

````text
ja push
````

**Prompt** (10.12 19:07)

````text
burde PR-en slås sammen?
````

**Prompt** (10.12 19:09)

````text
slå sammen
````

**Prompt** (10.12 19:09)

````text
git checkout main && git pull
git tag -a v1.0.0 -m "Focus App v1.0.0 (SCHEMA_VERSION 1)" && git push origin v1.0.0
````

**Prompt** (10.12 19:10)

````text
<bash-input> git checkout main && git pull
! git tag -a v1.0.0 -m "Focus App v1.0.0 (SCHEMA_VERSION 1)" && git push origin v1.0.0</bash-input>
````

**Prompt** (10.12 19:10)

````text
<bash-stdout></bash-stdout><bash-stderr>Switched to branch 'main'
Your branch is up to date with 'origin/main'.
From https://github.com/IBE160-2026/G60-smevoll
   5603873..ff2b342  main       -&gt; origin/main
Updating 5603873..ff2b342
Fast-forward
 .claude/agents/impeccable-asset-producer.md        |    46 +
 .claude/agents/impeccable-documenter.md            |    28 +
 .claude/agents/impeccable-finish-reviewer.md       |    43 +
 .claude/agents/impeccable-manual-edit-applier.md   |    97 +
 .claude/agents/impeccable-motion-reviewer.md       |    34 +
 .claude/settings.json                              |    47 +
 .claude/skills/impeccable/SKILL.md                 |    90 +
 .claude/skills/impeccable/reference/adapt.md       |   318 +
 .../skills/impeccable/reference/adapt.native.md    |    58 +
 .claude/skills/impeccable/reference/android.md     |    46 +
 .claude/skills/impeccable/reference/animate.md     |   106 +
 .claude/skills/impeccable/reference/audit.md       |   160 +
 .../skills/impeccable/reference/audit.native.md    |   153 +
 .claude/skills/impeccable/reference/bolder.md      |    33 +
 .claude/skills/impeccable/reference/clarify.md     |    94 +
 .claude/skills/impeccable/reference/colorize.md    |    86 +
 .../impeccable/reference/component-review.md       |    63 +
 .claude/skills/impeccable/reference/craft-floor.md |    44 +
 .claude/skills/impeccable/reference/craft.md       |     5 +
 .../skills/impeccable/reference/critique-rubric.md |   496 +
 .claude/skills/impeccable/reference/critique.md    |   338 +
 .../reference/degraded/asset-producer.md           |    42 +
 .../impeccable/reference/degraded/documenter.md    |    24 +
 .../reference/degraded/finish-reviewer.md          |    38 +
 .../reference/degraded/manual-edit-applier.md      |    93 +
 .../reference/degraded/motion-reviewer.md          |    29 +
 .claude/skills/impeccable/reference/delight.md     |    70 +
 .claude/skills/impeccable/reference/distill.md     |   111 +
 .claude/skills/impeccable/reference/doctor.md      |    58 +
 .claude/skills/impeccable/reference/document.md    |   418 +
 .claude/skills/impeccable/reference/extract.md     |    69 +
 .claude/skills/impeccable/reference/foundations.md |    51 +
 .claude/skills/impeccable/reference/generate.md    |   101 +
 .claude/skills/impeccable/reference/harden.md      |   362 +
 .claude/skills/impeccable/reference/hooks.md       |   120 +
 .claude/skills/impeccable/reference/init.md        |   135 +
 .claude/skills/impeccable/reference/ios.md         |    51 +
 .claude/skills/impeccable/reference/layout.md      |    84 +
 .claude/skills/impeccable/reference/live-setup.md  |   104 +
 .claude/skills/impeccable/reference/live.md        |   343 +
 .../skills/impeccable/reference/mode-operate.md    |    21 +
 .../skills/impeccable/reference/mode-persuade.md   |    19 +
 .claude/skills/impeccable/reference/mode-read.md   |    21 +
 .../skills/impeccable/reference/new-work-comp.md   |    24 +
 .../skills/impeccable/reference/new-work-world.md  |    20 +
 .claude/skills/impeccable/reference/new-work.md    |   125 +
 .claude/skills/impeccable/reference/onboard.md     |   235 +
 .claude/skills/impeccable/reference/operate.md     |    61 +
 .claude/skills/impeccable/reference/optimize.md    |   257 +
 .claude/skills/impeccable/reference/overdrive.md   |   127 +
 .claude/skills/impeccable/reference/polish.md      |   105 +
 .claude/skills/impeccable/reference/quieter.md     |    99 +
 .claude/skills/impeccable/reference/region-map.md  |    26 +
 .claude/skills/impeccable/reference/routing.md     |    24 +
 .claude/skills/impeccable/reference/shape.md       |    59 +
 .claude/skills/impeccable/reference/typeset.md     |    96 +
 .claude/skills/impeccable/reference/visualize.md   |    47 +
 .claude/skills/impeccable/scripts/VERSION          |     1 +
 .../impeccable/scripts/command-metadata.json       |    98 +
 .../scripts/data/font-index-failures.json          |   121 +
 .../skills/impeccable/scripts/data/font-index.json |     1 +
 .../skills/impeccable/scripts/engine-checksums.txt |     9 +
 .claude/skills/impeccable/scripts/impeccable       |   347 +
 .claude/skills/impeccable/scripts/impeccable.cmd   |   383 +
 .../skills/impeccable/scripts/live-browser-dom.js  |   320 +
 .../impeccable/scripts/live-browser-ignores.js     |   246 +
 .../impeccable/scripts/live-browser-session.js     |   183 +
 .claude/skills/impeccable/scripts/live-browser.js  | 13930 +++++++++++++++++++
 .../impeccable/scripts/modern-screenshot.umd.js    |    14 +
 .docs/implementation-artifacts/deferred-work.md    |    15 +
 .docs/implementation-artifacts/epic-1-context.md   |    60 +
 .docs/implementation-artifacts/epic-2-context.md   |    59 +
 .docs/implementation-artifacts/epic-3-context.md   |    55 +
 .docs/implementation-artifacts/epic-4-context.md   |    50 +
 .docs/implementation-artifacts/epic-5-context.md   |    48 +
 .../spec-1-1-install-and-open-the-focus-app-tab.md |   168 +
 .../spec-1-2-session-rules-in-the-core-reducer.md  |   151 +
 ...he-service-worker-runs-sessions-in-real-time.md |   178 +
 ...yen-s-frame-tokens-fonts-buttons-and-top-bar.md |   181 +
 .../spec-1-5-byen-hud-start-stop-and-choose.md     |   173 +
 ...e-island-with-the-stabbur-under-construction.md |   174 +
 .../spec-1-7-the-end-of-session-sound.md           |   149 +
 ...he-session-survives-chrome-closing-and-sleep.md |   164 +
 .../spec-2-1-edit-the-blocklist.md                 |   180 +
 ...-blocked-sites-are-detected-during-a-session.md |   198 +
 ...c-2-3-the-warning-window-over-a-blocked-page.md |   155 +
 ...ng-vignette-and-narrow-layout-of-the-warning.md |   139 +
 .../spec-2-5-leave-the-site-to-keep-the-session.md |   167 +
 .../spec-2-6-abort-and-offer-a-new-session.md      |   121 +
 ...he-reminder-window-after-a-completed-session.md |   151 +
 .../spec-2-8-blocking-holds-up-at-the-edges.md     |   163 +
 .../spec-3-1-all-six-buildings-on-the-island.md    |   157 +
 .../spec-3-2-pick-the-next-building.md             |   133 +
 ...3-3-a-finished-building-stands-on-the-island.md |   123 +
 .../spec-3-4-the-streak.md                         |   116 +
 .../spec-4-1-set-session-and-break-lengths.md      |   110 +
 .../spec-4-2-sound-switches.md                     |   107 +
 .../spec-4-3-the-corner-timer.md                   |   111 +
 .../spec-4-4-the-full-screen-timer-window.md       |   109 +
 ...mo-time-and-a-separate-demo-city-in-the-core.md |   104 +
 .../spec-5-2-demo-mode-in-the-app.md               |   106 +
 ...-stored-state-survives-updates-after-hand-in.md |   127 +
 .../spec-5-4-ready-to-hand-in.md                   |   111 +
 .docs/implementation-artifacts/sprint-status.yaml  |    84 +
 .../architecture-FocusApp-2026-12-07/.memlog.md    |    65 +
 .../ARCHITECTURE-SPINE.md                          |   431 +
 .../architecture-rationale.md                      |   145 +
 .../reviews/reconcile-inputs.md                    |   139 +
 .../reviews/review-adversarial.md                  |   239 +
 .../reviews/review-rubric.md                       |   173 +
 .../reviews/review-verification.md                 |   158 +
 .docs/planning-artifacts/epics.md                  |  1617 +++
 .../prds/prd-FocusApp-2026-11-05/.memlog.md        |    10 +-
 .../prds/prd-FocusApp-2026-11-05/prd.md            |    53 +-
 .../surfaces/mockups-hovedvisning-html.md          |    28 +
 .../surfaces/mockups-varselvindu-html.md           |    28 +
 .../ux-designs/ux-FocusApp-2026-11-16/.memlog.md   |    38 +-
 .../ux-designs/ux-FocusApp-2026-11-16/DESIGN.md    |   354 +-
 .../ux-FocusApp-2026-11-16/EXPERIENCE.md           |   204 +-
 .../mockups/fonts/familjen-grotesk-latin-ext.woff2 |   Bin 0 -&gt; 15532 bytes
 .../mockups/fonts/familjen-grotesk-latin.woff2     |   Bin 0 -&gt; 18884 bytes
 .../mockups/hovedvisning.html                      |   406 +
 .../mockups/varselvindu.html                       |   280 +
 .../ux-FocusApp-2026-11-16/review-rubric.md        |    93 +
 .../technology-website-v2.md}                      |     2 +
 .gitignore                                         |     7 +
 .impeccable/config.json                            |    16 +
 .impeccable/design.json                            |   736 +
 .../970-2026-12-10-18-00-58-roeyktest-v1.md        |    67 +
 ...-2026-12-10-17-18-20-menneskelig-gjennomgang.md |    21 +
 ...2026-12-10-03-37-03-epic-3-5-autonom-kjoring.md |    27 +
 ...2-10-03-36-22-story-5-4-klar-til-innlevering.md |    27 +
 ...-5-3-lagret-tilstand-overlever-oppdateringer.md |    23 +
 ...6-12-10-03-18-44-story-5-2-demomodus-i-appen.md |    23 +
 ...6-12-10-03-11-14-story-5-1-demotid-og-demoby.md |    24 +
 ...026-12-10-03-05-13-story-4-4-fullskjermvindu.md |    24 +
 ...2026-12-10-02-54-11-story-4-3-hjornetidtaker.md |    25 +
 ...979-2026-12-09-22-49-40-story-4-2-lydbrytere.md |    24 +
 ...-12-09-22-42-49-story-4-1-okt-og-pauselengde.md |    48 +
 ...-2026-12-09-22-33-37-story-3-4-dager-paa-rad.md |    29 +
 ...12-09-22-26-39-story-3-3-ferdig-bygg-paa-oya.md |    34 +
 ...026-12-09-22-17-27-story-3-2-velg-neste-bygg.md |    36 +
 .../984-2026-12-09-22-03-26-git-push-tillatelse.md |    16 +
 ...6-12-09-21-54-05-story-3-1-alle-seks-byggene.md |    35 +
 ...2-09-19-34-33-story-2-8-blokkering-i-kantene.md |    34 +
 ...-09-18-47-08-story-2-7-paaminnelse-etter-okt.md |    33 +
 ...26-12-09-16-57-31-story-2-6-avbryt-og-ny-okt.md |    21 +
 ...9-2026-12-08-22-43-27-epic-1-autonom-kjoring.md |    42 +
 ...2026-12-08-19-47-58-story-1-1-focus-app-fane.md |    23 +
 ...-12-08-18-41-04-autonom-kjoring-forberedelse.md |    39 +
 .../992-2026-12-08-18-31-24-sprint-planning.md     |    19 +
 .../993-2026-12-08-18-25-08-prosjektnavn-config.md |    22 +
 .../994-2026-12-07-23-20-58-epics-focusapp.md      |    43 +
 .../995-2026-12-07-21-39-06-arkitektur-focusapp.md |    37 +
 .../996-2026-12-07-19-53-25-teknisk-prototype.md   |    40 +
 .../997-2026-11-16-21-31-20-ux-focusapp.md         |    98 +
 .../998-2026-11-05-19-33-58-prd-focusapp.md        |    28 +
 .logs/bjornar-smevoll/issues.md                    |   107 +-
 DESIGN.md                                          |   352 +
 PRODUCT.md                                         |    66 +
 README.md                                          |    76 +
 _bmad/bmm/config.yaml                              |     2 +-
 _bmad/cis/config.yaml                              |     2 +-
 _bmad/config.toml                                  |     2 +-
 _bmad/core/config.yaml                             |     2 +-
 .../assets/fonts/familjen-grotesk-latin-ext.woff2  |   Bin 0 -&gt; 15532 bytes
 .../assets/fonts/familjen-grotesk-latin.woff2      |   Bin 0 -&gt; 18884 bytes
 extension/assets/icons/icon.svg                    |     1 +
 extension/assets/icons/icon128.png                 |   Bin 0 -&gt; 1584 bytes
 extension/assets/icons/icon16.png                  |   Bin 0 -&gt; 331 bytes
 extension/assets/icons/icon32.png                  |   Bin 0 -&gt; 526 bytes
 extension/assets/icons/icon48.png                  |   Bin 0 -&gt; 718 bytes
 extension/core/blocklist.js                        |    57 +
 extension/core/buildings.js                        |    20 +
 extension/core/effects.js                          |    54 +
 extension/core/events.js                           |    48 +
 extension/core/migrate.js                          |    61 +
 extension/core/reduce.js                           |   511 +
 extension/core/state.js                            |    42 +
 extension/core/streak.js                           |    62 +
 extension/core/time.js                             |    16 +
 extension/manifest.json                            |    27 +
 extension/overlay/overlay.js                       |   985 ++
 extension/pages/app/app.css                        |   695 +
 extension/pages/app/app.html                       |    37 +
 extension/pages/app/app.js                         |   104 +
 extension/pages/app/blocklist.js                   |   211 +
 extension/pages/app/demoBadge.js                   |    17 +
 extension/pages/app/hud.js                         |   408 +
 extension/pages/app/islandView.js                  |   166 +
 extension/pages/app/nav.js                         |    66 +
 extension/pages/app/settings.js                    |   418 +
 extension/pages/app/streak.js                      |    64 +
 extension/pages/app/visit.js                       |    42 +
 extension/pages/fullscreen/fullscreen.css          |    55 +
 extension/pages/fullscreen/fullscreen.html         |    22 +
 extension/pages/fullscreen/fullscreen.js           |    41 +
 extension/pages/fullscreen/fullscreenView.js       |   211 +
 extension/pages/offscreen/offscreen.html           |     9 +
 extension/pages/offscreen/offscreen.js             |    69 +
 extension/pages/shared/clock.js                    |    11 +
 extension/pages/shared/island.js                   |   594 +
 extension/pages/shared/snapshot.js                 |    51 +
 extension/pages/shared/theme.css                   |   298 +
 extension/shared/messages.js                       |    45 +
 extension/shared/storageKeys.js                    |    31 +
 extension/shared/text.js                           |    17 +
 extension/shell/background.js                      |    67 +
 extension/shell/effects.js                         |   198 +
 extension/shell/queue.js                           |    32 +
 extension/shell/signals.js                         |    97 +
 extension/shell/sound.js                           |    54 +
 extension/shell/storage.js                         |    84 +
 extension/shell/timers.js                          |    62 +
 package.json                                       |    11 +
 spike/README.md                                    |    52 +
 spike/background.js                                |   232 +
 spike/manifest.json                                |    10 +
 spike/offscreen.html                               |     3 +
 spike/offscreen.js                                 |    16 +
 spike/overlay.js                                   |   152 +
 spike/results.json                                 |   614 +
 spike/spike.html                                   |    73 +
 spike/spike.js                                     |    96 +
 test-setup/manual-test-plan.md                     |  1777 +++
 test-setup/test-blocklist.md                       |    44 +
 tests/app.test.js                                  |   337 +
 tests/appFrame.test.js                             |   146 +
 tests/background.test.js                           |   518 +
 tests/blocklist.test.js                            |    92 +
 tests/blocklistView.test.js                        |   331 +
 tests/buildings.test.js                            |    60 +
 tests/contracts.test.js                            |   119 +
 tests/cssHelpers.js                                |    64 +
 tests/demo.test.js                                 |   363 +
 tests/demoBadge.test.js                            |    50 +
 tests/dependencies.test.js                         |   154 +
 tests/effects.test.js                              |   367 +
 tests/fakeDom.js                                   |   107 +
 tests/focusApp.test.js                             |   126 +
 tests/fullscreen.test.js                           |   318 +
 tests/handIn.test.js                               |   178 +
 tests/hud.test.js                                  |   963 ++
 tests/island.test.js                               |   706 +
 tests/islandView.test.js                           |   363 +
 tests/migrate.test.js                              |   143 +
 tests/nav.test.js                                  |   201 +
 tests/offscreen.test.js                            |   279 +
 tests/overlay.test.js                              |  2100 +++
 tests/queue.test.js                                |   151 +
 tests/reduce.test.js                               |  2441 ++++
 tests/settingsView.test.js                         |   691 +
 tests/setup.js                                     |     2 +
 tests/signals.test.js                              |   198 +
 tests/snapshot.test.js                             |   178 +
 tests/sound.test.js                                |   146 +
 tests/state.test.js                                |    76 +
 tests/storage.test.js                              |   197 +
 tests/storageWrites.test.js                        |    40 +
 tests/streak.test.js                               |    91 +
 tests/streakView.test.js                           |   138 +
 tests/theme.test.js                                |   187 +
 tests/time.test.js                                 |    37 +
 tests/timers.test.js                               |   170 +
 264 files changed, 54928 insertions(+), 37 deletions(-)
 create mode 100644 .claude/agents/impeccable-asset-producer.md
 create mode 100644 .claude/agents/impeccable-documenter.md
 create mode 100644 .claude/agents/impeccable-finish-reviewer.md
 create mode 100644 .claude/agents/impeccable-manual-edit-applier.md
 create mode 100644 .claude/agents/impeccable-motion-reviewer.md
 create mode 100644 .claude/settings.json
 create mode 100644 .claude/skills/impeccable/SKILL.md
 create mode 100644 .claude/skills/impeccable/reference/adapt.md
 create mode 100644 .claude/skills/impeccable/reference/adapt.native.md
 create mode 100644 .claude/skills/impeccable/reference/android.md
 create mode 100644 .claude/skills/impeccable/reference/animate.md
 create mode 100644 .claude/skills/impeccable/reference/audit.md
 create mode 100644 .claude/skills/impeccable/reference/audit.native.md
 create mode 100644 .claude/skills/impeccable/reference/bolder.md
 create mode 100644 .claude/skills/impeccable/reference/clarify.md
 create mode 100644 .claude/skills/impeccable/reference/colorize.md
 create mode 100644 .claude/skills/impeccable/reference/component-review.md
 create mode 100644 .claude/skills/impeccable/reference/craft-floor.md
 create mode 100644 .claude/skills/impeccable/reference/craft.md
 create mode 100644 .claude/skills/impeccable/reference/critique-rubric.md
 create mode 100644 .claude/skills/impeccable/reference/critique.md
 create mode 100644 .claude/skills/impeccable/reference/degraded/asset-producer.md
 create mode 100644 .claude/skills/impeccable/reference/degraded/documenter.md
 create mode 100644 .claude/skills/impeccable/reference/degraded/finish-reviewer.md
 create mode 100644 .claude/skills/impeccable/reference/degraded/manual-edit-applier.md
 create mode 100644 .claude/skills/impeccable/reference/degraded/motion-reviewer.md
 create mode 100644 .claude/skills/impeccable/reference/delight.md
 create mode 100644 .claude/skills/impeccable/reference/distill.md
 create mode 100644 .claude/skills/impeccable/reference/doctor.md
 create mode 100644 .claude/skills/impeccable/reference/document.md
 create mode 100644 .claude/skills/impeccable/reference/extract.md
 create mode 100644 .claude/skills/impeccable/reference/foundations.md
 create mode 100644 .claude/skills/impeccable/reference/generate.md
 create mode 100644 .claude/skills/impeccable/reference/harden.md
 create mode 100644 .claude/skills/impeccable/reference/hooks.md
 create mode 100644 .claude/skills/impeccable/reference/init.md
 create mode 100644 .claude/skills/impeccable/reference/ios.md
 create mode 100644 .claude/skills/impeccable/reference/layout.md
 create mode 100644 .claude/skills/impeccable/reference/live-setup.md
 create mode 100644 .claude/skills/impeccable/reference/live.md
 create mode 100644 .claude/skills/impeccable/reference/mode-operate.md
 create mode 100644 .claude/skills/impeccable/reference/mode-persuade.md
 create mode 100644 .claude/skills/impeccable/reference/mode-read.md
 create mode 100644 .claude/skills/impeccable/reference/new-work-comp.md
 create mode 100644 .claude/skills/impeccable/reference/new-work-world.md
 create mode 100644 .claude/skills/impeccable/reference/new-work.md
 create mode 100644 .claude/skills/impeccable/reference/onboard.md
 create mode 100644 .claude/skills/impeccable/reference/operate.md
 create mode 100644 .claude/skills/impeccable/reference/optimize.md
 create mode 100644 .claude/skills/impeccable/reference/overdrive.md
 create mode 100644 .claude/skills/impeccable/reference/polish.md
 create mode 100644 .claude/skills/impeccable/reference/quieter.md
 create mode 100644 .claude/skills/impeccable/reference/region-map.md
 create mode 100644 .claude/skills/impeccable/reference/routing.md
 create mode 100644 .claude/skills/impeccable/reference/shape.md
 create mode 100644 .claude/skills/impeccable/reference/typeset.md
 create mode 100644 .claude/skills/impeccable/reference/visualize.md
 create mode 100644 .claude/skills/impeccable/scripts/VERSION
 create mode 100644 .claude/skills/impeccable/scripts/command-metadata.json
 create mode 100644 .claude/skills/impeccable/scripts/data/font-index-failures.json
 create mode 100644 .claude/skills/impeccable/scripts/data/font-index.json
 create mode 100644 .claude/skills/impeccable/scripts/engine-checksums.txt
 create mode 100644 .claude/skills/impeccable/scripts/impeccable
 create mode 100644 .claude/skills/impeccable/scripts/impeccable.cmd
 create mode 100644 .claude/skills/impeccable/scripts/live-browser-dom.js
 create mode 100644 .claude/skills/impeccable/scripts/live-browser-ignores.js
 create mode 100644 .claude/skills/impeccable/scripts/live-browser-session.js
 create mode 100644 .claude/skills/impeccable/scripts/live-browser.js
 create mode 100644 .claude/skills/impeccable/scripts/modern-screenshot.umd.js
 create mode 100644 .docs/implementation-artifacts/deferred-work.md
 create mode 100644 .docs/implementation-artifacts/epic-1-context.md
 create mode 100644 .docs/implementation-artifacts/epic-2-context.md
 create mode 100644 .docs/implementation-artifacts/epic-3-context.md
 create mode 100644 .docs/implementation-artifacts/epic-4-context.md
 create mode 100644 .docs/implementation-artifacts/epic-5-context.md
 create mode 100644 .docs/implementation-artifacts/spec-1-1-install-and-open-the-focus-app-tab.md
 create mode 100644 .docs/implementation-artifacts/spec-1-2-session-rules-in-the-core-reducer.md
 create mode 100644 .docs/implementation-artifacts/spec-1-3-the-service-worker-runs-sessions-in-real-time.md
 create mode 100644 .docs/implementation-artifacts/spec-1-4-byen-s-frame-tokens-fonts-buttons-and-top-bar.md
 create mode 100644 .docs/implementation-artifacts/spec-1-5-byen-hud-start-stop-and-choose.md
 create mode 100644 .docs/implementation-artifacts/spec-1-6-the-island-with-the-stabbur-under-construction.md
 create mode 100644 .docs/implementation-artifacts/spec-1-7-the-end-of-session-sound.md
 create mode 100644 .docs/implementation-artifacts/spec-1-8-the-session-survives-chrome-closing-and-sleep.md
 create mode 100644 .docs/implementation-artifacts/spec-2-1-edit-the-blocklist.md
 create mode 100644 .docs/implementation-artifacts/spec-2-2-blocked-sites-are-detected-during-a-session.md
 create mode 100644 .docs/implementation-artifacts/spec-2-3-the-warning-window-over-a-blocked-page.md
 create mode 100644 .docs/implementation-artifacts/spec-2-4-the-countdown-ring-vignette-and-narrow-layout-of-the-warning.md
 create mode 100644 .docs/implementation-artifacts/spec-2-5-leave-the-site-to-keep-the-session.md
 create mode 100644 .docs/implementation-artifacts/spec-2-6-abort-and-offer-a-new-session.md
 create mode 100644 .docs/implementation-artifacts/spec-2-7-the-reminder-window-after-a-completed-session.md
 create mode 100644 .docs/implementation-artifacts/spec-2-8-blocking-holds-up-at-the-edges.md
 create mode 100644 .docs/implementation-artifacts/spec-3-1-all-six-buildings-on-the-island.md
 create mode 100644 .docs/implementation-artifacts/spec-3-2-pick-the-next-building.md
 create mode 100644 .docs/implementation-artifacts/spec-3-3-a-finished-building-stands-on-the-island.md
 create mode 100644 .docs/implementation-artifacts/spec-3-4-the-streak.md
 create mode 100644 .docs/implementation-artifacts/spec-4-1-set-session-and-break-lengths.md
 create mode 100644 .docs/implementation-artifacts/spec-4-2-sound-switches.md
 create mode 100644 .docs/implementation-artifacts/spec-4-3-the-corner-timer.md
 create mode 100644 .docs/implementation-artifacts/spec-4-4-the-full-screen-timer-window.md
 create mode 100644 .docs/implementation-artifacts/spec-5-1-demo-time-and-a-separate-demo-city-in-the-core.md
 create mode 100644 .docs/implementation-artifacts/spec-5-2-demo-mode-in-the-app.md
 create mode 100644 .docs/implementation-artifacts/spec-5-3-stored-state-survives-updates-after-hand-in.md
 create mode 100644 .docs/implementation-artifacts/spec-5-4-ready-to-hand-in.md
 create mode 100644 .docs/implementation-artifacts/sprint-status.yaml
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/.memlog.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/ARCHITECTURE-SPINE.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/architecture-rationale.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/reviews/reconcile-inputs.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/reviews/review-adversarial.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/reviews/review-rubric.md
 create mode 100644 .docs/planning-artifacts/architecture/architecture-FocusApp-2026-12-07/reviews/review-verification.md
 create mode 100644 .docs/planning-artifacts/epics.md
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/.impeccable/surfaces/mockups-hovedvisning-html.md
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/.impeccable/surfaces/mockups-varselvindu-html.md
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/fonts/familjen-grotesk-latin-ext.woff2
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/fonts/familjen-grotesk-latin.woff2
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/hovedvisning.html
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/mockups/varselvindu.html
 create mode 100644 .docs/planning-artifacts/ux-designs/ux-FocusApp-2026-11-16/review-rubric.md
 rename .docs/{planning-artifacts/architecture/technology.md =&gt; reference/technology-website-v2.md} (98%)
 create mode 100644 .impeccable/config.json
 create mode 100644 .impeccable/design.json
 create mode 100644 .logs/bjornar-smevoll/970-2026-12-10-18-00-58-roeyktest-v1.md
 create mode 100644 .logs/bjornar-smevoll/971-2026-12-10-17-18-20-menneskelig-gjennomgang.md
 create mode 100644 .logs/bjornar-smevoll/972-2026-12-10-03-37-03-epic-3-5-autonom-kjoring.md
 create mode 100644 .logs/bjornar-smevoll/973-2026-12-10-03-36-22-story-5-4-klar-til-innlevering.md
 create mode 100644 .logs/bjornar-smevoll/974-2026-12-10-03-27-10-story-5-3-lagret-tilstand-overlever-oppdateringer.md
 create mode 100644 .logs/bjornar-smevoll/975-2026-12-10-03-18-44-story-5-2-demomodus-i-appen.md
 create mode 100644 .logs/bjornar-smevoll/976-2026-12-10-03-11-14-story-5-1-demotid-og-demoby.md
 create mode 100644 .logs/bjornar-smevoll/977-2026-12-10-03-05-13-story-4-4-fullskjermvindu.md
 create mode 100644 .logs/bjornar-smevoll/978-2026-12-10-02-54-11-story-4-3-hjornetidtaker.md
 create mode 100644 .logs/bjornar-smevoll/979-2026-12-09-22-49-40-story-4-2-lydbrytere.md
 create mode 100644 .logs/bjornar-smevoll/980-2026-12-09-22-42-49-story-4-1-okt-og-pauselengde.md
 create mode 100644 .logs/bjornar-smevoll/981-2026-12-09-22-33-37-story-3-4-dager-paa-rad.md
 create mode 100644 .logs/bjornar-smevoll/982-2026-12-09-22-26-39-story-3-3-ferdig-bygg-paa-oya.md
 create mode 100644 .logs/bjornar-smevoll/983-2026-12-09-22-17-27-story-3-2-velg-neste-bygg.md
 create mode 100644 .logs/bjornar-smevoll/984-2026-12-09-22-03-26-git-push-tillatelse.md
 create mode 100644 .logs/bjornar-smevoll/985-2026-12-09-21-54-05-story-3-1-alle-seks-byggene.md
 create mode 100644 .logs/bjornar-smevoll/986-2026-12-09-19-34-33-story-2-8-blokkering-i-kantene.md
 create mode 100644 .logs/bjornar-smevoll/987-2026-12-09-18-47-08-story-2-7-paaminnelse-etter-okt.md
 create mode 100644 .logs/bjornar-smevoll/988-2026-12-09-16-57-31-story-2-6-avbryt-og-ny-okt.md
 create mode 100644 .logs/bjornar-smevoll/989-2026-12-08-22-43-27-epic-1-autonom-kjoring.md
 create mode 100644 .logs/bjornar-smevoll/990-2026-12-08-19-47-58-story-1-1-focus-app-fane.md
 create mode 100644 .logs/bjornar-smevoll/991-2026-12-08-18-41-04-autonom-kjoring-forberedelse.md
 create mode 100644 .logs/bjornar-smevoll/992-2026-12-08-18-31-24-sprint-planning.md
 create mode 100644 .logs/bjornar-smevoll/993-2026-12-08-18-25-08-prosjektnavn-config.md
 create mode 100644 .logs/bjornar-smevoll/994-2026-12-07-23-20-58-epics-focusapp.md
 create mode 100644 .logs/bjornar-smevoll/995-2026-12-07-21-39-06-arkitektur-focusapp.md
 create mode 100644 .logs/bjornar-smevoll/996-2026-12-07-19-53-25-teknisk-prototype.md
 create mode 100644 DESIGN.md
 create mode 100644 PRODUCT.md
 create mode 100644 extension/assets/fonts/familjen-grotesk-latin-ext.woff2
 create mode 100644 extension/assets/fonts/familjen-grotesk-latin.woff2
 create mode 100644 extension/assets/icons/icon.svg
 create mode 100644 extension/assets/icons/icon128.png
 create mode 100644 extension/assets/icons/icon16.png
 create mode 100644 extension/assets/icons/icon32.png
 create mode 100644 extension/assets/icons/icon48.png
 create mode 100644 extension/core/blocklist.js
 create mode 100644 extension/core/buildings.js
 create mode 100644 extension/core/effects.js
 create mode 100644 extension/core/events.js
 create mode 100644 extension/core/migrate.js
 create mode 100644 extension/core/reduce.js
 create mode 100644 extension/core/state.js
 create mode 100644 ext</bash-stderr>
````

**Prompt** (10.12 19:10)

````text
<bash-input> git tag -l v1.0.0 && git ls-remote --tags origin v1.0.0</bash-input>
````

**Prompt** (10.12 19:10)

````text
<bash-stdout>v1.0.0</bash-stdout><bash-stderr></bash-stderr>
````

**Prompt** (10.12 19:11)

````text
<bash-input> git push origin v1.0.0</bash-input>
````

**Prompt** (10.12 19:11)

````text
<bash-stdout>To https://github.com/IBE160-2026/G60-smevoll.git
 * [new tag]         v1.0.0 -&gt; v1.0.0</bash-stdout><bash-stderr></bash-stderr>
````

**Prompt** (10.12 19:11)

````text
<bash-input> git ls-remote --tags origin v1.0.0</bash-input>
````

**Prompt** (10.12 19:11)

````text
<bash-stdout>5e7cd99ab575f55917ca7f0e2d1f077f5cdcd9b4	refs/tags/v1.0.0</bash-stdout><bash-stderr></bash-stderr>
````

**Prompt** (10.12 19:11)

````text
lukk og logg
````

**Prompt** (10.12 19:12)

````text
push
````

**Prompt** (10.12 19:13)

````text
Er jeg da ferdig med alt?
````

## Økt 16 – 14.12.2026 11:12

**Prompt** (14.12 11:12)

````text
Jeg har lagt template på refleksjonsrapprot i mappen. Hjelp meg å gå gjennom den. Refleksjonsrapproten skal leveres som markdown. Gå gjennom punkt for punkt sammen, ikke generer tekst før jeg sier det, på noen punkter er det viktig at det er jeg som skriver teksten selv.
````

## Økt 17 – 14.12.2026 11:40

**Prompt** (14.12 11:40)

````text
Vi skal gå gjennom reflection-report-template sammen. punkt for punkt. du skal ikke skrive noe før jeg sier i fra, på noen av punktene må jeg skrive selv. rapporten skal levere i markdown
````

**Prompt** (14.12 11:46)

````text
G60-Smevoll
jeg er alene, dere med jeg
vent med student ID, epost: bjsme3537@himolde.no
i dag
````

**Prompt** (14.12 11:51)

````text
Når jeg skal jobbe med å lære meg nye ting tar jeg meg ofte i å strekke hånden mot mobilen eller gå inn på en nettside som ikke har noe med deg jeg skal lære meg å gjøre. Jeg har prøvd flere apper tidligere som gjør det samme, men det har med tiden lagt inn for mye funksjoner og undøvendig ekstra som gjør appene uoversiktelige og trege.
````

**Prompt** (14.12 11:53)

````text
Legg til at en mobilapp er et mulig neste steg
````

**Prompt** (14.12 11:56)

````text
Jeg jobbet i en gruppe alene, så alle oppgaver ble fordelt til meg.
Ingen verktøy for sammarbeid da jeg jobbet alene.
Brukte KI-verktøy aktivt, benyttet Claude code. Fulgte undervising og Bmad-rammeverket
````

**Prompt** (14.12 12:00)

````text
2.2: tilegg til rollefordeling: Jeg hadde en tydelig visjon om hva jeg ønsket ut av appen, KI kom med oppfølgingsspørsmål som gjorde at jeg måtte tenke litt ekstra over forskjellige funksjoner som jeg burde ha med eller kutte
````

**Prompt** (14.12 12:01)

````text
2.2: se om du finner noe i beslutningslogge
````

**Prompt** (14.12 12:02)

````text
ta med eksempelet
````

**Prompt** (14.12 12:03)

````text
VS Code, BMAD og ingen andre KI-verktøy enn Claude Code
````

**Prompt** (14.12 12:37)

````text
ja, hent ut promptene til en fil
````

**Prompt** (14.12 12:40)

````text
ta også med at jeg ofte fulgte anbefalinger fra claude når jeg følte at de var gode
````

**Prompt** (14.12 12:54)

````text
Kan du oppdatere prd-en slik at testene ikke er at avvik?
````

**Prompt** (14.12 12:55)

````text
ja, rett README og testplanen også
````

**Prompt** (14.12 13:18)

````text
3.1 tekniske utfordinger:

Utfordring 1: context window og 5 timers vinduet fyltes veldig fort når claude utførte programeringsbiten av programmet. Når Claude var ferdig med å programmere og jeg sjekket hvordan programmet ble kunne det være jeg så noen småting jeg ønsket å endre på eller fjerne, men pga. 5 timers vinduet så jeg meg ikke råd til å få claude til å endre det slik at claude ikke nådde 5timers grensen på et ugunsitg tidspunkt.
løsning: beskriv best mulig i forkant før claude genererte kode. gjøre endringer mot sluten av 5timers grensen slik at den ble fylt opp mot slutten og ny 5timers startet snart. Løsning for context window var å få subagenter til å dele på jobben.

utfording 2: Claude er veldig glad i å gi og skrive lange svar og tekster, også på spørsmål som krever korte og konsise svar. Jeg hadde ingen løsning på dette i dette kurset, men jeg tar det med meg videre at jeg skal være tydelig på at AIen kan begrense svarene sine. AIen kan også hjelpe til å lage en skill på dette slik at jeg slipper å minne den på det hver gang.
````

**Prompt** (14.12 13:23)

````text
ja, flytt utfordringen om lange svar til 3.3

endre utfordring 2 til: Focus appen har som oppgave å varsle når brukeren går inn på en annen side som er på blokkeringslisten. Problemet er at en nettside ikke vet hvilken side brukeren er på. Løsningen ble å heller lage en extension til nettleseren, extensionen klarer å se hvilken andre nettsider brukeren er på og kan da varsle og blokkere. Det var KI-en som gjorde meg oppmerksom på at en valig nettside ikke kunne utføre det jeg ønsket og kom med forslaget om en extension
````

**Prompt** (14.12 13:25)

````text
Stemmer, jeg savnet ingen å samarbeide med

Skriv inn i utfordring 2 at faglærer også gjorde meg oppmerksom på platfromvalget
````

**Prompt** (14.12 13:27)

````text
fjern at jeg ikke savnet å smarbeide med noen
````

**Prompt** (14.12 13:27)

````text
ta med begge eksemplene
````

**Prompt** (14.12 13:40)

````text
KI økte arbeidshastigheten betraktelig. Planleggingsbiten og kodebiten gikk veldig mye raskere med KI. Da spesielt kode, da jeg ikke er spesielt effektiv med koding selv, ville dette sansyligvis tatt meg ett år å kode selv, der KI'en bruke et par dager. 

Ved å bruke BMAD rammeverket lærte jeg hvordan en apputvikling foregår, fra planlegging til gjennonføring.

Jeg er ikke god nok i programmering til å se om kvaliteten på koden er god eller ikke, men ut i fra forelesningene fra faglærer er koden fra KI er en god nok, og den fortsetter å utvikle seg til det bedre fremover.
````

**Prompt** (14.12 13:46)

````text
Ta med eksempelet om varselet i 4.1

skriv oen eksempler på feil eller dårlig eløsnigner fra 'ki
````

**Prompt** (14.12 13:47)

````text
Jeg ble ikke for avhengig av KI, men ser helder mere av fordelene KI kan gi
````

**Prompt** (14.12 13:47)

````text
Nei, det hindret ikke læringen, og KI gjorde meg mer kreativ ved å stille meg spørsmål jeg måtte tenke igjennom i planleggingen.
````

**Prompt** (14.12 13:50)

````text
Uten KI ville alt tatt mye lengre tid, og sansynligvis ikke blitt gjennomført.
Alt ville vært vanskeligere.
sluttresultatet ville totalt sett vært dårligere, men jeg tror at utseende kunne ha blitt gjort på en bedre måte, nå så er det veldig tydelig utseendemessig at programemt er laget med KI
````

**Prompt** (14.12 13:52)

````text
Det var positivt
Den viktisgste lærdommen er å se at det faktisk fungerer å utvikle programmer med KI, dette er en læringssak slik som med alt annet, så neste program jeg prøver meg på har jeg stor tro på at vil bli bedre.
````

**Prompt** (14.12 13:56)

````text
skriv et forslag
````

**Prompt** (14.12 14:36)

````text
Ansvar: det er den som benytter koden som har ansvaret, hvis jeg velger å bruke koden som KI-verktøyet gir meg er det jeg som har ansvaret.
Kvalitet: Man sikrer kvaliteten ved å bryte ned oppgaven i mindre biter. Det blir da enklere å kontrolleselv. Og man unngår at man må generere hle kodebasen på bytt hvis man ikker er fornøyde med første gjennomkjøring hvis man får KIen til å generere alt på en gang
Intellektuel eiendom: Jeg tror ikke du kan si at du eier koden som en KI har generert for deg, Da må du i såfall bearbeide den såpass mye for at du kan kalle den din egen.
````

**Prompt** (14.12 14:41)

````text
1. Ja absolutt, det er best å være åpen på det. Man skal i hvertfall ikke påstå at KI ikke har blitt brukt hvis man har benyttet det.
2. Man kan bruke en logfil slik vi fikk benytte i dette prosjektet, hvor KIen logger alt den gjør.
3. De som benytter programmet kan føle seg lurt hvis de ikke fikk oppgitt at programmet var laget med KI. Et eksempel er hvor Jørn Lier Horst ble tatt i bruk av KI uten å være åpen om det i forkant. Hvis man ikke er åpen på det før man blir avslørt i å bruke det hvirker det som man prøver å ta kreditten selv.
````

**Prompt** (14.12 14:43)

````text
Ha med kilde, skriv også at selv om han kun brukte KI som et støtteverktøy hadde det sett bedre ut om dette var noe som var oppgitt i forkant av avsløringene
````

**Prompt** (14.12 14:46)

````text
Jeg tror det påvirker kompetansen hvis man lar KI gjøre alt
````

**Prompt** (14.12 14:47)

````text
stemmer, gå videre til 5.4 arbeidsmarkedet
````

**Prompt** (14.12 14:49)

````text
Jeg tror rene programmeringsjobber forsvinner, det vil bli KI som skriver mesteparten av kodene. Jeg tror det fortsatt vil være viktig å forstå seg på kode og programmering, så man har kunnskap til å rette opp hvis noe blir feil
````

**Prompt** (14.12 14:51)

````text
Jeg tror det blir viktig å henge med i bruken av KI fremover, hvis man ikke benytter seg av det vil han henge etter de som tar det i bruk å bli utkonkurert.
````

**Prompt** (14.12 14:51)

````text
/compact husk hva vi har gjort
````

**Prompt** (14.12 15:17)

````text
skriv forslag til punkt 5.5
````

**Prompt** (14.12 15:24)

````text
stemmer, gå videre til 6.1
````

**Prompt** (14.12 15:27)

````text
1. Jeg tror det blir vanskelig å vedlikeholde selv, man må bassere seg på at KIen kan brukes til langsiktig vedlikeold
2. Jeg er ikke kjent med javascript selv, så jeg syns det er vanskelig å forstå koden som KIen har skrevet
3. jeg må stole på at KIen klarer å debugge selv. Det er vanskelig å sette seg inn i kode man ikke har skrevet selv
````

**Prompt** (14.12 15:29)

````text
stemmer, med tilleggssetningen, gå videre til 6.2
````

**Prompt** (14.12 15:30)

````text
stemmer, gå videre til 6.3
````

**Prompt** (14.12 15:32)

````text
1. jeg tror memmesker vil komme med ideer, og KI vil lage selve programvaren
2. Skrive gode promter, forstå hvordan KIen virker og hvordan best mulig nyttiggjøre seg av den
3. Bruk det som en støtte, men ikke baser deg på at KIen skal være kreativ å finne på nye ting
````

**Prompt** (14.12 15:33)

````text
stemmer, gå videre til 7.1
````

**Prompt** (14.12 15:36)

````text
1. at KIen blir dummere og dummere jo mer du bruker den. før trodde jeg at det var best å mate den med mest mulig informasjon og at den ble smartere og smartere. Nå har jeg lært at man bør holde context window så lavt som mulig og gjenvlig cleare.
2.  God planlegging lønner seg. Gjennom BMAD-rammeverket lærte jeg hvordan en app utvikles fra idé til ferdig program.
3. Vær tydelig før KI begynner å kode. Gode beskrivelser og små, avgrensede oppgaver gir resultater som er lettere å kontrollere, og sparer kvote.
````

**Prompt** (14.12 15:36)

````text
stemmer, gå videre til 7.2
````

**Prompt** (14.12 15:38)

````text
be om korte svar fra starten, for eksempel med en skill
````

**Prompt** (14.12 15:40)

````text
stemmer, gå videre til 7.3
````

**Prompt** (14.12 15:40)

````text
stemmer, gå videre til 7.4
````

**Prompt** (14.12 15:46)

````text
Jeg har prøvd å lage et program med KI tidligere, da beskrev jeg hvordan jeg ønsket at programmet skulle være å fikk KIen til å kjøre på. Jeg fikk et resultat, men ikke sånn jeg ønsket, så jeg skrev hvilke endringer KIen skulle gjøre, slik fortsatte det mange runder. Det endte med at jeg ikke ble fornøyde med sluttresultetet og mange tokens var brent. Etter det har jeg ikke prøvd å lage flere programmet da jeg mistet litt troen på det. Etter dette kurset har jeg lært en årdentlig måte å takle programbygging på og fått troen tilbake på at det kan lages gode programmer med KI.

Har også fått mere forståelse over hvordan et LLM fungerer, cotext window, tokens, osv var noe jeg ikke hadde noe kjennskap til tidligere.
````

**Prompt** (14.12 15:49)

````text
stemmer, gå videre til 8 vedlegg, jeg legger ikke ved skjermbilder, faglærer har tilgang til repoet.

Legg til at jeg har gørt om github tidligere, men aldri prøvd det ført. git hadde jeg ikke kjennskap til
````

**Prompt** (14.12 15:52)

````text
studentnr: [fjernet]
````

**Prompt** (14.12 15:52)

````text
ja, skriv rapporten
````

**Prompt** (14.12 15:56)

````text
ja, legg inn setningen og ta med promptene fra denne økten. Gå over å endre alle gangene jeg har skrevet KI til KI
````
