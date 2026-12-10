// Story 4.4: the full-screen timer window (pages/fullscreen/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  elapsedMinutes,
  fullscreenSeen,
  fullscreenModel,
  fullscreenHudHtml,
  createFullscreenView,
  CHOICE_LINE,
} from '../extension/pages/fullscreen/fullscreenView.js';
import { formatClock } from '../extension/pages/app/hud.js';
import { formatClock as sharedClock } from '../extension/pages/shared/clock.js';
import { initialState } from '../extension/core/state.js';
import { textOf } from './fakeDom.js';
import { islandSvg } from '../extension/pages/shared/island.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'fullscreen');
const T0 = Date.UTC(2026, 2, 10, 9, 0, 0);
const MIN = 60000;

function stateIn(phase, { mode = 'real', progress = {} } = {}) {
  const s = initialState();
  s.activeMode = mode;
  Object.assign(s.progress[mode], progress);
  s.phase = phase;
  const unit = mode === 'demo' ? 1000 : MIN;
  if (phase === 'running') s.session = { startedAt: T0, lengthMin: 25, endsAt: T0 + 25 * unit, resumed: false };
  if (phase === 'break') s.breakEndsAt = T0 + 5 * MIN;
  if (phase === 'choice') s.lastChoice = { gainMin: 25, finishedTypes: [] };
  return s;
}

// --- pure helpers -------------------------------------------------------------

test('elapsedMinutes: lengthMin minus the remaining minutes rounded up, clamped, demo uses seconds', () => {
  const s = stateIn('running');
  assert.equal(elapsedMinutes(s, T0), 0);
  assert.equal(elapsedMinutes(s, T0 + 59999), 0);
  assert.equal(elapsedMinutes(s, T0 + MIN), 1);
  assert.equal(elapsedMinutes(s, T0 + 6.5 * MIN), 6);
  assert.equal(elapsedMinutes(s, T0 + 25 * MIN), 25);
  assert.equal(elapsedMinutes(s, T0 + 40 * MIN), 25);
  assert.equal(elapsedMinutes(s, T0 - 5 * MIN), 0);
  // A gap-shifted endsAt counts from endsAt, not startedAt.
  const shifted = structuredClone(s);
  shifted.session.endsAt += 10 * MIN;
  assert.equal(elapsedMinutes(shifted, T0 + 12 * MIN), 2);
  assert.equal(elapsedMinutes(stateIn('running', { mode: 'demo' }), T0 + 6500), 6);
  for (const phase of ['idle', 'choice', 'break']) assert.equal(elapsedMinutes(stateIn(phase), T0 + 6 * MIN), 0);
  assert.equal(elapsedMinutes(null, T0), 0);
  assert.equal(elapsedMinutes({ phase: 'running', session: { endsAt: 'x', lengthMin: 25 } }, T0), 0);
});

test('fullscreenSeen: everything is seen except the last gain in choice', () => {
  assert.deepEqual(fullscreenSeen(stateIn('idle'), [1], 30), { finishedCount: 1, minutes: 30 });
  assert.deepEqual(fullscreenSeen(stateIn('running'), [], 30), { finishedCount: 0, minutes: 30 });
  // Choice without a finish: 35 now, 25 gained → 10 before.
  assert.deepEqual(fullscreenSeen(stateIn('choice'), [], 35), { finishedCount: 0, minutes: 10 });
  // Choice that finished a Stabbur (60) with 50 + 25: carry 15 on the next building.
  const done = stateIn('choice');
  done.lastChoice = { gainMin: 25, finishedTypes: [1] };
  assert.deepEqual(fullscreenSeen(done, [1], 15), { finishedCount: 0, minutes: 50 });
  // Missing gain: nothing gold.
  const none = stateIn('choice');
  none.lastChoice = null;
  assert.deepEqual(fullscreenSeen(none, [], 35), { finishedCount: 0, minutes: 35 });
});

