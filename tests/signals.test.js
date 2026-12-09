// Story 2.2: Chrome tab signals become pageShown / tabRemoved, gated on the stored phase.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createSignalHandlers, hostnameOf, tabHostname, activeTab } from '../extension/shell/signals.js';

const WINDOW_ID_NONE = -1;

let calls;
let enqueued;
let logged;
let originalError;

// A fake chrome: phase in storage.local, windows by id, the last-focused normal window and its tabs.
function fakeChrome({ phase = 'running', windows = {}, lastFocused = 10, tabs = {}, fail = {} } = {}) {
  const record = (name, args) => calls.push([name, ...args]);
  return {
    storage: {
      local: {
        get: async (...args) => { record('storage.get', args); return phase === null ? {} : { phase }; },
      },
    },
    windows: {
      WINDOW_ID_NONE,
      get: async (...args) => {
        record('windows.get', args);
        if (fail.windowsGet) throw new Error('https://secret.example/ boom');
        if (fail.windowsGetOnly) throw new Error('No window with id');
        return windows[args[0]];
      },
      getLastFocused: async (...args) => {
        record('windows.getLastFocused', args);
        return lastFocused === null ? undefined : { id: lastFocused, type: 'normal' };
      },
    },
    tabs: {
      query: async (...args) => {
        record('tabs.query', args);
        if (fail.tabsQuery) throw new Error('https://secret.example/ boom');
        return tabs[args[0].windowId] ? [tabs[args[0].windowId]] : [];
      },
    },
    scripting: { executeScript: async (...args) => record('scripting.executeScript', args) },
  };
}

function setup(options) {
  const chrome = fakeChrome(options);
  return createSignalHandlers({ chrome, enqueueSignal: (event) => enqueued.push(event) });
}

beforeEach(() => {
  calls = [];
  enqueued = [];
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
});

afterEach(() => {
  console.error = originalError;
});

const TAB = { id: 3, windowId: 10, active: true, url: 'https://www.youtube.com/watch?v=secret' };
const RUNNING = { phase: 'running', tabs: { 10: TAB }, windows: { 10: { id: 10, type: 'normal' } } };

const touchesTabs = () => calls.some(([name]) => /^(tabs|windows|scripting)\./.test(name));

test('hostnameOf: the hostname only; missing or unparsable gives empty', () => {
  assert.equal(hostnameOf('https://www.youtube.com/watch?v=1#t'), 'www.youtube.com');
  assert.equal(hostnameOf('http://m.reddit.com:8080/r/x'), 'm.reddit.com');
  assert.equal(hostnameOf('not a url'), '');
  assert.equal(hostnameOf(''), '');
  assert.equal(hostnameOf(undefined), '');
  assert.equal(tabHostname({ url: '', pendingUrl: 'https://tiktok.com/@x' }), 'tiktok.com');
  assert.equal(tabHostname({}), '');
  assert.equal(tabHostname(undefined), '');
});

test('activeTab: the active tab of the last-focused normal window', async () => {
  const chrome = fakeChrome(RUNNING);
  assert.deepEqual(await activeTab(chrome), TAB);
  assert.deepEqual(calls, [
    ['windows.getLastFocused', { windowTypes: ['normal'] }],
    ['tabs.query', { active: true, windowId: 10 }],
  ]);
  assert.equal(await activeTab(fakeChrome({ lastFocused: null })), null);
  assert.equal(await activeTab(fakeChrome({ lastFocused: 10, tabs: {} })), null);
});

test('listeners in idle and break: only the phase read, no tabs/windows/scripting call, nothing enqueued', async () => {
  for (const phase of ['idle', 'break', null]) {
    calls = [];
    const s = setup({ ...RUNNING, phase });
    await s.onCommitted({ tabId: 3, frameId: 0, url: TAB.url });
    await s.onHistoryStateUpdated({ tabId: 3, frameId: 0, url: TAB.url });
    await s.onActivated({ tabId: 3, windowId: 10 });
    await s.onFocusChanged(10);
    await s.onRemoved(3, { windowId: 10, isWindowClosing: false });
    assert.equal(touchesTabs(), false, String(phase));
    assert.deepEqual(calls.map(([name]) => name), Array(5).fill('storage.get'));
    assert.deepEqual(calls[0], ['storage.get', 'phase']);
  }
  assert.deepEqual(enqueued, []);
});

