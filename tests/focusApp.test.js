import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { focusApp, APP_PATH } from '../extension/shell/effects.js';

const BASE = 'chrome-extension://abc/';
const APP_URL = BASE + APP_PATH;

let calls;
let originalError;
let logged;

function stubChrome(tabs, overrides = {}) {
  calls = { create: [], update: [], windowUpdate: [], query: [] };
  globalThis.chrome = {
    runtime: { getURL: (path) => BASE + path },
    tabs: {
      query: async (info) => { calls.query.push(info); return tabs; },
      update: async (id, props) => { calls.update.push([id, props]); return {}; },
      create: async (props) => { calls.create.push(props); return {}; },
      ...overrides.tabs,
    },
    windows: {
      update: async (id, props) => { calls.windowUpdate.push([id, props]); return {}; },
      ...overrides.windows,
    },
  };
}

beforeEach(() => {
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
});

afterEach(() => {
  console.error = originalError;
  delete globalThis.chrome;
});

test('APP_PATH is pages/app/app.html', () => {
  assert.equal(APP_PATH, 'pages/app/app.html');
});

test('creates the app tab when none exists', async () => {
  stubChrome([
    { id: 1, windowId: 10, url: 'https://example.com/' },
    { id: 2, windowId: 10, url: undefined },
  ]);
  await focusApp();
  assert.deepEqual(calls.query, [{}]);
  assert.deepEqual(calls.create, [{ url: APP_URL }]);
  assert.deepEqual(calls.update, []);
  assert.deepEqual(calls.windowUpdate, []);
  assert.deepEqual(logged, []);
});

test('focuses the existing app tab and its window, without creating', async () => {
  stubChrome([
    { id: 1, windowId: 10, url: 'https://example.com/' },
    { id: 5, windowId: 20, url: APP_URL },
  ]);
  await focusApp();
  assert.deepEqual(calls.update, [[5, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[20, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});

test('matches an app URL with a #hash', async () => {
  stubChrome([{ id: 6, windowId: 30, url: APP_URL + '#blokkeringsliste' }]);
  await focusApp();
  assert.deepEqual(calls.update, [[6, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[30, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});

test('focuses the first of several app tabs', async () => {
  stubChrome([
    { id: 7, windowId: 40, url: APP_URL },
    { id: 8, windowId: 41, url: APP_URL },
  ]);
  await focusApp();
  assert.deepEqual(calls.update, [[7, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[40, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});

test('a rejected create is caught and logged, not thrown', async () => {
  stubChrome([], { tabs: { create: async () => { throw new Error('boom'); } } });
  await assert.doesNotReject(focusApp());
  assert.equal(logged.length, 1);
});

test('a rejected update is caught and logged, not thrown', async () => {
  stubChrome([{ id: 5, windowId: 20, url: APP_URL }], {
    windows: { update: async () => { throw new Error('no window'); } },
  });
  await assert.doesNotReject(focusApp());
  assert.equal(logged.length, 1);
  assert.deepEqual(calls.update, [[5, { active: true }]]);
  assert.deepEqual(calls.create, []);
});

test('a rejected query is caught and logged, not thrown', async () => {
  stubChrome([], { tabs: { query: async () => { throw new Error('denied'); } } });
  await assert.doesNotReject(focusApp());
  assert.equal(logged.length, 1);
  assert.deepEqual(calls.create, []);
});

test('matches a loading app tab by its pendingUrl', async () => {
  stubChrome([{ id: 9, windowId: 50, url: '', pendingUrl: APP_URL }]);
  await focusApp();
  assert.deepEqual(calls.update, [[9, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[50, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});

test('two concurrent calls with no app tab create exactly one tab', async () => {
  stubChrome([]);
  await Promise.all([focusApp(), focusApp()]);
  assert.deepEqual(calls.create, [{ url: APP_URL }]);
  assert.equal(calls.query.length, 1);
  // Once the first run has finished, a new call runs again.
  await focusApp();
  assert.equal(calls.query.length, 2);
});
