import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reduce, REASONS as CORE_REASONS, NOT_BUILT } from '../extension/core/reduce.js';
import { initialState } from '../extension/core/state.js';
import { EVENTS } from '../extension/core/events.js';
import { REASONS } from '../extension/shared/messages.js';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');

// Fixed instants. T0 = 2026-03-10 10:00 Oslo (09:00 UTC).
const T0 = Date.UTC(2026, 2, 10, 9, 0, 0);
const MIN = 60000;
const PHASES = ['idle', 'running', 'choice', 'break'];
const REASON_VALUES = new Set(Object.values(REASONS));

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

function cloneIfPossible(value) {
  try {
    return { ok: true, value: structuredClone(value) };
  } catch {
    return { ok: false }; // e.g. a Symbol or function inside a malformed event
  }
}

// Every call goes through here. Note: it deep-freezes the passed state and event
// (any mutation throws in strict mode) and checks them unchanged afterwards;
// every reason must be in REASONS.
function run(state, event, now) {
  const stateCopy = structuredClone(state);
  const eventCopy = cloneIfPossible(event);
  deepFreeze(state);
  deepFreeze(event);
  const out = reduce(state, event, now);
  assert.deepEqual(state, stateCopy, 'input state unchanged');
  if (eventCopy.ok) assert.deepEqual(event, eventCopy.value, 'input event unchanged');
  assert.deepEqual(Object.keys(out).sort(), ['effects', 'result', 'state']);
  assert.ok(Array.isArray(out.effects));
  if (out.result.ok) {
    assert.deepEqual(out.result, { ok: true });
  } else {
    assert.deepEqual(Object.keys(out.result).sort(), ['ok', 'reason']);
    assert.equal(out.result.ok, false);
    assert.ok(REASON_VALUES.has(out.result.reason), `reason ${out.result.reason} is in REASONS`);
    assert.equal(out.state, state, 'rejected: same state object');
    assert.deepEqual(out.effects, []);
  }
  return out;
}

function assertRejected(state, event, reason, now = T0) {
  const out = run(state, event, now);
  assert.deepEqual(out.result, { ok: false, reason });
  return out;
}

// A valid state in the given phase. Session started at T0 with the default 25 min.
function stateIn(phase, { mode = 'real' } = {}) {
  const s = initialState();
  s.activeMode = mode;
  s.lastSeen = T0;
  const unit = mode === 'demo' ? 1000 : MIN;
  if (phase === 'running') {
    s.phase = 'running';
    s.session = { startedAt: T0, lengthMin: 25, endsAt: T0 + 25 * unit, resumed: false };
    s.progress[mode].pickLocked = true;
  } else if (phase === 'choice') {
    s.phase = 'choice';
    s.lastChoice = { gainMin: 25, finishedTypes: [] };
    s.progress[mode].minutes = 25;
    s.progress[mode].pickLocked = true;
  } else if (phase === 'break') {
    s.phase = 'break';
    s.breakEndsAt = T0 + 5 * unit;
    s.progress[mode].minutes = 25;
    s.progress[mode].pickLocked = true;
  }
  return s;
}

// --- contract ---------------------------------------------------------------

test('core REASONS equals shared/messages.js REASONS', () => {
  assert.deepEqual({ ...CORE_REASONS }, { ...REASONS });
});

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

test('core/ code has no chrome, Date.now, timers or DOM references; new Date only in time.js', () => {
  const coreDir = join(EXT, 'core');
  const files = readdirSync(coreDir).filter((name) => name.endsWith('.js'));
  assert.ok(files.includes('reduce.js'));
  const forbidden = [/\bchrome\b/, /\bDate\.now\b/, /\bsetTimeout\b/, /\bsetInterval\b/, /\bdocument\b/, /\bwindow\b/];
  for (const name of files) {
    const code = stripComments(readFileSync(join(coreDir, name), 'utf8'));
    for (const pattern of forbidden) assert.doesNotMatch(code, pattern, `core/${name}`);
    if (name !== 'time.js') assert.doesNotMatch(code, /\bnew\s+Date\b/, `core/${name} uses new Date`);
  }
});

test('tick, startup, pageShown and tabRemoved are lenient about payload fields', () => {
  for (const phase of PHASES) {
    for (const event of [
      { type: 'pageShown' },
      { type: 'tabRemoved', tabId: 1, extra: true },
      { type: 'tick', extra: 1 },
      { type: 'startup', extra: 1 },
    ]) {
      assert.deepEqual(run(stateIn(phase), event, T0).result, { ok: true }, `${event.type} in ${phase}`);
    }
  }
});

// --- unknownEvent -----------------------------------------------------------

test('malformed and unknown events are rejected unknownEvent, never throwing', () => {
  const bad = [
    null, undefined, 0, 42, 'startSession', true, [], {}, { type: 'bogus' },
    { type: 7 }, { type: null }, { type: 'toString' }, { type: '__proto__' },
    { type: 'hasOwnProperty' }, { type: Symbol('x') }, { type: { toString() { throw new Error('x'); } } },
    ['startSession'],
  ];
  for (const phase of PHASES) {
    for (const event of bad) {
      assertRejected(stateIn(phase), event, 'unknownEvent');
    }
    assertRejected(stateIn(phase), { type: 'bogus' }, 'unknownEvent');
  }
});

test('intents whose story is not built are rejected unknownEvent in every phase', () => {
  assert.deepEqual([...NOT_BUILT], [
    'setDemoMode', 'resetDemo',
  ]);
  for (const type of NOT_BUILT) {
    assert.ok(Object.hasOwn(EVENTS, type));
    for (const phase of PHASES) assertRejected(stateIn(phase), { type }, 'unknownEvent');
  }
});

test('unknownEvent beats wrongPhase and invalidPayload', () => {
  // setDemoMode is not built: unknownEvent, whatever its payload or the phase.
  assertRejected(stateIn('running'), { type: 'setDemoMode', extra: 1 }, 'unknownEvent');
  assertRejected(stateIn('running'), { type: 'bogus', extra: 1 }, 'unknownEvent');
});

// --- pageShown / tabRemoved -----------------------------------------------

test('tabRemoved without a warning on that tab is an accepted no-op returning the same state object', () => {
  for (const phase of PHASES) {
    const cases = [stateIn(phase)];
    if (phase === 'running') cases.push(warned(3), warned(7));
    for (const [i, s] of cases.entries()) {
      // Running with a warning on tab 3 closing tab 4, or a warning on tab 7 closing tab 3: nothing changes.
      const tabId = [3, 4, 3][i];
      const out = run(s, { type: 'tabRemoved', tabId }, T0 + 5000);
      assert.deepEqual(out.result, { ok: true });
      assert.equal(out.state, s);
      assert.deepEqual(out.effects, []);
    }
  }
  // A stray warning outside running (not a valid state, but lenient): still a no-op.
  for (const phase of ['idle', 'choice', 'break']) {
    const s = stateIn(phase);
    s.warning = { tabId: 3, deadline: T0 + 10000 };
    const out = run(s, { type: 'tabRemoved', tabId: 3 }, T0 + 5000);
    assert.deepEqual(out.result, { ok: true });
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, []);
  }
});

test('pageShown in idle and break is a no-op even for a blocked host', () => {
  for (const phase of ['idle', 'break']) {
    const s = stateIn(phase);
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const out = run(s, { type: 'pageShown', tabId: 3, hostname: 'www.youtube.com', via }, T0 + 999 * MIN);
      assert.deepEqual(out.result, { ok: true });
      assert.equal(out.state, s);
      assert.deepEqual(out.effects, []);
    }
  }
});

// --- pageShown: warning start (Story 2.2, FR-9, FR-11) -----------------------

// A running state with a warning on tab 3 that ends at T0 + 10 s (session ends at T0 + 25 min).
function warned(tabId = 3, deadline = T0 + 10000) {
  const s = stateIn('running');
  s.warning = { tabId, deadline };
  return s;
}

function blocked(tabId = 3, hostname = 'www.youtube.com', via = 'load') {
  return { type: 'pageShown', tabId, hostname, via };
}

test('pageShown: a blocked host while running starts the warning and one showWarning overlay', () => {
  for (const mode of ['real', 'demo']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const s = stateIn('running', { mode });
      s.progress[mode].minutes = 35;
      const now = T0 + 2 * MIN;
      const out = run(s, blocked(3, 'www.youtube.com', via), now);
      assert.deepEqual(out.result, { ok: true });
      assert.deepEqual(out.state, { ...s, warning: { tabId: 3, deadline: now + 10000 } });
      assert.deepEqual(out.effects, [{
        type: 'overlay',
        tabId: 3,
        command: {
          type: 'showWarning', deadline: now + 10000, hostname: 'youtube.com', gainMin: 25,
          buildingType: 1, minutes: 35, required: 60,
        },
      }]);
    }
  }
});

test('pageShown: the command uses the pick, its required minutes and the session length', () => {
  const s = runningWith(70, 50, 2);
  const out = run(s, blocked(0, 'm.reddit.com'), T0);
  assert.deepEqual(out.effects[0].command, {
    type: 'showWarning', deadline: T0 + 10000, hostname: 'reddit.com', gainMin: 50,
    buildingType: 2, minutes: 70, required: 120,
  });
  assert.deepEqual(out.state.warning, { tabId: 0, deadline: T0 + 10000 });
});

// Story 4.3: the corner timer command for tab `tabId` of a running state `s`.
function corner(s, tabId) {
  return {
    type: 'overlay',
    tabId,
    command: { type: 'showCornerTimer', endsAt: s.session.endsAt, buildingType: s.progress[s.activeMode].pick },
  };
}

function withDisplay(s, timerDisplay) {
  s.settings.timerDisplay = timerDisplay;
  return s;
}

test('pageShown: a host not on the list changes nothing and gets the corner timer (Story 4.3 updates 2.2)', () => {
  const s = stateIn('running');
  assert.equal(s.settings.timerDisplay, 'corner');
  for (const hostname of ['wikipedia.org', 'notyoutube.com', 'youtu.be', '', 'youtube.com.evil.net']) {
    const out = run(s, blocked(3, hostname), T0);
    assert.deepEqual(out.result, { ok: true });
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, [corner(s, 3)]);
  }
});

// --- leaving the warned tab (Story 2.5, FR-10) ---------------------------------

// Fields leaving must never touch.
const KEPT = ['phase', 'session', 'progress', 'lastSeen', 'lastChoice', 'breakEndsAt', 'blocklist', 'settings', 'activeMode'];

// Runs the leaving event and checks the result; `s` must not be mutated.
function assertLeft(s, event, now, effects) {
  const before = structuredClone(s);
  const out = reduce(s, event, now);
  assert.deepEqual(s, before, 'input state unchanged');
  assert.deepEqual(out.result, { ok: true });
  assert.notEqual(out.state, s);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.state, { ...s, warning: null });
  for (const key of KEPT) assert.deepEqual(out.state[key], s[key], key);
  assert.equal(out.state.session.endsAt, s.session.endsAt);
  assert.deepEqual(out.effects, effects);
  for (const e of out.effects) assert.ok(!['playSound', 'hideAll', 'checkActiveTab'].includes(e.type), e.type);
  return out;
}

test('tabRemoved of the warned tab clears the warning, keeps endsAt, emits nothing', () => {
  for (const mode of ['real', 'demo']) {
    const s = stateIn('running', { mode });
    s.warning = { tabId: 3, deadline: T0 + 10000 };
    s.progress[mode].minutes = 35;
    s.progress[mode].streakDates = ['2026-03-09'];
    const out = assertLeft(s, { type: 'tabRemoved', tabId: 3 }, T0 + 5000, []);
    assert.equal(out.state.phase, 'running');
  }
});

test('tabRemoved with a malformed tabId while warned is a same-object no-op', () => {
  const s = warned(3);
  for (const event of [
    { type: 'tabRemoved' },
    { type: 'tabRemoved', tabId: '3' },
    { type: 'tabRemoved', tabId: -3 },
    { type: 'tabRemoved', tabId: 3.5 },
    { type: 'tabRemoved', tabId: null },
  ]) {
    const out = run(s, event, T0 + 5000);
    assert.deepEqual(out.result, { ok: true }, JSON.stringify(event));
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, []);
  }
});

test('pageShown: the warned tab showing a non-blocked host clears the warning; corner timer or [hide(A)]', () => {
  for (const via of ['load', 'history', 'activate', 'recheck']) {
    for (const hostname of ['wikipedia.org', 'www.wikipedia.org', '', 'youtu.be', 'notyoutube.com']) {
      const s = warned(3);
      assertLeft(s, blocked(3, hostname, via), T0 + 4000, [corner(s, 3)]);
      for (const display of ['hidden', 'fullscreen']) {
        assertLeft(withDisplay(warned(3), display), blocked(3, hostname, via), T0 + 4000, [{ type: 'hide', tabId: 3 }]);
      }
    }
  }
});

test('pageShown: activating a non-blocked tab clears the warning; [hide(A), corner(B)] or [hide(A)]', () => {
  for (const hostname of ['wikipedia.org', '']) {
    const s = warned(3);
    assertLeft(s, blocked(4, hostname, 'activate'), T0 + 4000, [{ type: 'hide', tabId: 3 }, corner(s, 4)]);
    for (const display of ['hidden', 'fullscreen']) {
      assertLeft(withDisplay(warned(3), display), blocked(4, hostname, 'activate'), T0 + 4000, [{ type: 'hide', tabId: 3 }]);
    }
  }
});

test('pageShown: activating a blocked tab moves the countdown there with a fresh 10 s', () => {
  for (const mode of ['real', 'demo']) {
    const s = stateIn('running', { mode });
    s.warning = { tabId: 3, deadline: T0 + 10000 };
    s.progress[mode].minutes = 35;
    const now = T0 + 4000;
    const out = run(s, blocked(4, 'm.reddit.com', 'activate'), now);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.state, { ...s, warning: { tabId: 4, deadline: now + 10000 } });
    assert.equal(out.state.session.endsAt, s.session.endsAt);
    assert.deepEqual(out.effects, [
      { type: 'hide', tabId: 3 },
      {
        type: 'overlay',
        tabId: 4,
        command: {
          type: 'showWarning', deadline: now + 10000, hostname: 'reddit.com', gainMin: 25,
          buildingType: 1, minutes: 35, required: 60,
        },
      },
    ]);
    // The stored state still holds no hostname.
    assert.doesNotMatch(JSON.stringify(out.state), /m\.reddit\.com/);
    assert.deepEqual(Object.keys(out.state.warning).sort(), ['deadline', 'tabId']);
  }
});

