// Loads the real service worker entry with a stubbed chrome and clicks the toolbar icon.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'chrome-extension://abc/';
const APP_URL = BASE + 'pages/app/app.html';

let tabs = [];
const calls = { create: [], update: [], windowUpdate: [] };
const listeners = [];

globalThis.chrome = {
  action: { onClicked: { addListener: (fn) => listeners.push(fn) } },
  runtime: { getURL: (path) => BASE + path },
  tabs: {
    query: async () => tabs,
    create: async (props) => { calls.create.push(props); return {}; },
    update: async (id, props) => { calls.update.push([id, props]); return {}; },
  },
  windows: {
    update: async (id, props) => { calls.windowUpdate.push([id, props]); return {}; },
  },
};

// Static-import order would run background.js before the stub exists, so load it here.
await import('../extension/shell/background.js');

// focusApp() returns a promise the listener does not hand back; wait for it to settle.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function reset(newTabs) {
  tabs = newTabs;
  calls.create.length = 0;
  calls.update.length = 0;
  calls.windowUpdate.length = 0;
}

test('background.js registers exactly one onClicked listener on import', () => {
  assert.equal(listeners.length, 1);
});

test('a toolbar click with no app tab creates it', async () => {
  reset([{ id: 1, windowId: 10, url: 'https://example.com/' }]);
  listeners[0]({ id: 1 });
  await settle();
  assert.deepEqual(calls.create, [{ url: APP_URL }]);
  assert.deepEqual(calls.update, []);
  assert.deepEqual(calls.windowUpdate, []);
});

test('a toolbar click with an app tab focuses it and its window', async () => {
  reset([{ id: 5, windowId: 20, url: APP_URL }]);
  listeners[0]({ id: 1 });
  await settle();
  assert.deepEqual(calls.update, [[5, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[20, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});
