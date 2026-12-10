// Stored-state migration (AD-17, Story 5.3). Pure: no chrome, no Date.now().
// From the v1 tag on, every change to the AD-6 shape raises SCHEMA_VERSION in
// core/state.js and adds one step here, with its own test.

import { initialState, SCHEMA_VERSION } from './state.js';

// Step n turns a version-n state into a version-(n+1) state. It gets a copy it
// may change freely and returns the new state; migrate() sets schemaVersion.
// Empty at the tag: there is no version before 1 to migrate from.
export const MIGRATIONS = Object.freeze({});

function isVersion(value) {
  return Number.isInteger(value) && value >= 0;
}

// True when migrate() can bring a fromVersion state up to toVersion step by step.
export function hasMigrationPath(fromVersion, { steps = MIGRATIONS, toVersion = SCHEMA_VERSION } = {}) {
  if (!isVersion(fromVersion) || !isVersion(toVersion) || fromVersion > toVersion) return false;
  for (let v = fromVersion; v < toVersion; v += 1) {
    if (!Object.hasOwn(steps, v) || typeof steps[v] !== 'function') return false;
  }
  return true;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// tryMigrate(stored, fromVersion) → state | null. Applies the steps one version
// at a time up to SCHEMA_VERSION. Returns null when there is no path (a version
// older than the tag, newer than the code, not a version at all, a missing
// step), when a step throws, or when the result of the steps is not an object
// holding every top-level key of initialState() (an async step or a step that
// drops a key). At the current version it returns a copy, unchecked.
// Never throws or mutates `stored`. The options are for tests only.
export function tryMigrate(stored, fromVersion, { steps = MIGRATIONS, toVersion = SCHEMA_VERSION } = {}) {
  if (!isPlainObject(stored)) return null;
  if (!hasMigrationPath(fromVersion, { steps, toVersion })) return null;
  if (fromVersion === toVersion) return structuredClone(stored);
  try {
    let state = structuredClone(stored);
    for (let v = fromVersion; v < toVersion; v += 1) {
      state = steps[v](state);
      if (!isPlainObject(state)) return null;
      state = { ...state, schemaVersion: v + 1 };
    }
    for (const key of Object.keys(initialState())) {
      // chrome.storage drops undefined values, so undefined counts as missing.
      if (!Object.hasOwn(state, key) || state[key] === undefined) return null;
    }
    return state;
  } catch {
    return null;
  }
}

// migrate(stored, fromVersion) → state (AD-17). The migrated state, or
// initialState() when tryMigrate finds no path or a step fails.
export function migrate(stored, fromVersion, options) {
  return tryMigrate(stored, fromVersion, options) ?? initialState();
}
