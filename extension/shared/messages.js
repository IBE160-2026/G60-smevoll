// One message contract (AD-11). Every message is { type, ...payload }.
// Imports nothing (dependency table: shared/ → nothing).

// Intents: view → shell. core/events.js keeps its own copy (core may not import
// shared/); tests/contracts.test.js checks that both lists match.
export const INTENTS = Object.freeze({
  startSession: 'startSession',
  stopSession: 'stopSession',
  abortSession: 'abortSession',
  countdownExpired: 'countdownExpired',
  chooseBreak: 'chooseBreak',
  pickBuilding: 'pickBuilding',
  markSeen: 'markSeen',
  updateSettings: 'updateSettings',
  addBlocked: 'addBlocked',
  removeBlocked: 'removeBlocked',
  setDemoMode: 'setDemoMode',
  resetDemo: 'resetDemo',
  openApp: 'openApp',
});

// Commands: shell → overlay. They carry their render data (AD-20).
export const COMMANDS = Object.freeze({
  showWarning: 'showWarning',
  showAborted: 'showAborted',
  showReminder: 'showReminder',
  showCornerTimer: 'showCornerTimer',
  hide: 'hide',
});

// Messages to the offscreen document carry target: OFFSCREEN_TARGET. Pages ignore them.
export const OFFSCREEN_TARGET = 'offscreen';
// The one offscreen message type: { target, type: OFFSCREEN_PLAY_SOUND, sound }.
export const OFFSCREEN_PLAY_SOUND = 'playSound';

// Rejection reasons in { ok: false, reason }. Their meaning is fixed in Story 1.2;
// duplicate (addBlocked: already matched) and notFound (removeBlocked: no such entry) come from Story 2.1.
export const REASONS = Object.freeze({
  wrongPhase: 'wrongPhase',
  outOfRange: 'outOfRange',
  invalidPayload: 'invalidPayload',
  unknownEvent: 'unknownEvent',
  duplicate: 'duplicate',
  notFound: 'notFound',
});
