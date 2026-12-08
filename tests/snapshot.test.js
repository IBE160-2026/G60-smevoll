// AD-1/AD-4/AD-11: pages/shared/snapshot.js reads full snapshots, never keeps or writes state.
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { subscribe, remainingMs, everySecond } from '../extension/pages/shared/snapshot.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// local.get resolves from data unless a test queues manual reads; session.get always resolves.
function stubStorage(local = { phase: 'idle' }, session = { warning: null }) {
  const listeners = new Set();
  const manual = [];
  const calls = { local: [], session: [] };
  const storage = {
    data: { local, session },
    manual,
    calls,
    local: {
      get(keys) {
        calls.local.push(keys);
        if (manual.length) return manual.shift().promise;
        return Promise.resolve({ ...storage.data.local });
      },
    },
    session: {
      get(keys) {
        calls.session.push(keys);
        return Promise.resolve({ ...storage.data.session });
      },
    },
    onChanged: {
      addListener: (fn) => listeners.add(fn),
      removeListener: (fn) => listeners.delete(fn),
      hasListeners: () => listeners.size > 0,
    },
    fire(area = 'local') {
      for (const fn of [...listeners]) fn({}, area);
    },
  };
  return storage;
}

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

test('load: renders once with both areas merged', async () => {
  const storage = stubStorage({ phase: 'idle', schemaVersion: 1 }, { warning: null });
  const renders = [];
  subscribe((s) => renders.push(s), storage);
  await flush();
  assert.deepEqual(renders, [{ phase: 'idle', schemaVersion: 1, warning: null }]);
  assert.deepEqual(storage.calls.local, [null]);
  assert.deepEqual(storage.calls.session, [null]);
});

test('change in any area: full re-read and a fresh render', async () => {
  const storage = stubStorage();
  const renders = [];
  subscribe((s) => renders.push(s), storage);
  await flush();
  storage.data.local = { phase: 'running' };
  storage.fire('local');
  await flush();
  storage.data.session = { warning: { domain: 'x' } };
  storage.fire('session');
  await flush();
  assert.deepEqual(renders, [
    { phase: 'idle', warning: null },
    { phase: 'running', warning: null },
    { phase: 'running', warning: { domain: 'x' } },
  ]);
  assert.notEqual(renders[1], renders[2]);
  assert.equal(storage.calls.local.length, 3);
  assert.equal(storage.calls.session.length, 3);
});

test('out-of-order reads: only the newest renders', async () => {
  const storage = stubStorage();
  const a = deferred();
  const b = deferred();
  storage.manual.push(a, b);
  const renders = [];
  subscribe((s) => renders.push(s), storage);
  storage.fire();
  b.resolve({ phase: 'running' });
  await flush();
  a.resolve({ phase: 'idle' });
  await flush();
  assert.deepEqual(renders, [{ phase: 'running', warning: null }]);
});

test('a failed read is logged, renders nothing, and later changes still re-read', async () => {
  const errors = mock.method(console, 'error', () => {});
  const storage = stubStorage();
  const failing = deferred();
  storage.manual.push(failing);
  const renders = [];
  subscribe((s) => renders.push(s), storage);
  failing.reject(new Error('boom'));
  await flush();
  assert.equal(errors.mock.callCount(), 1);
  assert.deepEqual(renders, []);
  storage.fire();
  await flush();
  assert.deepEqual(renders, [{ phase: 'idle', warning: null }]);
});

test('a throwing render is logged with context and later changes still render', async () => {
  const errors = mock.method(console, 'error', () => {});
  const storage = stubStorage();
  const renders = [];
  let fail = true;
  subscribe((s) => {
    if (fail) {
      fail = false;
      throw new Error('view broke');
    }
    renders.push(s);
  }, storage);
  await flush();
  assert.equal(errors.mock.callCount(), 1);
  assert.equal(errors.mock.calls[0].arguments[0], 'Focus App: render failed');
  storage.fire();
  await flush();
  assert.deepEqual(renders, [{ phase: 'idle', warning: null }]);
});

test('unsubscribe removes the listener and stops renders', async () => {
  const storage = stubStorage();
  const renders = [];
  const unsubscribe = subscribe((s) => renders.push(s), storage);
  await flush();
  unsubscribe();
  assert.equal(storage.onChanged.hasListeners(), false);
  storage.fire();
  await flush();
  assert.equal(renders.length, 1);
});

test('unsubscribe drops a read that is still in flight', async () => {
  const storage = stubStorage();
  const pending = deferred();
  storage.manual.push(pending);
  const renders = [];
  const unsubscribe = subscribe((s) => renders.push(s), storage);
  unsubscribe();
  pending.resolve({ phase: 'idle' });
  await flush();
  assert.deepEqual(renders, []);
});

test('remainingMs is never negative', () => {
  assert.equal(remainingMs(10_000, 4_000), 6000);
  assert.equal(remainingMs(1_000, 5_000), 0);
  assert.equal(remainingMs(5_000, 5_000), 0);
});

test('everySecond ticks once per second with the current time until stopped', () => {
  mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1_000 });
  const seen = [];
  const stop = everySecond((now) => seen.push(now));
  for (let i = 0; i < 3; i++) mock.timers.tick(1_000);
  stop();
  mock.timers.tick(1_000);
  mock.timers.tick(1_000);
  assert.deepEqual(seen, [2_000, 3_000, 4_000]);
});
