// Effect handlers (AD-19), one per EFFECTS key, run in list order after the save.
// In Epic 1 focusApp and playSound do real work; the rest log until Epics 2/4.
// Failed Chrome calls are caught and logged to the console only.

import { EFFECTS } from '../core/effects.js';
import { playSound } from './sound.js';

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

function notBuilt(effect) {
  console.log('effect not built yet', effect);
}

export const HANDLERS = Object.freeze({
  [EFFECTS.overlay]: notBuilt,
  [EFFECTS.hide]: notBuilt,
  [EFFECTS.hideAll]: notBuilt,
  [EFFECTS.checkActiveTab]: notBuilt,
  [EFFECTS.playSound]: (effect) => playSound(effect.sound),
  [EFFECTS.openFullscreen]: notBuilt,
  [EFFECTS.focusApp]: () => focusApp(),
});

// Runs every effect in order. A throwing or rejecting handler, or an unknown
// effect type, is logged and the remaining effects still run.
export async function runEffects(effects, handlers = HANDLERS) {
  for (const effect of effects) {
    const type = effect !== null && typeof effect === 'object' ? effect.type : undefined;
    if (typeof type !== 'string' || !Object.hasOwn(handlers, type)) {
      console.error('runEffects: unknown effect', effect);
      continue;
    }
    try {
      await handlers[type](effect);
    } catch (error) {
      console.error('runEffects: effect failed', type, error);
    }
  }
}
