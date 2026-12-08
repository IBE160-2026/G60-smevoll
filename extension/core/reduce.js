// The pure reducer (AD-2): reduce(state, event, now) → { state, effects, result }.
// Never throws on any event, never mutates its input, imports core/ only.
// The current time arrives as `now`; new Date(now) is used only via localDate.

import { EVENTS } from './events.js';
import { hideAll, checkActiveTab, playSound, focusApp } from './effects.js';
import { requiredMinutes } from './buildings.js';
import { unitMs, localDate } from './time.js';
import { normalize, matches } from './blocklist.js';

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

// Intents whose story is not built yet: rejected with unknownEvent.
export const NOT_BUILT = Object.freeze([
  'abortSession',
  'countdownExpired',
  'pickBuilding',
  'updateSettings',
  'setDemoMode',
  'resetDemo',
]);

// A sound is played only if the end is detected within this many ms of the end time (AD-12).
const SOUND_LATE_LIMIT_MS = 45000;

// A tick more than this many ms after lastSeen means Chrome was closed or the PC slept (AD-4 step 1).
// The heartbeat alarm refreshes lastSeen every 30 s while Chrome runs.
const GAP_LIMIT_MS = 45000;

// Session Lifecycle table: the phases each built intent is accepted in.
const ACCEPTED_IN = Object.freeze({
  startSession: ['idle', 'choice', 'break'],
  stopSession: ['running'],
  chooseBreak: ['choice'],
  markSeen: ['idle', 'running', 'choice', 'break'],
  openApp: ['idle', 'running', 'choice', 'break'],
  addBlocked: ['idle', 'running', 'choice', 'break'],
  removeBlocked: ['idle', 'running', 'choice', 'break'],
});

// Allowed payload fields besides `type`, all required.
const PAYLOAD_FIELDS = Object.freeze({
  startSession: [],
  stopSession: [],
  chooseBreak: [],
  markSeen: ['finishedCount', 'minutes'],
  openApp: [],
  addBlocked: ['domain'],
  removeBlocked: ['domain'],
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
  state.phase = 'choice';

  if (state.settings.sound && now - endsAt <= SOUND_LATE_LIMIT_MS) effects.push(playSound('end'));
  effects.push(hideAll());
  effects.push(checkActiveTab());
}

function endBreak(state, now, effects) {
  const { breakEndsAt } = state;
  state.phase = 'idle';
  state.breakEndsAt = null;
  if (state.settings.sound && now - breakEndsAt <= SOUND_LATE_LIMIT_MS) effects.push(playSound('end'));
}

// AD-4 tick steps built so far: gap (step 1), last seen (step 2), then completion / break end (step 4).
// The warning-abort step (step 3) comes in Epic 2.
function runTickSteps(state, now, effects) {
  // Step 1, gap: a running session pauses while no tick ran; breaks are never shifted.
  if (state.phase === 'running' && state.session && now - state.lastSeen > GAP_LIMIT_MS) {
    state.session.endsAt += now - state.lastSeen;
    state.session.resumed = true;
    if (state.warning !== null) {
      state.warning = null;
      effects.push(hideAll(), checkActiveTab());
    }
  }
  // Step 2, last seen: in every phase.
  state.lastSeen = now;
  // Step 4, completion / break end.
  if (state.phase === 'running' && state.session && now >= state.session.endsAt) {
    completeSession(state, now, effects);
  } else if (state.phase === 'break' && state.breakEndsAt !== null && now >= state.breakEndsAt) {
    endBreak(state, now, effects);
  }
}

function reduceIntent(input, event, now) {
  const { type } = event;
  if (!ACCEPTED_IN[type].includes(input.phase)) return reject(input, REASONS.wrongPhase);
  if (!hasExactFields(event, PAYLOAD_FIELDS[type])) return reject(input, REASONS.invalidPayload);

  if (type === 'openApp') return accept(input, [focusApp()]);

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

  if (type === 'startSession') {
    if (input.phase === 'choice') effects.push(hideAll());
    const { lengthMin } = state.settings;
    state.phase = 'running';
    state.session = { startedAt: now, lengthMin, endsAt: now + lengthMin * unit(state), resumed: false };
    state.breakEndsAt = null;
    state.lastChoice = null;
    state.progress[state.activeMode].pickLocked = true;
    effects.push(checkActiveTab());
  } else if (type === 'stopSession') {
    state.phase = 'idle';
    state.session = null;
    effects.push(hideAll());
  } else if (type === 'chooseBreak') {
    state.phase = 'break';
    state.breakEndsAt = now + state.settings.breakMin * unit(state);
    state.lastChoice = null;
    effects.push(hideAll());
  }
  return accept(state, effects);
}

export function reduce(state, event, now) {
  const type = typeof event === 'object' && event !== null ? event.type : undefined;
  if (typeof type !== 'string' || !Object.hasOwn(EVENTS, type) || NOT_BUILT.includes(type)) {
    return reject(state, REASONS.unknownEvent);
  }

  if (type === EVENTS.pageShown || type === EVENTS.tabRemoved) return accept(state, []);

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
