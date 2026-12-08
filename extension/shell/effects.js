// Effect handlers (AD-19). Story 1.1 implements only focusApp.
// Failed Chrome calls are caught and logged to the console only.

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
