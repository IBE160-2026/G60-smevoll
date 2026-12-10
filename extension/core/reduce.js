// The pure reducer (AD-2): reduce(state, event, now) → { state, effects, result }.
// Never throws on any event, never mutates its input, imports core/ only.
// The current time arrives as `now`; new Date(now) is used only via localDate.

import { EVENTS } from './events.js';
import { COMMANDS, overlay, hide, hideAll, checkActiveTab, playSound, openFullscreen, focusApp } from './effects.js';
import { requiredMinutes, availableTypes } from './buildings.js';
import { unitMs, localDate } from './time.js';
import { normalize, matches, matchingEntry } from './blocklist.js';
import { initialState } from './state.js';

// Copy of the reason strings in shared/messages.js (core may not import shared/);
// tests/reduce.test.js checks every returned reason is one of them.
export const REASONS = Object.freeze({
  wrongPhase: 'wrongPhase',
  outOfRange: 'outOfRange',
  invalidPayload: 'invalidPayload',
  unknownEvent: 'unknownEvent',
  duplicate: 'duplicate',
  notFound: 'notFound',
});

// Intents whose story is not built yet: rejected with unknownEvent. Empty since Story 5.1.
export const NOT_BUILT = Object.freeze([]);

// setDemoMode payload values (FR-19, AD-7).
const MODES = Object.freeze(['real', 'demo']);

// A sound is played only if the end is detected within this many ms of the end time (AD-12).
const SOUND_LATE_LIMIT_MS = 45000;

// A tick more than this many ms after lastSeen means Chrome was closed or the PC slept (AD-4 step 1).
// The heartbeat alarm refreshes lastSeen every 30 s while Chrome runs.
const GAP_LIMIT_MS = 45000;

// The warning countdown is always 10 s real time, also in demo mode (FR-9).
const WARNING_MS = 10000;

// Session Lifecycle table: the phases each built intent is accepted in.
const ACCEPTED_IN = Object.freeze({
  startSession: ['idle', 'choice', 'break'],
  stopSession: ['running'],
  abortSession: ['running'],
  chooseBreak: ['choice'],
  markSeen: ['idle', 'running', 'choice', 'break'],
  openApp: ['idle', 'running', 'choice', 'break'],
  addBlocked: ['idle', 'running', 'choice', 'break'],
  removeBlocked: ['idle', 'running', 'choice', 'break'],
  countdownExpired: ['running'],
  pickBuilding: ['idle', 'running', 'choice', 'break'],
  updateSettings: ['idle', 'running', 'choice', 'break'],
  setDemoMode: ['idle'],
  resetDemo: ['idle'],
});

// Allowed payload fields besides `type`, all required.
const PAYLOAD_FIELDS = Object.freeze({
  startSession: [],
  stopSession: [],
  abortSession: [],
  chooseBreak: [],
  markSeen: ['finishedCount', 'minutes'],
  openApp: [],
  addBlocked: ['domain'],
  removeBlocked: ['domain'],
  countdownExpired: [],
  pickBuilding: ['buildingType'],
  setDemoMode: ['mode'],
  resetDemo: [],
});

// updateSettings (FR-2, AD-15, Story 4.1): the five settings fields. Each check takes a value of the
// right type and says whether it is inside its set; isType decides invalidPayload, inSet outOfRange.
const isNumber = (value) => typeof value === 'number' && !Number.isNaN(value);
const isBoolean = (value) => typeof value === 'boolean';
const wholeIn = (min, max) => (value) => Number.isInteger(value) && value >= min && value <= max;
const TIMER_DISPLAYS = Object.freeze(['corner', 'fullscreen', 'hidden']);
const SETTINGS_RULES = Object.freeze({
  lengthMin: { isType: isNumber, inSet: wholeIn(10, 240) },
  breakMin: { isType: isNumber, inSet: wholeIn(1, 60) },
  timerDisplay: { isType: (value) => typeof value === 'string', inSet: (value) => TIMER_DISPLAYS.includes(value) },
  sound: { isType: isBoolean, inSet: () => true },
  warningSound: { isType: isBoolean, inSet: () => true },
});

function reject(state, reason) {
  return { state, effects: [], result: { ok: false, reason } };
}