test('pageShown: another tab via load, history or recheck while warned is a same-object no-op', () => {
  const s = warned(3);
  for (const via of ['load', 'history', 'recheck', undefined, 'bogus']) {
    for (const hostname of ['youtube.com', 'tiktok.com', 'wikipedia.org', '']) {
      const out = run(s, blocked(4, hostname, via), T0 + 1000);
      assert.deepEqual(out.result, { ok: true });
      assert.equal(out.state, s);
      assert.deepEqual(out.effects, []);
    }
  }
});

test('pageShown: a blocked host on the warned tab resends showWarning with the same deadline', () => {
  for (const mode of ['real', 'demo']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      for (const [hostname, entry] of [['www.youtube.com', 'youtube.com'], ['tiktok.com', 'tiktok.com']]) {
        const s = runningWith(70, 50, 2, mode);
        s.warning = { tabId: 3, deadline: T0 + 10000 };
        const before = structuredClone(s);
        const out = reduce(s, blocked(3, hostname, via), T0 + 6000);
        assert.deepEqual(s, before, 'input state unchanged');
        assert.deepEqual(out.result, { ok: true });
        assert.equal(out.state, s);
        assert.deepEqual(out.state.warning, { tabId: 3, deadline: T0 + 10000 });
        assert.deepEqual(out.effects, [{
          type: 'overlay',
          tabId: 3,
          command: {
            type: 'showWarning', deadline: T0 + 10000, hostname: entry, gainMin: 50,
            buildingType: 2, minutes: 70, required: 120,
          },
        }]);
      }
    }
  }
});

test('pageShown: malformed payloads while warned are same-object no-ops', () => {
  const s = warned(3);
  for (const event of [
    { type: 'pageShown' },
    { type: 'pageShown', tabId: -1, hostname: 'wikipedia.org', via: 'activate' },
    { type: 'pageShown', tabId: '3', hostname: 'wikipedia.org', via: 'load' },
    { type: 'pageShown', tabId: 3, hostname: 42, via: 'load' },
    { type: 'pageShown', tabId: 3, via: 'load' },
    { type: 'pageShown', tabId: 4, hostname: null, via: 'activate' },
  ]) {
    const out = run(s, event, T0 + 1000);
    assert.deepEqual(out.result, { ok: true }, JSON.stringify(event));
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, []);
  }
});

test('removing the warned entry keeps the warning; a later route change on A then clears it', () => {
  const s = warned(3);
  const removed = run(s, { type: 'removeBlocked', domain: 'youtube.com' }, T0 + 2000);
  assert.deepEqual(removed.effects, []);
  assert.deepEqual(removed.state.warning, { tabId: 3, deadline: T0 + 10000 });
  assertLeft(removed.state, blocked(3, 'youtube.com', 'history'), T0 + 3000, [corner(removed.state, 3)]);
});

test('tab flip: returning to the left blocked tab starts a fresh 10 s countdown', () => {
  const s = warned(3);
  const left = run(s, blocked(4, 'wikipedia.org', 'activate'), T0 + 4000);
  assert.equal(left.state.warning, null);
  const now2 = T0 + 7000;
  const out = run(left.state, blocked(3, 'youtube.com', 'activate'), now2);
  assert.deepEqual(out.state.warning, { tabId: 3, deadline: now2 + 10000 });
  assert.equal(out.effects.length, 1);
  assert.equal(out.effects[0].command.deadline, now2 + 10000);
});

test('a late tick or countdownExpired after leaving changes only lastSeen', () => {
  for (const leave of [{ type: 'tabRemoved', tabId: 3 }, blocked(3, 'wikipedia.org', 'load'), blocked(4, 'wikipedia.org', 'activate')]) {
    const left = run(warned(3), leave, T0 + 4000).state;
    assert.equal(left.warning, null);
    for (const event of [{ type: 'tick' }, { type: 'countdownExpired' }]) {
      const out = run(left, event, T0 + 10001);
      assert.deepEqual(out.result, { ok: true });
      assert.deepEqual(out.state, { ...left, lastSeen: T0 + 10001 });
      assert.equal(out.state.phase, 'running');
      assert.deepEqual(out.effects, []);
    }
  }
});

test('pageShown: malformed payloads are lenient no-ops returning the same object', () => {
  const s = stateIn('running');
  for (const event of [
    { type: 'pageShown' },
    { type: 'pageShown', tabId: -1, hostname: 'youtube.com', via: 'load' },
    { type: 'pageShown', tabId: 1.5, hostname: 'youtube.com', via: 'load' },
    { type: 'pageShown', tabId: '3', hostname: 'youtube.com', via: 'load' },
    { type: 'pageShown', tabId: 3, hostname: 42, via: 'load' },
    { type: 'pageShown', tabId: 3, via: 'load' },
  ]) {
    const out = run(s, event, T0);
    assert.deepEqual(out.result, { ok: true }, JSON.stringify(event));
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, []);
  }
  // Extra fields are ignored.
  const out = run(s, { ...blocked(), extra: true }, T0);
  assert.deepEqual(out.state.warning, { tabId: 3, deadline: T0 + 10000 });
});

test('pageShown: never plays a sound with the default warningSound off', () => {
  const out = run(stateIn('running'), blocked(), T0);
  assert.ok(!out.effects.some((e) => e.type === 'playSound'));
});

test('pageShown: the blocklist is read live (addBlocked then pageShown while running)', () => {
  let s = stateIn('running');
  assert.equal(run(s, blocked(3, 'example.com'), T0).state, s);
  s = run(s, { type: 'addBlocked', domain: 'example.com' }, T0).state;
  const out = run(s, blocked(3, 'example.com'), T0 + 1);
  assert.deepEqual(out.state.warning, { tabId: 3, deadline: T0 + 1 + 10000 });
  assert.equal(out.effects[0].command.hostname, 'example.com');
  // Removing an entry: the next page is not blocked.
  s = run(stateIn('running'), { type: 'removeBlocked', domain: 'youtube.com' }, T0).state;
  assert.equal(run(s, blocked(), T0).state, s);
});

test('pageShown: the stored warning holds only tabId and deadline (no hostname or URL)', () => {
  const out = run(stateIn('running'), blocked(3, 'www.youtube.com'), T0);
  const serialized = JSON.stringify(out.state);
  assert.doesNotMatch(serialized, /www\.youtube\.com/);
  assert.deepEqual(Object.keys(out.state.warning).sort(), ['deadline', 'tabId']);
  assert.deepEqual(Object.keys(out.state).sort(), Object.keys(stateIn('running')).sort());
});

// --- tick step 3: deadline abort (Story 2.2, FR-11; showAborted from Story 2.6) ------

const withoutSound = (effects) => effects.filter((e) => e.type !== 'playSound');

// Completion during a countdown on tab A (Story 2.7): [hideAll(A), overlay(A, showReminder)].
function reminderEffects(tabId, { gainMin = 25, buildingType = 1, minutes = 0, required = 60, breakMin = 5,
  lengthMin = 25, nextBuildingType = 1 } = {}) {
  return [
    { type: 'hideAll', exceptTabId: tabId },
    { type: 'overlay', tabId, command: {
      type: 'showReminder', gainMin, buildingType, minutes, required, breakMin, lengthMin, nextBuildingType,
    } },
  ];
}

// The effects of a warned abort on tab A for the default real-mode pick (1, Stabbur, 60 min).
function abortedEffects(tabId, { buildingType = 1, minutes = 0, required = 60, lengthMin = 25 } = {}) {
  return [
    { type: 'hideAll', exceptTabId: tabId },
    { type: 'overlay', tabId, command: { type: 'showAborted', buildingType, minutes, required, lengthMin } },
  ];
}

test('tick before the deadline leaves the warning unchanged', () => {
  const s = warned(3, T0 + 10000);
  const out = run(s, { type: 'tick' }, T0 + 9999);
  assert.deepEqual(out.state, { ...s, lastSeen: T0 + 9999 });
  assert.deepEqual(out.effects, []);
});

test('tick at the deadline aborts: idle, session and warning null, [hideAll(A), overlay(A, showAborted)]', () => {
  const s = warned(3, T0 + 10000);
  s.progress.real.minutes = 35;
  s.progress.real.streakDates = ['2026-03-09'];
  s.lastChoice = null;
  for (const now of [T0 + 10000, T0 + 20000]) {
    const out = run(s, { type: 'tick' }, now);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.state, { ...s, phase: 'idle', session: null, warning: null, lastSeen: now });
    assert.equal(out.state.progress.real.pickLocked, true);
    assert.deepEqual(out.state.progress, s.progress);
    assert.deepEqual(out.effects, abortedEffects(3, { minutes: 35 }));
  }
});

test('deadline abort plays no sound even with sound on, in demo too', () => {
  const s = stateIn('running', { mode: 'demo' });
  s.settings.sound = true;
  s.progress.demo.minutes = 4;
  // The warning comes from a visited page; its hostname is never stored.
  const warnedState = run(s, blocked(5, 'm.youtube.com', 'load'), T0).state;
  assert.deepEqual(warnedState.warning, { tabId: 5, deadline: T0 + 10000 });
  // Demo session ends at T0 + 25 s, after the deadline.
  const out = run(warnedState, { type: 'tick' }, T0 + 10000);
  assert.equal(out.state.phase, 'idle');
  assert.deepEqual(out.state.progress, s.progress);
  assert.deepEqual(out.effects, abortedEffects(5, { minutes: 4 }));
  assert.ok(!out.effects.some((e) => e.type === 'playSound'));
  assert.doesNotMatch(JSON.stringify(out.state), /m\.youtube\.com/);
});

test('completion wins when endsAt <= deadline: choice, minutes added, warning null, reminder in place', () => {
  for (const endsAt of [T0 + 10000, T0 + 5000]) {
    const s = warned(3, T0 + 10000);
    s.session.endsAt = endsAt;
    const now = T0 + 10000;
    const out = run(seenAt(s, now), { type: 'tick' }, now);
    assert.equal(out.state.phase, 'choice');
    assert.equal(out.state.warning, null);
    assert.equal(out.state.progress.real.minutes, 25);
    assert.deepEqual(out.effects.filter((e) => e.type !== 'playSound'), reminderEffects(3, { minutes: 25 }));
  }
});

test('the first tick wins: after an abort a tick is a no-op and countdownExpired is wrongPhase', () => {
  const aborted = run(warned(3, T0 + 10000), { type: 'tick' }, T0 + 10000).state;
  const again = run(aborted, { type: 'tick' }, T0 + 10500);
  assert.deepEqual(again.state, { ...aborted, lastSeen: T0 + 10500 });
  assert.deepEqual(again.effects, []);
  assertRejected(aborted, { type: 'countdownExpired' }, 'wrongPhase', T0 + 10500);
});

// --- countdownExpired (Story 2.2) ------------------------------------------------

test('countdownExpired at or after the deadline aborts like a tick', () => {
  const s = warned(3, T0 + 10000);
  const out = run(s, { type: 'countdownExpired' }, T0 + 10000);
  assert.deepEqual(out.result, { ok: true });
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.session, null);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.effects, abortedEffects(3));
});

test('countdownExpired before the deadline changes nothing but lastSeen', () => {
  const s = warned(3, T0 + 10000);
  const out = run(s, { type: 'countdownExpired' }, T0 + 9000);
  assert.deepEqual(out.result, { ok: true });
  assert.deepEqual(out.state, { ...s, lastSeen: T0 + 9000 });
  assert.deepEqual(out.effects, []);
});

test('countdownExpired outside running is wrongPhase; an extra field is invalidPayload', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    assertRejected(stateIn(phase), { type: 'countdownExpired' }, 'wrongPhase');
  }
  assertRejected(warned(), { type: 'countdownExpired', extra: 1 }, 'invalidPayload', T0 + 10000);
  assertRejected(warned(), { type: 'countdownExpired', tabId: 3 }, 'invalidPayload', T0 + 10000);
});

test('countdownExpired while running without a warning is accepted and changes nothing else', () => {
  const s = stateIn('running');
  const out = run(s, { type: 'countdownExpired' }, T0 + 1000);
  assert.deepEqual(out.state, { ...s, lastSeen: T0 + 1000 });
  assert.deepEqual(out.effects, []);
});

test('stopSession during a warning: idle, warning null, [hideAll]', () => {
  const out = run(warned(3), { type: 'stopSession' }, T0 + 2000);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.session, null);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }]);
});

// --- abortSession and late ticks (Story 2.6, FR-11, FR-13) --------------------------

test('abortSession during a warning: same as a deadline abort, progress untouched, no sound', () => {
  for (const mode of ['real', 'demo']) {
    const s = stateIn('running', { mode });
    s.warning = { tabId: 3, deadline: T0 + 10000 };
    s.settings.sound = true;
    s.progress[mode].minutes = 15;
    s.progress[mode].streakDates = ['2026-03-09'];
    s.lastChoice = null;
    const out = run(s, { type: 'abortSession' }, T0 + 4000);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.state, { ...s, phase: 'idle', session: null, warning: null });
    assert.deepEqual(out.state.progress, s.progress);
    assert.equal(out.state.progress[mode].pickLocked, true);
    assert.deepEqual(out.effects, abortedEffects(3, { minutes: 15 }));
  }
});

test('showAborted carries the current pick, its required minutes and settings.lengthMin', () => {
  const s = warned(8, T0 + 10000);
  s.progress.real.pick = 2;
  s.progress.real.minutes = 85;
  s.settings.lengthMin = 40;
  const out = run(s, { type: 'abortSession' }, T0 + 1000);
  assert.deepEqual(out.effects, abortedEffects(8, { buildingType: 2, minutes: 85, required: 120, lengthMin: 40 }));
  const byTick = run(s, { type: 'tick' }, T0 + 10000);
  assert.deepEqual(byTick.effects, out.effects);
});

test('abortSession without a warning while running: idle, session null, plain [hideAll]', () => {
  const s = stateIn('running');
  s.progress.real.minutes = 15;
  const out = run(s, { type: 'abortSession' }, T0 + 1000);
  assert.deepEqual(out.result, { ok: true });
  assert.deepEqual(out.state, { ...s, phase: 'idle', session: null });
  assert.deepEqual(out.effects, [{ type: 'hideAll' }]);
});

test('abortSession outside running: wrongPhase; an extra field while running: invalidPayload', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    assertRejected(stateIn(phase), { type: 'abortSession' }, 'wrongPhase');
    assertRejected(stateIn(phase), { type: 'abortSession', x: 1 }, 'wrongPhase');
  }
  assertRejected(warned(3), { type: 'abortSession', x: 1 }, 'invalidPayload', T0 + 1000);
  assertRejected(stateIn('running'), { type: 'abortSession', tabId: 3 }, 'invalidPayload', T0 + 1000);
});

