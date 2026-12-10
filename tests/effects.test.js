// Effect runner (AD-19).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  HANDLERS, runEffects, createHandlers, overlayMessage, openFullscreen, FULLSCREEN_PATH,
} from '../extension/shell/effects.js';
import { EFFECTS } from '../extension/core/effects.js';

let logged;
let originalError;
let originalLog;

beforeEach(() => {
  logged = [];
  originalError = console.error;
  originalLog = console.log;
  console.error = (...args) => logged.push(args);
  console.log = () => {};
});

afterEach(() => {
  console.error = originalError;
  console.log = originalLog;
});

test('HANDLERS and createHandlers have exactly one handler per EFFECTS key and are frozen', () => {
  for (const handlers of [HANDLERS, createHandlers({ enqueueSignal: () => {} })]) {
    assert.deepEqual(Object.keys(handlers).sort(), Object.keys(EFFECTS).sort());
    for (const handler of Object.values(handlers)) assert.equal(typeof handler, 'function');
    assert.ok(Object.isFrozen(handlers));
  }
});

// --- openFullscreen (Story 4.4) ---------------------------------------------

const FS_URL = 'chrome-extension://abc/pages/fullscreen/fullscreen.html';

// A stubbed chrome for openFullscreen; calls are recorded in fsCalls. create resolves after a tick.
let fsCalls;
function withFullscreenChrome({ tabs = [], fail = {} } = {}) {
  fsCalls = [];
  globalThis.chrome = {
    runtime: { getURL: (path) => `chrome-extension://abc/${path}` },
    tabs: {
      query: async (query) => {
        fsCalls.push(['query', query]);
        if (fail.query) throw new TypeError('query boom https://secret.example');
        return tabs;
      },
      update: async (...args) => fsCalls.push(['tabs.update', ...args]),
    },
    windows: {
      create: async (options) => {
        fsCalls.push(['create', options]);
        await new Promise((resolve) => setImmediate(resolve));
        if (fail.create) throw new Error('create boom');
        return { id: 99 };
      },
      update: async (...args) => fsCalls.push(['windows.update', ...args]),
    },
  };
}

test('openFullscreen: no window yet creates one unfocused popup with the page URL', async () => {
  withFullscreenChrome({ tabs: [{ id: 1, url: 'https://example.com/' }] });
  await HANDLERS.openFullscreen({ type: 'openFullscreen' });
  assert.equal(FULLSCREEN_PATH, 'pages/fullscreen/fullscreen.html');
  assert.deepEqual(fsCalls, [
    ['query', {}],
    ['create', { type: 'popup', url: FS_URL, focused: false }],
  ]);
  assert.deepEqual(logged, []);
});

test('openFullscreen: an open window (by url or pendingUrl, any suffix) is left where it is, unfocused', async () => {
  for (const tab of [{ id: 5, url: FS_URL }, { id: 5, url: '', pendingUrl: FS_URL }, { id: 5, url: `${FS_URL}#x` }]) {
    withFullscreenChrome({ tabs: [{ id: 1, url: 'https://example.com/' }, tab] });
    await HANDLERS.openFullscreen({ type: 'openFullscreen' });
    assert.deepEqual(fsCalls, [['query', {}]], JSON.stringify(tab));
  }
  // The Focus App tab is not the window.
  withFullscreenChrome({ tabs: [{ id: 2, url: 'chrome-extension://abc/pages/app/app.html' }] });
  await HANDLERS.openFullscreen({ type: 'openFullscreen' });
  assert.equal(fsCalls.filter(([name]) => name === 'create').length, 1);
});

test('openFullscreen: overlapping calls share one run, so only one window is created', async () => {
  withFullscreenChrome();
  await Promise.all([openFullscreen(), openFullscreen(), HANDLERS.openFullscreen({ type: 'openFullscreen' })]);
  assert.equal(fsCalls.filter(([name]) => name === 'create').length, 1);
  // A later call runs again (and would find the window in real Chrome).
  await openFullscreen();
  assert.equal(fsCalls.filter(([name]) => name === 'create').length, 2);
});