function accept(state, effects) {
  return { state, effects, result: { ok: true } };
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function hasExactFields(event, fields) {
  const keys = Object.keys(event).filter((key) => key !== 'type');
  return keys.length === fields.length && fields.every((field) => Object.hasOwn(event, field));
}

function unit(state) {
  return unitMs(state.activeMode === 'demo');
}

// AD-13: adds exactly lengthMin and runs the finishing loop. Mutates the cloned `state`.
function completeSession(state, now, effects) {
  const progress = state.progress[state.activeMode];
  const { lengthMin, endsAt } = state.session;
  const finishedTypes = [];
  const warnedTab = state.warning === null ? null : state.warning.tabId;

  progress.minutes += lengthMin;
  let required = requiredMinutes(progress.pick);
  while (required > 0 && progress.minutes >= required) {
    progress.finished.push(progress.pick);
    finishedTypes.push(progress.pick);
    progress.minutes -= required;
    progress.pickLocked = false;
    required = requiredMinutes(progress.pick);
  }

  if (state.activeMode === 'real') {
    const today = localDate(now);
    if (!progress.streakDates.includes(today)) progress.streakDates.push(today);
  }

  state.lastChoice = { gainMin: lengthMin, finishedTypes };
  state.session = null;
  state.warning = null;
  state.phase = 'choice';

  if (state.settings.sound && now - endsAt <= SOUND_LATE_LIMIT_MS) effects.push(playSound('end'));
  if (warnedTab !== null) {
    // Completion during a countdown (FR-13): the warned tab's window turns into the reminder in
    // place; every other tab is hidden. No checkActiveTab: the warned tab already gets its command.
    effects.push(hideAll(warnedTab), overlay(warnedTab, reminderCommand(state)));
  } else {
    effects.push(hideAll());
    effects.push(checkActiveTab());
  }
}

function endBreak(state, now, effects) {
  const { breakEndsAt } = state;
  state.phase = 'idle';
  state.breakEndsAt = null;
  if (state.settings.sound && now - breakEndsAt <= SOUND_LATE_LIMIT_MS) effects.push(playSound('end'));
}

// The showReminder command (FR-12) for the reminder window in `choice`, built from the state (not
// mutated). With a building finished in the last session it describes the last finished type
// (minutes === required); otherwise the current pick. nextBuildingType is the pick a new session
// builds on. gainMin falls back to settings.lengthMin like the Byen HUD.
function reminderCommand(state) {
  const progress = state.progress[state.activeMode];
  const finishedTypes = state.lastChoice?.finishedTypes ?? [];
  const pick = progress.pick;
  let buildingType = pick;
  let minutes = progress.minutes;
  let required = requiredMinutes(pick);
  if (finishedTypes.length > 0) {
    buildingType = finishedTypes[finishedTypes.length - 1];
    required = requiredMinutes(buildingType);
    minutes = required;
  }
  return {
    type: COMMANDS.showReminder,
    gainMin: state.lastChoice?.gainMin ?? state.settings.lengthMin,
    buildingType,
    minutes,
    required,
    breakMin: state.settings.breakMin,
    lengthMin: state.settings.lengthMin,
    nextBuildingType: pick,
  };
}

// A warned abort (FR-11, FR-13): the deadline passed (tick step 3, countdownExpired) or Ida clicked
// «Avbryt økt» / the close button during a warning (abortSession). No minutes, no streak date,
// pickLocked stays, no sound. The warned tab A keeps its window, which changes in place to the
// aborted prompt; every other tab is hidden. Mutates the cloned `state`.
function abortWarned(state, effects) {
  const { tabId } = state.warning;
  const progress = state.progress[state.activeMode];
  state.phase = 'idle';
  state.session = null;
  state.warning = null;
  effects.push(
    hideAll(tabId),
    overlay(tabId, {
      type: COMMANDS.showAborted,
      buildingType: progress.pick,
      minutes: progress.minutes,
      required: requiredMinutes(progress.pick),
      lengthMin: state.settings.lengthMin,
    }),
  );
}

// AD-4 tick steps: gap (step 1), last seen (step 2), warning abort (step 3), completion / break end (step 4).
function runTickSteps(state, now, effects) {
  // Step 1, gap: a running session pauses while no tick ran; breaks are never shifted.
  let recheck = false;
  if (state.phase === 'running' && state.session && now - state.lastSeen > GAP_LIMIT_MS) {
    state.session.endsAt += now - state.lastSeen;
    state.session.resumed = true;
    if (state.warning !== null) {
      state.warning = null;
      effects.push(hideAll(), checkActiveTab());
    } else {
      // Story 4.3: the active page gets a fresh command, so a corner timer shows the moved endsAt.
      // Pushed after step 4, and only if the session still runs (completion has its own recheck).
      recheck = true;
    }
  }
  // Step 2, last seen: in every phase.
  state.lastSeen = now;
  // Step 3, warning abort: the deadline passed before the session's end (abortWarned).
  // When endsAt <= deadline, step 4 completes the session instead.
  if (
    state.phase === 'running' &&
    state.session &&
    state.warning !== null &&
    now >= state.warning.deadline &&
    state.session.endsAt > state.warning.deadline
  ) {
    abortWarned(state, effects);
    return;
  }
  // Step 4, completion / break end.
  if (state.phase === 'running' && state.session && now >= state.session.endsAt) {
    completeSession(state, now, effects);
  } else if (state.phase === 'break' && state.breakEndsAt !== null && now >= state.breakEndsAt) {
    endBreak(state, now, effects);
  }
  if (recheck && state.phase === 'running') effects.push(checkActiveTab());
}

// pickBuilding (FR-16, Story 3.2): any phase while the pick is unlocked. Checks in order: locked →
// wrongPhase, payload → invalidPayload, not available → outOfRange. Sets only the pick, never finishes
// a building (only the next completion does); re-picking the stored type returns the same object.
function reducePick(input, event) {
  const progress = input.progress[input.activeMode];
  if (progress.pickLocked) return reject(input, REASONS.wrongPhase);
  const { buildingType } = event;
  if (!hasExactFields(event, PAYLOAD_FIELDS.pickBuilding) || typeof buildingType !== 'number' || Number.isNaN(buildingType)) {
    return reject(input, REASONS.invalidPayload);
  }
  if (!availableTypes(progress).includes(buildingType)) return reject(input, REASONS.outOfRange);
  if (buildingType === progress.pick) return accept(input, []);
  const state = structuredClone(input);
  state.progress[state.activeMode].pick = buildingType;
  return accept(state, []);
}

// updateSettings (FR-2, AD-15): any phase, a partial payload of known fields merged into settings, all
// or nothing. Checks in order: empty payload, unknown field or wrong type in any field → invalidPayload;
// then a value outside its set in any field → outOfRange. Never touches session, breakEndsAt or anything
// but settings, so a running session or break keeps its length; the next startSession/chooseBreak reads
// the new value. A real timerDisplay change while running emits checkActiveTab (AD-15, Story 4.3), so the
// active page shows or drops the corner timer at once; a change to 'fullscreen' also emits openFullscreen
// (Story 4.4). No such effects in other phases or for an unchanged value.
function reduceSettings(input, event) {
  const fields = Object.keys(event).filter((key) => key !== 'type');
  if (fields.length === 0) return reject(input, REASONS.invalidPayload);
  for (const field of fields) {
    const rule = Object.hasOwn(SETTINGS_RULES, field) ? SETTINGS_RULES[field] : null;
    if (rule === null || !rule.isType(event[field])) return reject(input, REASONS.invalidPayload);
  }
  for (const field of fields) {
    if (!SETTINGS_RULES[field].inSet(event[field])) return reject(input, REASONS.outOfRange);
  }
  const state = structuredClone(input);
  for (const field of fields) state.settings[field] = event[field];
  const displayChanged = state.settings.timerDisplay !== input.settings.timerDisplay;
  if (input.phase !== 'running' || !displayChanged) return accept(state, []);
  const effects = [checkActiveTab()];
  if (state.settings.timerDisplay === 'fullscreen') effects.push(openFullscreen());
  return accept(state, effects);
}

function reduceIntent(input, event, now) {
  const { type } = event;
  if (!ACCEPTED_IN[type].includes(input.phase)) return reject(input, REASONS.wrongPhase);
  if (type === 'pickBuilding') return reducePick(input, event);
  if (type === 'updateSettings') return reduceSettings(input, event);
  if (!hasExactFields(event, PAYLOAD_FIELDS[type])) return reject(input, REASONS.invalidPayload);

  if (type === 'openApp') return accept(input, [focusApp()]);

  // Demo mode (FR-19, FR-21, AD-7, Story 5.1): idle only (checked above). Switching mode changes only
  // activeMode; both progresses, settings and blocklist stay. Setting the mode that is already active
  // returns the input object unchanged. resetDemo empties only progress.demo and only while demo mode is
  // on; «demo off» reuses wrongPhase (no reason of its own). A real change emits hideAll, so an aborted
  // prompt left open in idle never shows the other city's numbers; views follow through storage.onChanged.
  if (type === 'setDemoMode') {
    if (!MODES.includes(event.mode)) return reject(input, REASONS.invalidPayload);
    if (event.mode === input.activeMode) return accept(input, []);
    const state = structuredClone(input);
    state.activeMode = event.mode;
    return accept(state, [hideAll()]);
  }
  if (type === 'resetDemo') {
    if (input.activeMode !== 'demo') return reject(input, REASONS.wrongPhase);
    const state = structuredClone(input);
    state.progress.demo = initialState().progress.demo;
    return accept(state, [hideAll()]);
  }

  // Blocklist edits (FR-8, AD-14): any phase; never touch warning, phase, progress or session.
  if (type === 'addBlocked' || type === 'removeBlocked') {
    if (typeof event.domain !== 'string') return reject(input, REASONS.invalidPayload);
    if (type === 'addBlocked') {
      const domain = normalize(event.domain);
      if (typeof domain !== 'string') return reject(input, REASONS.invalidPayload);
      if (matches(domain, input.blocklist)) return reject(input, REASONS.duplicate);
      const state = structuredClone(input);
      state.blocklist.push(domain);
      return accept(state, []);
    }
    if (!input.blocklist.includes(event.domain)) return reject(input, REASONS.notFound);
    const state = structuredClone(input);
    state.blocklist = state.blocklist.filter((entry) => entry !== event.domain);
    return accept(state, []);
  }

  if (type === 'markSeen') {
    const { finishedCount, minutes } = event;
    if (!isNonNegativeInteger(finishedCount) || !isNonNegativeInteger(minutes)) {
      return reject(input, REASONS.invalidPayload);
    }
    const progress = input.progress[input.activeMode];
    const ahead =
      finishedCount > progress.finished.length ||
      (finishedCount === progress.finished.length && minutes > progress.minutes);
    if (ahead) return reject(input, REASONS.invalidPayload);
    const state = structuredClone(input);
    state.progress[state.activeMode].seen = { finishedCount, minutes };
    return accept(state, []);
  }

  const state = structuredClone(input);
  const effects = [];

  if (type === 'countdownExpired') {
    // The overlay's countdown reached 0: the same steps as a tick; the first tick wins.
    runTickSteps(state, now, effects);
    return accept(state, effects);
  }

  if (type === 'startSession') {
    if (input.phase === 'choice') effects.push(hideAll());
    const { lengthMin } = state.settings;
    state.phase = 'running';
    state.session = { startedAt: now, lengthMin, endsAt: now + lengthMin * unit(state), resumed: false };
    state.breakEndsAt = null;
    state.lastChoice = null;
    state.progress[state.activeMode].pickLocked = true;
    effects.push(checkActiveTab());
    // Story 4.4: the full-screen window opens (or is found) at every accepted start with display fullscreen.
    if (state.settings.timerDisplay === 'fullscreen') effects.push(openFullscreen());
  } else if (type === 'stopSession') {
    state.phase = 'idle';
    state.session = null;
    state.warning = null;
    effects.push(hideAll());
  } else if (type === 'abortSession') {
    // «Avbryt økt» / the close button: with a warning the same as a deadline abort; without one
    // (a late click after leaving) a plain abort with hideAll and no prompt.
    if (state.warning !== null) {
      abortWarned(state, effects);
    } else {
      state.phase = 'idle';
      state.session = null;
      effects.push(hideAll());
    }
  } else if (type === 'chooseBreak') {
    state.phase = 'break';
    state.breakEndsAt = now + state.settings.breakMin * unit(state);
    state.lastChoice = null;
    effects.push(hideAll());
  }
  return accept(state, effects);
}

// The showWarning command for the current pick, built from the cloned or input state (not mutated).
function showWarning(state, tabId, deadline, entry) {
  const progress = state.progress[state.activeMode];
  return overlay(tabId, {
    type: COMMANDS.showWarning,
    deadline,
    hostname: entry,
    gainMin: state.session.lengthMin,
    buildingType: progress.pick,
    minutes: progress.minutes,
    required: requiredMinutes(progress.pick),
  });
}

// The warning sound (FR-6, AD-12, Story 4.2): only when a new countdown starts and the setting is on,
// right after its showWarning (AD-19 order). Never for a resent showWarning, the reminder or an abort.
function warningSound(state) {
  return state.settings.warningSound ? [playSound('warning')] : [];
}

// The effect for a non-blocked page in a running session without a warning (FR-3, Story 4.3): the
// corner timer with the session's end and the locked pick when timerDisplay is 'corner', else hide.
function cornerOrHide(state, tabId) {
  if (state.settings.timerDisplay !== 'corner') return hide(tabId);
  return overlay(tabId, {
    type: COMMANDS.showCornerTimer,
    endsAt: state.session.endsAt,
    buildingType: state.progress[state.activeMode].pick,
  });
}

// pageShown (FR-9 to FR-12, AD-5): while running, and in choice for the reminder; malformed payloads
// and every other case are lenient accepted no-ops (same object).
// - Choice: a blocked host shows the reminder in that tab (a new state object, nothing changed).
// - No warning: a blocked host in the active tab starts the 10 s countdown; any other host gets the
//   corner timer or hide (cornerOrHide).
// - Warning on tab A, page shown on A: a blocked host (route change, reload, recheck) resends
//   showWarning with the same deadline (the overlay ignores it); a non-blocked host is leaving:
//   clear the warning and replace it on A with cornerOrHide.
// - Warning on A, another tab activated: leaving A (clear + hide A); a blocked new tab then starts
//   its own fresh countdown, a non-blocked one with display corner gets the corner timer. Another
//   tab via load/history/recheck changes nothing.
// Leaving never touches session.endsAt, progress or anything but `warning`.
function reducePageShown(input, event, now) {
  const { tabId, hostname, via } = event;
  if (input.phase === 'choice') {
    // FR-12: every blocked page in choice shows the reminder (any via); no warning, nothing stored
    // but a new state object.
    if (!isNonNegativeInteger(tabId) || typeof hostname !== 'string') return accept(input, []);
    if (matchingEntry(hostname, input.blocklist) === null) return accept(input, []);
    return accept(structuredClone(input), [overlay(tabId, reminderCommand(input))]);
  }
  if (input.phase !== 'running' || !input.session) return accept(input, []);
  if (!isNonNegativeInteger(tabId) || typeof hostname !== 'string') return accept(input, []);
  const entry = matchingEntry(hostname, input.blocklist);

  if (input.warning === null) {
    if (entry === null) return accept(input, [cornerOrHide(input, tabId)]);
    const state = structuredClone(input);
    const deadline = now + WARNING_MS;
    state.warning = { tabId, deadline };
    return accept(state, [showWarning(state, tabId, deadline, entry), ...warningSound(state)]);
  }

  const warnedTab = input.warning.tabId;
  if (tabId === warnedTab) {
    if (entry !== null) return accept(input, [showWarning(input, tabId, input.warning.deadline, entry)]);
    const state = structuredClone(input);
    state.warning = null;
    return accept(state, [cornerOrHide(state, warnedTab)]);
  }

  if (via !== 'activate') return accept(input, []);
  const state = structuredClone(input);
  state.warning = null;
  const effects = [hide(warnedTab)];
  if (entry !== null) {
    const deadline = now + WARNING_MS;
    state.warning = { tabId, deadline };
    effects.push(showWarning(state, tabId, deadline, entry), ...warningSound(state));
  } else if (state.settings.timerDisplay === 'corner') {
    effects.push(cornerOrHide(state, tabId));
  }
  return accept(state, effects);
}

// tabRemoved (FR-10): closing the warned tab is leaving; the tab is gone, so no hide.
// Every other case is an accepted no-op (same object).
function reduceTabRemoved(input, event) {
  if (
    input.phase !== 'running' ||
    input.warning === null ||
    !isNonNegativeInteger(event.tabId) ||
    event.tabId !== input.warning.tabId
  ) {
    return accept(input, []);
  }
  const state = structuredClone(input);
  state.warning = null;
  return accept(state, []);
}

export function reduce(state, event, now) {
  const type = typeof event === 'object' && event !== null ? event.type : undefined;
  if (typeof type !== 'string' || !Object.hasOwn(EVENTS, type) || NOT_BUILT.includes(type)) {
    return reject(state, REASONS.unknownEvent);
  }

  if (type === EVENTS.pageShown) return reducePageShown(state, event, now);
  if (type === EVENTS.tabRemoved) return reduceTabRemoved(state, event);

  if (type === EVENTS.tick || type === EVENTS.startup) {
    const next = structuredClone(state);
    const effects = [];
    runTickSteps(next, now, effects);
    const needsCheck = next.phase === 'running' || next.phase === 'choice';
    if (type === EVENTS.startup && needsCheck && !effects.some((e) => e.type === 'checkActiveTab')) {
      effects.push(checkActiveTab());
    }
    return accept(next, effects);
  }

  return reduceIntent(state, event, now);
}