test('a late tick past both, session ended first (endsAt <= deadline): completion, no showAborted', () => {
  const s = warned(3, T0 + 25 * MIN + 5000);
  s.progress.real.minutes = 15;
  const now = T0 + 25 * MIN + 5001;
  const out = run(seenAt(s, now), { type: 'tick' }, now);
  assert.equal(out.state.phase, 'choice');
  assert.equal(out.state.progress.real.minutes, 40);
  assert.equal(out.state.warning, null);
  assert.ok(!out.effects.some((e) => e.command?.type === 'showAborted'));
  assert.deepEqual(withoutSound(out.effects), reminderEffects(3, { minutes: 40 }));
});

test('a late tick past both, deadline first (deadline < endsAt): abort with showAborted, no minutes', () => {
  const s = warned(3, T0 + 25 * MIN - 5000);
  s.progress.real.minutes = 15;
  const now = T0 + 25 * MIN + 1;
  const out = run(seenAt(s, now), { type: 'tick' }, now);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.progress.real.minutes, 15);
  assert.deepEqual(out.state.progress, s.progress);
  assert.deepEqual(out.effects, abortedEffects(3, { minutes: 15 }));
});

test('after abortSession a tick is a no-op and a second abortSession is wrongPhase', () => {
  const aborted = run(warned(3), { type: 'abortSession' }, T0 + 1000).state;
  const tick = run(aborted, { type: 'tick' }, T0 + 10000);
  assert.deepEqual(tick.effects, []);
  assertRejected(aborted, { type: 'abortSession' }, 'wrongPhase', T0 + 2000);
});

test('startSession ends with checkActiveTab (finds a blocked tab already open)', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    const out = run(stateIn(phase), { type: 'startSession' }, T0);
    assert.deepEqual(out.effects.at(-1), { type: 'checkActiveTab' });
  }
});

// --- startSession -----------------------------------------------------------

test('startSession from idle and break: running, [checkActiveTab]', () => {
  for (const phase of ['idle', 'break']) {
    const now = T0 + 3 * MIN;
    const out = run(stateIn(phase), { type: 'startSession' }, now);
    assert.deepEqual(out.result, { ok: true });
    assert.equal(out.state.phase, 'running');
    assert.deepEqual(out.state.session, {
      startedAt: now, lengthMin: 25, endsAt: now + 25 * MIN, resumed: false,
    });
    assert.equal(out.state.breakEndsAt, null);
    assert.equal(out.state.lastChoice, null);
    assert.equal(out.state.progress.real.pickLocked, true);
    assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }]);
  }
});

test('startSession from choice: clears lastChoice, [hideAll, checkActiveTab]', () => {
  const s = stateIn('choice');
  s.progress.real.pickLocked = false;
  const out = run(s, { type: 'startSession' }, T0);
  assert.equal(out.state.phase, 'running');
  assert.equal(out.state.lastChoice, null);
  assert.equal(out.state.progress.real.pickLocked, true);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
});

test('startSession uses settings.lengthMin and fixes it at start', () => {
  const s = stateIn('idle');
  s.settings.lengthMin = 50;
  const out = run(s, { type: 'startSession' }, T0);
  assert.equal(out.state.session.lengthMin, 50);
  assert.equal(out.state.session.endsAt, T0 + 50 * MIN);
});

test('startSession while running: wrongPhase, session untouched', () => {
  assertRejected(stateIn('running'), { type: 'startSession' }, 'wrongPhase');
  // Phase is checked before payload.
  assertRejected(stateIn('running'), { type: 'startSession', lengthMin: 30 }, 'wrongPhase');
});

test('startSession with any extra field while idle: invalidPayload', () => {
  assertRejected(stateIn('idle'), { type: 'startSession', lengthMin: 30 }, 'invalidPayload');
  assertRejected(stateIn('choice'), { type: 'startSession', x: undefined }, 'invalidPayload');
});

// --- stopSession ------------------------------------------------------------

test('stopSession in running: idle, progress and lastChoice untouched, [hideAll]', () => {
  const s = stateIn('running');
  s.progress.real.minutes = 40;
  s.progress.real.finished = [1];
  s.progress.real.streakDates = ['2026-03-09'];
  s.lastChoice = null;
  const out = run(s, { type: 'stopSession' }, T0 + 10 * MIN);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.session, null);
  assert.deepEqual(out.state.progress, s.progress);
  assert.equal(out.state.lastChoice, null);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }]);
});

test('stopSession outside running: wrongPhase; extra field while running: invalidPayload', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    assertRejected(stateIn(phase), { type: 'stopSession' }, 'wrongPhase');
    assertRejected(stateIn(phase), { type: 'stopSession', x: 1 }, 'wrongPhase');
  }
  assertRejected(stateIn('running'), { type: 'stopSession', x: 1 }, 'invalidPayload');
});

// --- chooseBreak ------------------------------------------------------------

test('chooseBreak in choice: break, breakEndsAt, lastChoice null, [hideAll]', () => {
  const now = T0 + 2 * MIN;
  const out = run(stateIn('choice'), { type: 'chooseBreak' }, now);
  assert.equal(out.state.phase, 'break');
  assert.equal(out.state.breakEndsAt, now + 5 * MIN);
  assert.equal(out.state.lastChoice, null);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }]);
});

test('chooseBreak outside choice: wrongPhase; extra field in choice: invalidPayload', () => {
  for (const phase of ['idle', 'running', 'break']) {
    assertRejected(stateIn(phase), { type: 'chooseBreak' }, 'wrongPhase');
  }
  assertRejected(stateIn('choice'), { type: 'chooseBreak', breakMin: 10 }, 'invalidPayload');
});

test('chooseBreak uses settings.breakMin, in real and demo units', () => {
  const now = T0 + 2 * MIN;
  const real = stateIn('choice');
  real.settings.breakMin = 10;
  assert.equal(run(real, { type: 'chooseBreak' }, now).state.breakEndsAt, now + 10 * 60000);
  const demo = stateIn('choice', { mode: 'demo' });
  demo.settings.breakMin = 10;
  assert.equal(run(demo, { type: 'chooseBreak' }, now).state.breakEndsAt, now + 10 * 1000);
});

test('demo break ends at breakEndsAt: idle, breakEndsAt null, end sound', () => {
  const brk = run(stateIn('choice', { mode: 'demo' }), { type: 'chooseBreak' }, T0);
  assert.equal(brk.state.breakEndsAt, T0 + 5 * 1000);
  const out = run(brk.state, { type: 'tick' }, brk.state.breakEndsAt);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.breakEndsAt, null);
  assert.deepEqual(out.effects, [{ type: 'playSound', sound: 'end' }]);
});

// --- completion (tick) --------------------------------------------------------

function runningWith(minutes, lengthMin = 25, pick = 1, mode = 'real') {
  const s = stateIn('running', { mode });
  const unit = mode === 'demo' ? 1000 : MIN;
  s.session = { startedAt: T0, lengthMin, endsAt: T0 + lengthMin * unit, resumed: false };
  s.progress[mode].minutes = minutes;
  s.progress[mode].pick = pick;
  return s;
}

test('tick before endsAt: only lastSeen changes', () => {
  const now = T0 + 25 * MIN - 1;
  const s = seenAt(stateIn('running'), now);
  const out = run(s, { type: 'tick' }, now);
  assert.deepEqual(out.state, { ...s, lastSeen: now });
  assert.deepEqual(out.effects, []);
});

test('completion: 50 + 25 on stabbur finishes one, 15 carried over', () => {
  const s = runningWith(50);
  const endsAt = s.session.endsAt;
  const out = run(seenAt(s, endsAt), { type: 'tick' }, endsAt);
  const p = out.state.progress.real;
  assert.equal(p.minutes, 15);
  assert.deepEqual(p.finished, [1]);
  assert.equal(p.pickLocked, false);
  assert.equal(p.pick, 1);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [1] });
  assert.equal(out.state.session, null);
  assert.equal(out.state.phase, 'choice');
  assert.equal(out.state.lastSeen, endsAt);
  assert.deepEqual(out.effects, [
    { type: 'playSound', sound: 'end' }, { type: 'hideAll' }, { type: 'checkActiveTab' },
  ]);
});

test('completion short of the requirement: finished and pickLocked unchanged', () => {
  const out = run(seenAt(runningWith(0), T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  const p = out.state.progress.real;
  assert.equal(p.minutes, 25);
  assert.deepEqual(p.finished, []);
  assert.equal(p.pickLocked, true);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [] });
});

test('completion exactly reaching the requirement finishes with 0 left', () => {
  const out = run(seenAt(runningWith(35), T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.equal(out.state.progress.real.minutes, 0);
  assert.deepEqual(out.state.progress.real.finished, [1]);
});

test('completion loops: 50 + 240 on stabbur finishes four, 50 left', () => {
  const out = run(seenAt(runningWith(50, 240), T0 + 240 * MIN), { type: 'tick' }, T0 + 240 * MIN);
  const p = out.state.progress.real;
  assert.deepEqual(p.finished, [1, 1, 1, 1]);
  assert.equal(p.minutes, 50);
  assert.deepEqual(out.state.lastChoice, { gainMin: 240, finishedTypes: [1, 1, 1, 1] });
});

test('completion appends to earlier finished buildings of the picked type', () => {
  const s = runningWith(100, 25, 2);
  s.progress.real.finished = [1, 3];
  const out = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.deepEqual(out.state.progress.real.finished, [1, 3, 2]);
  assert.equal(out.state.progress.real.minutes, 5);
  assert.deepEqual(out.state.lastChoice.finishedTypes, [2]);
});

test('very late tick adds exactly lengthMin, no sound past 45 s', () => {
  // Chrome stayed open (recent heartbeat) but the end was detected 10 h late.
  const s = runningWith(0);
  const now = s.session.endsAt + 10 * 60 * MIN;
  const out = run(seenAt(s, now), { type: 'tick' }, now);
  assert.equal(out.state.progress.real.minutes, 25);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
});

test('45 s rule for session end: 45 000 plays, 45 001 not, sound off never', () => {
  const s = runningWith(0);
  const endsAt = s.session.endsAt;
  assert.deepEqual(run(seenAt(s, endsAt + 45000), { type: 'tick' }, endsAt + 45000).effects[0], {
    type: 'playSound', sound: 'end',
  });
  assert.deepEqual(run(seenAt(s, endsAt + 45001), { type: 'tick' }, endsAt + 45001).effects, [
    { type: 'hideAll' }, { type: 'checkActiveTab' },
  ]);
  const quiet = seenAt(s, endsAt);
  quiet.settings.sound = false;
  assert.deepEqual(run(quiet, { type: 'tick' }, endsAt).effects, [
    { type: 'hideAll' }, { type: 'checkActiveTab' },
  ]);
});

function stateCopy(s) {
  return structuredClone(s);
}

// A clone whose last heartbeat was 30 s before now: a tick at now sees no gap (AD-4 step 1).
function seenAt(s, now) {
  const copy = structuredClone(s);
  copy.lastSeen = now - 30000;
  return copy;
}

test('session end with sound off: same state as sound on, only playSound differs', () => {
  const on = seenAt(runningWith(50), T0 + 25 * MIN);
  const off = stateCopy(on);
  off.settings.sound = false;
  const endsAt = on.session.endsAt;
  const a = run(on, { type: 'tick' }, endsAt);
  const b = run(off, { type: 'tick' }, endsAt);
  assert.deepEqual(b.state, { ...a.state, settings: { ...a.state.settings, sound: false } });
  assert.deepEqual(a.effects.filter((e) => e.type !== 'playSound'), b.effects);
  assert.deepEqual(a.effects[0], { type: 'playSound', sound: 'end' });
});

// --- streak -------------------------------------------------------------------

test('streak: real completion adds the local date once per day', () => {
  const s = runningWith(0);
  const out1 = run(seenAt(s, s.session.endsAt), { type: 'tick' }, s.session.endsAt);
  assert.deepEqual(out1.state.progress.real.streakDates, ['2026-03-10']);

  // Second session the same day: no duplicate.
  const again = run(out1.state, { type: 'startSession' }, T0 + 2 * 60 * MIN);
  const out2 = run(seenAt(again.state, again.state.session.endsAt), { type: 'tick' }, again.state.session.endsAt);
  assert.deepEqual(out2.state.progress.real.streakDates, ['2026-03-10']);

  // Next local day (Oslo): starts 2026-03-10 23:05 UTC, ends 23:30 UTC = 2026-03-11 00:30 CET.
  const nextDay = run(out2.state, { type: 'startSession' }, Date.UTC(2026, 2, 10, 23, 5));
  const out3 = run(seenAt(nextDay.state, nextDay.state.session.endsAt), { type: 'tick' }, nextDay.state.session.endsAt);
  assert.deepEqual(out3.state.progress.real.streakDates, ['2026-03-10', '2026-03-11']);
});

test('streak: the date is the local day the completion is detected (now)', () => {
  // Ends 2026-03-10 22:50 UTC (23:50 Oslo), detected 23:30 UTC (00:30 Oslo next day).
  const endsAt = Date.UTC(2026, 2, 10, 22, 50);
  const detected = Date.UTC(2026, 2, 10, 23, 30);
  for (const type of ['tick', 'startup']) {
    const s = seenAt(runningWith(0), detected);
    s.session.endsAt = endsAt;
    const out = run(s, { type }, detected);
    assert.deepEqual(out.state.progress.real.streakDates, ['2026-03-11'], type);
  }
});

test('streak: a session ending just after Oslo midnight counts for the new day', () => {
  // Ends 2026-03-10 23:10 UTC = 2026-03-11 00:10 Oslo.
  const s = runningWith(0);
  s.session.endsAt = Date.UTC(2026, 2, 10, 23, 10);
  const out = run(seenAt(s, s.session.endsAt), { type: 'tick' }, s.session.endsAt);
  assert.deepEqual(out.state.progress.real.streakDates, ['2026-03-11']);
});

test('streak: demo completion adds no date', () => {
  const s = runningWith(0, 25, 1, 'demo');
  const out = run(s, { type: 'tick' }, s.session.endsAt);
  assert.deepEqual(out.state.progress.demo.streakDates, []);
  assert.deepEqual(out.state.progress.real.streakDates, []);
});

test('streak (3.4): started 23:50 and completed 00:15 Oslo adds the date it ends', () => {
  // Starts 2026-03-10 22:50 UTC = 23:50 Oslo; 25 min later = 2026-03-11 00:15 Oslo.
  const s = stateIn('idle');
  s.progress.real.streakDates = ['2026-03-09'];
  const started = run(s, { type: 'startSession' }, Date.UTC(2026, 2, 10, 22, 50));
  const endsAt = started.state.session.endsAt;
  assert.equal(endsAt, Date.UTC(2026, 2, 10, 23, 15));
  const out = run(seenAt(started.state, endsAt), { type: 'tick' }, endsAt);
  assert.equal(out.state.phase, 'choice');
  assert.deepEqual(out.state.progress.real.streakDates, ['2026-03-09', '2026-03-11']);
});

test('streak (3.4): stopped, aborted and warning-aborted sessions add no date', () => {
  const now = T0 + 10 * MIN;
  const before = ['2026-03-09'];

  const stopped = stateIn('running');
  stopped.progress.real.streakDates = [...before];
  assert.deepEqual(run(stopped, { type: 'stopSession' }, now).state.progress.real.streakDates, before);

  const aborted = warned(3, now + 5000);
  aborted.progress.real.streakDates = [...before];
  aborted.lastSeen = now - 1000;
  const a = run(aborted, { type: 'abortSession' }, now);
  assert.equal(a.state.phase, 'idle');
  assert.deepEqual(a.state.progress.real.streakDates, before);

  for (const type of ['countdownExpired', 'tick']) {
    const expired = warned(3, now - 1000);
    expired.progress.real.streakDates = [...before];
    expired.lastSeen = now - 1000;
    const out = run(expired, { type }, now);
    assert.equal(out.state.phase, 'idle', type);
    assert.deepEqual(out.state.progress.real.streakDates, before, type);
  }
});

// --- demo mode ------------------------------------------------------------

test('demo mode: 1 000 ms units and only progress.demo is touched', () => {
  const s = stateIn('idle', { mode: 'demo' });
  s.progress.real.minutes = 33;
  const realBefore = structuredClone(s.progress.real);
  const started = run(s, { type: 'startSession' }, T0);
  assert.equal(started.state.session.endsAt, T0 + 25 * 1000);
  assert.equal(started.state.progress.demo.pickLocked, true);
  assert.deepEqual(started.state.progress.real, realBefore);

  const notYet = run(started.state, { type: 'tick' }, T0 + 24999);
  assert.equal(notYet.state.phase, 'running');

  const done = run(started.state, { type: 'tick' }, T0 + 25000);
  assert.equal(done.state.phase, 'choice');
  assert.equal(done.state.progress.demo.minutes, 25);
  assert.deepEqual(done.state.progress.real, realBefore);

  const brk = run(done.state, { type: 'chooseBreak' }, T0 + 30000);
  assert.equal(brk.state.breakEndsAt, T0 + 30000 + 5 * 1000);

  const seen = run(done.state, { type: 'markSeen', finishedCount: 0, minutes: 25 }, T0);
  assert.deepEqual(seen.state.progress.demo.seen, { finishedCount: 0, minutes: 25 });
  assert.deepEqual(seen.state.progress.real, realBefore);

  // 33 real minutes would allow minutes 33, but demo has 25: ahead.
  assertRejected(done.state, { type: 'markSeen', finishedCount: 0, minutes: 26 }, 'invalidPayload');
});

// --- break end ------------------------------------------------------------------

test('break tick before breakEndsAt: stays in break', () => {
  const s = stateIn('break');
  const out = run(s, { type: 'tick' }, s.breakEndsAt - 1);
  assert.equal(out.state.phase, 'break');
  assert.deepEqual(out.effects, []);
});

test('break ends at breakEndsAt: idle, nothing starts, end sound', () => {
  const s = stateIn('break');
  const out = run(s, { type: 'tick' }, s.breakEndsAt);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.breakEndsAt, null);
  assert.equal(out.state.session, null);
  assert.deepEqual(out.state.progress, s.progress);
  assert.deepEqual(out.effects, [{ type: 'playSound', sound: 'end' }]);
});

test('45 s rule for break end: 45 000 plays, 45 001 not, sound off never', () => {
  const s = stateIn('break');
  assert.deepEqual(run(stateCopy(s), { type: 'tick' }, s.breakEndsAt + 45000).effects, [
    { type: 'playSound', sound: 'end' },
  ]);
  const late = run(stateCopy(s), { type: 'tick' }, s.breakEndsAt + 45001);
  assert.equal(late.state.phase, 'idle');
  assert.deepEqual(late.effects, []);
  const quiet = stateCopy(s);
  quiet.settings.sound = false;
  assert.deepEqual(run(quiet, { type: 'tick' }, s.breakEndsAt).effects, []);
});

test('late break end: idle with no session, nothing starts, silent', () => {
  const s = stateIn('break');
  const out = run(s, { type: 'tick' }, s.breakEndsAt + 45001);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.session, null);
  assert.equal(out.state.breakEndsAt, null);
  assert.deepEqual(out.effects, []);
});