test('fullscreenModel running: building name, countdown, live pending arc', () => {
  const s = stateIn('running', { progress: { minutes: 15 } });
  const m = fullscreenModel(s, T0 + 6.5 * MIN);
  assert.equal(m.headline, 'Stabbur under bygging');
  assert.equal(formatClock(m.clockMs), '18:30');
  assert.equal(m.unit, 'igjen');
  assert.equal(m.island.pendingMin, 6);
  assert.deepEqual(m.island.seen, { finishedCount: 0, minutes: 15 });
  const [seen, gained, pending] = m.bar.segments;
  assert.equal(seen.width, 25);
  assert.equal(gained.width, 0);
  assert.equal(pending.width, 10);
  assert.equal(pending.left, 25);
  const html = fullscreenHudHtml(m);
  assert.equal(textOf(html), 'Stabbur under bygging 18:30 igjen');
  assert.match(html, /data-clock aria-live="off"/);
  assert.match(html, /role="progressbar" aria-valuemin="0" aria-valuemax="60" aria-valuenow="15"/);
  // The markup does not change from minute to minute (widths go through CSSOM).
  assert.equal(fullscreenHudHtml(fullscreenModel(s, T0 + 9 * MIN), ''), fullscreenHudHtml(m, ''));
});

test('fullscreenModel choice: «Økta er ferdig», the gain, gold segment, the line', () => {
  const m = fullscreenModel(stateIn('choice', { progress: { minutes: 35 } }), T0);
  assert.equal(textOf(fullscreenHudHtml(m)), `Økta er ferdig 35 / 60 min +25 min ${CHOICE_LINE}`);
  assert.equal(CHOICE_LINE, 'Velg ny økt eller pause i Focus App-fanen.');
  const [seen, gained] = m.bar.segments;
  assert.ok(Math.abs(seen.width - (10 / 60) * 100) < 1e-9);
  assert.ok(Math.abs(gained.width - (25 / 60) * 100) < 1e-9);
  assert.equal(m.island.pendingMin, 0);
});

test('fullscreenModel break and idle: «Pause» with a countdown; the building with minutes and no countdown', () => {
  const b = fullscreenModel(stateIn('break'), T0 + 2 * MIN);
  assert.equal(textOf(fullscreenHudHtml(b)), 'Pause 3:00 igjen');
  assert.equal(b.bar, null);
  const i = fullscreenModel(stateIn('idle', { progress: { pick: 2, minutes: 40, finished: [1] } }), T0);
  assert.equal(textOf(fullscreenHudHtml(i)), 'Naust under bygging 40 / 120 min');
  assert.equal(i.clockMs, null);
  assert.doesNotMatch(fullscreenHudHtml(i), /data-clock/);
});

test('fullscreenModel: missing or broken state gives null and empty markup', () => {
  for (const snapshot of [null, {}, { phase: 'idle' }, { ...stateIn('running'), session: null }, { ...stateIn('break'), breakEndsAt: null }]) {
    assert.equal(fullscreenModel(snapshot, T0), null);
  }
  const bad = stateIn('idle');
  bad.progress.real.pick = 9;
  assert.equal(fullscreenModel(bad, T0), null);
  assert.equal(fullscreenHudHtml(null), '');
});

test('formatClock is shared: hud.js re-exports pages/shared/clock.js', () => {
  assert.equal(formatClock, sharedClock);
});

// --- binder -------------------------------------------------------------------

function fakeIslandRoot() {
  const root = {
    sets: 0,
    clientWidth: 1200,
    clientHeight: 800,
    html: '',
    svg: null,
    get innerHTML() {
      return root.html;
    },
    // Records animateIsland's CSSOM writes: each draw gets fresh .lift / .ring-gain fakes when the markup has them.
    animations: [],
    set innerHTML(value) {
      root.html = value;
      root.sets += 1;
      const lift = value.match(/class="build-site lift" data-x="([^"]+)" data-y="([^"]+)"/);
      const gain = value.match(/class="ring-new ring-gain" data-len="([^"]+)"/);
      const fake = (name, attrs) => ({
        style: {},
        getAttribute: (n) => attrs[n] ?? null,
        getBoundingClientRect() {
          root.animations.push({ draw: root.sets, name });
          return {};
        },
      });
      const parts = {
        '.lift': lift ? fake('lift', { 'data-x': lift[1], 'data-y': lift[2] }) : null,
        '.ring-gain': gain ? fake('gain', { 'data-len': gain[1] }) : null,
      };
      root.svg = { tag: 'svg', html: value, querySelector: (sel) => parts[sel] ?? null };
    },
    querySelector: (selector) => (selector === 'svg' ? root.svg : null),
  };
  return root;
}

