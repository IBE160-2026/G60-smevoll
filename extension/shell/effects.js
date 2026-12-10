// Effect handlers (AD-19), one per EFFECTS key, run in list order after the save.
// overlay, hide, hideAll and checkActiveTab are real from Story 2.2; openFullscreen from Story 4.4.
// Failed Chrome calls are caught and logged to the console only; tab and scripting failures are logged
// with fixed text and the tabId only (never a URL, hostname or the error object).

import { EFFECTS } from '../core/effects.js';
import { pageShown, PAGE_SHOWN_VIA } from '../core/events.js';
import { COMMANDS } from '../shared/messages.js';
import { buildingName } from '../shared/text.js';
import { playSound } from './sound.js';
import { activeTab, tabHostname } from './signals.js';

export const OVERLAY_FILE = 'overlay/overlay.js';

// Commands that carry building numbers; the shell adds the definite names (core emits numbers only).
const NAMED_COMMANDS = new Set([COMMANDS.showWarning, COMMANDS.showAborted, COMMANDS.showReminder]);

export const APP_PATH = 'pages/app/app.html';

// Shared by overlapping calls (fast double click), so only one tab is created.
let focusAppInFlight = null;

// Find the Focus App tab by its URL and focus it and its window, or create it.
// Tabs are matched by URL prefix, so an app URL with a #hash still matches;
// a tab still loading is matched by its pendingUrl.
export function focusApp() {
  if (!focusAppInFlight) {
    focusAppInFlight = runFocusApp().finally(() => {
      focusAppInFlight = null;
    });
  }
  return focusAppInFlight;
}

async function runFocusApp() {
  try {
    const appUrl = chrome.runtime.getURL(APP_PATH);
    const tabs = await chrome.tabs.query({});
    const tab = tabs.find((t) => {
      const url = t.url || t.pendingUrl;
      return typeof url === 'string' && url.startsWith(appUrl);
    });
    if (tab) {
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
    } else {
      await chrome.tabs.create({ url: appUrl });
    }
  } catch (error) {
    console.error('focusApp failed', error);
  }
}

export const FULLSCREEN_PATH = 'pages/fullscreen/fullscreen.html';

// Shared by overlapping calls, so only one window is created.
let openFullscreenInFlight = null;

// The full-screen timer window (FR-3, AD-19, Story 4.4): find it by its URL and leave it where it is (no
// focus, no move), or create one popup that does not take focus, so it never covers a warning countdown.
// No window id is stored; the extension never closes it. Failures are logged with the error name only.
export function openFullscreen() {
  if (!openFullscreenInFlight) {
    openFullscreenInFlight = runOpenFullscreen().finally(() => {
      openFullscreenInFlight = null;
    });
  }
  return openFullscreenInFlight;
}

async function runOpenFullscreen() {
  try {
    const url = chrome.runtime.getURL(FULLSCREEN_PATH);
    const tabs = await chrome.tabs.query({});
    const open = tabs.some((t) => {
      const tabUrl = t.url || t.pendingUrl;
      return typeof tabUrl === 'string' && tabUrl.startsWith(url);
    });
    if (open) return;
    await chrome.windows.create({ type: 'popup', url, focused: false });
  } catch (error) {
    console.error('openFullscreen failed', String(error?.name ?? 'Error'));
  }
}

// The command as sent to the overlay: a copy with buildingName / nextBuildingName added. The corner
// timer gets the capitalised display name, as in the HUD («Naust»); the windows the definite form.
export function overlayMessage(command) {
  const message = { ...command };
  if (command.type === COMMANDS.showCornerTimer) {
    message.buildingName = buildingName(command.buildingType, 'display');
  } else if (NAMED_COMMANDS.has(command.type)) {
    message.buildingName = buildingName(command.buildingType, 'definite');
    if (Object.hasOwn(command, 'nextBuildingType')) {
      message.nextBuildingName = buildingName(command.nextBuildingType, 'definite');
    }
  }
  return message;
}

// Inject the overlay into the tab's top frame, then send it the command. No send after a failed injection.
// The corner timer is sent to every normal page, so its injection failures (chrome://, the Web Store, the
// PDF viewer, the Focus App tab) are expected and stay quiet (AD-9).
async function showOverlay({ tabId, command }) {
  if (command === null || typeof command !== 'object') {
    console.error('overlay: no command for tab', tabId);
    return;
  }
  const message = overlayMessage(command);
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      files: [OVERLAY_FILE],
      injectImmediately: true,
    });
  } catch {
    if (command.type !== COMMANDS.showCornerTimer) console.error('overlay: injection failed in tab', tabId);
    return;
  }
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    console.error('overlay: send failed in tab', tabId);
  }
}

// A tab without an overlay has no receiver; that failure is expected and stays quiet.
async function hideTab({ tabId }) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: COMMANDS.hide });
  } catch {
    // quiet
  }
}

// hide to every tab except exceptTabId, in parallel. Never injects.
async function hideAllTabs({ exceptTabId }) {
  let tabs;
  try {
    tabs = await chrome.tabs.query({});
  } catch {
    console.error('hideAll: tab query failed');
    return;
  }
  await Promise.all(
    tabs
      .filter((tab) => Number.isInteger(tab.id) && tab.id !== exceptTabId)
      .map((tab) => chrome.tabs.sendMessage(tab.id, { type: COMMANDS.hide }).catch(() => {})),
  );
}

// handlers for runEffects. enqueueSignal(event) must be fire-and-forget: an effect that awaited the
// queue would deadlock it (effects run before the queue moves on).
export function createHandlers({ enqueueSignal }) {
  async function checkActiveTab() {
    let tab;
    try {
      tab = await activeTab(chrome);
    } catch {
      console.error('checkActiveTab: active tab lookup failed');
      return;
    }
    if (!tab) return;
    enqueueSignal(pageShown(tab.id, tabHostname(tab), PAGE_SHOWN_VIA.recheck));
  }

  return Object.freeze({
    [EFFECTS.overlay]: (effect) => showOverlay(effect),
    [EFFECTS.hide]: (effect) => hideTab(effect),
    [EFFECTS.hideAll]: (effect) => hideAllTabs(effect),
    [EFFECTS.checkActiveTab]: () => checkActiveTab(),
    [EFFECTS.playSound]: (effect) => playSound(effect.sound),
    [EFFECTS.openFullscreen]: () => openFullscreen(),
    [EFFECTS.focusApp]: () => focusApp(),
  });
}

// Default handlers (tests): checkActiveTab finds the tab but has no queue to send to.
export const HANDLERS = createHandlers({ enqueueSignal: () => {} });

// Runs every effect in order. A throwing or rejecting handler, or an unknown
// effect type, is logged and the remaining effects still run. Logs carry only the effect type
// and the error's name, never the effect object or the error message: no URL, hostname or
// command payload reaches the console (Story 2.8, NFR-6).
export async function runEffects(effects, handlers = HANDLERS) {
  for (const effect of effects) {
    const type = effect !== null && typeof effect === 'object' ? effect.type : undefined;
    if (typeof type !== 'string' || !Object.hasOwn(handlers, type)) {
      console.error('runEffects: unknown effect', typeof type === 'string' ? type : String(type));
      continue;
    }
    try {
      await handlers[type](effect);
    } catch (error) {
      console.error('runEffects: effect failed', type, String(error?.name ?? 'Error'));
    }
  }
}