// --- tick / lastSeen ------------------------------------------------------------

test('every tick sets lastSeen = now in every phase', () => {
  for (const phase of PHASES) {
    const now = T0 + 1234;
    const out = run(stateIn(phase), { type: 'tick' }, now);
    assert.deepEqual(out.result, { ok: true });
    assert.equal(out.state.lastSeen, now);
  }
  // Also when the tick completes the session.
  const s = stateIn('running');
  assert.equal(run(s, { type: 'tick' }, s.session.endsAt + 7).state.lastSeen, s.session.endsAt + 7);
});

test('tick in idle and choice changes nothing else', () => {
  for (const phase of ['idle', 'choice']) {
    const s = stateIn(phase);
    const out = run(s, { type: 'tick' }, T0 + 999 * MIN);
    assert.deepEqual(out.state, { ...s, lastSeen: T0 + 999 * MIN });
    assert.deepEqual(out.effects, []);
  }
});

// --- startup --------------------------------------------------------------------

test('startup in idle and break (not expired): lastSeen only, no effects', () => {
  for (const phase of ['idle', 'break']) {
    const s = stateIn(phase);
    const out = run(s, { type: 'startup' }, T0 + 1000);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.state, { ...s, lastSeen: T0 + 1000 });
    assert.deepEqual(out.effects, []);
  }
});

test('startup in running (not expired) and choice: [checkActiveTab]', () => {
  for (const phase of ['running', 'choice']) {
    const s = stateIn(phase);
    const out = run(s, { type: 'startup' }, T0 + 1000);
    assert.deepEqual(out.state, { ...s, lastSeen: T0 + 1000 });
    assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }]);
  }
});

test('startup completes an expired session with one checkActiveTab', () => {
  const s = runningWith(50);
  const out = run(seenAt(s, s.session.endsAt + 1000), { type: 'startup' }, s.session.endsAt + 1000);
  assert.equal(out.state.phase, 'choice');
  assert.deepEqual(out.state.progress.real.finished, [1]);
  assert.deepEqual(out.effects, [
    { type: 'playSound', sound: 'end' }, { type: 'hideAll' }, { type: 'checkActiveTab' },
  ]);
  const late = run(seenAt(s, s.session.endsAt + 3 * 60 * MIN), { type: 'startup' }, s.session.endsAt + 3 * 60 * MIN);
  assert.deepEqual(late.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
  assert.equal(late.state.progress.real.minutes, 15);
});

test('startup ends an expired break: idle, no checkActiveTab', () => {
  const s = stateIn('break');
  const out = run(s, { type: 'startup' }, s.breakEndsAt + 1000);
  assert.equal(out.state.phase, 'idle');
  assert.deepEqual(out.effects, [{ type: 'playSound', sound: 'end' }]);
  const late = run(s, { type: 'startup' }, s.breakEndsAt + 60 * MIN);
  assert.deepEqual(late.effects, []);
});

// --- gap (AD-4 step 1, Story 1.8) ------------------------------------------------

test('gap: a heartbeat (30 s) only refreshes lastSeen', () => {
  const s = stateIn('running');
  const out = run(s, { type: 'tick' }, T0 + 30000);
  assert.deepEqual(out.state, { ...s, lastSeen: T0 + 30000 });
  assert.equal(out.state.session.resumed, false);
  assert.deepEqual(out.effects, []);
});

test('gap: 44 999 and 45 000 ms move nothing; 45 001 shifts endsAt and sets resumed', () => {
  for (const gap of [44999, 45000]) {
    const s = stateIn('running');
    const out = run(s, { type: 'tick' }, T0 + gap);
    assert.deepEqual(out.state, { ...s, lastSeen: T0 + gap }, `gap ${gap}`);
    assert.deepEqual(out.effects, [], `gap ${gap}`);
  }
  const s = stateIn('running');
  const endsAt = s.session.endsAt;
  const out = run(s, { type: 'tick' }, T0 + 45001);
  assert.equal(out.state.phase, 'running');
  assert.equal(out.state.session.endsAt, endsAt + 45001);
  assert.equal(out.state.session.resumed, true);
  assert.equal(out.state.lastSeen, T0 + 45001);
  assert.deepEqual(out.state, {
    ...s,
    lastSeen: T0 + 45001,
    session: { ...s.session, endsAt: endsAt + 45001, resumed: true },
  });
  // Story 4.3: a fresh command for the active page, so the corner timer shows the moved endsAt.
  assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }]);
});

test('gap: two gaps in one session add up (2 min + 3 min)', () => {
  const s = stateIn('running');
  const endsAt = s.session.endsAt;
  const first = run(s, { type: 'tick' }, T0 + 2 * MIN);
  const beat = run(first.state, { type: 'tick' }, T0 + 2 * MIN + 30000);
  const second = run(beat.state, { type: 'tick' }, T0 + 5 * MIN + 30000);
  assert.equal(second.state.session.endsAt, endsAt + 5 * MIN);
  assert.equal(second.state.session.resumed, true);
  assert.equal(second.state.phase, 'running');
  assert.deepEqual(first.effects, [{ type: 'checkActiveTab' }]);
  assert.deepEqual(beat.effects, []);
  assert.deepEqual(second.effects, [{ type: 'checkActiveTab' }]);
});

test('gap and completion in the same tick: gap first, then completion with exactly lengthMin', () => {
  // Crafted: lastSeen stored at endsAt, then a 60 s gap moves endsAt to now.
  const s = runningWith(0);
  s.lastSeen = s.session.endsAt;
  const now = s.session.endsAt + 60000;
  const out = run(s, { type: 'tick' }, now);
  assert.equal(out.state.phase, 'choice');
  assert.equal(out.state.session, null);
  assert.equal(out.state.progress.real.minutes, 25);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [] });
  assert.equal(out.state.lastSeen, now);
  // Detected right at the shifted end: the sound plays.
  assert.deepEqual(out.effects, [
    { type: 'playSound', sound: 'end' }, { type: 'hideAll' }, { type: 'checkActiveTab' },
  ]);
});

test('gap with a warning: warning cleared, still running, [hideAll, checkActiveTab]', () => {
  const s = stateIn('running');
  s.warning = { tabId: 7, deadline: T0 + 5000 };
  const now = T0 + 10 * MIN;
  const out = run(s, { type: 'tick' }, now);
  assert.equal(out.state.warning, null);
  assert.equal(out.state.phase, 'running');
  assert.equal(out.state.session.endsAt, s.session.endsAt + 10 * MIN);
  assert.equal(out.state.session.resumed, true);
  assert.deepEqual(out.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
});

test('reduce(startup) alone after a gap with a warning: one checkActiveTab', () => {
  // The shell queue reduces a tick before startup; that tick may add a second, harmless check.
  const s = stateIn('running');
  s.warning = { tabId: 7, deadline: T0 + 5000 };
  const out = run(s, { type: 'startup' }, T0 + 10 * MIN);
  assert.equal(out.state.warning, null);
  assert.equal(out.state.phase, 'running');
  assert.deepEqual(out.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
});

// Story 2.8: after a gap the shell's checkActiveTab recheck finds the blocked active tab and gives it
// a fresh 10 s warning (not the old deadline).
const RECHECK_WARNING = (tabId, deadline) => ({
  type: 'overlay',
  tabId,
  command: {
    type: 'showWarning', deadline, hostname: 'youtube.com', gainMin: 25, buildingType: 1, minutes: 0, required: 60,
  },
});

test('gap with a warning, then the recheck: tick clears it, pageShown(recheck) gives a fresh 10 s (Story 2.8)', () => {
  const T = T0 + 2 * MIN;
  const s = stateIn('running');
  s.lastSeen = T;
  s.warning = { tabId: 3, deadline: T + 10000 };
  const now = T + 60000;
  const ticked = run(s, { type: 'tick' }, now);
  assert.equal(ticked.state.phase, 'running');
  assert.equal(ticked.state.session.endsAt, s.session.endsAt + 60000);
  assert.equal(ticked.state.session.resumed, true);
  assert.equal(ticked.state.warning, null);
  assert.deepEqual(ticked.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);

  const rechecked = run(ticked.state, blocked(3, 'www.youtube.com', 'recheck'), now);
  assert.deepEqual(rechecked.state.warning, { tabId: 3, deadline: now + 10000 });
  assert.equal(rechecked.state.phase, 'running');
  assert.equal(rechecked.state.session.endsAt, s.session.endsAt + 60000);
  assert.deepEqual(rechecked.effects, [RECHECK_WARNING(3, now + 10000)]);
});

test('after sleep the stale overlay\'s countdownExpired comes before the tick: gap clears, recheck gives a fresh 10 s (Story 2.8)', () => {
  const T = T0 + 2 * MIN;
  const s = stateIn('running');
  s.lastSeen = T;
  s.warning = { tabId: 3, deadline: T + 10000 };
  const now = T + 60000;
  const expired = run(s, { type: 'countdownExpired' }, now);
  assert.equal(expired.state.phase, 'running');
  assert.equal(expired.state.warning, null);
  assert.equal(expired.state.session.endsAt, s.session.endsAt + 60000);
  assert.equal(expired.state.session.resumed, true);
  assert.deepEqual(expired.effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);

  const rechecked = run(expired.state, blocked(3, 'www.youtube.com', 'recheck'), now);
  assert.deepEqual(rechecked.state.warning, { tabId: 3, deadline: now + 10000 });
  assert.deepEqual(rechecked.effects, [RECHECK_WARNING(3, now + 10000)]);
});

test('Chrome restart during a countdown: startup (warning dropped with the session area), then a fresh 10 s (Story 2.8)', () => {
  const T = T0 + 2 * MIN;
  const s = stateIn('running');
  s.lastSeen = T;
  // storage.session was emptied by the restart, so the warning comes back as its initial null.
  s.warning = null;
  const now = T + 60000;
  const started = run(s, { type: 'startup' }, now);
  assert.equal(started.state.phase, 'running');
  assert.equal(started.state.session.endsAt, s.session.endsAt + 60000);
  assert.equal(started.state.session.resumed, true);
  assert.equal(started.state.warning, null);
  assert.deepEqual(started.effects, [{ type: 'checkActiveTab' }]);

  const rechecked = run(started.state, blocked(3, 'www.youtube.com', 'recheck'), now);
  assert.deepEqual(rechecked.state.warning, { tabId: 3, deadline: now + 10000 });
  assert.deepEqual(rechecked.effects, [RECHECK_WARNING(3, now + 10000)]);
});

test('gap: a gap on startup without a warning gives only the startup checkActiveTab', () => {
  const s = stateIn('running');
  const out = run(s, { type: 'startup' }, T0 + 2 * MIN);
  assert.equal(out.state.session.resumed, true);
  assert.equal(out.state.session.endsAt, s.session.endsAt + 2 * MIN);
  assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }]);
});

