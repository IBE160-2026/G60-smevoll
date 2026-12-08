// Core events are a fixed list (AD-18). Pure: no chrome, no Date.now().
// The intent names are duplicated from shared/messages.js because core/ may only
// import core/; tests/contracts.test.js checks that both lists match.

export const EVENTS = Object.freeze({
  tick: 'tick',
  startup: 'startup',
  pageShown: 'pageShown',
  tabRemoved: 'tabRemoved',
  // Intents (AD-11), with their payload as sent by the view.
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

// How a page came to be shown (AD-18 signal table).
export const PAGE_SHOWN_VIA = Object.freeze({
  load: 'load',
  history: 'history',
  activate: 'activate',
  recheck: 'recheck',
});

export function tick() {
  return { type: EVENTS.tick };
}

export function startup() {
  return { type: EVENTS.startup };
}

export function pageShown(tabId, hostname, via) {
  return { type: EVENTS.pageShown, tabId, hostname, via };
}

export function tabRemoved(tabId) {
  return { type: EVENTS.tabRemoved, tabId };
}
