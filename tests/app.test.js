// Loads the real Focus App tab entry (pages/app/app.js) with fake chrome and document globals:
// the HUD view is registered on #hud, renders the first snapshot and sends intents.
import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

const sent = [];
let rejectSend = false;
const clickListeners = [];

globalThis.chrome = {
  storage: {
    local: { get: async () => initialState() },
    session: { get: async () => ({ warning: null }) },
    onChanged: { addListener() {}, removeListener() {} },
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
const requestedIds = [];
globalThis.document = {
  title: 'Focus App · Byen',
  getElementById: (id) => {
    requestedIds.push(id);
    return id === 'hud' ? hudRoot : null;
  },
};

// Keep the HUD's once-per-second interval from holding the process open.
mock.timers.enable({ apis: ['setInterval'] });
after(() => {
  mock.timers.reset();
  delete globalThis.chrome;
  delete globalThis.document;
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