test('gap: break, idle and choice are never moved (2 h)', () => {
  const twoHours = 2 * 60 * MIN;
  // A break that has not ended yet (long break): breakEndsAt unchanged.
  const longBreak = stateIn('break');
  longBreak.breakEndsAt = T0 + 3 * 60 * MIN;
  const stay = run(longBreak, { type: 'tick' }, T0 + twoHours);
  assert.equal(stay.state.phase, 'break');
  assert.equal(stay.state.breakEndsAt, T0 + 3 * 60 * MIN);
  assert.equal(stay.state.lastSeen, T0 + twoHours);
  assert.deepEqual(stay.effects, []);
  // A break whose end passed during the gap: idle, silent.
  const brk = stateIn('break');
  const ended = run(brk, { type: 'tick' }, T0 + twoHours);
  assert.equal(ended.state.phase, 'idle');
  assert.equal(ended.state.breakEndsAt, null);
  assert.equal(ended.state.lastSeen, T0 + twoHours);
  assert.deepEqual(ended.effects, []);
  for (const phase of ['idle', 'choice']) {
    const s = stateIn(phase);
    const out = run(s, { type: 'tick' }, T0 + twoHours);
    assert.deepEqual(out.state, { ...s, lastSeen: T0 + twoHours }, phase);
    assert.deepEqual(out.effects, [], phase);
  }
});

test('gap over midnight: a resumed session counts for the local day it completes', () => {
  // Start 2026-12-07 23:50 Oslo (22:50 UTC), heartbeats for 5 min, Chrome closed 1 h,
  // then heartbeats until the shifted end (00:15 UTC + 60 min = 2026-12-08 01:15 Oslo).
  const start = Date.UTC(2026, 11, 7, 22, 50);
  const s0 = initialState();
  s0.lastSeen = start;
  s0.progress.real.minutes = 10;
  let s = run(s0, { type: 'startSession' }, start).state;
  let t = start;
  for (; t < start + 5 * MIN; ) {
    t += 30000;
    s = run(s, { type: 'tick' }, t).state;
  }
  t += 60 * MIN; // Chrome closed: no ticks
  s = run(s, { type: 'tick' }, t).state;
  assert.equal(s.phase, 'running');
  assert.equal(s.session.resumed, true);
  assert.equal(s.session.endsAt, start + 25 * MIN + 60 * MIN);
  while (s.phase === 'running') {
    t += 30000;
    s = run(s, { type: 'tick' }, t).state;
  }
  assert.equal(t, start + 85 * MIN);
  assert.equal(s.phase, 'choice');
  assert.deepEqual(s.progress.real.streakDates, ['2026-12-08']);
  assert.equal(s.progress.real.minutes, 10 + 25);
});

// --- markSeen -------------------------------------------------------------------

function withProgress(phase, minutes, finished) {
  const s = stateIn(phase);
  s.progress.real.minutes = minutes;
  s.progress.real.finished = finished;
  return s;
}

test('markSeen in every phase stores seen and changes nothing else', () => {
  for (const phase of PHASES) {
    const s = withProgress(phase, 20, [1, 2]);
    for (const [finishedCount, minutes] of [[0, 0], [1, 500], [2, 20], [2, 0]]) {
      const out = run(s, { type: 'markSeen', finishedCount, minutes }, T0 + 5);
      assert.deepEqual(out.result, { ok: true });
      const expected = structuredClone(s);
      expected.progress.real.seen = { finishedCount, minutes };
      assert.deepEqual(out.state, expected);
      assert.deepEqual(out.effects, []);
    }
  }
});

test('markSeen ahead of progress: invalidPayload', () => {
  const s = withProgress('idle', 20, [1, 2]);
  assertRejected(s, { type: 'markSeen', finishedCount: 2, minutes: 21 }, 'invalidPayload');
  assertRejected(s, { type: 'markSeen', finishedCount: 3, minutes: 0 }, 'invalidPayload');
});

test('markSeen bad values, missing or extra fields: invalidPayload', () => {
  const s = withProgress('running', 20, [1]);
  const bad = [
    { finishedCount: -1, minutes: 0 },
    { finishedCount: 0, minutes: -1 },
    { finishedCount: 0.5, minutes: 0 },
    { finishedCount: 0, minutes: 1.5 },
    { finishedCount: '0', minutes: 0 },
    { finishedCount: 0, minutes: '5' },
    { finishedCount: NaN, minutes: 0 },
    { finishedCount: 0, minutes: NaN },
    { finishedCount: null, minutes: 0 },
    { finishedCount: 0, minutes: null },
    { finishedCount: undefined, minutes: 0 },
    { finishedCount: 0, minutes: Infinity },
    { finishedCount: 0 },
    { minutes: 0 },
    {},
    { finishedCount: 0, minutes: 0, extra: 1 },
  ];
  for (const payload of bad) {
    assertRejected(s, { type: 'markSeen', ...payload }, 'invalidPayload');
  }
});

// --- openApp --------------------------------------------------------------------

test('openApp in every phase: state unchanged, [focusApp]', () => {
  for (const phase of PHASES) {
    const s = stateIn(phase);
    const out = run(s, { type: 'openApp' }, T0 + 999 * MIN);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.state, s);
    assert.deepEqual(out.effects, [{ type: 'focusApp' }]);
    assertRejected(s, { type: 'openApp', tabId: 1 }, 'invalidPayload');
  }
});

// --- lifecycle table ------------------------------------------------------------

test('Session Lifecycle: each built intent × each phase is accepted or wrongPhase', () => {
  const table = {
    startSession: ['idle', 'choice', 'break'],
    stopSession: ['running'],
    chooseBreak: ['choice'],
    markSeen: PHASES,
    openApp: PHASES,
    countdownExpired: ['running'],
    abortSession: ['running'],
  };
  for (const [type, accepted] of Object.entries(table)) {
    for (const phase of PHASES) {
      const event = type === 'markSeen' ? { type, finishedCount: 0, minutes: 0 } : { type };
      const out = run(stateIn(phase), event, T0);
      if (accepted.includes(phase)) {
        assert.deepEqual(out.result, { ok: true }, `${type} in ${phase}`);
      } else {
        assert.deepEqual(out.result, { ok: false, reason: 'wrongPhase' }, `${type} in ${phase}`);
      }
    }
  }
});

test('a full loop: idle → running → choice → break → idle → running → idle', () => {
  let s = stateIn('idle');
  s = run(s, { type: 'startSession' }, T0).state;
  s = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN).state;
  assert.equal(s.phase, 'choice');
  s = run(s, { type: 'chooseBreak' }, T0 + 26 * MIN).state;
  s = run(s, { type: 'tick' }, T0 + 31 * MIN).state;
  assert.equal(s.phase, 'idle');
  s = run(s, { type: 'startSession' }, T0 + 40 * MIN).state;
  s = run(s, { type: 'stopSession' }, T0 + 41 * MIN).state;
  assert.equal(s.phase, 'idle');
  assert.equal(s.progress.real.minutes, 25);
  assert.equal(s.progress.real.pickLocked, true);
});

// --- addBlocked / removeBlocked (Story 2.1, FR-8, AD-14) -------------------

const DEFAULT_LIST = ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com'];

// A running state with a warning set, to check blocklist edits never touch it.
function warnedRunning() {
  const s = stateIn('running');
  s.warning = { tabId: 7, deadline: T0 + 10000 };
  return s;
}

test('addBlocked: a pasted URL is normalized and appended in every phase, no effects', () => {
  for (const phase of PHASES) {
    const s = stateIn(phase);
    const out = run(s, { type: 'addBlocked', domain: 'https://Wikipedia.org/wiki/X' }, T0);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.effects, []);
    assert.deepEqual(out.state.blocklist, [...DEFAULT_LIST, 'wikipedia.org']);
    assert.deepEqual({ ...out.state, blocklist: s.blocklist }, s, `${phase}: only blocklist changed`);
  }
});

test('addBlocked: an entry already matched by the list is rejected duplicate in every phase', () => {
  for (const phase of PHASES) {
    for (const domain of ['www.youtube.com', 'm.youtube.com', 'youtube.com', 'https://www.youtube.com/shorts/abc', 'REDDIT.com.']) {
      assertRejected(stateIn(phase), { type: 'addBlocked', domain }, 'duplicate');
    }
  }
});

test('addBlocked: a different domain of the same service (youtu.be) is its own entry', () => {
  const out = run(stateIn('idle'), { type: 'addBlocked', domain: 'youtu.be' }, T0);
  assert.deepEqual(out.state.blocklist, [...DEFAULT_LIST, 'youtu.be']);
});

test('addBlocked: invalid domains and payloads are rejected invalidPayload in every phase', () => {
  const bad = [
    { type: 'addBlocked', domain: 'youtube' },
    { type: 'addBlocked', domain: '' },
    { type: 'addBlocked', domain: '   ' },
    { type: 'addBlocked', domain: 'you tube.com' },
    { type: 'addBlocked' },
    { type: 'addBlocked', domain: 5 },
    { type: 'addBlocked', domain: null },
    { type: 'addBlocked', domain: ['youtube.com'] },
    { type: 'addBlocked', domain: 'example.com', extra: 1 },
    { type: 'addBlocked', hostname: 'example.com' },
  ];
  for (const phase of PHASES) {
    for (const event of bad) assertRejected(stateIn(phase), event, 'invalidPayload');
  }
});

test('removeBlocked: the exact entry is removed in every phase, no effects', () => {
  for (const phase of PHASES) {
    const s = stateIn(phase);
    const out = run(s, { type: 'removeBlocked', domain: 'reddit.com' }, T0);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.effects, []);
    assert.deepEqual(out.state.blocklist, ['youtube.com', 'tiktok.com', 'instagram.com']);
    assert.deepEqual({ ...out.state, blocklist: s.blocklist }, s, `${phase}: only blocklist changed`);
  }
});

test('removeBlocked: a missing entry is rejected notFound; bad payloads invalidPayload, in every phase', () => {
  for (const phase of PHASES) {
    for (const domain of ['example.com', 'www.reddit.com', 'REDDIT.COM', '']) {
      assertRejected(stateIn(phase), { type: 'removeBlocked', domain }, 'notFound');
    }
    for (const event of [
      { type: 'removeBlocked' },
      { type: 'removeBlocked', domain: 5 },
      { type: 'removeBlocked', domain: 'reddit.com', extra: true },
    ]) {
      assertRejected(stateIn(phase), event, 'invalidPayload');
    }
  }
});

test('removeBlocked then addBlocked can empty and refill the list', () => {
  let s = stateIn('idle');
  for (const domain of DEFAULT_LIST) s = run(s, { type: 'removeBlocked', domain }, T0).state;
  assert.deepEqual(s.blocklist, []);
  assertRejected(s, { type: 'removeBlocked', domain: 'youtube.com' }, 'notFound');
  s = run(s, { type: 'addBlocked', domain: 'youtube.com' }, T0).state;
  assert.deepEqual(s.blocklist, ['youtube.com']);
});

test('blocklist edits while warned leave warning, phase, session and progress identical', () => {
  const s = warnedRunning();
  for (const event of [
    { type: 'addBlocked', domain: 'wikipedia.org' },
    { type: 'removeBlocked', domain: 'youtube.com' },
  ]) {
    const out = run(s, event, T0 + 5000);
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.effects, []);
    for (const key of ['warning', 'phase', 'session', 'progress', 'lastSeen', 'lastChoice', 'breakEndsAt']) {
      assert.deepEqual(out.state[key], s[key], key);
    }
  }
});

// --- the reminder window after a completed session (Story 2.7, FR-12, FR-13) ------------

// The matrix state: choice, pick 2 (Naust, 120 min), minutes 110, lastChoice {25, []}, breakMin 5, lengthMin 25.
function choiceMatrix(mode = 'real') {
  const s = stateIn('choice', { mode });
  s.progress[mode].pick = 2;
  s.progress[mode].minutes = 110;
  s.lastChoice = { gainMin: 25, finishedTypes: [] };
  s.settings.breakMin = 5;
  s.settings.lengthMin = 25;
  return s;
}

const MATRIX_REMINDER = {
  type: 'showReminder', gainMin: 25, buildingType: 2, minutes: 110, required: 120, breakMin: 5, lengthMin: 25,
  nextBuildingType: 2,
};

test('pageShown in choice, blocked host: [overlay(tab, showReminder)], no warning, a new equal state object', () => {
  for (const mode of ['real', 'demo']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const s = choiceMatrix(mode);
      const out = run(s, { type: 'pageShown', tabId: 7, hostname: 'www.youtube.com', via }, T0 + 3 * MIN);
      assert.deepEqual(out.result, { ok: true });
      assert.notEqual(out.state, s, `${mode} ${via}`);
      assert.deepEqual(out.state, s);
      assert.equal(out.state.warning, null);
      assert.deepEqual(out.effects, [{ type: 'overlay', tabId: 7, command: MATRIX_REMINDER }]);
      assert.doesNotMatch(JSON.stringify(out.state), /www\.youtube\.com/);
    }
  }
});

test('reminder: a subdomain and every default entry match; the payload follows settings', () => {
  const s = choiceMatrix();
  s.settings.breakMin = 10;
  s.settings.lengthMin = 40;
  for (const hostname of ['m.youtube.com', 'tiktok.com', 'www.instagram.com', 'old.reddit.com']) {
    const out = run(s, { type: 'pageShown', tabId: 2, hostname, via: 'load' }, T0);
    assert.deepEqual(out.effects, [{ type: 'overlay', tabId: 2, command: { ...MATRIX_REMINDER, breakMin: 10, lengthMin: 40 } }]);
  }
});

