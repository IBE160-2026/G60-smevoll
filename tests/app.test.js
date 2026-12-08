// Loads the real Focus App tab entry (pages/app/app.js) with fake chrome and document globals:
// the HUD view is registered on #hud, the island on #island and #summary; both render the first snapshot,
// redraw on visibilitychange and (debounced) resize, and send intents.
import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

const sent = [];
let rejectSend = false;
const clickListeners = [];

let stored = initialState();
const changeListeners = [];
globalThis.chrome = {
  storage: {
    local: { get: async () => structuredClone(stored) },
    session: { get: async () => ({ warning: null }) },
    onChanged: {
      addListener: (fn) => changeListeners.push(fn),
      removeListener() {},
    },
  },
  runtime: {
    sendMessage: async (message) => {
      sent.push(message);
      if (rejectSend) throw new Error('no receiver');
      return { ok: true };
    },
  },
};

const hudRoot = {
  innerHTML: '',
  querySelector: () => null,
  addEventListener: (type, fn) => {
    if (type === 'click') clickListeners.push(fn);
  },
};
const islandRoot = {
  innerHTML: '',
  clientWidth: 1440,
  clientHeight: 800,
  querySelector: () => null,
};
const summaryRoot = { innerHTML: '' };
const docListeners = {};
const winListeners = {};
const requestedIds = [];
globalThis.document = {
  title: 'Focus App · Byen',
  visibilityState: 'visible',
  getElementById: (id) => {
    requestedIds.push(id);
    return { hud: hudRoot, island: islandRoot, summary: summaryRoot }[id] ?? null;
  },
  addEventListener: (type, fn) => {
    (docListeners[type] ??= []).push(fn);
  },
};
let reduced = false;
globalThis.window = {
  matchMedia: (query) => ({
    media: query,
    get matches() {
      return query === '(prefers-reduced-motion: reduce)' && reduced;
    },
  }),
  addEventListener: (type, fn) => {
    (winListeners[type] ??= []).push(fn);
  },
};

// Keep the HUD's once-per-second interval and the timers from holding the process open.
mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
after(() => {
  mock.timers.reset();
  delete globalThis.chrome;
  delete globalThis.document;
  delete globalThis.window;
});

await import('../extension/pages/app/app.js');
await flush();

function click(intent) {
  const button = { getAttribute: (name) => (name === 'data-intent' ? intent : null) };
  const target = { closest: (sel) => (sel === '[data-intent]' ? button : null) };
  for (const fn of clickListeners) fn({ target });
}

test('app.js renders the HUD into #hud from the initial snapshot', () => {
  assert.ok(requestedIds.includes('hud'));
  assert.match(hudRoot.innerHTML, /Øya di/);
  assert.equal(globalThis.document.title, 'Focus App · Byen');
  assert.equal(clickListeners.length, 1);
});

test('a click on Start økt sends { type: startSession } through chrome.runtime.sendMessage', async () => {
  sent.length = 0;
  click('startSession');
  await flush();
  assert.deepEqual(sent, [{ type: 'startSession' }]);
});

test('a rejecting sendMessage is logged with console.error, not thrown', async () => {
  const error = mock.method(console, 'error', () => {});
  rejectSend = true;
  sent.length = 0;
  assert.doesNotThrow(() => click('startSession'));
  await flush();
  rejectSend = false;
  assert.deepEqual(sent, [{ type: 'startSession' }]);
  assert.equal(error.mock.callCount(), 1);
  error.mock.restore();
});

test('app.js draws the island and the summary from the initial snapshot', () => {
  assert.ok(requestedIds.includes('island'));
  assert.ok(requestedIds.includes('summary'));
  assert.match(islandRoot.innerHTML, /^<svg role="img" aria-labelledby="island-alt" viewBox="0 0 1440 800">/);
  assert.match(islandRoot.innerHTML, /Øya er tom\. Stabbur under bygging, 0 av 60 min\./);
  assert.equal(summaryRoot.innerHTML, 'Øya er tom. Første bygg kommer etter 60 fokusminutter.');
  assert.equal(docListeners.visibilitychange.length, 1);
  assert.equal(winListeners.resize.length, 1);
});

test('resize redraws the latest snapshot after 120 ms, debounced', () => {
  islandRoot.clientWidth = 800;
  islandRoot.clientHeight = 440;
  for (const fn of winListeners.resize) fn();
  mock.timers.tick(60);
  for (const fn of winListeners.resize) fn();
  mock.timers.tick(119);
  assert.match(islandRoot.innerHTML, /viewBox="0 0 1440 800"/);
  mock.timers.tick(1);
  assert.match(islandRoot.innerHTML, /viewBox="0 0 800 440"/);
});

// Stores new progress and lets app.js re-read it through storage.onChanged.
async function storeProgress(progress) {
  stored = initialState();
  Object.assign(stored.progress.real, progress);
  for (const fn of changeListeners) fn();
  await flush();
}

const markSeens = () => sent.filter((m) => m.type === 'markSeen');

test('visibilitychange: hidden sends nothing; hidden → visible alone redraws and sends markSeen after 1900 ms', async () => {
  sent.length = 0;
  globalThis.document.visibilityState = 'hidden';
  for (const fn of docListeners.visibilitychange) fn();
  await storeProgress({ minutes: 25, seen: { finishedCount: 0, minutes: 0 } });
  assert.match(islandRoot.innerHTML, /Stabbur under bygging, 25 av 60 min\./);
  for (const fn of docListeners.visibilitychange) fn();
  mock.timers.tick(5000);
  await flush();
  assert.deepEqual(markSeens(), []);

  globalThis.document.visibilityState = 'visible';
  for (const fn of docListeners.visibilitychange) fn(); // no new snapshot
  mock.timers.tick(1899);
  await flush();
  assert.deepEqual(markSeens(), []);
  mock.timers.tick(1);
  await flush();
  assert.deepEqual(markSeens(), [{ type: 'markSeen', finishedCount: 0, minutes: 25 }]);
});

test('reduced motion (matchMedia): no lift/ring-gain classes, markSeen sent without a timer tick', async () => {
  sent.length = 0;
  reduced = true;
  await storeProgress({ minutes: 30, seen: { finishedCount: 0, minutes: 0 } });
  assert.deepEqual(markSeens(), [{ type: 'markSeen', finishedCount: 0, minutes: 30 }]);
  assert.match(islandRoot.innerHTML, /class="build-site"/);
  assert.doesNotMatch(islandRoot.innerHTML, /build-site lift|ring-gain/);
  reduced = false;
});
