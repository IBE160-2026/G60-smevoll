// The shell event queue (AD-3) with in-memory load/save and stubbed arm/effects.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../extension/shell/queue.js';
import { initialState } from '../extension/core/state.js';

const NOW = Date.UTC(2026, 11, 8, 9, 0, 0);
const MIN = 60000;

let logged;
let originalError;

beforeEach(() => {
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
});

afterEach(() => {
  console.error = originalError;
});

function harness(stored, overrides = {}) {
  const log = [];
  const memory = { state: stored };
  let nowCalls = 0;
  const deps = {
    load: async () => { log.push('load'); return structuredClone(memory.state); },
    save: async (state) => { log.push('save'); memory.state = structuredClone(state); },
    arm: async (state) => { log.push(['arm', state.phase]); },
    runEffects: async (effects) => { log.push(['effects', effects.map((e) => e.type)]); },
    now: () => { nowCalls += 1; return NOW; },
    ...overrides,
  };
  return { enqueue: createQueue(deps), log, memory, nowCalls: () => nowCalls };
}

test('double startSession: ok, then wrongPhase; one session saved', async () => {
  const h = harness(initialState());
  const [a, b] = await Promise.all([
    h.enqueue({ type: 'startSession' }),
    h.enqueue({ type: 'startSession' }),
  ]);
  assert.deepEqual(a, { ok: true });
  assert.deepEqual(b, { ok: false, reason: 'wrongPhase' });
  assert.equal(h.memory.state.phase, 'running');
  assert.equal(h.memory.state.session.startedAt, NOW);
  assert.equal(h.memory.state.session.endsAt, NOW + 25 * MIN);
});

test('order per event is load → save → arm → effects', async () => {
  const h = harness(initialState());
  await h.enqueue({ type: 'startSession' });
  assert.deepEqual(h.log, ['load', 'save', ['arm', 'running'], ['effects', ['checkActiveTab']]]);
});

test('events run one at a time, in order', async () => {
  const h = harness(initialState());
  await Promise.all([h.enqueue({ type: 'startSession' }), h.enqueue({ type: 'stopSession' })]);
  assert.deepEqual(h.log, [
    'load', 'save', ['arm', 'running'], ['effects', ['checkActiveTab']],
    'load', 'save', ['arm', 'idle'], ['effects', ['hideAll']],
  ]);
  assert.equal(h.memory.state.phase, 'idle');
});

test('tick effects run before event effects; an intent after a late tick is accepted', async () => {
  const state = initialState();
  state.phase = 'running';
  state.session = { startedAt: NOW - 25 * MIN, lengthMin: 25, endsAt: NOW - 1000, resumed: false };
  state.progress.real.pickLocked = true;
  state.lastSeen = NOW - 1000;
  const h = harness(state);
  const result = await h.enqueue({ type: 'chooseBreak' });
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(h.log.at(-1), ['effects', ['playSound', 'hideAll', 'checkActiveTab', 'hideAll']]);
  assert.equal(h.memory.state.phase, 'break');
  assert.equal(h.memory.state.progress.real.minutes, 25);
  assert.equal(h.memory.state.breakEndsAt, NOW + 5 * MIN);
});

test('now is read once per event and passed to both reduces', async () => {
  const state = initialState();
  state.phase = 'running';
  state.session = { startedAt: NOW - 30 * MIN, lengthMin: 25, endsAt: NOW - 5 * MIN, resumed: false };
  state.lastSeen = NOW - 30000; // recent heartbeat: no gap, so the tick completes the session
  const h = harness(state);
  await h.enqueue({ type: 'chooseBreak' });
  assert.equal(h.nowCalls(), 1);
  // tick used NOW (lastSeen), chooseBreak used NOW (breakEndsAt).
  assert.equal(h.memory.state.lastSeen, NOW);
  assert.equal(h.memory.state.breakEndsAt, NOW + 5 * MIN);
});

test('a failing load rejects that event, is logged, and the next event runs', async () => {
  let fail = true;
  const h = harness(initialState());
  const realLoad = async () => structuredClone(h.memory.state);
  const q = createQueue({
    load: async () => { if (fail) { fail = false; throw new Error('load boom'); } return realLoad(); },
    save: async (s) => { h.memory.state = structuredClone(s); },
    arm: async () => {},
    runEffects: async (effects) => { h.log.push(effects.map((e) => e.type)); },
    now: () => NOW,
  });
  const first = q({ type: 'startSession' });
  const second = q({ type: 'startSession' });
  await assert.rejects(first, /load boom/);
  assert.deepEqual(await second, { ok: true });
  assert.equal(logged.length, 1);
  assert.deepEqual(h.log, [['checkActiveTab']]);
});

test('a failing save runs no effects and does not block the next event', async () => {
  let fail = true;
  const memory = { state: initialState() };
  const ran = [];
  const q = createQueue({
    load: async () => structuredClone(memory.state),
    save: async (s) => { if (fail) { fail = false; throw new Error('save boom'); } memory.state = structuredClone(s); },
    arm: async () => { ran.push('arm'); },
    runEffects: async (effects) => { ran.push(effects.map((e) => e.type)); },
    now: () => NOW,
  });
  await assert.rejects(q({ type: 'startSession' }), /save boom/);
  assert.deepEqual(ran, []);
  assert.equal(memory.state.phase, 'idle');
  assert.deepEqual(await q({ type: 'startSession' }), { ok: true });
  assert.deepEqual(ran, ['arm', ['checkActiveTab']]);
  assert.equal(logged.length, 1);
});

test('a failing arm rejects that event without running its effects', async () => {
  const ran = [];
  const q = createQueue({
    load: async () => initialState(),
    save: async () => {},
    arm: async () => { throw new Error('arm boom'); },
    runEffects: async (effects) => { ran.push(effects); },
    now: () => NOW,
  });
  await assert.rejects(q({ type: 'startSession' }), /arm boom/);
  assert.deepEqual(ran, []);
  assert.equal(logged.length, 1);
});

test('a rejected intent still saves the ticked state and replies its result', async () => {
  const h = harness(initialState());
  assert.deepEqual(await h.enqueue({ type: 'stopSession' }), { ok: false, reason: 'wrongPhase' });
  assert.equal(h.memory.state.lastSeen, NOW);
});