test('reminder with a finished type describes the last finished one; nextBuildingType is the pick', () => {
  const s = choiceMatrix();
  s.progress.real.minutes = 5;
  s.lastChoice = { gainMin: 25, finishedTypes: [1] };
  const out = run(s, blocked(7), T0);
  assert.deepEqual(out.effects, [{ type: 'overlay', tabId: 7, command: {
    ...MATRIX_REMINDER, buildingType: 1, minutes: 60, required: 60, nextBuildingType: 2,
  } }]);
  // Two finished in one session: the last one.
  const t = choiceMatrix();
  t.progress.real.minutes = 5;
  t.lastChoice = { gainMin: 200, finishedTypes: [1, 2] };
  t.progress.real.pick = 3;
  const two = run(t, blocked(7), T0);
  assert.deepEqual(two.effects[0].command, {
    ...MATRIX_REMINDER, gainMin: 200, buildingType: 2, minutes: 120, required: 120, nextBuildingType: 3,
  });
});

test('reminder: lastChoice null falls back to settings.lengthMin for gainMin', () => {
  const s = choiceMatrix();
  s.lastChoice = null;
  s.settings.lengthMin = 30;
  const out = run(s, blocked(7), T0);
  assert.deepEqual(out.effects[0].command, { ...MATRIX_REMINDER, gainMin: 30, lengthMin: 30 });
});

test('reminder in demo mode uses the demo progress', () => {
  const s = choiceMatrix('demo');
  s.progress.real.pick = 5;
  s.progress.real.minutes = 1;
  const out = run(s, blocked(7), T0);
  assert.deepEqual(out.effects[0].command, MATRIX_REMINDER);
});

test('pageShown in choice, non-blocked host or malformed payload: same object, no effects', () => {
  const s = choiceMatrix();
  for (const event of [
    blocked(7, 'wikipedia.org'),
    blocked(7, 'www.wikipedia.org', 'activate'),
    blocked(7, 'youtu.be'),
    blocked(7, ''),
    { type: 'pageShown', tabId: -1, hostname: 'youtube.com', via: 'load' },
    { type: 'pageShown', tabId: 7 },
    { type: 'pageShown' },
  ]) {
    const out = run(s, event, T0);
    assert.deepEqual(out.result, { ok: true });
    assert.equal(out.state, s, JSON.stringify(event));
    assert.deepEqual(out.effects, []);
  }
});

test('pageShown in choice via history on another tab stores no warning and shows the reminder there', () => {
  const s = choiceMatrix();
  const out = run(s, blocked(4, 'reddit.com', 'history'), T0);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.effects, [{ type: 'overlay', tabId: 4, command: MATRIX_REMINDER }]);
});

test('completion during a countdown (tick before the deadline): choice, [hideAll(A), overlay(A, reminder)]', () => {
  const s = stateIn('running');
  s.progress.real.pick = 2;
  s.progress.real.minutes = 85;
  // Session ends at E = T0 + 25 min, warning deadline D = E + 6 s.
  const E = T0 + 25 * MIN;
  s.warning = { tabId: 3, deadline: E + 6000 };
  const out = run(seenAt(s, E + 1000), { type: 'tick' }, E + 1000);
  assert.equal(out.state.phase, 'choice');
  assert.equal(out.state.warning, null);
  assert.equal(out.state.session, null);
  assert.equal(out.state.progress.real.minutes, 110);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [] });
  assert.deepEqual(withoutSound(out.effects), [
    { type: 'hideAll', exceptTabId: 3 },
    { type: 'overlay', tabId: 3, command: MATRIX_REMINDER },
  ]);
  assert.ok(!out.effects.some((e) => e.type === 'checkActiveTab' || e.type === 'hide'));
});

test('warned completion with sound on: playSound first, then hideAll(A) and the reminder', () => {
  const s = stateIn('running');
  s.settings.sound = true;
  const E = T0 + 25 * MIN;
  s.warning = { tabId: 3, deadline: E + 6000 };
  const out = run(seenAt(s, E), { type: 'tick' }, E);
  assert.deepEqual(out.effects, [{ type: 'playSound', sound: 'end' }, ...reminderEffects(3, { minutes: 25 })]);
});

test('warned completion that finishes a building: the reminder describes the finished type', () => {
  const s = stateIn('running');
  s.progress.real.minutes = 50; // Stabbur 60: 50 + 25 finishes it, 15 carry to the next pick (1 again).
  const E = T0 + 25 * MIN;
  s.warning = { tabId: 9, deadline: E + 6000 };
  const out = run(seenAt(s, E), { type: 'tick' }, E);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [1] });
  assert.deepEqual(withoutSound(out.effects), reminderEffects(9, { minutes: 60, required: 60, nextBuildingType: 1 }));
});

test('warned completion via countdownExpired (endsAt <= deadline) also gives the reminder in place', () => {
  const s = warned(3, T0 + 25 * MIN + 2000);
  const now = T0 + 25 * MIN + 2000;
  const out = run(seenAt(s, now), { type: 'countdownExpired' }, now);
  assert.equal(out.state.phase, 'choice');
  assert.deepEqual(withoutSound(out.effects), reminderEffects(3, { minutes: 25 }));
});

test('completion without a warning keeps [hideAll(), checkActiveTab()]', () => {
  const s = stateIn('running');
  const E = T0 + 25 * MIN;
  const out = run(seenAt(s, E), { type: 'tick' }, E);
  assert.equal(out.state.phase, 'choice');
  assert.deepEqual(withoutSound(out.effects), [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
  s.settings.sound = false;
  assert.deepEqual(run(seenAt(s, E), { type: 'tick' }, E).effects, [{ type: 'hideAll' }, { type: 'checkActiveTab' }]);
});

test('warned and plain completion reach the same state', () => {
  const E = T0 + 25 * MIN;
  const plain = run(seenAt(stateIn('running'), E), { type: 'tick' }, E).state;
  const s = stateIn('running');
  s.warning = { tabId: 3, deadline: E + 6000 };
  const warnedOut = run(seenAt(s, E), { type: 'tick' }, E).state;
  assert.deepEqual(warnedOut, plain);
});

test('serialized state after the reminder flow holds no hostname', () => {
  const E = T0 + 25 * MIN;
  let s = stateIn('running');
  s = run(s, blocked(3, 'm.youtube.com', 'load'), E - 3000).state;
  s = run(seenAt(s, E), { type: 'tick' }, E).state;
  assert.equal(s.phase, 'choice');
  s = run(s, blocked(5, 'www.tiktok.com', 'activate'), E + 1000).state;
  assert.doesNotMatch(JSON.stringify(s), /m\.youtube\.com|www\.tiktok\.com/);
});

// Story 2.8 (NFR-6): one run through every flow that sees hostnames. Neither storage area's
// serialized split ever holds one of them, blocked or not.
test('privacy: warning, leave, new warning, abort, new session, completion and reminder store no hostname', () => {
  const HOSTS = ['www.youtube.com', 'm.reddit.com', 'no.wikipedia.org'];
  // The blocklist entries (youtube.com, reddit.com) are settings and stored by design; the visited
  // hostnames and the never-blocked site must not be.
  const assertClean = (state, step) => {
    const { warning, ...local } = state;
    for (const [area, value] of [['local', local], ['session', { warning }]]) {
      const json = JSON.stringify(value);
      for (const host of HOSTS) assert.ok(!json.includes(host), `${step}: ${area} holds ${host}`);
      assert.doesNotMatch(json, /wikipedia/, `${step}: ${area}`);
    }
  };

  let s = stateIn('running');
  let out = run(s, blocked(3, HOSTS[0], 'load'), T0 + 1000);
  assert.deepEqual(out.state.warning, { tabId: 3, deadline: T0 + 11000 });
  assertClean(out.state, 'warning');

  out = run(out.state, blocked(3, HOSTS[2], 'load'), T0 + 3000);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.effects, [corner(out.state, 3)]);
  assertClean(out.state, 'leave');

  out = run(out.state, blocked(4, HOSTS[1], 'activate'), T0 + 5000);
  assert.deepEqual(out.state.warning, { tabId: 4, deadline: T0 + 15000 });
  assertClean(out.state, 'new warning');

  out = run(out.state, { type: 'abortSession' }, T0 + 6000);
  assert.equal(out.state.phase, 'idle');
  assert.equal(out.state.warning, null);
  assertClean(out.state, 'abort');

  // Idle: nothing is inspected; a pageShown changes nothing.
  const idle = run(out.state, blocked(4, HOSTS[1], 'load'), T0 + 6500);
  assert.equal(idle.state, out.state);
  assert.deepEqual(idle.effects, []);

  const started = T0 + 7000;
  out = run(out.state, { type: 'startSession' }, started);
  assert.equal(out.state.phase, 'running');
  assertClean(out.state, 'new session');

  out = run(out.state, blocked(4, HOSTS[2], 'recheck'), started);
  assert.equal(out.state.warning, null);
  assert.deepEqual(out.effects, [corner(out.state, 4)]);
  assertClean(out.state, 'not blocked');

  const E = out.state.session.endsAt;
  out = run(seenAt(out.state, E - 3000), blocked(5, HOSTS[0], 'load'), E - 3000);
  assert.deepEqual(out.state.warning, { tabId: 5, deadline: E + 7000 });
  assertClean(out.state, 'warning before the end');

  out = run(seenAt(out.state, E), { type: 'tick' }, E);
  assert.equal(out.state.phase, 'choice');
  assert.equal(out.state.warning, null);
  assert.ok(out.effects.some((e) => e.type === 'overlay' && e.command.type === 'showReminder'));
  assertClean(out.state, 'completion');

  for (const [i, host] of HOSTS.entries()) {
    const tabId = 6 + i;
    out = run(out.state, blocked(tabId, host, 'activate'), E + 1000);
    assert.equal(out.state.phase, 'choice');
    if (host === HOSTS[2]) {
      assert.deepEqual(out.effects, [], 'the never-blocked host gets no reminder');
    } else {
      assert.equal(out.effects.length, 1, host);
      assert.equal(out.effects[0].type, 'overlay', host);
      assert.equal(out.effects[0].tabId, tabId, host);
      assert.equal(out.effects[0].command.type, 'showReminder', host);
    }
    assertClean(out.state, `choice ${host}`);
  }
});

// --- pickBuilding (Story 3.2, FR-16) ----------------------------------------

// A state in the given phase with the pick unlocked (after a finished building).
function unlockedIn(phase, { mode = 'real', pick = 2 } = {}) {
  const s = stateIn(phase, { mode });
  s.progress[mode].finished = [pick];
  s.progress[mode].pick = pick;
  s.progress[mode].pickLocked = false;
  return s;
}

test('pickBuilding in idle, choice and break (unlocked): sets pick, ok, no effects, nothing else', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    const s = unlockedIn(phase);
    const out = run(s, { type: 'pickBuilding', buildingType: 5 }, T0);
    assert.deepEqual(out.result, { ok: true }, phase);
    assert.deepEqual(out.effects, []);
    const expected = structuredClone(s);
    expected.progress.real.pick = 5;
    assert.deepEqual(out.state, expected, phase);
  }
});

test('pickBuilding while locked (incl. running): wrongPhase, same state', () => {
  for (const phase of PHASES) {
    const s = stateIn(phase);
    s.progress.real.pickLocked = true;
    assertRejected(s, { type: 'pickBuilding', buildingType: 5 }, 'wrongPhase');
    // The lock wins over a bad payload and an out-of-range type.
    assertRejected(s, { type: 'pickBuilding', buildingType: '2' }, 'wrongPhase');
    assertRejected(s, { type: 'pickBuilding', buildingType: 7 }, 'wrongPhase');
  }
});

test('pickBuilding unlocked while running (defensive): accepted like any phase', () => {
  const s = unlockedIn('running');
  assert.equal(run(s, { type: 'pickBuilding', buildingType: 3 }, T0).state.progress.real.pick, 3);
});

test('pickBuilding out of range: 0, 7, 2.5, Infinity, -1 → outOfRange', () => {
  for (const buildingType of [0, 7, 2.5, Infinity, -Infinity, -1]) {
    assertRejected(unlockedIn('idle'), { type: 'pickBuilding', buildingType }, 'outOfRange');
  }
});

test('pickBuilding bad payload: string, missing, null, NaN, extra or wrong field → invalidPayload', () => {
  const bad = [
    { type: 'pickBuilding', buildingType: '2' },
    { type: 'pickBuilding' },
    { type: 'pickBuilding', buildingType: null },
    { type: 'pickBuilding', buildingType: undefined },
    { type: 'pickBuilding', buildingType: NaN },
    { type: 'pickBuilding', buildingType: 2, extra: 1 },
    { type: 'pickBuilding', building: 2 },
    { type: 'pickBuilding', buildingType: [2] },
    { type: 'pickBuilding', buildingType: true },
  ];
  for (const event of bad) assertRejected(unlockedIn('idle'), event, 'invalidPayload');
});

test('pickBuilding the stored type: ok, the same state object', () => {
  const s = unlockedIn('idle', { pick: 2 });
  const out = run(s, { type: 'pickBuilding', buildingType: 2 }, T0);
  assert.deepEqual(out.result, { ok: true });
  assert.equal(out.state, s);
  assert.deepEqual(out.effects, []);
});

test('pickBuilding never finishes a building, even when minutes already cover the new requirement', () => {
  const s = unlockedIn('idle', { pick: 2 });
  s.progress.real.minutes = 70;
  const out = run(s, { type: 'pickBuilding', buildingType: 1 }, T0);
  assert.equal(out.state.progress.real.pick, 1);
  assert.deepEqual(out.state.progress.real.finished, [2]);
  assert.equal(out.state.progress.real.minutes, 70);
  assert.equal(out.state.progress.real.pickLocked, false);
});

test('start after a pick locks the new type; completion builds it and leaves pick as default', () => {
  let s = unlockedIn('idle', { pick: 2 });
  s.progress.real.minutes = 290;
  s = run(s, { type: 'pickBuilding', buildingType: 5 }, T0).state;
  s = run(s, { type: 'startSession' }, T0).state;
  assert.equal(s.progress.real.pickLocked, true);
  assertRejected(s, { type: 'pickBuilding', buildingType: 1 }, 'wrongPhase');
  s = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN).state;
  assert.equal(s.phase, 'choice');
  assert.deepEqual(s.progress.real.finished, [2, 5]);
  assert.equal(s.progress.real.minutes, 15);
  assert.equal(s.progress.real.pick, 5);
  assert.equal(s.progress.real.pickLocked, false);
  // Unlocked in choice: a new pick is accepted.
  assert.equal(run(s, { type: 'pickBuilding', buildingType: 1 }, T0 + 26 * MIN).state.progress.real.pick, 1);
});

