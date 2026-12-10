// Loads the real service worker entry with a stubbed chrome: toolbar click,
// startup on import, intent messages, alarm ticks and (Story 2.2) tab signals.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';

const BASE = 'chrome-extension://abc/';
const APP_URL = BASE + 'pages/app/app.html';

let tabs = [];
const calls = { create: [], update: [], windowUpdate: [], alarmCreate: [], tabApi: [] };
const listeners = {
  clicked: [], message: [], startup: [], installed: [], alarm: [],
  committed: [], history: [], activated: [], focus: [], removed: [],
};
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
    onActivated: on(listeners.activated),
    onRemoved: on(listeners.removed),
    query: async (query) => {
      calls.tabApi.push(['tabs.query', query]);
      if (query && query.active) return tabs.filter((t) => t.active && t.windowId === query.windowId);
      return tabs;
    },
    create: async (props) => { calls.create.push(props); return {}; },
    update: async (id, props) => { calls.update.push([id, props]); return {}; },
    sendMessage: async (tabId, message) => { calls.tabApi.push(['tabs.sendMessage', tabId, message]); },
  },
  windows: {
    WINDOW_ID_NONE: -1,
    onFocusChanged: on(listeners.focus),
    get: async (id) => { calls.tabApi.push(['windows.get', id]); return { id, type: 'normal' }; },
    getLastFocused: async (options) => {
      calls.tabApi.push(['windows.getLastFocused', options]);
      return { id: 10, type: 'normal' };
    },
    update: async (id, props) => { calls.windowUpdate.push([id, props]); return {}; },
  },
  webNavigation: {
    onCommitted: on(listeners.committed),
    onHistoryStateUpdated: on(listeners.history),
  },
  scripting: {
    executeScript: async (options) => { calls.tabApi.push(['scripting.executeScript', options]); },
  },
};

// Keep output quiet: a stored state with another schemaVersion warns, and not-yet-built effects log.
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
  calls.tabApi.length = 0;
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

// --- Story 2.2: tab signals --------------------------------------------------------

const YT_TAB = { id: 3, windowId: 10, active: true, url: 'https://www.youtube.com/watch?v=secret' };

function fireAllSignals() {
  listeners.committed[0]({ tabId: 3, frameId: 0, url: YT_TAB.url });
  listeners.history[0]({ tabId: 3, frameId: 0, url: YT_TAB.url });
  listeners.activated[0]({ tabId: 3, windowId: 10 });
  listeners.focus[0](10);
  listeners.removed[0](3, { windowId: 10, isWindowClosing: false });
}

test('in idle every tab signal returns without a tabs/windows/scripting call', async () => {
  if (stores.local.phase === 'choice') {
    await send({ type: 'startSession' });
    await send({ type: 'stopSession' });
  }
  assert.equal(stores.local.phase, 'idle');
  reset([YT_TAB]);
  const before = structuredClone(stores);
  fireAllSignals();
  for (let i = 0; i < 20; i += 1) await settle();
  assert.deepEqual(calls.tabApi, []);
  assert.deepEqual(stores, before);
});