test('onCommitted / onHistoryStateUpdated in the active tab enqueue pageShown with the hostname only', async () => {
  for (const phase of ['running', 'choice']) {
    enqueued = [];
    const s = setup({ ...RUNNING, phase });
    await s.onCommitted({ tabId: 3, frameId: 0, url: 'https://www.youtube.com/watch?v=secret' });
    await s.onHistoryStateUpdated({ tabId: 3, frameId: 0, url: 'https://www.youtube.com/shorts/x' });
    assert.deepEqual(enqueued, [
      { type: 'pageShown', tabId: 3, hostname: 'www.youtube.com', via: 'load' },
      { type: 'pageShown', tabId: 3, hostname: 'www.youtube.com', via: 'history' },
    ]);
  }
});

test('navigation in a subframe or a background tab enqueues nothing', async () => {
  const s = setup(RUNNING);
  calls = [];
  await s.onCommitted({ tabId: 3, frameId: 1, url: TAB.url });
  await s.onHistoryStateUpdated({ tabId: 3, frameId: 2, url: TAB.url });
  assert.deepEqual(calls, []);
  await s.onCommitted({ tabId: 4, frameId: 0, url: TAB.url });
  await s.onHistoryStateUpdated({ tabId: 4, frameId: 0, url: TAB.url });
  assert.deepEqual(enqueued, []);
});

test('onActivated: pageShown via activate with the tab url, or pendingUrl, only for the active tab', async () => {
  let s = setup(RUNNING);
  await s.onActivated({ tabId: 3, windowId: 10 });
  assert.deepEqual(enqueued, [{ type: 'pageShown', tabId: 3, hostname: 'www.youtube.com', via: 'activate' }]);

  enqueued = [];
  s = setup({ ...RUNNING, tabs: { 10: { id: 3, windowId: 10, url: '', pendingUrl: 'https://tiktok.com/' } } });
  await s.onActivated({ tabId: 3, windowId: 10 });
  assert.deepEqual(enqueued, [{ type: 'pageShown', tabId: 3, hostname: 'tiktok.com', via: 'activate' }]);

  // A tab activated in a window that is not the last-focused normal window.
  enqueued = [];
  s = setup(RUNNING);
  await s.onActivated({ tabId: 8, windowId: 20 });
  assert.deepEqual(enqueued, []);
});

test('onFocusChanged: WINDOW_ID_NONE is ignored before anything else', async () => {
  const s = setup(RUNNING);
  await s.onFocusChanged(WINDOW_ID_NONE);
  assert.deepEqual(calls, []);
  assert.deepEqual(enqueued, []);
});

test('onFocusChanged: a popup or other non-normal window enqueues nothing', async () => {
  const s = setup({ ...RUNNING, windows: { 30: { id: 30, type: 'popup' } }, tabs: { 30: { id: 9, url: TAB.url } } });
  await s.onFocusChanged(30);
  assert.deepEqual(enqueued, []);
  assert.ok(!calls.some(([name]) => name === 'tabs.query'));
});

test('onFocusChanged: a normal window gives pageShown via activate for its active tab', async () => {
  const s = setup(RUNNING);
  await s.onFocusChanged(10);
  assert.deepEqual(enqueued, [{ type: 'pageShown', tabId: 3, hostname: 'www.youtube.com', via: 'activate' }]);
});

test('onRemoved: tabRemoved in running and choice', async () => {
  for (const phase of ['running', 'choice']) {
    enqueued = [];
    calls = [];
    const s = setup({ ...RUNNING, phase });
    await s.onRemoved(3, { windowId: 10, isWindowClosing: false });
    assert.deepEqual(enqueued, [{ type: 'tabRemoved', tabId: 3 }]);
    assert.equal(touchesTabs(), false);
  }
});

test('a failing Chrome call is logged with fixed text only, never the URL or error', async () => {
  const s = setup({ ...RUNNING, fail: { tabsQuery: true } });
  await s.onCommitted({ tabId: 3, frameId: 0, url: TAB.url });
  await s.onFocusChanged(10);
  assert.deepEqual(enqueued, []);
  assert.equal(logged.length, 2);
  for (const args of logged) {
    for (const arg of args) {
      assert.equal(typeof arg === 'string' || typeof arg === 'number', true);
      assert.doesNotMatch(String(arg), /youtube|secret|http/);
    }
  }
});

test('onFocusChanged: a window the extension cannot see (windows.get rejects) is ignored quietly', async () => {
  const s = setup({ ...RUNNING, fail: { windowsGetOnly: true } });
  await s.onFocusChanged(10);
  assert.deepEqual(enqueued, []);
  assert.deepEqual(logged, []);
  assert.ok(!calls.some(([name]) => name === 'tabs.query'));
});
