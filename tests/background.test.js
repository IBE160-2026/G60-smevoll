// Loads the real service worker entry with a stubbed chrome: toolbar click,
// startup on import, intent messages and alarm ticks.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';

const BASE = 'chrome-extension://abc/';
const APP_URL = BASE + 'pages/app/app.html';

let tabs = [];
const calls = { create: [], update: [], windowUpdate: [], alarmCreate: [] };
const listeners = { clicked: [], message: [], startup: [], installed: [], alarm: [] };
const stores = { local: {}, session: {} };
const alarms = new Map();
let failNextGet = false;

function storageArea(name) {
  return {
    get: async () => {
      if (failNextGet) { failNextGet = false; throw new Error('get boom'); }
      return structuredClone(stores[name]);
    },
    set: async (items) => { Object.assign(stores[name], structuredClone(items)); },
    clear: async () => { stores[name] = {}; },
  };
}

const on = (list) => ({ addListener: (fn) => list.push(fn) });

globalThis.chrome = {
  action: { onClicked: on(listeners.clicked) },
  runtime: {
    id: 'abc',
    getURL: (path) => BASE + path,
    onMessage: on(listeners.message),
    onStartup: on(listeners.startup),
    onInstalled: on(listeners.installed),
  },
  alarms: {
    onAlarm: on(listeners.alarm),
    create: async (name, info) => { calls.alarmCreate.push([name, info]); alarms.set(name, info); },
    clear: async (name) => alarms.delete(name),
    get: async (name) => (alarms.has(name) ? { name, ...alarms.get(name) } : undefined),
  },
  storage: { local: storageArea('local'), session: storageArea('session') },
  tabs: {
    query: async () => tabs,
    create: async (props) => { calls.create.push(props); return {}; },
    update: async (id, props) => { calls.update.push([id, props]); return {}; },
  },
  windows: {
    update: async (id, props) => { calls.windowUpdate.push([id, props]); return {}; },
  },
};

// The schema reset on empty storage warns, and not-yet-built effects log; keep output quiet.
const originalWarn = console.warn;
const originalLog = console.log;
console.warn = () => {};
console.log = () => {};
after(() => {
  console.warn = originalWarn;
  console.log = originalLog;
});

// Static-import order would run background.js before the stub exists, so load it here.
await import('../extension/shell/background.js');

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

async function waitFor(predicate) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await settle();
  }
  throw new Error('waitFor timed out');
}

// Sends a message through the onMessage listener; resolves with the reply,
// what the listener returned, and whether it replied at all.
function send(message) {
  return new Promise((resolve) => {
    let replied = false;
    let reply;
    let returned;
    const respond = (value) => {
      replied = true;
      reply = value;
      if (returned !== undefined) resolve({ reply, returned, replied });
    };
    returned = listeners.message[0](message, { id: 'abc' }, respond);
    if (replied || returned !== true) resolve({ reply, returned, replied });
  });
}

function reset(newTabs) {
  tabs = newTabs;
  calls.create.length = 0;
  calls.update.length = 0;
  calls.windowUpdate.length = 0;
}

test('startup on import saves initialState() on empty storage and arms heartbeat', async () => {
  await waitFor(() => stores.local.schemaVersion === 1 && alarms.has('heartbeat'));
  console.warn = originalWarn;
  const expected = initialState();
  const { warning, ...localExpected } = expected;
  assert.deepEqual({ ...stores.local, lastSeen: 0 }, localExpected);
  assert.ok(stores.local.lastSeen > 0);
  assert.deepEqual(stores.session, { warning });
  assert.deepEqual(alarms.get('heartbeat'), { periodInMinutes: 0.5 });
});

test('background.js registers each listener exactly once', () => {
  for (const [name, list] of Object.entries(listeners)) {
    assert.equal(list.length, 1, name);
  }
});

test('a toolbar click with no app tab creates it', async () => {
  reset([{ id: 1, windowId: 10, url: 'https://example.com/' }]);
  listeners.clicked[0]({ id: 1 });
  await settle();
  assert.deepEqual(calls.create, [{ url: APP_URL }]);
  assert.deepEqual(calls.update, []);
  assert.deepEqual(calls.windowUpdate, []);
});

test('a toolbar click with an app tab focuses it and its window', async () => {
  reset([{ id: 5, windowId: 20, url: APP_URL }]);
  listeners.clicked[0]({ id: 1 });
  await settle();
  assert.deepEqual(calls.update, [[5, { active: true }]]);
  assert.deepEqual(calls.windowUpdate, [[20, { focused: true }]]);
  assert.deepEqual(calls.create, []);
});

test('an offscreen message is ignored', async () => {
  const before = structuredClone(stores);
  const { returned, replied } = await send({ target: 'offscreen', type: 'startSession' });
  assert.equal(returned, false);
  assert.equal(replied, false);
  await settle();
  assert.deepEqual(stores, before);
});

test('unknown messages and core signals reply unknownEvent without enqueueing', async () => {
  const before = structuredClone(stores);
  for (const message of [{ type: 'bogus' }, { type: 'tick' }, { type: 'startup' }, null, 'x', {}, { type: 'toString' }]) {
    const { reply } = await send(message);
    assert.deepEqual(reply, { ok: false, reason: 'unknownEvent' }, JSON.stringify(message));
  }
  await settle();
  assert.deepEqual(stores, before);
});

test('an intent is enqueued and replies its result; the end alarm is armed', async () => {
  const first = send({ type: 'startSession' });
  const second = send({ type: 'startSession' });
  const a = await first;
  const b = await second;
  assert.equal(a.returned, true);
  assert.deepEqual(a.reply, { ok: true });
  assert.deepEqual(b.reply, { ok: false, reason: 'wrongPhase' });
  assert.equal(stores.local.phase, 'running');
  assert.equal(alarms.get('end').when, stores.local.session.endsAt);
});

test('an alarm enqueues a tick that completes an expired session', async () => {
  const minutesBefore = stores.local.progress.real.minutes;
  const session = stores.local.session;
  stores.local.session = { ...session, endsAt: Date.now() - 1000 };
  stores.local.lastSeen = Date.now() - 1000;
  listeners.alarm[0]({ name: 'end' });
  await waitFor(() => stores.local.phase === 'choice');
  assert.equal(stores.local.progress.real.minutes, minutesBefore + 25);
  assert.equal(stores.local.session, null);
  assert.ok(!alarms.has('end'));
});

test('openApp through onMessage runs the real focusApp handler', async () => {
  reset([{ id: 1, windowId: 10, url: 'https://example.com/' }]);
  const { reply, returned } = await send({ type: 'openApp' });
  assert.equal(returned, true);
  assert.deepEqual(reply, { ok: true });
  assert.deepEqual(calls.create, [{ url: APP_URL }]);
});

test('a failing queue step replies undefined to the sender', async () => {
  const originalError = console.error;
  const errors = [];
  console.error = (...args) => errors.push(args);
  try {
    failNextGet = true;
    const { reply, returned, replied } = await send({ type: 'stopSession' });
    assert.equal(returned, true);
    assert.equal(replied, true);
    assert.equal(reply, undefined);
    assert.equal(errors.length, 1);
  } finally {
    console.error = originalError;
  }
});

for (const name of ['startup', 'installed']) {
  test(`the ${name} listener processes a startup`, async () => {
    const before = stores.local.lastSeen;
    await new Promise((resolve) => setTimeout(resolve, 5));
    listeners[name][0]();
    await waitFor(() => stores.local.lastSeen > before);
    assert.equal(stores.local.schemaVersion, 1);
  });
}