test('default pick: a completion that finishes type 2 keeps pick 2', () => {
  let s = stateIn('idle');
  s.progress.real.pick = 2;
  s.progress.real.minutes = 100;
  s = run(s, { type: 'startSession' }, T0).state;
  s = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN).state;
  assert.deepEqual(s.progress.real.finished, [2]);
  assert.equal(s.progress.real.pick, 2);
  assert.equal(s.progress.real.minutes, 5);
});

test('stop and abort leave the pick locked: pickBuilding stays wrongPhase', () => {
  for (const intent of ['stopSession', 'abortSession']) {
    let s = unlockedIn('idle');
    s = run(s, { type: 'startSession' }, T0).state;
    s = run(s, { type: intent }, T0 + MIN).state;
    assert.equal(s.phase, 'idle');
    assertRejected(s, { type: 'pickBuilding', buildingType: 4 }, 'wrongPhase');
  }
});

test('pickBuilding in demo mode writes only progress.demo', () => {
  const s = unlockedIn('idle', { mode: 'demo' });
  s.progress.real.pickLocked = true;
  const out = run(s, { type: 'pickBuilding', buildingType: 6 }, T0);
  assert.deepEqual(out.result, { ok: true });
  assert.equal(out.state.progress.demo.pick, 6);
  assert.deepEqual(out.state.progress.real, s.progress.real);
  const expected = structuredClone(s);
  expected.progress.demo.pick = 6;
  assert.deepEqual(out.state, expected);
  // A demo lock applies in demo mode even with the real pick unlocked.
  const demoLocked = unlockedIn('idle', { mode: 'demo' });
  demoLocked.progress.demo.pickLocked = true;
  demoLocked.progress.real.pickLocked = false;
  assertRejected(demoLocked, { type: 'pickBuilding', buildingType: 6 }, 'wrongPhase');
  // The real lock does not apply in demo mode, and vice versa.
  const realLocked = unlockedIn('idle');
  realLocked.progress.demo.pickLocked = true;
  assert.equal(run(realLocked, { type: 'pickBuilding', buildingType: 3 }, T0).state.progress.real.pick, 3);
});

// --- Story 3.3: completion finishes other types too -----------------------------

test('Story 3.3: Naust 110 + 25 finishes one naust, 15 carried over, pick unlocked', () => {
  const s = runningWith(110, 25, 2);
  s.progress.real.pickLocked = true;
  const out = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  const p = out.state.progress.real;
  assert.deepEqual(p.finished, [2]);
  assert.equal(p.minutes, 15);
  assert.equal(p.pick, 2);
  assert.equal(p.pickLocked, false);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [2] });
  // Unlocked after a finish of another type: a new pick is accepted in choice.
  assert.equal(run(out.state, { type: 'pickBuilding', buildingType: 4 }, T0 + 26 * MIN).state.progress.real.pick, 4);
});

test('Story 3.3: Brygge 335 + 25 finishes exactly, 0 left', () => {
  const s = runningWith(335, 25, 6);
  s.progress.real.pickLocked = true;
  const out = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  const p = out.state.progress.real;
  assert.deepEqual(p.finished, [6]);
  assert.equal(p.minutes, 0);
  assert.equal(p.pickLocked, false);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [6] });
});

test('Story 3.3: nothing finished keeps the lock and finishedTypes []', () => {
  const s = runningWith(0, 25, 1);
  s.progress.real.pickLocked = true;
  const out = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.deepEqual(out.state.lastChoice.finishedTypes, []);
  assert.equal(out.state.progress.real.pickLocked, true);
  assertRejected(out.state, { type: 'pickBuilding', buildingType: 2 }, 'wrongPhase', T0 + 26 * MIN);
});

// --- updateSettings (Story 4.1, FR-2, AD-15) ---------------------------------

const SETTING_VALUES = Object.freeze({
  lengthMin: [10, 45, 240],
  breakMin: [1, 10, 60],
  timerDisplay: ['corner', 'fullscreen', 'hidden'],
  sound: [false, true],
  warningSound: [true, false],
});

// Every key but settings is the same; settings equals the input's merged with `merged`.
function assertOnlySettings(before, after, merged) {
  for (const key of Object.keys(before)) {
    if (key === 'settings') continue;
    assert.deepEqual(after[key], before[key], `${key} unchanged`);
  }
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort());
  assert.deepEqual(after.settings, { ...before.settings, ...merged });
}

test('updateSettings: each field, each value, in every phase (incl. boundaries) is merged alone', () => {
  for (const phase of PHASES) {
    for (const [field, values] of Object.entries(SETTING_VALUES)) {
      for (const value of values) {
        const s = stateIn(phase);
        const out = run(s, { type: 'updateSettings', [field]: value }, T0);
        assert.deepEqual(out.result, { ok: true }, `${field}=${value} in ${phase}`);
        // Story 4.3: only a real timerDisplay change while running has an effect; Story 4.4: a change to
        // fullscreen also opens the window.
        const changesDisplay = phase === 'running' && field === 'timerDisplay' && value !== s.settings.timerDisplay;
        const expected = !changesDisplay
          ? []
          : value === 'fullscreen'
            ? [{ type: 'checkActiveTab' }, { type: 'openFullscreen' }]
            : [{ type: 'checkActiveTab' }];
        assert.deepEqual(out.effects, expected, `${field}=${value} in ${phase}`);
        assertOnlySettings(s, out.state, { [field]: value });
      }
    }
  }
});

test('updateSettings: several fields at once are merged together; demo mode shares settings', () => {
  const s = stateIn('idle', { mode: 'demo' });
  const payload = { lengthMin: 30, breakMin: 15, timerDisplay: 'hidden', sound: false, warningSound: true };
  const out = run(s, { type: 'updateSettings', ...payload }, T0);
  assert.deepEqual(out.result, { ok: true });
  assertOnlySettings(s, out.state, payload);
});

test('updateSettings: well-typed values outside their set are outOfRange in every phase', () => {
  const cases = [
    { lengthMin: 5 }, { lengthMin: 9 }, { lengthMin: 241 }, { lengthMin: 300 }, { lengthMin: 12.5 },
    { lengthMin: -25 }, { lengthMin: Infinity }, { breakMin: 0 }, { breakMin: 61 }, { breakMin: 2.5 },
    { timerDisplay: 'diagonal' }, { timerDisplay: '' }, { timerDisplay: 'Corner' },
  ];
  for (const phase of PHASES) {
    for (const payload of cases) assertRejected(stateIn(phase), { type: 'updateSettings', ...payload }, 'outOfRange');
  }
});

test('updateSettings: wrong type, missing value, unknown field or empty payload is invalidPayload', () => {
  const cases = [
    { lengthMin: '45' }, { lengthMin: NaN }, { lengthMin: undefined }, { lengthMin: null }, { breakMin: '' },
    { timerDisplay: 5 }, { sound: 'yes' }, { sound: 1 }, { warningSound: 1 }, { warningSound: null },
    { colour: 'red' }, { lengthMin: 45, colour: 'red' }, {},
  ];
  for (const phase of PHASES) {
    for (const payload of cases) assertRejected(stateIn(phase), { type: 'updateSettings', ...payload }, 'invalidPayload');
  }
});

test('updateSettings is all or nothing; a type error beats a range error; never wrongPhase', () => {
  assertRejected(stateIn('idle'), { type: 'updateSettings', lengthMin: 45, breakMin: 0 }, 'outOfRange');
  assertRejected(stateIn('idle'), { type: 'updateSettings', breakMin: 0, lengthMin: 45 }, 'outOfRange');
  assertRejected(stateIn('idle'), { type: 'updateSettings', lengthMin: 45, sound: 'yes' }, 'invalidPayload');
  assertRejected(stateIn('idle'), { type: 'updateSettings', lengthMin: 5, sound: 'yes' }, 'invalidPayload');
  for (const phase of PHASES) {
    const out = run(stateIn(phase), { type: 'updateSettings', lengthMin: 45 }, T0);
    assert.notEqual(out.result.reason, 'wrongPhase');
  }
});

test('updateSettings while running: the session keeps its length, end and gain; the next session uses the new one', () => {
  const s = stateIn('running');
  const changed = run(s, { type: 'updateSettings', lengthMin: 45 }, T0 + 5 * MIN).state;
  assert.deepEqual(changed.session, s.session);
  // The heartbeat kept lastSeen fresh, so there is no gap.
  const done = run({ ...changed, lastSeen: T0 + 25 * MIN - 30000 }, { type: 'tick' }, T0 + 25 * MIN).state;
  assert.equal(done.phase, 'choice');
  assert.equal(done.progress.real.minutes, 25);
  assert.deepEqual(done.lastChoice, { gainMin: 25, finishedTypes: [] });
  const next = run(done, { type: 'startSession' }, T0 + 26 * MIN).state;
  assert.equal(next.session.lengthMin, 45);
  assert.equal(next.session.endsAt, T0 + 26 * MIN + 45 * MIN);
});

test('updateSettings: the next startSession from idle, choice and break uses the new lengthMin', () => {
  for (const phase of ['idle', 'choice', 'break']) {
    const changed = run(stateIn(phase), { type: 'updateSettings', lengthMin: 45 }, T0).state;
    const out = run(changed, { type: 'startSession' }, T0 + MIN);
    assert.equal(out.state.session.lengthMin, 45, phase);
    assert.equal(out.state.session.endsAt, T0 + MIN + 45 * MIN, phase);
  }
});

test('updateSettings during a break: breakEndsAt stays; the next chooseBreak uses the new breakMin (real and demo)', () => {
  const s = stateIn('break');
  const changed = run(s, { type: 'updateSettings', breakMin: 10 }, T0 + MIN).state;
  assert.equal(changed.breakEndsAt, s.breakEndsAt);
  for (const [mode, unit] of [['real', MIN], ['demo', 1000]]) {
    const choice = run(stateIn('choice', { mode }), { type: 'updateSettings', breakMin: 10 }, T0).state;
    const out = run(choice, { type: 'chooseBreak' }, T0 + MIN);
    assert.equal(out.state.breakEndsAt, T0 + MIN + 10 * unit, mode);
  }
});

// --- sound switches (Story 4.2, FR-5, FR-6, AD-12, AD-15) ----------------------

const WARNING_SOUND = { type: 'playSound', sound: 'warning' };
const END_SOUND = { type: 'playSound', sound: 'end' };
const soundsOf = (effects) => effects.filter((e) => e.type === 'playSound');

function withSettings(s, settings) {
  const copy = structuredClone(s);
  copy.settings = { ...copy.settings, ...settings };
  return copy;
}

test('Story 4.2: a fresh install has the end sound on and the warning sound off', () => {
  const s = initialState();
  assert.equal(s.settings.sound, true);
  assert.equal(s.settings.warningSound, false);
});

test('Story 4.2: warningSound on, a new warning plays the warning sound once, right after showWarning', () => {
  for (const mode of ['real', 'demo']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const s = withSettings(stateIn('running', { mode }), { warningSound: true });
      const out = run(s, blocked(3, 'www.youtube.com', via), T0 + MIN);
      assert.equal(out.effects.length, 2);
      assert.equal(out.effects[0].type, 'overlay');
      assert.equal(out.effects[0].command.type, 'showWarning');
      assert.deepEqual(out.effects[1], WARNING_SOUND);
      // Same state as with the sound off: only the effect differs.
      const off = run(withSettings(s, { warningSound: false }), blocked(3, 'www.youtube.com', via), T0 + MIN);
      assert.deepEqual(off.effects, [out.effects[0]]);
      assert.deepEqual(out.state, { ...off.state, settings: { ...off.state.settings, warningSound: true } });
    }
  }
});

test('Story 4.2: warningSound on, a resent showWarning on the warned tab plays nothing', () => {
  const s = withSettings(warned(3), { warningSound: true });
  for (const via of ['load', 'history', 'recheck', 'activate']) {
    const out = run(s, blocked(3, 'youtube.com', via), T0 + 3000);
    assert.equal(out.effects.length, 1);
    assert.equal(out.effects[0].command.type, 'showWarning');
    assert.deepEqual(soundsOf(out.effects), []);
  }
});

test('Story 4.2: warningSound on, another blocked tab via load/history/recheck while warned plays nothing', () => {
  const s = withSettings(warned(3), { warningSound: true });
  for (const via of ['load', 'history', 'recheck']) {
    assert.deepEqual(run(s, blocked(4, 'tiktok.com', via), T0 + 1000).effects, []);
  }
});

test('Story 4.2: warningSound on, activating another blocked tab moves the countdown and plays once', () => {
  const s = withSettings(warned(3), { warningSound: true });
  const out = run(s, blocked(4, 'm.reddit.com', 'activate'), T0 + 4000);
  assert.deepEqual(out.effects.map((e) => e.type), ['hide', 'overlay', 'playSound']);
  assert.deepEqual(out.effects[2], WARNING_SOUND);
});

test('Story 4.2: warningSound on, leaving plays nothing; returning to the blocked tab plays again', () => {
  const s = withSettings(warned(3), { warningSound: true });
  const left = run(s, blocked(4, 'wikipedia.org', 'activate'), T0 + 4000);
  assert.deepEqual(soundsOf(left.effects), []);
  const back = run(left.state, blocked(3, 'youtube.com', 'activate'), T0 + 7000);
  assert.deepEqual(soundsOf(back.effects), [WARNING_SOUND]);
});

test('Story 4.2: warningSound on, a fresh countdown after a resume (gap) plays again', () => {
  const s = withSettings(warned(3), { warningSound: true });
  const resumed = run(s, { type: 'tick' }, T0 + 5 * MIN);
  assert.equal(resumed.state.warning, null);
  assert.deepEqual(soundsOf(resumed.effects), []);
  const again = run(resumed.state, blocked(3, 'youtube.com', 'recheck'), T0 + 5 * MIN + 100);
  assert.deepEqual(soundsOf(again.effects), [WARNING_SOUND]);
});

test('Story 4.2: warningSound on, «Start ny økt» after an abort on the blocked page plays again', () => {
  const s = withSettings(warned(3), { warningSound: true });
  const aborted = run(s, { type: 'abortSession' }, T0 + 5000);
  assert.deepEqual(soundsOf(aborted.effects), []);
  const started = run(aborted.state, { type: 'startSession' }, T0 + 6000);
  assert.deepEqual(soundsOf(started.effects), []);
  const again = run(started.state, blocked(3, 'youtube.com', 'recheck'), T0 + 6100);
  assert.deepEqual(soundsOf(again.effects), [WARNING_SOUND]);
});

