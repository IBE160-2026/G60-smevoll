// Story 5.1: demo time and a separate demo city in the core (FR-17, FR-19 to FR-21, AD-4, AD-7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reduce } from '../extension/core/reduce.js';
import { initialState, SCHEMA_VERSION } from '../extension/core/state.js';
import { unitMs } from '../extension/core/time.js';
import { REASONS } from '../extension/shared/messages.js';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');

// Fixed instant: 2026-03-10 10:00 Oslo (09:00 UTC).
const T0 = Date.UTC(2026, 2, 10, 9, 0, 0);
const SEC = 1000;
const REASON_VALUES = new Set(Object.values(REASONS));

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

// Runs reduce on a frozen copy and checks the input is untouched and rejections are clean.
function run(state, event, now = T0) {
  const before = structuredClone(state);
  deepFreeze(state);
  deepFreeze(event);
  const out = reduce(state, event, now);
  assert.deepEqual(state, before, 'input state unchanged');
  if (!out.result.ok) {
    assert.ok(REASON_VALUES.has(out.result.reason));
    assert.equal(out.state, state, 'rejected: same state object');
    assert.deepEqual(out.effects, []);
  }
  return out;
}

// A real city with some history, so "unchanged" means something.
function realCity(s) {
  s.progress.real = {
    minutes: 85,
    finished: [1, 3],
    pick: 2,
    pickLocked: false,
    streakDates: ['2026-03-08', '2026-03-09'],
    seen: { finishedCount: 2, minutes: 85 },
  };
  return s;
}

