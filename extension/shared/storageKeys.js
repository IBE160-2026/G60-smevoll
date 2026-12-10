// Stored state keys (AD-6). Imports nothing (dependency table: shared/ → nothing).
// A new key is added here and in core/state.js initialState() in the same change.

export const STORAGE_KEYS = Object.freeze({
  schemaVersion: 'schemaVersion',
  settings: 'settings',
  blocklist: 'blocklist',
  activeMode: 'activeMode',
  phase: 'phase',
  session: 'session',
  breakEndsAt: 'breakEndsAt',
  lastChoice: 'lastChoice',
  progress: 'progress',
  lastSeen: 'lastSeen',
  warning: 'warning',
});

// Storage area per key: 'warning' lives in chrome.storage.session, all others in local.
export const STORAGE_AREA = Object.freeze({
  schemaVersion: 'local',
  settings: 'local',
  blocklist: 'local',
  activeMode: 'local',
  phase: 'local',
  session: 'local',
  breakEndsAt: 'local',
  lastChoice: 'local',
  progress: 'local',
  lastSeen: 'local',
  warning: 'session',
});
