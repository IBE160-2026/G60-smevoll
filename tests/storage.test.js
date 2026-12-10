// Two-area storage (AD-3, AD-6, AD-17) against a stubbed chrome.storage.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { splitByArea, loadState, saveState } from '../extension/shell/storage.js';
import { initialState } from '../extension/core/state.js';

function area(initial = {}) {
  const data = { ...initial };
  const calls = { get: [], set: [], clear: 0, remove: [] };
  return {
    data,
    calls,
    api: {
      get: async (keys) => { calls.get.push(keys); return structuredClone(data); },
      set: async (items) => { calls.set.push(items); Object.assign(data, structuredClone(items)); },
      clear: async () => { calls.clear += 1; for (const k of Object.keys(data)) delete data[k]; },
      remove: async (keys) => { calls.remove.push(keys); for (const k of keys) delete data[k]; },
    },
  };
}

let local;
let session;
let warned;
let informed;
let originalWarn;
let originalInfo;

function stub(localData, sessionData) {
  local = area(localData);
  session = area(sessionData);
  globalThis.chrome = { storage: { local: local.api, session: session.api } };
}

beforeEach(() => {
  warned = [];
  informed = [];
  originalWarn = console.warn;
  originalInfo = console.info;
  console.warn = (...args) => warned.push(args);
  console.info = (...args) => informed.push(args);
});

afterEach(() => {
  console.warn = originalWarn;
  console.info = originalInfo;
  delete globalThis.chrome;
});

test('splitByArea routes warning to session, the other ten keys to local, drops foreign keys', () => {
  const state = { ...initialState(), warning: { tabId: 3, deadline: 99 }, foreign: 1, other: 'x' };
  const before = structuredClone(state);
  const { local: l, session: s } = splitByArea(state);
  assert.deepEqual(Object.keys(s), ['warning']);
  assert.deepEqual(s.warning, { tabId: 3, deadline: 99 });
  assert.equal(Object.keys(l).length, 10);
  assert.ok(!('warning' in l));
  assert.ok(!('foreign' in l) && !('other' in l) && !('foreign' in s));
  assert.deepEqual(state, before);
});

test('saveState writes one set per area', async () => {
  stub();
  await saveState(initialState());
  assert.equal(local.calls.set.length, 1);
  assert.equal(session.calls.set.length, 1);
  assert.deepEqual(session.calls.set[0], { warning: null });
  assert.equal(Object.keys(local.calls.set[0]).length, 10);
});

test('saveState skips an area with no keys', async () => {
  stub();
  await saveState({ phase: 'idle', foreign: 1 });
  assert.deepEqual(local.calls.set, [{ phase: 'idle' }]);
  assert.deepEqual(session.calls.set, []);
});

test('loadState merges both areas when schemaVersion is 1', async () => {
  const state = initialState();
  state.phase = 'running';
  const { local: l } = splitByArea(state);
  stub(l, { warning: { tabId: 1, deadline: 5 } });
  const loaded = await loadState();
  assert.deepEqual(loaded, { ...state, warning: { tabId: 1, deadline: 5 } });
  assert.deepEqual(local.calls.get, [null]);
  assert.deepEqual(session.calls.get, [null]);
  assert.equal(local.calls.clear + session.calls.clear, 0);
  assert.deepEqual(warned, []);
});

test('loadState fills missing session keys after a browser restart, without a reset', async () => {
  const { local: l } = splitByArea(initialState());
  stub(l, {});
  const loaded = await loadState();
  assert.equal(loaded.warning, null);
  assert.ok(Object.hasOwn(loaded, 'warning'));
  assert.deepEqual(loaded, initialState());
  assert.equal(local.calls.clear + session.calls.clear, 0);
  assert.deepEqual(warned, []);
});

test('loadState at the current version writes nothing and logs nothing', async () => {
  const state = initialState();
  state.progress.real.minutes = 90;
  const { local: l } = splitByArea(state);
  stub(l, { warning: null });
  const loaded = await loadState();
  assert.deepEqual(loaded, state);
  assert.deepEqual(local.calls.set, []);
  assert.deepEqual(session.calls.set, []);
  assert.deepEqual(local.calls.remove, []);
  assert.deepEqual(session.calls.remove, []);
  assert.equal(local.calls.clear + session.calls.clear, 0);
  assert.deepEqual(warned, []);
  assert.deepEqual(informed, []);
});