function stateIn(phase, mode = 'demo') {
  const s = realCity(initialState());
  s.activeMode = mode;
  s.lastSeen = T0;
  const unit = unitMs(mode === 'demo');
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

function demoCity(s) {
  s.progress.demo = {
    minutes: 30,
    finished: [1, 2],
    pick: 3,
    pickLocked: false,
    streakDates: [],
    seen: { finishedCount: 1, minutes: 10 },
  };
  return s;
}

const blocked = (tabId = 3, via = 'load') => ({ type: 'pageShown', tabId, hostname: 'www.youtube.com', via });

// --- time -------------------------------------------------------------------

test('unitMs: 60 000 in real mode, 1 000 in demo mode', () => {
  assert.equal(unitMs(false), 60000);
  assert.equal(unitMs(true), 1000);
});

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

test('no core/ file but time.js contains the literals 60000 or 1000 (a heuristic check that minutes go through unitMs)', () => {
  const coreDir = join(EXT, 'core');
  for (const name of readdirSync(coreDir).filter((n) => n.endsWith('.js') && n !== 'time.js')) {
    const code = stripComments(readFileSync(join(coreDir, name), 'utf8'));
    assert.doesNotMatch(code, /\b60_?000\b|\b1_?000\b|\b1e3\b|\b6e4\b/, `core/${name}`);
  }
});

test('startSession: a demo session ends lengthMin seconds later; real mode is unchanged', () => {
  const demo = run(stateIn('idle', 'demo'), { type: 'startSession' }, T0);
  assert.deepEqual(demo.result, { ok: true });
  assert.deepEqual(demo.state.session, { startedAt: T0, lengthMin: 25, endsAt: T0 + 25000, resumed: false });
  assert.equal(demo.state.progress.demo.pickLocked, true);
  assert.equal(demo.state.progress.real.pickLocked, false, 'real pick untouched');

  const real = run(stateIn('idle', 'real'), { type: 'startSession' }, T0);
  assert.equal(real.state.session.endsAt, T0 + 1500000);
  assert.equal(real.state.progress.real.pickLocked, true);
  assert.equal(real.state.progress.demo.pickLocked, false, 'demo pick untouched');
});

test('chooseBreak: a demo break of 5 min lasts 5 s and ends at exactly breakEndsAt', () => {
  const out = run(stateIn('choice', 'demo'), { type: 'chooseBreak' }, T0);
  assert.deepEqual(out.result, { ok: true });
  assert.equal(out.state.breakEndsAt, T0 + 5000);
  assert.equal(run(out.state, { type: 'tick' }, T0 + 4999).state.phase, 'break');
  const ended = run(out.state, { type: 'tick' }, T0 + 5000).state;
  assert.equal(ended.phase, 'idle');
  assert.equal(ended.breakEndsAt, null);
});

test('completion in demo runs the finishing loop on progress.demo only, with no streak date', () => {
  const s = stateIn('running', 'demo');
  s.progress.demo.minutes = 50;
  s.progress.demo.pick = 1;
  const realBefore = structuredClone(s.progress.real);
  const out = run(s, { type: 'tick' }, s.session.endsAt);
  assert.equal(out.state.phase, 'choice');
  assert.deepEqual(out.state.progress.demo.finished, [1]);
  assert.equal(out.state.progress.demo.minutes, 15);
  assert.equal(out.state.progress.demo.pickLocked, false);
  assert.deepEqual(out.state.progress.demo.streakDates, []);
  assert.deepEqual(out.state.lastChoice, { gainMin: 25, finishedTypes: [1] });
  assert.deepEqual(out.state.progress.real, realBefore);
});

test('the warning countdown is 10 s of real time in demo mode (FR-20)', () => {
  const T = T0 + 2 * SEC;
  const warned = run(stateIn('running', 'demo'), blocked(), T);
  assert.deepEqual(warned.state.warning, { tabId: 3, deadline: T + 10000 });
  const kept = run(warned.state, { type: 'tick' }, T + 9999).state;
  assert.equal(kept.phase, 'running');
  assert.notEqual(kept.warning, null);
  const aborted = run(warned.state, { type: 'tick' }, T + 10000).state;
  assert.equal(aborted.phase, 'idle');
  assert.equal(aborted.session, null);
  assert.equal(aborted.progress.demo.minutes, 0, 'an abort adds nothing');
});

test('gap rule stays 45 s real time in demo mode: a shorter demo gap is not detected (accepted)', () => {
  const s = stateIn('running', 'demo');
  s.session = { startedAt: T0, lengthMin: 120, endsAt: T0 + 120 * SEC, resumed: false };
  // 40 s without a tick = 40 demo minutes, but under the real-time limit: not a gap, endsAt kept.
  const short = run(s, { type: 'tick' }, T0 + 40 * SEC).state;
  assert.equal(short.session.endsAt, T0 + 120 * SEC);
  assert.equal(short.session.resumed, false);
  // 46 s is a gap: the session is shifted by the whole gap.
  const long = run(s, { type: 'tick' }, T0 + 46 * SEC).state;
  assert.equal(long.session.endsAt, T0 + 166 * SEC);
  assert.equal(long.session.resumed, true);
});

test('end sound in demo uses the 45 s real-time late limit', () => {
  const s = stateIn('running', 'demo');
  s.lastSeen = s.session.endsAt + 40 * SEC; // no gap, so only the late limit matters
  const late = (ms) => run(s, { type: 'tick' }, s.session.endsAt + ms).effects.filter((e) => e.type === 'playSound');
  assert.equal(late(45 * SEC).length, 1);
  assert.equal(late(45 * SEC + 1).length, 0);
});

// --- setDemoMode ------------------------------------------------------------

test('setDemoMode in idle sets activeMode only and keeps both cities, settings and blocklist', () => {
  const s = demoCity(stateIn('idle', 'real'));
  const on = run(s, { type: 'setDemoMode', mode: 'demo' });
  assert.deepEqual(on.result, { ok: true });
  assert.deepEqual(on.effects, [{ type: 'hideAll' }], 'an aborted prompt of the other city is closed');
  assert.deepEqual(on.state, { ...structuredClone(s), activeMode: 'demo' });

  const off = run(on.state, { type: 'setDemoMode', mode: 'real' });
  assert.deepEqual(off.result, { ok: true });
  assert.deepEqual(off.effects, [{ type: 'hideAll' }]);
  assert.deepEqual(off.state, { ...structuredClone(s), activeMode: 'real' });
});

test('setDemoMode: the demo city is kept between toggles (real → demo → real → demo)', () => {
  let s = stateIn('idle', 'real');
  s = run(s, { type: 'setDemoMode', mode: 'demo' }).state;
  s = run(s, { type: 'startSession' }, T0).state;
  s = run(s, { type: 'tick' }, T0 + 25 * SEC).state;
  s = run(s, { type: 'chooseBreak' }, T0 + 25 * SEC).state;
  s = run(s, { type: 'tick' }, T0 + 30 * SEC).state;
  assert.equal(s.phase, 'idle');
  const demoBefore = structuredClone(s.progress.demo);
  assert.equal(demoBefore.minutes, 25);
  s = run(s, { type: 'setDemoMode', mode: 'real' }).state;
  s = run(s, { type: 'setDemoMode', mode: 'demo' }).state;
  assert.deepEqual(s.progress.demo, demoBefore);
  assert.deepEqual(s.progress.real, realCity(initialState()).progress.real, 'demo session never reached the real city');
});

test('setDemoMode to the active mode is accepted and returns the same object', () => {
  for (const mode of ['real', 'demo']) {
    const s = stateIn('idle', mode);
    const out = run(s, { type: 'setDemoMode', mode });
    assert.deepEqual(out.result, { ok: true });
    assert.deepEqual(out.effects, []);
    assert.equal(out.state, s);
  }
});

test('setDemoMode with a missing or unknown mode, or extra fields, is rejected invalidPayload', () => {
  for (const event of [
    { type: 'setDemoMode' },
    { type: 'setDemoMode', mode: 'Demo' },
    { type: 'setDemoMode', mode: 'test' },
    { type: 'setDemoMode', mode: null },
    { type: 'setDemoMode', mode: true },
    { type: 'setDemoMode', mode: ['demo'] },
    { type: 'setDemoMode', mode: 'demo', extra: 1 },
    { type: 'setDemoMode', demo: true },
  ]) {
    assert.deepEqual(run(stateIn('idle', 'real'), event).result, { ok: false, reason: 'invalidPayload' }, JSON.stringify(event));
  }
});

test('setDemoMode and resetDemo outside idle are rejected wrongPhase, whatever the payload', () => {
  for (const phase of ['running', 'choice', 'break']) {
    for (const mode of ['real', 'demo']) {
      for (const event of [
        { type: 'setDemoMode', mode: 'demo' },
        { type: 'setDemoMode', mode: 'real' },
        { type: 'setDemoMode' },
        { type: 'resetDemo' },
        { type: 'resetDemo', extra: 1 },
      ]) {
        const s = stateIn(phase, mode);
        const before = structuredClone(s);
        const out = run(s, event);
        assert.deepEqual(out.result, { ok: false, reason: 'wrongPhase' }, `${phase}/${mode} ${JSON.stringify(event)}`);
        assert.deepEqual(out.state, before);
      }
    }
  }
});

// --- resetDemo --------------------------------------------------------------

test('resetDemo in idle with demo on empties progress.demo only', () => {
  const s = demoCity(stateIn('idle', 'demo'));
  const out = run(s, { type: 'resetDemo' });
  assert.deepEqual(out.result, { ok: true });
  assert.deepEqual(out.effects, [{ type: 'hideAll' }]);
  assert.deepEqual(out.state.progress.demo, {
    minutes: 0,
    finished: [],
    pick: 1,
    pickLocked: false,
    streakDates: [],
    seen: { finishedCount: 0, minutes: 0 },
  });
  assert.deepEqual(out.state.progress.demo, initialState().progress.demo);
  assert.deepEqual(out.state.progress.real, s.progress.real, 'real city unchanged');
  assert.deepEqual({ ...out.state, progress: s.progress }, structuredClone(s), 'nothing else changed');
});

test('resetDemo on an already empty demo city is accepted with a fresh empty Progress', () => {
  const s = stateIn('idle', 'demo');
  const out = run(s, { type: 'resetDemo' });
  assert.deepEqual(out.result, { ok: true });
  assert.notEqual(out.state, s);
  assert.deepEqual(out.state, structuredClone(s));
});

test('resetDemo with demo off is rejected wrongPhase; with a payload, invalidPayload', () => {
  const s = demoCity(stateIn('idle', 'real'));
  assert.deepEqual(run(s, { type: 'resetDemo' }).result, { ok: false, reason: 'wrongPhase' });
  // Check order phase → payload → rule: a payload is invalidPayload before the demo-off rule.
  assert.deepEqual(run(demoCity(stateIn('idle', 'real')), { type: 'resetDemo', all: true }).result, {
    ok: false,
    reason: 'invalidPayload',
  });
  assert.deepEqual(run(demoCity(stateIn('idle', 'demo')), { type: 'resetDemo', all: true }).result, {
    ok: false,
    reason: 'invalidPayload',
  });
});

// --- mode isolation (AD-7) --------------------------------------------------

test('pickBuilding and markSeen in demo mode write only progress.demo', () => {
  const s = demoCity(stateIn('idle', 'demo'));
  const realBefore = structuredClone(s.progress.real);
  const picked = run(s, { type: 'pickBuilding', buildingType: 5 }).state;
  assert.equal(picked.progress.demo.pick, 5);
  assert.deepEqual(picked.progress.real, realBefore);

  const seen = run(s, { type: 'markSeen', finishedCount: 2, minutes: 30 }).state;
  assert.deepEqual(seen.progress.demo.seen, { finishedCount: 2, minutes: 30 });
  assert.deepEqual(seen.progress.real, realBefore);
  // Checked against the demo city: ahead of demo (but not of real) is rejected.
  assert.deepEqual(run(s, { type: 'markSeen', finishedCount: 2, minutes: 31 }).result, { ok: false, reason: 'invalidPayload' });
});

test('pickBuilding in demo reads the demo lock, not the real one', () => {
  const s = stateIn('running', 'demo'); // demo pick locked, real pick unlocked
  assert.deepEqual(run(s, { type: 'pickBuilding', buildingType: 2 }).result, { ok: false, reason: 'wrongPhase' });
});

test('stopSession and abortSession in demo leave both cities as they were', () => {
  const cases = [
    ['stopSession', false],
    ['abortSession', false],
    ['abortSession', true],
  ];
  for (const [type, withWarning] of cases) {
    const s = stateIn('running', 'demo');
    s.progress.demo.minutes = 40;
    if (withWarning) s.warning = { tabId: 3, deadline: T0 + 10 * SEC };
    const out = run(s, { type });
    const label = `${type} warning=${withWarning}`;
    assert.deepEqual(out.result, { ok: true }, label);
    assert.equal(out.state.phase, 'idle', label);
    assert.deepEqual(out.state.progress, s.progress, label);
    const aborted = out.effects.find((e) => e.command?.type === 'showAborted');
    if (withWarning) {
      assert.ok(aborted, `${label}: showAborted is sent`);
      assert.equal(aborted.command.minutes, 40, 'the aborted prompt shows the demo city');
    } else {
      assert.equal(aborted, undefined, `${label}: no prompt without a warning`);
    }
  }
});

test('settings and blocklist intents change the shared fields in demo mode, which real mode then sees', () => {
  let s = stateIn('idle', 'demo');
  s = run(s, { type: 'updateSettings', lengthMin: 30 }).state;
  s = run(s, { type: 'addBlocked', domain: 'example.com' }).state;
  s = run(s, { type: 'removeBlocked', domain: 'reddit.com' }).state;
  s = run(s, { type: 'setDemoMode', mode: 'real' }).state;
  assert.equal(s.settings.lengthMin, 30);
  assert.deepEqual(s.blocklist, ['youtube.com', 'tiktok.com', 'instagram.com', 'example.com']);
  assert.deepEqual(s.progress, realCity(initialState()).progress);
});

test('the demo fields have been in the stored shape since Epic 1: no SCHEMA_VERSION change', () => {
  assert.equal(SCHEMA_VERSION, 1);
  const s = initialState();
  assert.equal(s.activeMode, 'real');
  assert.deepEqual(s.progress.demo, s.progress.real);
});
