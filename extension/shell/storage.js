// Two-area load and save of the stored state (AD-3, AD-6, AD-17).
// Only shell/ writes storage (AD-1).

import { STORAGE_KEYS, STORAGE_AREA } from '../shared/storageKeys.js';
import { initialState, SCHEMA_VERSION } from '../core/state.js';
import { tryMigrate } from '../core/migrate.js';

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

// storage.session is emptied when the browser restarts; refill its keys from
// initialState() so the state keeps the AD-6 shape. Mutates and returns `state`.
function fillSessionKeys(state) {
  const initial = initialState();
  for (const key of Object.keys(STORAGE_AREA)) {
    if (STORAGE_AREA[key] === 'session' && !Object.hasOwn(state, key)) state[key] = initial[key];
  }
  return state;
}

// Writes `next` first, then removes the stored keys it no longer has, so a
// failure part-way never leaves storage empty.
async function replaceStored(next, local, session) {
  await saveState(next);
  const kept = splitByArea(next);
  const staleLocal = Object.keys(local).filter((key) => !Object.hasOwn(kept.local, key));
  const staleSession = Object.keys(session).filter((key) => !Object.hasOwn(kept.session, key));
  const removals = [];
  if (staleLocal.length > 0) removals.push(chrome.storage.local.remove(staleLocal));
  if (staleSession.length > 0) removals.push(chrome.storage.session.remove(staleSession));
  await Promise.all(removals);
}

// Reads both areas and merges them (AD-17, Story 5.3). A missing schemaVersion
// (fresh install) saves initialState(); a different one runs core/migrate.js
// and saves its result, which is initialState() when there is no path. The
// options are for tests only (a test-only step list and target version).
export async function loadState(options = {}) {
  const target = options.toVersion ?? SCHEMA_VERSION;
  const [local, session] = await Promise.all([
    chrome.storage.local.get(null),
    chrome.storage.session.get(null),
  ]);
  const stored = { ...local, ...session };
  if (stored.schemaVersion === target) return fillSessionKeys(stored);

  let next;
  if (!Object.hasOwn(stored, 'schemaVersion')) {
    next = initialState();
  } else {
    const from = stored.schemaVersion;
    // Same result as migrate(); tryMigrate also says whether it migrated or reset.
    // Session keys are refilled first: the session area is empty after a browser
    // restart, and tryMigrate rejects a result that lacks an AD-6 key.
    const migrated = tryMigrate(fillSessionKeys({ ...stored }), from, options);
    next = migrated ?? initialState();
    if (migrated !== null) {
      console.info('Stored schemaVersion', from, 'migrated to', target);
    } else {
      console.warn('Stored schemaVersion', from, 'could not be migrated to', target, '- resetting state');
    }
  }
  await replaceStored(next, local, session);
  return next;
}

// At most one set per area; an area with no keys is not written.
export async function saveState(state) {
  const { local, session } = splitByArea(state);
  const writes = [];
  if (Object.keys(local).length > 0) writes.push(chrome.storage.local.set(local));
  if (Object.keys(session).length > 0) writes.push(chrome.storage.session.set(session));
  await Promise.all(writes);
}