function fakeHudRoot() {
  const segments = {};
  const clock = { textContent: '' };
  const root = {
    sets: 0,
    html: '',
    get innerHTML() {
      return root.html;
    },
    set innerHTML(value) {
      root.html = value;
      root.sets += 1;
      for (const k of Object.keys(segments)) delete segments[k];
      for (const m of value.matchAll(/data-segment="([^"]+)"/g)) segments[m[1]] = { style: {} };
      clock.textContent = '';
    },
    querySelector(selector) {
      if (selector === '[data-clock]') return root.html.includes('data-clock') ? clock : null;
      const seg = selector.match(/^\[data-segment="([^"]+)"\]$/);
      return seg ? segments[seg[1]] ?? null : null;
    },
    segments,
    clock,
  };
  return root;
}

function setup({ reducedMotion = false, now = T0 } = {}) {
  const islandRoot = fakeIslandRoot();
  const hudRoot = fakeHudRoot();
  let tick = null;
  const clockNow = { value: now };
  const view = createFullscreenView({
    islandRoot,
    hudRoot,
    everySecond: (cb) => {
      tick = cb;
    },
    reducedMotion,
    now: () => clockNow.value,
  });
  return { view, islandRoot, hudRoot, tick: (at) => tick(at), clockNow };
}

test('binder: draws island and HUD, ticks the clock, grows the island once per elapsed minute', () => {
  const t = setup();
  const s = stateIn('running', { progress: { minutes: 15 } });
  t.view(s);
  assert.equal(t.hudRoot.clock.textContent, '25:00');
  assert.match(t.islandRoot.html, /^<svg role="img"/);
  assert.equal(t.islandRoot.sets, 1);
  assert.equal(t.hudRoot.sets, 1);
  t.tick(T0 + 30000);
  assert.equal(t.hudRoot.clock.textContent, '24:30');
  assert.equal(t.islandRoot.sets, 1, 'no redraw inside the first minute');
  t.tick(T0 + 6.5 * MIN);
  assert.equal(t.hudRoot.clock.textContent, '18:30');
  assert.equal(t.islandRoot.sets, 2, 'redrawn when a whole minute has passed');
  assert.equal(t.hudRoot.sets, 1, 'HUD markup kept, so the live region stays quiet');
  assert.equal(t.hudRoot.segments['bar-pending'].style.width, '10%');
  assert.equal(t.hudRoot.segments['bar-pending'].style.left, '25%');
  // Live growth: the clip covers 21 of 60 minutes (15 stored + 6 elapsed), as islandSvg with growPending.
  assert.match(t.islandRoot.html, /class="ring-pending"/);
  const clip = (html) => Number(html.match(/<rect class="build-clip"[^>]*\sheight="([^"]+)"/)[1]);
  const ref = islandSvg({ finished: [], pick: 1, minutes: 21, seen: { finishedCount: 0, minutes: 21 }, width: 1200, height: 800 });
  assert.equal(clip(t.islandRoot.html), clip(ref));
});

test('binder: the lift plays on the first draw only; the gold gain once on entering choice', () => {
  const t = setup({ now: T0 + MIN });
  t.view(stateIn('running'));
  assert.deepEqual(t.islandRoot.animations, [{ draw: 1, name: 'lift' }]);
  t.tick(T0 + 3 * MIN); // redraw for the new minute: no animation
  assert.equal(t.islandRoot.sets, 2);
  assert.equal(t.islandRoot.animations.length, 1);
  const choice = stateIn('choice', { progress: { minutes: 25 } });
  t.view(choice);
  assert.deepEqual(t.islandRoot.animations.slice(1), [{ draw: 3, name: 'gain' }]);
  // A resize redraw in choice, and a brief empty read, do not replay it.
  t.islandRoot.clientWidth = 900;
  t.view(choice);
  t.view({});
  t.view(choice);
  assert.equal(t.islandRoot.animations.length, 2);
});

