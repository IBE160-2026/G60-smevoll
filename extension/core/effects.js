// Effects are a fixed list, run by the shell in list order after the save (AD-19).
// Pure: no chrome, no Date.now(). Every effect is { type, ...payload }.

// Key order is the AD-19 list order.
export const EFFECTS = Object.freeze({
  overlay: 'overlay',
  hide: 'hide',
  hideAll: 'hideAll',
  checkActiveTab: 'checkActiveTab',
  playSound: 'playSound',
  openFullscreen: 'openFullscreen',
  focusApp: 'focusApp',
});

export function overlay(tabId, command) {
  return { type: EFFECTS.overlay, tabId, command };
}

export function hide(tabId) {
  return { type: EFFECTS.hide, tabId };
}

// exceptTabId is optional: omitted, hide goes to every tab.
export function hideAll(exceptTabId) {
  return exceptTabId === undefined
    ? { type: EFFECTS.hideAll }
    : { type: EFFECTS.hideAll, exceptTabId };
}

export function checkActiveTab() {
  return { type: EFFECTS.checkActiveTab };
}

export function playSound(sound) {
  return { type: EFFECTS.playSound, sound };
}

export function openFullscreen() {
  return { type: EFFECTS.openFullscreen };
}

export function focusApp() {
  return { type: EFFECTS.focusApp };
}
