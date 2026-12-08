// Two-area load and save of the stored state (AD-3, AD-6, AD-17).
// Only shell/ writes storage (AD-1).

import { STORAGE_KEYS, STORAGE_AREA } from '../shared/storageKeys.js';
import { initialState, SCHEMA_VERSION } from '../core/state.js';

// Pure: routes each AD-6 key to its area and drops keys not in STORAGE_KEYS.
// Never mutates `state`.
export function splitByArea(state) {
  const local = {};
  const session = {};
  for (const key of Object.keys(state)) {
    if (!Object.hasOwn(STORAGE_KEYS, key)) continue;
    if (STORAGE_AREA[key] === 'session') session[key] = state[key];
    else local[key] = state[key];
  }
  return { local, session };
}

// Reads both areas and merges them. A missing or different schemaVersion clears
// both areas and returns initialState(); the queue then saves it (AD-17).
export async function loadState() {
  const [local, session] = await Promise.all([
    chrome.storage.local.get(null),
    chrome.storage.session.get(null),
  ]);
  const stored = { ...local, ...session };
  if (stored.schemaVersion !== SCHEMA_VERSION) {
    console.warn('Stored schemaVersion', stored.schemaVersion, 'does not match', SCHEMA_VERSION, '- resetting state');
    await Promise.all([chrome.storage.local.clear(), chrome.storage.session.clear()]);
    return initialState();
  }
  // storage.session is emptied when the browser restarts; refill its keys from
  // initialState() so the loaded state keeps the AD-6 shape.
  const initial = initialState();
  for (const key of Object.keys(STORAGE_AREA)) {
    if (STORAGE_AREA[key] === 'session' && !Object.hasOwn(stored, key)) stored[key] = initial[key];
  }
  return stored;
}

// At most one set per area; an area with no keys is not written.
export async function saveState(state) {
  const { local, session } = splitByArea(state);
  const writes = [];
  if (Object.keys(local).length > 0) writes.push(chrome.storage.local.set(local));
  if (Object.keys(session).length > 0) writes.push(chrome.storage.session.set(session));
  await Promise.all(writes);
}
