// Timers armed from saved state (AD-5) against a stubbed chrome.alarms.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ALARMS, alarmPlan, armTimers } from '../extension/shell/timers.js';
import { initialState } from '../extension/core/state.js';
import { reduce } from '../extension/core/reduce.js';

let alarms;
let calls;
let logged;
let originalError;

function stub(overrides = {}) {
  alarms = new Map();
  calls = { create: [], clear: [] };
  globalThis.chrome = {
    alarms: {
      create: async (name, info) => { calls.create.push([name, info]); alarms.set(name, info); },
      clear: async (name) => { calls.clear.push(name); return alarms.delete(name); },
      get: async (name) => (alarms.has(name) ? { name, ...alarms.get(name) } : undefined),
      ...overrides,
    },
  };
}

beforeEach(() => {
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
  stub();
});

afterEach(async () => {
  // Clear any pending warning setTimeout left by a test.
  stub();
  await armTimers(initialState(), () => {});
  console.error = originalError;
  delete globalThis.chrome;
});

function running(endsAt) {
  const s = initialState();
  s.phase = 'running';
  s.session = { startedAt: endsAt - 1500000, lengthMin: 25, endsAt, resumed: false };
  return s;
}

test('ALARMS names', () => {
  assert.deepEqual({ ...ALARMS }, { end: 'end', break: 'break', warning: 'warning', heartbeat: 'heartbeat' });
});

test('alarmPlan per phase', () => {
  assert.deepEqual(alarmPlan(initialState()), { end: null, break: null, warning: null });
  assert.deepEqual(alarmPlan(running(1000)), { end: 1000, break: null, warning: null });
  const brk = initialState();
  brk.phase = 'break';
  brk.breakEndsAt = 2000;
  assert.deepEqual(alarmPlan(brk), { end: null, break: 2000, warning: null });
  const choice = initialState();
  choice.phase = 'choice';
  assert.deepEqual(alarmPlan(choice), { end: null, break: null, warning: null });
  const warn = running(1000);
  warn.warning = { tabId: 4, deadline: 900 };
  assert.deepEqual(alarmPlan(warn), { end: 1000, break: null, warning: 900 });
});

test('running: end alarm at endsAt, break and warning cleared, heartbeat created', async () => {
  await armTimers(running(123456), () => {});
  assert.deepEqual(calls.create, [
    ['end', { when: 123456 }],
    ['heartbeat', { periodInMinutes: 0.5 }],
  ]);
  assert.deepEqual(calls.clear, ['break', 'warning']);
});

test('heartbeat is created only when absent', async () => {
  alarms.set('heartbeat', { periodInMinutes: 0.5 });
  await armTimers(initialState(), () => {});
  assert.deepEqual(calls.create, []);
  assert.deepEqual(calls.clear, ['end', 'break', 'warning']);
});

test('break: break alarm at breakEndsAt', async () => {
  const s = initialState();
  s.phase = 'break';
  s.breakEndsAt = 777;
  await armTimers(s, () => {});
  assert.deepEqual(calls.create[0], ['break', { when: 777 }]);
  assert.deepEqual(calls.clear, ['end', 'warning']);
});

test('warning: alarm at deadline and a setTimeout that fires the callback', async () => {
  const s = running(Date.now() + 60000);
  s.warning = { tabId: 2, deadline: Date.now() + 20 };
  let fired = 0;
  await armTimers(s, () => { fired += 1; });
  assert.ok(calls.create.some(([n, i]) => n === 'warning' && i.when === s.warning.deadline));
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(fired, 1);
});

test('the warning setTimeout is cleared when the warning is gone', async () => {
  const s = running(Date.now() + 60000);
  s.warning = { tabId: 2, deadline: Date.now() + 20 };
  let fired = 0;
  await armTimers(s, () => { fired += 1; });
  s.warning = null;
  await armTimers(s, () => {});
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(fired, 0);
  assert.ok(calls.clear.includes('warning'));
});

test('a failing Chrome call is logged and the rest still runs', async () => {
  stub({
    create: async (name, info) => {
      if (name === 'end') throw new Error('create boom');
      calls.create.push([name, info]);
    },
    clear: async () => { throw new Error('clear boom'); },
  });
  await armTimers(running(5000), () => {});
  assert.deepEqual(calls.create, [['heartbeat', { periodInMinutes: 0.5 }]]);
  assert.equal(logged.length, 3);
});

test('after a deadline abort no warning alarm is armed and the setTimeout is cleared', async () => {
  const now = Date.now();
  const s = running(now + 60000);
  s.lastSeen = now;
  s.warning = { tabId: 2, deadline: now + 5000 };
  let fired = 0;
  await armTimers(s, () => { fired += 1; });
  assert.ok(alarms.has('warning'));
  const aborted = reduce(s, { type: 'tick' }, now + 5000).state;
  assert.equal(aborted.phase, 'idle');
  assert.deepEqual(alarmPlan(aborted), { end: null, break: null, warning: null });
  await armTimers(aborted, () => { fired += 1; });
  assert.ok(!alarms.has('warning'));
  assert.ok(!alarms.has('end'));
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(fired, 0);
});

test('after leaving the warned tab (still running) the warning alarm and setTimeout are cleared', async () => {
  const now = Date.now();
  for (const leave of [
    { type: 'tabRemoved', tabId: 2 },
    { type: 'pageShown', tabId: 2, hostname: 'www.wikipedia.org', via: 'load' },
    { type: 'pageShown', tabId: 5, hostname: 'www.wikipedia.org', via: 'activate' },
  ]) {
    stub();
    const s = running(now + 60000);
    s.lastSeen = now;
    s.warning = { tabId: 2, deadline: Date.now() + 1000 };
    let fired = 0;
    await armTimers(s, () => { fired += 1; });
    assert.ok(alarms.has('warning'));
    const left = reduce(s, leave, now + 5).state;
    assert.equal(left.phase, 'running');
    assert.equal(left.warning, null);
    assert.equal(left.session.endsAt, s.session.endsAt);
    assert.deepEqual(alarmPlan(left), { end: s.session.endsAt, break: null, warning: null });
    await armTimers(left, () => { fired += 1; });
    assert.ok(!alarms.has('warning'));
    assert.equal(alarms.get('end').when, s.session.endsAt);
    await new Promise((r) => setTimeout(r, 1100));
    assert.equal(fired, 0, leave.type);
  }
});
