// The offscreen document (Story 1.7, Story 4.2): the only audio player; a short calm end tone and a neutral warning tone.
import { test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');
const OFFSCREEN_DIR = join(EXT, 'pages', 'offscreen');

// Fake Web Audio: records oscillators, gain automation and start/stop times.
class FakeParam {
  constructor() { this.value = 1; this.events = []; }
  setValueAtTime(v, t) { this.events.push(['set', v, t]); }
  exponentialRampToValueAtTime(v, t) { this.events.push(['exp', v, t]); }
  linearRampToValueAtTime(v, t) { this.events.push(['lin', v, t]); }
}

let contexts;
let throwOnOscillator = false;
let rejectResume = false;
let savedGlobals;

class FakeAudioContext {
  constructor() {
    this.currentTime = 10;
    this.state = 'suspended';
    this.destination = { name: 'destination' };
    this.oscillators = [];
    this.gains = [];
    this.resumed = 0;
    contexts.push(this);
  }
  resume() {
    this.resumed += 1;
    if (rejectResume) return Promise.reject(new Error('resume refused'));
    this.state = 'running';
    return Promise.resolve();
  }
  createOscillator() {
    if (throwOnOscillator) throw new Error('no audio');
    const o = {
      type: 'sine', frequency: new FakeParam(), started: [], stopped: [], connected: [],
      connect(node) { this.connected.push(node); return node; },
      start(t) { this.started.push(t); },
      stop(t) { this.stopped.push(t); },
    };
    this.oscillators.push(o);
    return o;
  }
  createGain() {
    const g = { gain: new FakeParam(), connected: [], connect(node) { this.connected.push(node); return node; } };
    this.gains.push(g);
    return g;
  }
}

let listener;
let playEndTone;
let playWarningTone;
let END_TONE;
let WARNING_TONE;
let logged;
let originalError;

before(async () => {
  savedGlobals = { AudioContext: globalThis.AudioContext, chrome: globalThis.chrome };
  contexts = [];
  globalThis.AudioContext = FakeAudioContext;
  globalThis.chrome = {
    runtime: { onMessage: { addListener: (fn) => { listener = fn; } } },
  };
  ({ playEndTone, playWarningTone, END_TONE, WARNING_TONE } = await import('../extension/pages/offscreen/offscreen.js'));
});

after(() => {
  for (const [key, value] of Object.entries(savedGlobals)) {
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
  }
});

beforeEach(() => {
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
  throwOnOscillator = false;
  rejectResume = false;
});

afterEach(() => {
  console.error = originalError;
});

function send(message) {
  const replies = [];
  const returned = listener(message, {}, (reply) => replies.push(reply));
  return { returned, replies };
}

function assertCalmTone(ctx, start) {
  assert.equal(ctx.oscillators.length, 1, 'one oscillator');
  const [o] = ctx.oscillators;
  assert.equal(o.type, 'sine');
  assert.ok(o.frequency.value >= 520 && o.frequency.value <= 660, 'single pitch 520–660 Hz');
  assert.deepEqual(o.frequency.events, [], 'no pitch changes');
  assert.deepEqual(o.started, [start]);
  assert.equal(o.stopped.length, 1);
  assert.ok(o.stopped[0] > start && o.stopped[0] - start <= 0.8, 'stopped ≤ 0.8 s after start');
  assert.equal(ctx.gains.length, 1);
  const events = ctx.gains[0].gain.events;
  assert.deepEqual(events[0], ['set', 0.0001, start]);
  const peak = Math.max(...events.map((e) => e[1]));
  assert.ok(peak <= 0.25, 'peak gain ≤ 0.25');
  const peakEvent = events.find((e) => e[1] === peak);
  assert.ok(peakEvent[2] - start <= 0.03, 'attack ≤ 30 ms');
  const last = events.at(-1);
  assert.equal(last[0], 'exp');
  assert.ok(last[1] <= 0.001, 'decays to ~0.0001');
  assert.ok(last[2] <= o.stopped[0], 'decay done before stop');
  assert.deepEqual(o.connected, [ctx.gains[0]]);
  assert.deepEqual(ctx.gains[0].connected, [ctx.destination]);
}

test('playEndTone: one sine oscillator, soft envelope, stopped within 0.8 s', () => {
  contexts = [];
  const ctx = new FakeAudioContext();
  ctx.currentTime = 3.5;
  playEndTone(ctx);
  assertCalmTone(ctx, 3.5);
});

// Story 4.2 (FR-6, SM-C1): the warning tone is one plain sine pitch, under 1 s, and lower, quieter and shorter
// than the end tone, so the two are told apart and the warning never sounds like a reward.
test('playWarningTone: one sine oscillator, no pitch change, quieter, lower and shorter than the end tone', () => {
  contexts = [];
  const ctx = new FakeAudioContext();
  ctx.currentTime = 2;
  playWarningTone(ctx);
  assert.equal(ctx.oscillators.length, 1);
  const [o] = ctx.oscillators;
  assert.equal(o.type, 'sine');
  assert.equal(o.frequency.value, WARNING_TONE.frequencyHz);
  assert.deepEqual(o.frequency.events, [], 'no pitch changes');
  assert.deepEqual(o.started, [2]);
  assert.ok(o.stopped[0] - 2 < 1, 'under 1 s');
  const events = ctx.gains[0].gain.events;
  assert.deepEqual(events[0], ['set', 0.0001, 2]);
  const peak = Math.max(...events.map((e) => e[1]));
  assert.ok(peak <= 0.15, 'soft');
  assert.ok(events.at(-1)[1] <= 0.001 && events.at(-1)[2] <= o.stopped[0], 'decays before stop');
  assert.deepEqual(o.connected, [ctx.gains[0]]);
  assert.deepEqual(ctx.gains[0].connected, [ctx.destination]);
  assert.ok(WARNING_TONE.frequencyHz < END_TONE.frequencyHz);
  assert.ok(WARNING_TONE.peakGain < END_TONE.peakGain);
  assert.ok(WARNING_TONE.stopS < END_TONE.stopS);
});

test('foreign messages are ignored: false, no reply, no tone', () => {
  contexts = [];
  for (const message of [
    { type: 'startSession' }, { target: 'other', type: 'playSound', sound: 'end' },
    null, 'playSound', undefined, {},
  ]) {
    const { returned, replies } = send(message);
    assert.equal(returned, false, JSON.stringify(message));
    assert.deepEqual(replies, []);
  }
  assert.equal(contexts.length, 0);
});

test('play: one oscillator, reply { ok: true }; the AudioContext is created once and reused', () => {
  contexts = [];
  const first = send({ target: 'offscreen', type: 'playSound', sound: 'end' });
  assert.deepEqual(first.replies, [{ ok: true }]);
  assert.equal(first.returned, false);
  assert.equal(contexts.length, 1);
  const ctx = contexts[0];
  assert.equal(ctx.resumed, 1, 'suspended context resumed');
  assertCalmTone(ctx, 10);

  const second = send({ target: 'offscreen', type: 'playSound', sound: 'end' });
  assert.deepEqual(second.replies, [{ ok: true }]);
  assert.equal(contexts.length, 1, 'no new AudioContext');
  assert.equal(ctx.oscillators.length, 2);
  assert.equal(ctx.resumed, 1, 'running context not resumed again');
  assert.deepEqual(logged, []);
});

test('other target messages reply { ok: false } without a tone', () => {
  for (const message of [
    { target: 'offscreen', type: 'playSound', sound: 'fanfare' },
    { target: 'offscreen', type: 'playSound', sound: 'toString' },
    { target: 'offscreen', type: 'playSound', sound: 5 },
    { target: 'offscreen', type: 'playSound' },
    { target: 'offscreen', type: 'bogus', sound: 'end' },
  ]) {
    const before = contexts.reduce((n, c) => n + c.oscillators.length, 0);
    const { replies } = send(message);
    assert.deepEqual(replies, [{ ok: false }], JSON.stringify(message));
    assert.equal(contexts.reduce((n, c) => n + c.oscillators.length, 0), before, 'no tone');
  }
});

test('play warning: one warning tone, reply { ok: true }, the same AudioContext as the end tone', () => {
  const before = contexts.length;
  const end = send({ target: 'offscreen', type: 'playSound', sound: 'end' });
  assert.deepEqual(end.replies, [{ ok: true }]);
  const ctx = contexts.at(-1);
  const count = ctx.oscillators.length;
  const warning = send({ target: 'offscreen', type: 'playSound', sound: 'warning' });
  assert.deepEqual(warning.replies, [{ ok: true }]);
  assert.equal(warning.returned, false);
  assert.equal(before, 1, 'the module AudioContext from the earlier play test');
  assert.equal(contexts.length, before, 'no second AudioContext');
  assert.equal(ctx, contexts[0]);
  assert.equal(ctx.oscillators.length, count + 1);
  assert.equal(ctx.oscillators.at(-1).frequency.value, WARNING_TONE.frequencyHz);
  assert.deepEqual(logged, []);
});

test('Web Audio throwing replies { ok: false } and logs', () => {
  throwOnOscillator = true;
  const { replies } = send({ target: 'offscreen', type: 'playSound', sound: 'end' });
  assert.deepEqual(replies, [{ ok: false }]);
  assert.equal(logged.length, 1);
});

test('offscreen source: constants only, no storage, no audio files', () => {
  const source = readFileSync(join(OFFSCREEN_DIR, 'offscreen.js'), 'utf8');
  assert.doesNotMatch(source, /chrome\.storage/);
  assert.doesNotMatch(source, /['"`]offscreen['"`]/);
  assert.doesNotMatch(source, /['"`]playSound['"`]/);
  assert.doesNotMatch(source, /new Audio\(/);
  assert.doesNotMatch(source, /\.(mp3|wav|ogg|m4a|aac|flac|webm)\b/i);
  const imports = [...source.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  assert.deepEqual(imports, ['../../shared/messages.js']);
  assert.match(source, /\bOFFSCREEN_TARGET\b/);
  assert.match(source, /\bOFFSCREEN_PLAY_SOUND\b/);
});

test('offscreen.html: module script offscreen.js, no inline script', () => {
  const html = readFileSync(join(OFFSCREEN_DIR, 'offscreen.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.match(scripts[0][1], /type="module"/);
  assert.match(scripts[0][1], /src="offscreen\.js"/);
  assert.equal(scripts[0][2].trim(), '');
});

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

test('no audio in any page except offscreen, or in the overlay', () => {
  for (const dir of [join(EXT, 'pages'), join(EXT, 'overlay')]) {
    for (const file of filesUnder(dir)) {
      if (file.startsWith(OFFSCREEN_DIR)) continue;
      const source = readFileSync(file, 'utf8');
      assert.doesNotMatch(source, /AudioContext/, file);
      assert.doesNotMatch(source, /new Audio\(/, file);
    }
  }
});

test('a rejected resume() is caught and logged; the tone is still scheduled', async () => {
  const ctx = contexts[0];
  ctx.state = 'suspended';
  rejectResume = true;
  const oscillators = ctx.oscillators.length;
  const { replies } = send({ target: 'offscreen', type: 'playSound', sound: 'end' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(replies, [{ ok: true }]);
  assert.equal(ctx.oscillators.length, oscillators + 1);
  assert.equal(logged.length, 1);
});