test('a blocked page in the active tab while running starts the warning and injects the overlay', async () => {
  reset([YT_TAB]);
  const { reply } = await send({ type: 'startSession' });
  assert.deepEqual(reply, { ok: true });
  // startSession's checkActiveTab already rechecks the open blocked tab.
  await waitFor(() => stores.session.warning && stores.session.warning.tabId === 3);
  await waitFor(() => calls.tabApi.some(([name]) => name === 'tabs.sendMessage'));
  const deadline = stores.session.warning.deadline;
  assert.ok(alarms.has('warning'));
  assert.equal(alarms.get('warning').when, deadline);
  const injected = calls.tabApi.filter(([name]) => name === 'scripting.executeScript');
  assert.deepEqual(injected, [['scripting.executeScript', {
    target: { tabId: 3, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true,
  }]]);
  const sent = calls.tabApi.find(([name]) => name === 'tabs.sendMessage');
  assert.equal(sent[1], 3);
  assert.equal(sent[2].type, 'showWarning');
  assert.equal(sent[2].hostname, 'youtube.com');
  assert.equal(sent[2].deadline, deadline);
  assert.equal(sent[2].buildingName, 'stabburet');
  // Nothing about the page is stored.
  assert.doesNotMatch(JSON.stringify(stores), /www\.youtube|secret|youtube\.com\/watch/);

  // A second load (reload) of the warned tab keeps the deadline and resends showWarning with it (Story 2.5).
  calls.tabApi.length = 0;
  listeners.committed[0]({ tabId: 3, frameId: 0, url: YT_TAB.url });
  await waitFor(() => calls.tabApi.some(([name]) => name === 'tabs.sendMessage'));
  for (let i = 0; i < 20; i += 1) await settle();
  assert.equal(stores.session.warning.deadline, deadline);
  assert.equal(alarms.get('warning').when, deadline);
  const resent = calls.tabApi.filter(([name]) => name === 'tabs.sendMessage');
  assert.equal(resent.length, 1);
  assert.equal(resent[0][1], 3);
  assert.equal(resent[0][2].type, 'showWarning');
  assert.equal(resent[0][2].deadline, deadline);
});

test('countdownExpired before the deadline is ok; after it the pre-tick aborts and it is wrongPhase', async () => {
  const early = await send({ type: 'countdownExpired' });
  assert.deepEqual(early.reply, { ok: true });
  assert.equal(stores.local.phase, 'running');

  stores.session.warning = { ...stores.session.warning, deadline: Date.now() - 1 };
  const minutesBefore = stores.local.progress.real.minutes;
  calls.tabApi.length = 0;
  const late = await send({ type: 'countdownExpired' });
  assert.deepEqual(late.reply, { ok: false, reason: 'wrongPhase' });
  assert.equal(stores.local.phase, 'idle');
  assert.equal(stores.local.session, null);
  assert.equal(stores.session.warning, null);
  assert.ok(!alarms.has('warning'));
  // hideAll except tab 3 (no other tabs), then the overlay on tab 3 changes in place to the
  // aborted prompt (Story 2.6): inject (guarded in the page), then showAborted with the name.
  await waitFor(() => calls.tabApi.some(([name]) => name === 'tabs.sendMessage'));
  const injected = calls.tabApi.filter(([name]) => name === 'scripting.executeScript');
  assert.equal(injected.length, 1);
  assert.deepEqual(injected[0][1].target, { tabId: 3, frameIds: [0] });
  assert.deepEqual(calls.tabApi.filter(([name]) => name === 'tabs.sendMessage'), [
    ['tabs.sendMessage', 3, {
      type: 'showAborted', buildingType: 1, buildingName: 'stabburet',
      minutes: minutesBefore, required: 60, lengthMin: 25,
    }],
  ]);
});

test('abortSession during a warning replies ok, goes idle and sends showAborted to the warned tab (Story 2.6)', async () => {
  const s = initialState();
  const now = Date.now();
  s.phase = 'running';
  s.session = { startedAt: now, lengthMin: 25, endsAt: now + 25 * 60000, resumed: false };
  s.lastSeen = now;
  s.progress.real.pickLocked = true;
  s.progress.real.minutes = 15;
  s.warning = { tabId: 3, deadline: now + 10000 };
  const { warning, ...local } = s;
  stores.local = structuredClone(local);
  stores.session = { warning };
  alarms.set('warning', { when: warning.deadline });
  reset([{ ...YT_TAB }, { id: 4, windowId: 10, active: false, url: 'https://www.wikipedia.org/' }]);

  const out = await send({ type: 'abortSession' });
  assert.deepEqual(out.reply, { ok: true });
  assert.equal(stores.local.phase, 'idle');
  assert.equal(stores.local.session, null);
  assert.equal(stores.local.progress.real.minutes, 15);
  assert.equal(stores.local.progress.real.pickLocked, true);
  assert.equal(stores.session.warning, null);
  assert.ok(!alarms.has('warning'));
  await waitFor(() => calls.tabApi.some(([name, id]) => name === 'tabs.sendMessage' && id === 3));
  for (let i = 0; i < 20; i += 1) await settle();
  const messages = calls.tabApi.filter(([name]) => name === 'tabs.sendMessage');
  assert.deepEqual(messages.filter(([, id]) => id === 4), [['tabs.sendMessage', 4, { type: 'hide' }]]);
  assert.deepEqual(messages.filter(([, id]) => id === 3), [
    ['tabs.sendMessage', 3, {
      type: 'showAborted', buildingType: 1, buildingName: 'stabburet', minutes: 15, required: 60, lengthMin: 25,
    }],
  ]);

  // A second click after the abort is wrongPhase and sends nothing.
  calls.tabApi.length = 0;
  const again = await send({ type: 'abortSession' });
  assert.deepEqual(again.reply, { ok: false, reason: 'wrongPhase' });
  for (let i = 0; i < 20; i += 1) await settle();
  assert.ok(!calls.tabApi.some(([name]) => name === 'tabs.sendMessage'));
});

test('closing the warned tab through the registered tabs.onRemoved keeps the session (Story 2.5)', async () => {
  const s = initialState();
  const now = Date.now();
  s.phase = 'running';
  s.session = { startedAt: now, lengthMin: 25, endsAt: now + 25 * 60000, resumed: false };
  s.lastSeen = now;
  s.progress.real.pickLocked = true;
  s.warning = { tabId: 3, deadline: now + 10000 };
  const { warning, ...local } = s;
  stores.local = structuredClone(local);
  stores.session = { warning };
  alarms.set('warning', { when: warning.deadline });
  reset([{ id: 4, windowId: 10, active: true, url: 'https://www.wikipedia.org/' }]);

  listeners.removed[0](3, { windowId: 10, isWindowClosing: false });
  await waitFor(() => stores.session.warning === null);
  for (let i = 0; i < 20; i += 1) await settle();
  assert.equal(stores.local.phase, 'running');
  assert.equal(stores.local.session.endsAt, s.session.endsAt);
  assert.ok(!alarms.has('warning'));
  assert.equal(alarms.get('end').when, s.session.endsAt);
  // The tab is gone: no hide or injection is sent.
  assert.ok(!calls.tabApi.some(([name]) => name === 'tabs.sendMessage' || name === 'scripting.executeScript'));
  await send({ type: 'stopSession' });
});

test('the registered committed, activated and focus listeners each start a warning on the active blocked tab', async () => {
  // Own state: a running session with no warning and a non-blocked active tab.
  const s = initialState();
  const now = Date.now();
  s.phase = 'running';
  s.session = { startedAt: now, lengthMin: 25, endsAt: now + 25 * 60000, resumed: false };
  s.lastSeen = now;
  s.progress.real.pickLocked = true;
  const { warning, ...local } = s;
  stores.local = structuredClone(local);
  stores.session = { warning };

  const wiki = { id: 4, windowId: 10, active: true, url: 'https://www.wikipedia.org/' };
  const yt = { id: 3, windowId: 10, active: false, url: 'https://www.youtube.com/watch?v=secret' };
  const fires = [
    () => listeners.committed[0]({ tabId: 3, frameId: 0, url: yt.url }),
    () => listeners.activated[0]({ tabId: 3, windowId: 10 }),
    () => listeners.focus[0](10),
  ];
  for (const fire of fires) {
    stores.session.warning = null;
    stores.local.lastSeen = Date.now();
    reset([{ ...wiki }, { ...yt }]);
    // The blocked tab becomes the active tab of the last-focused normal window.
    tabs = [{ ...wiki, active: false }, { ...yt, active: true }];
    fire();
    await waitFor(() => stores.session.warning && stores.session.warning.tabId === 3);
    await waitFor(() => calls.tabApi.some(([name, , msg]) => name === 'tabs.sendMessage' && msg.type === 'showWarning'));
    const sent = calls.tabApi.find(([name, , msg]) => name === 'tabs.sendMessage' && msg.type === 'showWarning');
    assert.equal(sent[1], 3);
    assert.equal(stores.local.phase, 'running');
  }
  stores.session.warning = null;
  await send({ type: 'stopSession' });
});

test('a tick that completes the session during a warning turns tab 3 into the reminder (Story 2.7)', async () => {
  const s = initialState();
  const now = Date.now();
  s.phase = 'running';
  s.session = { startedAt: now - 25 * 60000, lengthMin: 25, endsAt: now - 1000, resumed: false };
  s.lastSeen = now - 1000;
  s.progress.real.pickLocked = true;
  s.progress.real.pick = 2;
  s.progress.real.minutes = 85;
  s.warning = { tabId: 3, deadline: now + 5000 };
  const { warning, ...local } = s;
  stores.local = structuredClone(local);
  stores.session = { warning };
  alarms.set('warning', { when: warning.deadline });
  reset([{ ...YT_TAB }, { id: 4, windowId: 10, active: false, url: 'https://www.wikipedia.org/' }]);

  listeners.alarm[0]({ name: 'end' });
  await waitFor(() => stores.local.phase === 'choice');
  await waitFor(() => calls.tabApi.some(([name, id]) => name === 'tabs.sendMessage' && id === 3));
  for (let i = 0; i < 20; i += 1) await settle();
  assert.equal(stores.local.progress.real.minutes, 110);
  assert.equal(stores.session.warning, null);
  assert.ok(!alarms.has('warning'));
  const messages = calls.tabApi.filter(([name]) => name === 'tabs.sendMessage');
  assert.deepEqual(messages.filter(([, id]) => id === 4), [['tabs.sendMessage', 4, { type: 'hide' }]]);
  assert.deepEqual(messages.filter(([, id]) => id === 3), [
    ['tabs.sendMessage', 3, {
      type: 'showReminder', gainMin: 25, buildingType: 2, buildingName: 'naustet', minutes: 110, required: 120,
      breakMin: 5, lengthMin: 25, nextBuildingType: 2, nextBuildingName: 'naustet',
    }],
  ]);
  // No checkActiveTab: the active tab is not queried again.
  assert.ok(!calls.tabApi.some(([name, query]) => name === 'tabs.query' && query && query.active));

  // In choice a blocked page load shows the reminder again; nothing about the page is stored.
  calls.tabApi.length = 0;
  listeners.committed[0]({ tabId: 3, frameId: 0, url: YT_TAB.url });
  await waitFor(() => calls.tabApi.some(([name]) => name === 'tabs.sendMessage'));
  const again = calls.tabApi.filter(([name]) => name === 'tabs.sendMessage');
  assert.equal(again[0][1], 3);
  assert.equal(again[0][2].type, 'showReminder');
  assert.equal(stores.session.warning, null);
  assert.doesNotMatch(JSON.stringify(stores), /www\.youtube|secret|youtube\.com\/watch/);
  calls.tabApi.length = 0;
  await send({ type: 'chooseBreak' });
  // chooseBreak's hideAll clears the reminder on tab 3.
  await waitFor(() => calls.tabApi.some(([name, id, msg]) => name === 'tabs.sendMessage' && id === 3
    && msg.type === 'hide'));
  assert.equal(stores.local.phase, 'break');
});

test('Chrome restart during a countdown: startup with an empty session area gives the blocked active tab a fresh 10 s (Story 2.8)', async () => {
  const s = initialState();
  const now = Date.now();
  s.phase = 'running';
  s.session = { startedAt: now - 5 * 60000, lengthMin: 25, endsAt: now + 20 * 60000, resumed: false };
  // Chrome was closed for 2 minutes: a gap.
  s.lastSeen = now - 2 * 60000;
  s.progress.real.pickLocked = true;
  const { warning, ...local } = s;
  assert.equal(warning, null);
  stores.local = structuredClone(local);
  // The restart emptied storage.session, warning included.
  stores.session = {};
  reset([{ id: 4, windowId: 10, active: false, url: 'https://www.wikipedia.org/' }, { ...YT_TAB }]);

  listeners.startup[0]();
  await waitFor(() => calls.tabApi.some(([name, , msg]) => name === 'tabs.sendMessage' && msg.type === 'showWarning'));
  const after = Date.now();
  const sent = calls.tabApi.find(([name, , msg]) => name === 'tabs.sendMessage' && msg.type === 'showWarning');
  assert.equal(sent[1], 3);
  assert.equal(sent[2].hostname, 'youtube.com');
  assert.ok(sent[2].deadline >= now + 10000 && sent[2].deadline <= after + 10000, 'a fresh 10 s deadline');
  assert.ok(calls.tabApi.some(([name, options]) => name === 'scripting.executeScript' && options.target.tabId === 3));
  await waitFor(() => stores.session.warning && stores.session.warning.tabId === 3);
  assert.equal(stores.session.warning.deadline, sent[2].deadline);
  assert.equal(stores.local.phase, 'running');
  assert.equal(stores.local.session.resumed, true);
  assert.ok(stores.local.session.endsAt >= s.session.endsAt + 2 * 60000);
  assert.doesNotMatch(JSON.stringify(stores), /www\.youtube|secret|wikipedia/);

  stores.session.warning = null;
  await send({ type: 'stopSession' });
  assert.equal(stores.local.phase, 'idle');
});
