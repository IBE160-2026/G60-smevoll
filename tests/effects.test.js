// Effect runner (AD-19).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { HANDLERS, runEffects } from '../extension/shell/effects.js';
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

test('HANDLERS has exactly one handler per EFFECTS key and is frozen', () => {
  assert.deepEqual(Object.keys(HANDLERS).sort(), Object.keys(EFFECTS).sort());
  for (const handler of Object.values(HANDLERS)) assert.equal(typeof handler, 'function');
  assert.ok(Object.isFrozen(HANDLERS));
});

test('log-only handlers return without throwing', async () => {
  for (const type of ['overlay', 'hide', 'hideAll', 'checkActiveTab', 'openFullscreen']) {
    await HANDLERS[type]({ type });
  }
  assert.deepEqual(logged, []);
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
