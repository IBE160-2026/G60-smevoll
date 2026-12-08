// Two-area storage (AD-3, AD-6, AD-17) against a stubbed chrome.storage.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { splitByArea, loadState, saveState } from '../extension/shell/storage.js';
import { initialState } from '../extension/core/state.js';

function area(initial = {}) {
  const data = { ...initial };
  const calls = { get: [], set: [], clear: 0 };
  return {
    data,
    calls,
    api: {
      get: async (keys) => { calls.get.push(keys); return structuredClone(data); },
      set: async (items) => { calls.set.push(items); Object.assign(data, structuredClone(items)); },
      clear: async () => { calls.clear += 1; for (const k of Object.keys(data)) delete data[k]; },
    },
  };
}

let local;
let session;
let warned;
let originalWarn;

function stub(localData, sessionData) {
  local = area(localData);
  session = area(sessionData);
  globalThis.chrome = { storage: { local: local.api, session: session.api } };
}

beforeEach(() => {
  warned = [];
  originalWarn = console.warn;
  console.warn = (...args) => warned.push(args);
});

afterEach(() => {
  console.warn = originalWarn;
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

for (const [label, version] of [['missing', undefined], ['0', 0], ['2', 2]]) {
  test(`loadState resets when schemaVersion is ${label}`, async () => {
    const localData = { phase: 'running', progress: { junk: true } };
    if (version !== undefined) localData.schemaVersion = version;
    stub(localData, { warning: { tabId: 1, deadline: 5 } });
    const loaded = await loadState();
    assert.deepEqual(loaded, initialState());
    assert.equal(local.calls.clear, 1);
    assert.equal(session.calls.clear, 1);
    assert.deepEqual(local.data, {});
    assert.deepEqual(session.data, {});
    assert.equal(warned.length, 1);
  });
}