test('loadState on a fresh install (no schemaVersion) saves initialState() without a log', async () => {
  stub({}, {});
  const loaded = await loadState();
  assert.deepEqual(loaded, initialState());
  assert.deepEqual(local.data, splitByArea(initialState()).local);
  assert.deepEqual(session.data, { warning: null });
  assert.equal(local.calls.clear + session.calls.clear, 0);
  assert.deepEqual(warned, []);
  assert.deepEqual(informed, []);
});

test('loadState with no schemaVersion but leftover keys saves initialState() and drops them', async () => {
  stub({ phase: 'running', junk: 1 }, { warning: { tabId: 1, deadline: 5 }, other: 2 });
  const loaded = await loadState();
  assert.deepEqual(loaded, initialState());
  assert.deepEqual(local.data, splitByArea(initialState()).local);
  assert.deepEqual(session.data, { warning: null });
  assert.deepEqual(local.calls.remove, [['junk']]);
  assert.deepEqual(session.calls.remove, [['other']]);
});

for (const [label, version] of [['0', 0], ['2', 2], ['a string', '1'], ['null', null]]) {
  test(`loadState with schemaVersion ${label} has no migration: saves initialState() and warns once`, async () => {
    stub({ schemaVersion: version, phase: 'running', progress: { junk: true }, junk: 1 }, { warning: { tabId: 1, deadline: 5 } });
    const loaded = await loadState();
    assert.deepEqual(loaded, initialState());
    assert.deepEqual(local.data, splitByArea(initialState()).local);
    assert.deepEqual(session.data, { warning: null });
    assert.equal(local.calls.clear + session.calls.clear, 0);
    assert.equal(warned.length, 1);
    assert.deepEqual(informed, []);
  });
}

test('loadState writes before it removes stale keys', async () => {
  const order = [];
  stub({ schemaVersion: 0, junk: 1 }, {});
  const { set, remove } = local.api;
  local.api.set = async (items) => { order.push('set'); return set(items); };
  local.api.remove = async (keys) => { order.push('remove'); return remove(keys); };
  await loadState();
  assert.deepEqual(order, ['set', 'remove']);
});

test('loadState keeps stored data when a set fails, so nothing is lost', async () => {
  stub({ schemaVersion: 0, phase: 'idle', junk: 1 }, {});
  local.api.set = async () => { throw new Error('quota'); };
  await assert.rejects(loadState());
  assert.deepEqual(local.data, { schemaVersion: 0, phase: 'idle', junk: 1 });
  assert.deepEqual(local.calls.remove, []);
});

test('loadState with a migration path saves the migrated state, drops stale keys and logs info', async () => {
  const state = initialState();
  state.progress.real.minutes = 250;
  const { local: l } = splitByArea(state);
  stub({ ...l, oldKey: 'gone' }, {});
  const steps = { 1: (s) => { delete s.oldKey; return s; } };
  const loaded = await loadState({ steps, toVersion: 2 });
  assert.deepEqual(loaded, { ...state, schemaVersion: 2, warning: null });
  assert.equal(local.data.schemaVersion, 2);
  assert.equal(local.data.progress.real.minutes, 250);
  assert.ok(!('oldKey' in local.data));
  assert.deepEqual(local.calls.remove, [['oldKey']]);
  assert.deepEqual(session.data, { warning: null });
  assert.equal(local.calls.clear + session.calls.clear, 0);
  assert.equal(informed.length, 1);
  assert.deepEqual(warned, []);
});

test('loadState resets and warns (not info) when a migration step fails', async () => {
  const { local: l } = splitByArea(initialState());
  stub({ ...l, progress: { junk: true } }, {});
  const steps = { 1: () => { throw new Error('boom'); } };
  const loaded = await loadState({ steps, toVersion: 2 });
  assert.deepEqual(loaded, initialState());
  assert.deepEqual(local.data, splitByArea(initialState()).local);
  assert.equal(warned.length, 1);
  assert.deepEqual(informed, []);
});