test('binder: reduced motion never animates', () => {
  const t = setup({ reducedMotion: () => true });
  t.view(stateIn('running'));
  t.view(stateIn('choice', { progress: { minutes: 25 } }));
  assert.deepEqual(t.islandRoot.animations, []);
});

test('binder: completion switches to «Økta er ferdig» with the gain; break and idle follow', () => {
  const t = setup({ now: T0 + 26 * MIN });
  t.view(stateIn('running'));
  t.view(stateIn('choice', { progress: { minutes: 25 } }));
  assert.match(textOf(t.hudRoot.html), /^Økta er ferdig 25 \/ 60 min \+25 min Velg ny økt/);
  // No lastChoice: no gain text (and no gold), so text and graphics agree.
  const bare = stateIn('choice', { progress: { minutes: 25 } });
  bare.lastChoice = null;
  assert.equal(fullscreenModel(bare, T0).gainNote, null);
  assert.match(t.islandRoot.html, /class="ring-new/);
  const brk = stateIn('break');
  brk.breakEndsAt = T0 + 30 * MIN;
  t.view(brk);
  assert.equal(t.hudRoot.clock.textContent, '4:00');
  t.view(stateIn('idle', { progress: { minutes: 25 } }));
  assert.equal(textOf(t.hudRoot.html), 'Stabbur under bygging 25 / 60 min');
  t.view({});
  assert.equal(t.hudRoot.html, '');
  assert.equal(t.islandRoot.html, '');
});

test('binder: reduced motion draws final states without lift or gain classes', () => {
  const t = setup({ reducedMotion: () => true });
  t.view(stateIn('running'));
  assert.doesNotMatch(t.islandRoot.html, /build-site lift|ring-gain/);
  t.view(stateIn('choice', { progress: { minutes: 25 } }));
  assert.doesNotMatch(t.islandRoot.html, /build-site lift|ring-gain/);
  const moving = setup();
  moving.view(stateIn('running'));
  assert.match(moving.islandRoot.html, /build-site lift/);
});

// --- page files ---------------------------------------------------------------

test('the page links the theme, the app styles and its own, and has only «Lukk»', () => {
  const html = readFileSync(join(DIR, 'fullscreen.html'), 'utf8');
  for (const href of ['../shared/theme.css', '../app/app.css', 'fullscreen.css']) {
    assert.match(html, new RegExp(`<link rel="stylesheet" href="${href.replace(/\./g, '\\.')}">`));
    assert.ok(existsSync(join(DIR, href)), `${href} exists`);
  }
  assert.match(html, /<html lang="nb">/);
  assert.match(html, /<title>Focus App · Tidtaker<\/title>/);
  assert.match(html, /<script type="module" src="fullscreen\.js"><\/script>/);
  const buttons = [...html.matchAll(/<button [^>]*>([^<]*)<\/button>/g)];
  assert.equal(buttons.length, 1);
  assert.equal(buttons[0][1], 'Lukk');
  assert.match(buttons[0][0], /type="button"/);
  assert.match(buttons[0][0], /id="close"/);
  assert.doesNotMatch(html, /<a |tabindex/);
});

test('the window sends nothing: no sendMessage, no intents, no markSeen, no storage writes', () => {
  for (const name of readdirSync(DIR).filter((f) => f.endsWith('.js'))) {
    // Code only: the comments say «never markSeen».
    const source = readFileSync(join(DIR, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(source, /sendMessage|INTENTS|markSeen|storage\.\w+\.(set|remove|clear)\(|chrome\.storage/, name);
  }
  const entry = readFileSync(join(DIR, 'fullscreen.js'), 'utf8');
  assert.match(entry, /addEventListener\('click', \(\) => window\.close\(\)\)/);
});