test('openFullscreen: a failing query or create is logged with fixed text and the error name only', async () => {
  for (const fail of [{ query: true }, { create: true }]) {
    logged = [];
    withFullscreenChrome({ fail });
    await HANDLERS.openFullscreen({ type: 'openFullscreen' });
    assert.equal(logged.length, 1, JSON.stringify(fail));
    assert.equal(logged[0][0], 'openFullscreen failed');
    assert.ok(!logged[0].some((arg) => typeof arg !== 'string' || /secret|boom/.test(arg)), JSON.stringify(logged[0]));
  }
  // And the runner goes on with the next effect.
  withFullscreenChrome({ fail: { create: true } });
  const ran = [];
  await runEffects([{ type: 'openFullscreen' }, { type: 'after' }], { ...HANDLERS, after: () => ran.push('after') });
  assert.deepEqual(ran, ['after']);
});

// --- overlay, hide, hideAll, checkActiveTab (Story 2.2) ----------------------

let tabCalls;

// A stubbed chrome for the tab effects; fail.inject / fail.send / fail.query make those calls reject.
function withChrome({ tabs = [], lastFocused = 10, fail = {} } = {}) {
  tabCalls = [];
  globalThis.chrome = {
    scripting: {
      executeScript: async (options) => {
        tabCalls.push(['executeScript', options]);
        if (fail.inject) throw new Error('Cannot access https://www.youtube.com/secret');
      },
    },
    tabs: {
      sendMessage: async (tabId, message) => {
        tabCalls.push(['sendMessage', tabId, message]);
        if (fail.send === true || (Array.isArray(fail.send) && fail.send.includes(tabId))) {
          throw new Error('Receiving end does not exist');
        }
        return undefined;
      },
      query: async (query) => {
        tabCalls.push(['query', query]);
        if (fail.query) throw new Error('query boom');
        if (query.active) return tabs.filter((t) => t.active && t.windowId === query.windowId);
        return tabs;
      },
    },
    windows: {
      getLastFocused: async (options) => {
        tabCalls.push(['getLastFocused', options]);
        return lastFocused === null ? undefined : { id: lastFocused, type: 'normal' };
      },
    },
  };
}

afterEach(() => {
  delete globalThis.chrome;
});

const WARNING = {
  type: 'showWarning', deadline: 1000, hostname: 'youtube.com', gainMin: 25,
  buildingType: 2, minutes: 85, required: 120,
};

test('overlayMessage adds the definite building names and keeps the numbers', () => {
  assert.deepEqual(overlayMessage(WARNING), { ...WARNING, buildingName: 'naustet' });
  const reminder = { type: 'showReminder', buildingType: 1, nextBuildingType: 6, minutes: 0, required: 60 };
  assert.deepEqual(overlayMessage(reminder), { ...reminder, buildingName: 'stabburet', nextBuildingName: 'brygga' });
  const aborted = { type: 'showAborted', buildingType: 3, minutes: 5, required: 180, lengthMin: 25 };
  assert.deepEqual(overlayMessage(aborted), { ...aborted, buildingName: 'våningshuset' });
  assert.deepEqual(overlayMessage({ type: 'hide' }), { type: 'hide' });
  // A copy: the effect's command is not changed.
  const command = { ...WARNING };
  overlayMessage(command);
  assert.deepEqual(command, WARNING);
});

