// Loads the real Focus App tab entry (pages/app/app.js) with fake chrome and document globals:
// the HUD view is registered on #hud, the island on #island and #summary; both render the first snapshot,
// redraw on visibilitychange and (debounced) resize, and send intents. The Blokkeringsliste view (Story 2.1)
// is registered on #blocklist and the Innstillinger view (Story 4.1) on #settings, and the top-bar tabs switch
// between them and Byen (#byen) in place.
import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';
import { localDate } from '../extension/core/time.js';
import { createDoc, fakeElement, textOf } from './fakeDom.js';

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
const streakRoot = { innerHTML: '' };
const badgeRoot = { textContent: '' };
const fakeDoc = createDoc();
const byenRoot = fakeElement(fakeDoc, 'main', { class: 'world', id: 'byen' });
const blocklistRoot = fakeElement(fakeDoc, 'main', { class: 'blocklist-page', id: 'blocklist', hidden: '' });
const wordmark = fakeElement(fakeDoc, 'a', { class: 'wordmark', href: 'app.html' });
const byenTab = fakeElement(fakeDoc, 'a', { href: 'app.html', 'aria-current': 'page' });
const listTab = fakeElement(fakeDoc, 'a', { href: '#blokkeringsliste' });
const settingsRoot = fakeElement(fakeDoc, 'main', { class: 'settings-page', id: 'settings', hidden: '' });
const settingsTab = fakeElement(fakeDoc, 'a', { href: '#innstillinger' });
const selectors = {
  '.wordmark': wordmark,
  '.tabs a[href="app.html"]': byenTab,
  '.tabs a[href="#blokkeringsliste"]': listTab,
  '.tabs a[href="#innstillinger"]': settingsTab,
};
const location = { pathname: '/pages/app/app.html', search: '', hash: '' };
const replaced = [];
const docListeners = {};
const winListeners = {};
const requestedIds = [];
globalThis.document = {
  title: 'Focus App · Byen',
  visibilityState: 'visible',
  getElementById: (id) => {
    requestedIds.push(id);
    return { hud: hudRoot, island: islandRoot, summary: summaryRoot, byen: byenRoot, blocklist: blocklistRoot, settings: settingsRoot, streak: streakRoot, 'demo-badge': badgeRoot }[id] ?? null;
  },
  querySelector: (selector) => selectors[selector] ?? null,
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
  location,
  history: {
    replaceState: (state, title, url) => {
      replaced.push(url);
      location.hash = url.startsWith('#') ? url : '';
    },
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

test('app.js renders the streak (Story 3.4) into #streak from the initial snapshot', () => {
  assert.ok(requestedIds.includes('streak'));
  assert.equal(streakRoot.innerHTML.replace(/<[^>]*>/g, ''), '0 dager på rad');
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

test('the streak updates on storage.onChanged without a reload (Story 3.4)', async () => {
  await storeProgress({ streakDates: [localDate(Date.now())] });
  assert.equal(streakRoot.innerHTML.replace(/<[^>]*>/g, ''), '1 dag på rad');
  await storeProgress({});
  assert.equal(streakRoot.innerHTML.replace(/<[^>]*>/g, ''), '0 dager på rad');
});

test('demo mode (Story 5.2): the badge shows and the streak reads the demo city (0) on storage.onChanged; real comes back unchanged', async () => {
  assert.ok(requestedIds.includes('demo-badge'));
  assert.equal(badgeRoot.textContent, '');
  const today = localDate(Date.now());
  stored = initialState();
  stored.progress.real.streakDates = [today];
  stored.progress.real.finished = [1];
  stored.progress.real.minutes = 85;
  stored.progress.real.pick = 2;
  stored.activeMode = 'demo';
  for (const fn of changeListeners) fn();
  await flush();
  assert.equal(badgeRoot.textContent, 'Demomodus · 1 sek = 1 min');
  assert.equal(streakRoot.innerHTML.replace(/<[^>]*>/g, ''), '0 dager på rad');
  assert.match(hudRoot.innerHTML, /Øya di/, 'the empty demo city shows First use');
  stored.activeMode = 'real';
  for (const fn of changeListeners) fn();
  await flush();
  assert.equal(badgeRoot.textContent, '');
  assert.equal(streakRoot.innerHTML.replace(/<[^>]*>/g, ''), '1 dag på rad');
  assert.match(hudRoot.innerHTML, /85/);
  assert.match(hudRoot.innerHTML, /\/ 120 min/);
  await storeProgress({});
});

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

test('app.js renders the Blokkeringsliste view into #blocklist from the snapshot, sorted', () => {
  assert.ok(requestedIds.includes('blocklist'));
  const list = blocklistRoot.querySelector('[data-list]');
  assert.ok(list, 'the view markup is in #blocklist');
  assert.equal(textOf(list.innerHTML), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
});

test('the «Blokkeringsliste» tab switches in place, and «Byen» brings Byen back redrawn', () => {
  assert.equal(byenRoot.hidden, false);
  assert.equal(blocklistRoot.hidden, true);
  const event = listTab.dispatch('click');
  assert.equal(event.defaultPrevented, true);
  assert.equal(byenRoot.hidden, true);
  assert.equal(blocklistRoot.hidden, false);
  assert.equal(listTab.getAttribute('aria-current'), 'page');
  assert.equal(byenTab.getAttribute('aria-current'), null);
  assert.deepEqual(replaced, ['#blokkeringsliste']);

  islandRoot.clientWidth = 1024;
  islandRoot.clientHeight = 600;
  wordmark.dispatch('click');
  assert.equal(byenRoot.hidden, false);
  assert.equal(blocklistRoot.hidden, true);
  assert.equal(byenTab.getAttribute('aria-current'), 'page');
  assert.deepEqual(replaced, ['#blokkeringsliste', '/pages/app/app.html']);
  assert.match(islandRoot.innerHTML, /viewBox="0 0 1024 600"/);
});

test('the Blokkeringsliste field sends addBlocked through chrome.runtime.sendMessage', async () => {
  sent.length = 0;
  const field = blocklistRoot.querySelector('[data-field]');
  field.value = 'wikipedia.org';
  field.dispatch('input');
  blocklistRoot.querySelector('[data-form]').dispatch('submit');
  await flush();
  assert.deepEqual(sent, [{ type: 'addBlocked', domain: 'wikipedia.org' }]);
  assert.equal(field.value, '');
});

test('no markSeen while Blokkeringsliste hides Byen; switching back to Byen sends it', async () => {
  listTab.dispatch('click');
  assert.equal(byenRoot.hidden, true);
  sent.length = 0;
  await storeProgress({ minutes: 40, seen: { finishedCount: 0, minutes: 0 } });
  mock.timers.tick(5000);
  await flush();
  assert.deepEqual(markSeens(), []);

  byenTab.dispatch('click');
  assert.equal(byenRoot.hidden, false);
  mock.timers.tick(1900);
  await flush();
  assert.deepEqual(markSeens(), [{ type: 'markSeen', finishedCount: 0, minutes: 40 }]);
});

// --- Story 4.1: Innstillinger ---------------------------------------------------

test('app.js renders the Innstillinger view into #settings, filled from the stored settings', () => {
  assert.ok(requestedIds.includes('settings'));
  assert.equal(settingsRoot.querySelector('[data-field="lengthMin"]').value, '25');
  assert.equal(settingsRoot.querySelector('[data-field="breakMin"]').value, '5');
});

test('the «Innstillinger» tab switches in place; a committed field sends updateSettings; onChanged refills it', async () => {
  settingsTab.dispatch('click');
  assert.equal(settingsRoot.hidden, false);
  assert.equal(byenRoot.hidden, true);
  assert.equal(blocklistRoot.hidden, true);
  assert.equal(settingsTab.getAttribute('aria-current'), 'page');
  assert.equal(replaced.at(-1), '#innstillinger');

  sent.length = 0;
  const field = settingsRoot.querySelector('[data-field="lengthMin"]');
  field.value = '45';
  field.dispatch('change');
  await flush();
  assert.deepEqual(sent, [{ type: 'updateSettings', lengthMin: 45 }]);
  assert.equal(settingsRoot.querySelector('[data-saved="lengthMin"]').textContent, 'Lagret');

  stored = initialState();
  stored.settings.breakMin = 12;
  for (const fn of changeListeners) fn();
  await flush();
  assert.equal(settingsRoot.querySelector('[data-field="breakMin"]').value, '12');

  byenTab.dispatch('click');
  assert.equal(settingsRoot.hidden, true);
  assert.equal(byenRoot.hidden, false);
});
