// Chrome tab signals (AD-18): navigation, tab switch, window focus and tab close become core events.
// Every listener first reads `phase` from storage.local; unless running or choice it returns without
// touching chrome.tabs, chrome.windows or chrome.scripting and enqueues nothing (privacy rule).
// URLs are reduced to hostnames in memory only; nothing here stores or logs a URL or hostname.

import { pageShown, tabRemoved, PAGE_SHOWN_VIA } from '../core/events.js';

const WATCHED_PHASES = Object.freeze(['running', 'choice']);

// new URL(url).hostname, or '' for a missing or unparsable URL.
export function hostnameOf(url) {
  if (typeof url !== 'string' || url === '') return '';
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

// The hostname a tab shows, from its url or, while it is still loading, its pendingUrl.
export function tabHostname(tab) {
  return hostnameOf((tab && (tab.url || tab.pendingUrl)) || '');
}

// The active tab of the last-focused normal window, or null.
export async function activeTab(chromeApi) {
  const win = await chromeApi.windows.getLastFocused({ windowTypes: ['normal'] });
  if (!win || win.id === undefined) return null;
  const [tab] = await chromeApi.tabs.query({ active: true, windowId: win.id });
  return tab && Number.isInteger(tab.id) ? tab : null;
}

async function isWatching(chromeApi) {
  const { phase } = await chromeApi.storage.local.get('phase');
  return WATCHED_PHASES.includes(phase);
}

// enqueueSignal(event) is fire-and-forget (the background's enqueue(event).catch(() => {})).
// Returns the listener functions; each returns a promise that never rejects (for tests).
export function createSignalHandlers({ chrome: chromeApi, enqueueSignal }) {
  // Runs a listener body; failures are logged with fixed text only, never the error or a URL.
  function guarded(label, body) {
    return async (...args) => {
      try {
        await body(...args);
      } catch {
        console.error(`signals: ${label} failed`);
      }
    };
  }

  // pageShown only for the active tab of the last-focused normal window.
  async function showIfActive(tabId, hostnameFrom, via) {
    const tab = await activeTab(chromeApi);
    if (!tab || tab.id !== tabId) return;
    enqueueSignal(pageShown(tabId, hostnameFrom(tab), via));
  }

  function navigation(via) {
    return guarded(`navigation ${via}`, async (details) => {
      if (!details || details.frameId !== 0) return;
      if (!(await isWatching(chromeApi))) return;
      await showIfActive(details.tabId, () => hostnameOf(details.url), via);
    });
  }

  return Object.freeze({
    onCommitted: navigation(PAGE_SHOWN_VIA.load),
    onHistoryStateUpdated: navigation(PAGE_SHOWN_VIA.history),

    onActivated: guarded('tab activated', async (info) => {
      if (!(await isWatching(chromeApi))) return;
      await showIfActive(info && info.tabId, tabHostname, PAGE_SHOWN_VIA.activate);
    }),

    onFocusChanged: guarded('window focus', async (windowId) => {
      // Switching to another program is not leaving and triggers nothing.
      if (windowId === chromeApi.windows.WINDOW_ID_NONE) return;
      if (!(await isWatching(chromeApi))) return;
      let win;
      try {
        win = await chromeApi.windows.get(windowId);
      } catch {
        return; // A window the extension cannot see (e.g. DevTools) is not a normal window.
      }
      if (!win || win.type !== 'normal') return;
      const [tab] = await chromeApi.tabs.query({ active: true, windowId });
      if (!tab || !Number.isInteger(tab.id)) return;
      enqueueSignal(pageShown(tab.id, tabHostname(tab), PAGE_SHOWN_VIA.activate));
    }),

    onRemoved: guarded('tab removed', async (tabId) => {
      if (!(await isWatching(chromeApi))) return;
      enqueueSignal(tabRemoved(tabId));
    }),
  });
}
