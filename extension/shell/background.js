// Service worker entry. Every Chrome listener is registered synchronously at the
// top level, and only static imports are used (Conventions: Listeners).
import { focusApp, runEffects, createHandlers } from './effects.js';
import { createQueue } from './queue.js';
import { loadState, saveState } from './storage.js';
import { armTimers } from './timers.js';
import { createSignalHandlers } from './signals.js';
import { tick, startup } from '../core/events.js';
import { INTENTS, REASONS, OFFSCREEN_TARGET } from '../shared/messages.js';

const handlers = createHandlers({ enqueueSignal });

const enqueue = createQueue({
  load: loadState,
  save: saveState,
  arm: (state) => armTimers(state, () => enqueueSignal(tick())),
  runEffects: (effects) => runEffects(effects, handlers),
});

const signals = createSignalHandlers({ chrome, enqueueSignal });

// Chrome signals have no sender to reply to; the queue has already logged a failure.
function enqueueSignal(event) {
  enqueue(event).catch(() => {});
}

function isIntent(message) {
  return (
    message !== null &&
    typeof message === 'object' &&
    typeof message.type === 'string' &&
    Object.hasOwn(INTENTS, message.type)
  );
}

chrome.action.onClicked.addListener(() => {
  focusApp();
});

// Only intents are accepted from messages; core signals come from Chrome (AD-18).
// Pages never receive state, only { ok } replies (AD-11).
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message !== null && typeof message === 'object' && message.target === OFFSCREEN_TARGET) {
    return false;
  }
  if (!isIntent(message)) {
    sendResponse({ ok: false, reason: REASONS.unknownEvent });
    return false;
  }
  // On a queue failure (already logged) reply with nothing so the sender is not left waiting.
  enqueue(message).then(sendResponse, () => sendResponse());
  return true;
});

chrome.runtime.onStartup.addListener(() => enqueueSignal(startup()));
chrome.runtime.onInstalled.addListener(() => enqueueSignal(startup()));
chrome.alarms.onAlarm.addListener(() => enqueueSignal(tick()));

// Tab signals (FR-9, FR-11). Each returns at once unless the phase is running or choice.
chrome.webNavigation.onCommitted.addListener(signals.onCommitted);
chrome.webNavigation.onHistoryStateUpdated.addListener(signals.onHistoryStateUpdated);
chrome.tabs.onActivated.addListener(signals.onActivated);
chrome.windows.onFocusChanged.addListener(signals.onFocusChanged);
chrome.tabs.onRemoved.addListener(signals.onRemoved);

// Every worker start ticks and re-arms the timers (AD-5).
enqueueSignal(startup());