test('Story 4.2: warningSound on, no warning sound for the reminder, the deadline abort, idle or break pages', () => {
  // Reminder in choice.
  const choice = withSettings(stateIn('choice'), { warningSound: true });
  const reminder = run(choice, blocked(3), T0);
  assert.equal(reminder.effects[0].command.type, 'showReminder');
  assert.deepEqual(soundsOf(reminder.effects), []);
  // Deadline abort (tick and countdownExpired) and completion during a countdown.
  const s = withSettings(warned(3), { warningSound: true });
  assert.deepEqual(soundsOf(run(seenAt(s, T0 + 10000), { type: 'tick' }, T0 + 10000).effects), []);
  assert.deepEqual(soundsOf(run(seenAt(s, T0 + 10000), { type: 'countdownExpired' }, T0 + 10000).effects), []);
  const late = withSettings(warned(3, T0 + 25 * MIN + 5000), { warningSound: true, sound: false });
  assert.deepEqual(soundsOf(run(seenAt(late, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN).effects), []);
  // Idle and break pages.
  for (const phase of ['idle', 'break']) {
    assert.deepEqual(run(withSettings(stateIn(phase), { warningSound: true }), blocked(3), T0).effects, []);
  }
});

test('Story 4.2: sound off suppresses the end sound at a session end and a break end; the phase still changes', () => {
  const running = seenAt(stateIn('running'), T0 + 25 * MIN);
  const sessionOff = run(withSettings(running, { sound: false }), { type: 'tick' }, T0 + 25 * MIN);
  assert.equal(sessionOff.state.phase, 'choice');
  assert.deepEqual(soundsOf(sessionOff.effects), []);
  assert.deepEqual(soundsOf(run(running, { type: 'tick' }, T0 + 25 * MIN).effects), [END_SOUND]);

  const onBreak = seenAt(stateIn('break'), T0 + 5 * MIN);
  const breakOff = run(withSettings(onBreak, { sound: false }), { type: 'tick' }, T0 + 5 * MIN);
  assert.equal(breakOff.state.phase, 'idle');
  assert.deepEqual(breakOff.effects, []);
  assert.deepEqual(run(onBreak, { type: 'tick' }, T0 + 5 * MIN).effects, [END_SOUND]);
});

test('Story 4.2: toggling takes effect for the next event (sound and warningSound, via updateSettings)', () => {
  // End sound turned off, then on again, while the session runs.
  const s = stateIn('running');
  const off = run(s, { type: 'updateSettings', sound: false }, T0 + MIN);
  assert.deepEqual(off.effects, []);
  const endOff = run(seenAt(off.state, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.deepEqual(soundsOf(endOff.effects), []);
  const on = run(off.state, { type: 'updateSettings', sound: true }, T0 + 2 * MIN);
  const endOn = run(seenAt(on.state, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.deepEqual(soundsOf(endOn.effects), [END_SOUND]);
  // Same during a break.
  const brk = run(stateIn('break'), { type: 'updateSettings', sound: false }, T0 + MIN);
  assert.deepEqual(run(seenAt(brk.state, T0 + 5 * MIN), { type: 'tick' }, T0 + 5 * MIN).effects, []);
  // Warning sound turned on while running applies to the next warning.
  const warnOn = run(s, { type: 'updateSettings', warningSound: true }, T0 + MIN);
  assert.deepEqual(warnOn.effects, []);
  assert.deepEqual(soundsOf(run(warnOn.state, blocked(3), T0 + 2 * MIN).effects), [WARNING_SOUND]);
  const warnOff = run(warnOn.state, { type: 'updateSettings', warningSound: false }, T0 + MIN);
  assert.deepEqual(soundsOf(run(warnOff.state, blocked(3), T0 + 2 * MIN).effects), []);
});

// --- Story 4.3: the corner timer (FR-3, AD-15, AD-19) ---------------------------

test('Story 4.3: a non-blocked pageShown while running shows the corner timer for every via, real and demo', () => {
  for (const mode of ['real', 'demo']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const s = runningWith(70, 50, 2, mode);
      const out = run(s, blocked(7, 'no.wikipedia.org', via), T0 + MIN);
      assert.deepEqual(out.result, { ok: true });
      assert.equal(out.state, s, 'nothing stored');
      assert.deepEqual(out.effects, [{
        type: 'overlay',
        tabId: 7,
        command: { type: 'showCornerTimer', endsAt: s.session.endsAt, buildingType: 2 },
      }], `${mode} ${via}`);
    }
  }
});

test('Story 4.3: with display hidden or fullscreen the same pageShown emits hide instead', () => {
  for (const display of ['hidden', 'fullscreen']) {
    for (const via of ['load', 'history', 'activate', 'recheck']) {
      const s = withDisplay(stateIn('running'), display);
      const out = run(s, blocked(7, 'no.wikipedia.org', via), T0 + MIN);
      assert.equal(out.state, s);
      assert.deepEqual(out.effects, [{ type: 'hide', tabId: 7 }], `${display} ${via}`);
    }
  }
});

test('Story 4.3: the corner timer uses a gap-moved endsAt', () => {
  const s = stateIn('running');
  const gapped = run(s, { type: 'tick' }, T0 + 3 * MIN);
  assert.deepEqual(gapped.effects, [{ type: 'checkActiveTab' }]);
  const out = run(gapped.state, blocked(4, 'wikipedia.org', 'recheck'), T0 + 3 * MIN);
  assert.deepEqual(out.effects, [corner(gapped.state, 4)]);
  assert.equal(out.effects[0].command.endsAt, s.session.endsAt + 3 * MIN);
});

test('Story 4.3: no corner timer on blocked hosts, in idle, choice or break, or for malformed pageShown', () => {
  const blockedOut = run(stateIn('running'), blocked(3, 'www.youtube.com', 'load'), T0);
  assert.ok(!blockedOut.effects.some((e) => e.type === 'overlay' && e.command.type === 'showCornerTimer'));
  for (const phase of ['idle', 'choice', 'break']) {
    for (const via of ['load', 'activate', 'recheck']) {
      const s = stateIn(phase);
      const out = run(s, blocked(3, 'wikipedia.org', via), T0);
      assert.equal(out.state, s, phase);
      assert.deepEqual(out.effects, [], `${phase} ${via}`);
    }
  }
  const s = stateIn('running');
  for (const event of [
    { type: 'pageShown', hostname: 'wikipedia.org', via: 'load' },
    { type: 'pageShown', tabId: -1, hostname: 'wikipedia.org', via: 'load' },
    { type: 'pageShown', tabId: 3, via: 'load' },
  ]) {
    assert.deepEqual(run(s, event, T0).effects, [], JSON.stringify(event));
  }
});

test('Story 4.3: a warned tab flip to a blocked tab is unchanged; another tab via load changes nothing', () => {
  const s = warned(3);
  const flip = run(s, blocked(4, 'm.reddit.com', 'activate'), T0 + 4000);
  assert.deepEqual(flip.effects.map((e) => e.command?.type ?? e.type), ['hide', 'showWarning']);
  for (const via of ['load', 'history', 'recheck']) {
    const other = run(s, blocked(4, 'wikipedia.org', via), T0 + 4000);
    assert.equal(other.state, s);
    assert.deepEqual(other.effects, [], via);
  }
});

test('Story 4.3: checkActiveTab only for a real timerDisplay change while running', () => {
  const s = stateIn('running');
  for (const value of ['hidden', 'fullscreen']) {
    const out = run(s, { type: 'updateSettings', timerDisplay: value }, T0);
    // Story 4.4: a change to fullscreen also emits openFullscreen.
    const opens = value === 'fullscreen' ? [{ type: 'openFullscreen' }] : [];
    assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }, ...opens], value);
    assert.equal(out.state.settings.timerDisplay, value);
    // And back to corner.
    assert.deepEqual(run(out.state, { type: 'updateSettings', timerDisplay: 'corner' }, T0).effects, [{ type: 'checkActiveTab' }]);
  }
  // Unchanged value, other fields, or a mixed payload that keeps the display: no effect.
  assert.deepEqual(run(s, { type: 'updateSettings', timerDisplay: 'corner' }, T0).effects, []);
  assert.deepEqual(run(s, { type: 'updateSettings', lengthMin: 30, sound: false }, T0).effects, []);
  assert.deepEqual(run(s, { type: 'updateSettings', timerDisplay: 'corner', breakMin: 10 }, T0).effects, []);
  // A mixed payload that changes it: one checkActiveTab.
  assert.deepEqual(run(s, { type: 'updateSettings', timerDisplay: 'hidden', breakMin: 10 }, T0).effects, [{ type: 'checkActiveTab' }]);
  // A rejected payload: nothing.
  assertRejected(s, { type: 'updateSettings', timerDisplay: 'hidden', breakMin: 0 }, 'outOfRange');
  assertRejected(s, { type: 'updateSettings', timerDisplay: 'Hjørne' }, 'outOfRange');
  // Other phases: never.
  for (const phase of ['idle', 'choice', 'break']) {
    assert.deepEqual(run(stateIn(phase), { type: 'updateSettings', timerDisplay: 'hidden' }, T0).effects, [], phase);
  }
  // With a warning: the recheck resends the warning (the overlay ignores it), no corner timer.
  const w = warned(3);
  assert.deepEqual(run(w, { type: 'updateSettings', timerDisplay: 'hidden' }, T0).effects, [{ type: 'checkActiveTab' }]);
});

test('Story 4.3: leaving running hides everything (stop, abort, completion, break choice)', () => {
  const s = stateIn('running');
  assert.deepEqual(run(s, { type: 'stopSession' }, T0 + MIN).effects, [{ type: 'hideAll' }]);
  assert.deepEqual(run(s, { type: 'abortSession' }, T0 + MIN).effects, [{ type: 'hideAll' }]);
  const done = run(seenAt(s, T0 + 25 * MIN), { type: 'tick' }, T0 + 25 * MIN);
  assert.ok(done.effects.some((e) => e.type === 'hideAll'));
  // A gap in the completing tick adds no second recheck.
  const gapped = structuredClone(s);
  gapped.lastSeen = T0 + 25 * MIN;
  const late = run(gapped, { type: 'tick' }, T0 + 26 * MIN);
  assert.equal(late.state.phase, 'choice');
  assert.equal(late.effects.filter((e) => e.type === 'checkActiveTab').length, 1);
});

test('Story 4.3: openApp → focusApp in every phase, also with a warning', () => {
  for (const s of [...PHASES.map((phase) => stateIn(phase)), warned(3)]) {
    const out = run(s, { type: 'openApp' }, T0);
    assert.equal(out.state, s);
    assert.deepEqual(out.effects, [{ type: 'focusApp' }]);
  }
});

// --- Story 4.4: the full-screen timer window ---------------------------------

test('Story 4.4: an accepted startSession with display fullscreen ends with openFullscreen, from each phase', () => {
  for (const mode of ['real', 'demo']) {
    for (const phase of ['idle', 'choice', 'break']) {
      const s = withDisplay(stateIn(phase, { mode }), 'fullscreen');
      const out = run(s, { type: 'startSession' }, T0 + 40 * MIN);
      assert.deepEqual(out.result, { ok: true });
      const before = phase === 'choice' ? [{ type: 'hideAll' }] : [];
      assert.deepEqual(out.effects, [...before, { type: 'checkActiveTab' }, { type: 'openFullscreen' }], `${mode} ${phase}`);
      assert.equal(out.state.phase, 'running');
    }
  }
});

test('Story 4.4: no openFullscreen for display corner or hidden, or for a rejected startSession', () => {
  for (const display of ['corner', 'hidden']) {
    for (const phase of ['idle', 'choice', 'break']) {
      const out = run(withDisplay(stateIn(phase), display), { type: 'startSession' }, T0);
      assert.ok(!out.effects.some((e) => e.type === 'openFullscreen'), `${display} ${phase}`);
    }
  }
  const running = withDisplay(stateIn('running'), 'fullscreen');
  assert.deepEqual(assertRejected(running, { type: 'startSession' }, 'wrongPhase').effects, []);
  assert.deepEqual(assertRejected(withDisplay(stateIn('idle'), 'fullscreen'), { type: 'startSession', lengthMin: 30 }, 'invalidPayload').effects, []);
});

test('Story 4.4: a change to fullscreen while running emits checkActiveTab then openFullscreen; never elsewhere', () => {
  for (const from of ['corner', 'hidden']) {
    const s = withDisplay(stateIn('running'), from);
    const out = run(s, { type: 'updateSettings', timerDisplay: 'fullscreen' }, T0 + MIN);
    assert.deepEqual(out.effects, [{ type: 'checkActiveTab' }, { type: 'openFullscreen' }], from);
    assert.deepEqual(out.state.session, s.session);
    // Mixed with another field: the same two effects.
    const mixed = run(s, { type: 'updateSettings', timerDisplay: 'fullscreen', sound: false }, T0 + MIN);
    assert.deepEqual(mixed.effects, [{ type: 'checkActiveTab' }, { type: 'openFullscreen' }], `${from} mixed`);
  }
  // With a warning: the same (the window never takes focus, so the countdown keeps running).
  assert.deepEqual(run(warned(3), { type: 'updateSettings', timerDisplay: 'fullscreen' }, T0).effects, [
    { type: 'checkActiveTab' },
    { type: 'openFullscreen' },
  ]);
  // Unchanged, away from fullscreen, or other phases: no openFullscreen.
  const full = withDisplay(stateIn('running'), 'fullscreen');
  assert.deepEqual(run(full, { type: 'updateSettings', timerDisplay: 'fullscreen' }, T0).effects, []);
  assert.deepEqual(run(full, { type: 'updateSettings', timerDisplay: 'corner' }, T0).effects, [{ type: 'checkActiveTab' }]);
  for (const phase of ['idle', 'choice', 'break']) {
    assert.deepEqual(run(stateIn(phase), { type: 'updateSettings', timerDisplay: 'fullscreen' }, T0).effects, [], phase);
  }
  assertRejected(stateIn('running'), { type: 'updateSettings', timerDisplay: 'fullscreen', lengthMin: 5 }, 'outOfRange');
});

test('Story 4.4: ticks, startup, completion and page events never emit openFullscreen', () => {
  const s = withDisplay(stateIn('running'), 'fullscreen');
  const events = [
    [{ type: 'tick' }, T0 + MIN],
    [{ type: 'startup' }, T0 + MIN],
    [{ type: 'tick' }, T0 + 25 * MIN],
    [{ type: 'tick' }, T0 + 10 * MIN],
    [blocked(3, 'wikipedia.org', 'activate'), T0 + MIN],
    [blocked(3, 'www.youtube.com', 'activate'), T0 + MIN],
  ];
  for (const [event, now] of events) {
    const out = run(seenAt(s, now), event, now);
    assert.ok(!out.effects.some((e) => e.type === 'openFullscreen'), JSON.stringify(event));
  }
});