test('overlay injects overlay.js into the top frame, then sends the named command', async () => {
  withChrome();
  const command = { ...WARNING };
  await HANDLERS.overlay({ type: 'overlay', tabId: 3, command });
  assert.deepEqual(tabCalls, [
    ['executeScript', { target: { tabId: 3, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true }],
    ['sendMessage', 3, { ...WARNING, buildingName: 'naustet' }],
  ]);
  assert.deepEqual(command, WARNING);
  assert.deepEqual(logged, []);
});

test('overlay: a failed injection is logged without the URL, nothing is sent, later effects run', async () => {
  withChrome({ fail: { inject: true } });
  const ran = [];
  const handlers = { ...HANDLERS, after: () => ran.push('after') };
  await runEffects([{ type: 'overlay', tabId: 3, command: WARNING }, { type: 'after' }], handlers);
  assert.deepEqual(tabCalls.map(([name]) => name), ['executeScript']);
  assert.deepEqual(ran, ['after']);
  assert.equal(logged.length, 1);
  for (const arg of logged[0]) {
    assert.ok(typeof arg === 'string' || typeof arg === 'number');
    assert.doesNotMatch(String(arg), /youtube|https?:/);
  }
  assert.ok(logged[0].includes(3));
});

// Story 4.3 (AD-20 as amended): the corner timer gets the display name, as in the HUD.
const CORNER = Object.freeze({ type: 'showCornerTimer', endsAt: 1_000_000, buildingType: 2 });

test('overlayMessage: showCornerTimer gets the capitalised display name and keeps endsAt and the number', () => {
  assert.deepEqual(overlayMessage(CORNER), { ...CORNER, buildingName: 'Naust' });
  const names = [1, 2, 3, 4, 5, 6].map((buildingType) => overlayMessage({ ...CORNER, buildingType }).buildingName);
  assert.deepEqual(names, ['Stabbur', 'Naust', 'Våningshus', 'Låve', 'Fyr', 'Brygge']);
  assert.equal(overlayMessage({ ...CORNER, buildingType: 9 }).buildingName, undefined);
  const command = { ...CORNER };
  overlayMessage(command);
  assert.deepEqual(command, CORNER);
});

test('overlay: showCornerTimer is injected and sent like the windows', async () => {
  withChrome();
  await HANDLERS.overlay({ type: 'overlay', tabId: 8, command: CORNER });
  assert.deepEqual(tabCalls, [
    ['executeScript', { target: { tabId: 8, frameIds: [0] }, files: ['overlay/overlay.js'], injectImmediately: true }],
    ['sendMessage', 8, { ...CORNER, buildingName: 'Naust' }],
  ]);
  assert.deepEqual(logged, []);
});

test('overlay: a failed corner timer injection (chrome://, Web Store, PDF, app tab) stays quiet and sends nothing', async () => {
  withChrome({ fail: { inject: true } });
  await HANDLERS.overlay({ type: 'overlay', tabId: 8, command: CORNER });
  assert.deepEqual(tabCalls.map(([name]) => name), ['executeScript']);
  assert.deepEqual(logged, []);
});

test('overlay: a failed send is logged with fixed text and the tabId only', async () => {
  withChrome({ fail: { send: true } });
  await HANDLERS.overlay({ type: 'overlay', tabId: 5, command: WARNING });
  assert.equal(logged.length, 1);
  assert.ok(logged[0].every((arg) => typeof arg === 'string' || typeof arg === 'number'));
});

test('hide sends { type: hide } to the tab; a missing receiver stays quiet', async () => {
  withChrome({ fail: { send: true } });
  await HANDLERS.hide({ type: 'hide', tabId: 4 });
  assert.deepEqual(tabCalls, [['sendMessage', 4, { type: 'hide' }]]);
  assert.deepEqual(logged, []);
});

test('hideAll sends hide to every tab except exceptTabId, never injects, ignores errors', async () => {
  const tabs = [{ id: 1 }, { id: 2 }, { id: 3 }, {}];
  withChrome({ tabs, fail: { send: [2] } });
  await HANDLERS.hideAll({ type: 'hideAll', exceptTabId: 2 });
  assert.deepEqual(tabCalls, [
    ['query', {}],
    ['sendMessage', 1, { type: 'hide' }],
    ['sendMessage', 3, { type: 'hide' }],
  ]);
  withChrome({ tabs, fail: { send: [2] } });
  await HANDLERS.hideAll({ type: 'hideAll' });
  assert.deepEqual(tabCalls.filter(([n]) => n === 'sendMessage').map(([, id]) => id), [1, 2, 3]);
  assert.ok(!tabCalls.some(([n]) => n === 'executeScript'));
  assert.deepEqual(logged, []);
});

test('checkActiveTab enqueues pageShown recheck for the active tab and does not await the enqueue', async () => {
  withChrome({ tabs: [
    { id: 7, windowId: 10, active: true, url: 'https://m.youtube.com/watch?v=secret' },
    { id: 8, windowId: 10, active: false, url: 'https://tiktok.com/' },
  ] });
  const enqueued = [];
  // An enqueue that never settles: awaiting it would hang the handler (queue deadlock).
  const handlers = createHandlers({ enqueueSignal: (event) => { enqueued.push(event); return new Promise(() => {}); } });
  await handlers.checkActiveTab({ type: 'checkActiveTab' });
  assert.deepEqual(enqueued, [{ type: 'pageShown', tabId: 7, hostname: 'm.youtube.com', via: 'recheck' }]);
  assert.deepEqual(tabCalls, [
    ['getLastFocused', { windowTypes: ['normal'] }],
    ['query', { active: true, windowId: 10 }],
  ]);
});

test('checkActiveTab with no normal window or no active tab enqueues nothing', async () => {
  for (const options of [{ lastFocused: null }, { tabs: [] }]) {
    withChrome(options);
    const enqueued = [];
    await createHandlers({ enqueueSignal: (e) => enqueued.push(e) }).checkActiveTab({ type: 'checkActiveTab' });
    assert.deepEqual(enqueued, []);
  }
});

test('the playSound handler sends the effect sound to the offscreen document', async () => {
  const sent = [];
  const created = [];
  const previous = globalThis.chrome;
  globalThis.chrome = {
    runtime: {
      getContexts: async () => [{ contextType: 'OFFSCREEN_DOCUMENT' }],
      sendMessage: async (message) => { sent.push(message); return { ok: true }; },
    },
    offscreen: { createDocument: async (options) => { created.push(options); } },
  };
  try {
    await runEffects([{ type: 'playSound', sound: 'end' }]);
  } finally {
    if (previous === undefined) delete globalThis.chrome;
    else globalThis.chrome = previous;
  }
  assert.deepEqual(created, []);
  assert.deepEqual(sent, [{ target: 'offscreen', type: 'playSound', sound: 'end' }]);
  assert.deepEqual(logged, []);
});

test('runEffects runs in order and continues after a throwing handler', async () => {
  const ran = [];
  const handlers = {
    a: () => { ran.push('a'); throw new Error('a boom'); },
    b: (e) => { ran.push(['b', e.n]); },
  };
  await runEffects([{ type: 'a' }, { type: 'b', n: 1 }], handlers);
  assert.deepEqual(ran, ['a', ['b', 1]]);
  assert.equal(logged.length, 1);
});

test('runEffects continues after a rejecting handler', async () => {
  const ran = [];
  const handlers = {
    a: async () => { ran.push('a'); throw new Error('a reject'); },
    b: () => { ran.push('b'); },
  };
  await runEffects([{ type: 'a' }, { type: 'b' }], handlers);
  assert.deepEqual(ran, ['a', 'b']);
  assert.equal(logged.length, 1);
});

test('runEffects logs an unknown effect type and continues', async () => {
  const ran = [];
  await runEffects([{ type: 'bogus' }, null, { type: 'toString' }, { type: 'b' }], { b: () => ran.push('b') });
  assert.deepEqual(ran, ['b']);
  assert.equal(logged.length, 3);
});

test('runEffects waits for an async handler before the next', async () => {
  const ran = [];
  const handlers = {
    slow: async () => { await new Promise((r) => setTimeout(r, 10)); ran.push('slow'); },
    fast: () => { ran.push('fast'); },
  };
  await runEffects([{ type: 'slow' }, { type: 'fast' }], handlers);
  assert.deepEqual(ran, ['slow', 'fast']);
});

test('runEffects logs carry only the effect type and error name: no hostname, URL or payload (Story 2.8)', async () => {
  const effect = {
    type: 'overlay',
    tabId: 7,
    command: { type: 'showWarning', deadline: 10_000, hostname: 'youtube.com', gainMin: 25, buildingType: 2,
      minutes: 85, required: 120 },
  };
  const failing = new Error('cannot show youtube.com at https://www.youtube.com/watch');
  await runEffects([effect], { overlay: () => { throw failing; } });
  await runEffects([{ ...effect, type: 'unknownOverlay' }], {});
  await runEffects([{ ...effect, type: 'overlay' }], { overlay: async () => { throw new TypeError('youtube.com'); } });
  assert.deepEqual(logged, [
    ['runEffects: effect failed', 'overlay', 'Error'],
    ['runEffects: unknown effect', 'unknownOverlay'],
    ['runEffects: effect failed', 'overlay', 'TypeError'],
  ]);
  for (const args of logged) {
    for (const arg of args) {
      assert.equal(typeof arg, 'string');
      assert.doesNotMatch(arg, /youtube|https?:|showWarning|deadline/);
    }
  }
});
