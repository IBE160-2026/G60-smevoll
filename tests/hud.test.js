// Story 1.5: Byen HUD. Pure helpers plus the DOM binder with a fake root and mocked timers.
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  joinDomains,
  formatClock,
  tabTitle,
  hudModel,
  hudHtml,
  createHudView,
} from '../extension/pages/app/hud.js';
import { everySecond } from '../extension/pages/shared/snapshot.js';
import { initialState } from '../extension/core/state.js';
import { createVisit } from '../extension/pages/app/visit.js';

const NOW = Date.UTC(2026, 11, 8, 9, 0, 0);
const flush = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

function state(overrides = {}, progress = {}) {
  const s = initialState();
  Object.assign(s.progress.real, progress);
  return { ...s, ...overrides };
}

const running = (ms, lengthMin = 25) =>
  state({ phase: 'running', session: { startedAt: NOW - 1000, lengthMin, endsAt: NOW + ms, resumed: false } });

// Visible text of rendered markup: tags removed, entities decoded.
function text(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const intents = (html) => [...html.matchAll(/data-intent="([^"]+)"/g)].map((m) => m[1]);
const render = (snapshot, now = NOW) => hudHtml(hudModel(snapshot, now));

// Pure helpers

test('joinDomains joins with commas and «og»', () => {
  assert.equal(joinDomains([]), '');
  assert.equal(joinDomains(['a.no']), 'a.no');
  assert.equal(joinDomains(['a.no', 'b.no']), 'a.no og b.no');
  assert.equal(joinDomains(['a', 'b', 'c']), 'a, b og c');
  assert.equal(joinDomains(undefined), '');
});

test('formatClock: m:ss, h:mm:ss from one hour, seconds rounded up, never negative', () => {
  assert.equal(formatClock(1500000), '25:00');
  assert.equal(formatClock(192000), '3:12');
  assert.equal(formatClock(3600000), '1:00:00');
  assert.equal(formatClock(3599001), '1:00:00');
  assert.equal(formatClock(3599000), '59:59');
  assert.equal(formatClock(59001), '1:00');
  assert.equal(formatClock(1), '0:01');
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(-5000), '0:00');
  assert.equal(formatClock(3723000), '1:02:03');
});

test('tabTitle per phase', () => {
  assert.equal(tabTitle(initialState(), NOW), 'Focus App · Byen');
  assert.equal(tabTitle(state({}, { minutes: 35 }), NOW), 'Focus App · Byen');
  assert.equal(tabTitle(running(1500000), NOW), '25 min igjen · Focus App');
  assert.equal(tabTitle(running(59001), NOW), '60 sek igjen · Focus App');
  assert.equal(tabTitle(running(60000), NOW), '1 min igjen · Focus App');
  assert.equal(tabTitle(running(60001), NOW), '2 min igjen · Focus App');
  assert.equal(tabTitle(running(-3000), NOW), '0 sek igjen · Focus App');
  assert.equal(tabTitle(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }), NOW), 'Økta er ferdig · Focus App');
  assert.equal(tabTitle(state({ phase: 'break', breakEndsAt: NOW + 192000 }), NOW), 'Pause · 4 min igjen · Focus App');
  assert.equal(tabTitle({}, NOW), 'Focus App · Byen');
  assert.equal(tabTitle(undefined, NOW), 'Focus App · Byen');
  assert.equal(tabTitle({ phase: 'running' }, NOW), 'Focus App · Byen');
});

// I/O matrix

test('first use: exact texts, default domains, bar and Start økt', () => {
  const model = hudModel(initialState(), NOW);
  assert.equal(model.phase, 'firstUse');
  const html = hudHtml(model);
  assert.equal(
    text(html),
    'Øya di 0 / 60 min Hver fullførte økt gir fokusminutter. Når bygget er ferdig, står det på øya. ' +
      'Start økt +25 min til stabburet ' +
      'Ingen oppsett trengs. youtube.com, tiktok.com, instagram.com og reddit.com blokkeres under økta. Du kan endre lista senere.',
  );
  assert.match(html, /role="progressbar" aria-valuemin="0" aria-valuemax="60" aria-valuenow="0" aria-labelledby="hud-title"/);
  assert.match(html, /<h1 id="hud-title" class="t-headline">Øya di<\/h1>/);
  assert.deepEqual(intents(html), ['startSession']);
});

test('first use: the note follows the stored blocklist', () => {
  assert.equal(hudModel(state({ blocklist: ['a.no'] }), NOW).note, 'Ingen oppsett trengs. a.no blokkeres under økta. Du kan endre lista senere.');
  assert.equal(
    hudModel(state({ blocklist: ['a.no', 'b.no'] }), NOW).note,
    'Ingen oppsett trengs. a.no og b.no blokkeres under økta. Du kan endre lista senere.',
  );
  assert.equal(hudModel(state({ blocklist: [] }), NOW).note, 'Ingen oppsett trengs. Du kan endre lista senere.');
});

test('first use: the primary follows settings.lengthMin', () => {
  const s = initialState();
  s.settings.lengthMin = 50;
  assert.match(text(render(s)), /Start økt \+50 min til stabburet/);
});

const seenAll = (minutes, finishedCount = 0) => ({ minutes, seen: { finishedCount, minutes } });

test('idle with progress', () => {
  const html = render(state({}, seenAll(35)));
  assert.equal(text(html), 'Stabbur under bygging 35 / 60 min Start økt +25 min til stabburet');
  assert.match(html, /aria-valuenow="35"/);
  assert.deepEqual(intents(html), ['startSession']);
  assert.equal(hudModel(state({}, seenAll(35)), NOW).bar.pct, (35 / 60) * 100);
});

test('idle after a finished building is not first use', () => {
  const model = hudModel(state({}, { minutes: 0, finished: [1], seen: { finishedCount: 1, minutes: 0 } }), NOW);
  assert.equal(model.phase, 'idle');
  assert.equal(text(hudHtml(model)), 'Stabbur under bygging 0 / 60 min Start økt +25 min til stabburet');
});

test('idle uses the current pick', () => {
  assert.equal(
    text(render(state({}, { minutes: 10, pick: 2, finished: [1], seen: { finishedCount: 1, minutes: 10 } }))),
    'Naust under bygging 10 / 120 min Start økt +25 min til naustet',
  );
});

test('running: clock, lead and only Stopp økt', () => {
  const html = render(running(1500000));
  assert.equal(
    text(html),
    'Økt pågår 25:00 igjen Når tiden er ute, får stabburet 25 min. Blokkerte sider gir et varsel med 10 sekunder til å snu. Stopp økt',
  );
  assert.deepEqual(intents(html), ['stopSession']);
  assert.match(html, /class="btn btn-stop"/);
  assert.doesNotMatch(html, /btn-primary/);
  assert.match(html, /role="progressbar" aria-valuemin="0" aria-valuemax="60" aria-valuenow="0" aria-labelledby="hud-title">/);
  assert.match(html, /<span data-clock aria-live="off">25:00<\/span>/);
});

test('running: lead uses session.lengthMin; long session shows h:mm:ss; past end clamps', () => {
  assert.match(text(render(running(3600000, 60))), /^Økt pågår 1:00:00 igjen Når tiden er ute, får stabburet 60 min\./);
  assert.match(text(render(running(-10000))), /^Økt pågår 0:00 igjen/);
});

test('running resumed after a gap: muted «Fortsatte etter pause i Chrome» note', () => {
  const resumed = running(1500000);
  resumed.session = { ...resumed.session, resumed: true };
  const model = hudModel(resumed, NOW);
  assert.equal(model.note, 'Fortsatte etter pause i Chrome');
  const html = hudHtml(model);
  assert.match(html, /<p class="note">Fortsatte etter pause i Chrome<\/p>/);
  assert.equal(
    text(html),
    'Økt pågår 25:00 igjen Når tiden er ute, får stabburet 25 min. Blokkerte sider gir et varsel med 10 sekunder til å snu. Fortsatte etter pause i Chrome Stopp økt',
  );
  assert.deepEqual(intents(html), ['stopSession']);
  // Remaining time and tab title still come from session.endsAt.
  assert.equal(tabTitle(resumed, NOW), '25 min igjen · Focus App');
});

test('running not resumed: no resumed line', () => {
  const model = hudModel(running(1500000), NOW);
  assert.equal(model.note, null);
  assert.doesNotMatch(hudHtml(model), /Fortsatte etter pause i Chrome/);
  assert.doesNotMatch(hudHtml(model), /class="note"/);
});

test('choice: gain note, reminder note, Ny økt and Ta pause', () => {
  const s = state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 25 });
  const html = render(s);
  assert.equal(
    text(html),
    'Økta er ferdig 25 / 60 min +25 min til stabburet Blokkerte sider viser en påminnelse til du har valgt. '
      + 'Ny økt +25 min til stabburet Ta pause · 5 min',
  );
  assert.deepEqual(intents(html), ['startSession', 'chooseBreak']);
  assert.match(html, /<p class="gain-note">\+25 min til stabburet<\/p>/);
  // Story 2.7 (UX-DR9): the reminder note right under the gain note.
  assert.match(html, /<p class="gain-note">[^<]*<\/p><p class="lead">Blokkerte sider viser en påminnelse til du har valgt\.<\/p>/);
  assert.equal(hudModel(s, NOW).lead, 'Blokkerte sider viser en påminnelse til du har valgt.');
  assert.match(html, /progressbar/);
});

test('the reminder note is shown only in choice', () => {
  for (const s of [
    state({ phase: 'idle' }, { minutes: 25 }),
    running(1500000),
    state({ phase: 'break', breakEndsAt: NOW + 192000 }, { minutes: 25 }),
  ]) {
    assert.doesNotMatch(render(s), /påminnelse/, s.phase);
  }
});

test('choice: lastChoice null falls back to lengthMin; breakMin follows settings', () => {
  const s = state({ phase: 'choice', lastChoice: null }, { minutes: 30 });
  s.settings.lengthMin = 30;
  s.settings.breakMin = 10;
  assert.equal(hudModel(s, NOW).gainNote, '+30 min til stabburet');
  assert.match(text(hudHtml(hudModel(s, NOW))), /Ta pause · 10 min$/);
});

test('break: clock, lead and Start økt nå', () => {
  const html = render(state({ phase: 'break', breakEndsAt: NOW + 192000 }, { minutes: 25 }));
  assert.equal(
    text(html),
    'Pause 3:12 igjen Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv. Start økt nå +25 min til stabburet',
  );
  assert.deepEqual(intents(html), ['startSession']);
});

test('missing state gives no model and empty markup', () => {
  assert.equal(hudModel({}, NOW), null);
  assert.equal(hudModel(undefined, NOW), null);
  assert.equal(hudModel({ phase: 'idle' }, NOW), null);
  assert.equal(hudModel({ progress: initialState().progress }, NOW), null);
  assert.equal(hudHtml(null), '');
});

test('escaping: domains are rendered as text', () => {
  const html = render(state({ blocklist: ['<b>x</b>', 'a&b"c'] }));
  assert.doesNotMatch(html, /<b>/);
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt; og a&amp;b&quot;c blokkeres/);
});

test('DOM order: headline, figure, bar, gain note, lead, actions, note, stop', () => {
  const order = (html) =>
    [...html.matchAll(/<(h1|p class="figure|div class="bar"|p class="gain-note|p class="lead|div class="actions|p class="note|button type="button" class="btn btn-stop)/g)].map((m) => m.index);
  for (const s of [
    initialState(),
    running(1000),
    state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }),
    state({ phase: 'break', breakEndsAt: NOW + 1000 }),
  ]) {
    const idx = order(render(s));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  }
});

test('no exclamation marks and only type="button" buttons in any rendered text', () => {
  const snapshots = [
    initialState(),
    state({ blocklist: [] }),
    state({}, { minutes: 35 }),
    running(1500000),
    running(59001),
    state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [1] } }, { minutes: 25 }),
    state({ phase: 'break', breakEndsAt: NOW + 192000 }),
  ];
  for (const s of snapshots) {
    const html = render(s);
    assert.doesNotMatch(text(html), /!/);
    assert.doesNotMatch(tabTitle(s, NOW), /!/);
    assert.doesNotMatch(html, /\sstyle=/);
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    for (const b of buttons) assert.match(b, /^<button type="button" /);
  }
});

// DOM binder

// A fake element that records the style values it had at each style flush (getBoundingClientRect).
function fakeEl() {
  const el = {
    style: {},
    flushes: [],
    getBoundingClientRect() {
      el.flushes.push({ ...el.style });
      return {};
    },
  };
  return el;
}

function fakeDom() {
  const listeners = {};
  let html = '';
  let parts = {};
  const root = {
    sets: 0,
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      html = value;
      this.sets += 1;
      parts = {
        clock: html.includes('data-clock') ? { textContent: '' } : null,
        seen: html.includes('bar-seen') ? fakeEl() : null,
        new: html.includes('bar-new') ? fakeEl() : null,
        pending: html.includes('bar-pending') ? fakeEl() : null,
      };
    },
    querySelector(selector) {
      if (selector === '[data-clock]') return parts.clock;
      if (selector === '.bar-seen') return parts.seen;
      if (selector === '.bar-new') return parts.new;
      if (selector === '.bar-pending') return parts.pending;
      return null;
    },
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
    click(intent) {
      const button = {
        getAttribute: (name) => (name === 'data-intent' ? intent : null),
      };
      const target = { closest: (sel) => (sel === '[data-intent]' && intent ? button : null) };
      for (const fn of listeners.click ?? []) fn({ target });
    },
    get parts() {
      return parts;
    },
    listenerCount: (type) => (listeners[type] ?? []).length,
  };
  return { root, doc: { title: 'Focus App · Byen' } };
}

function setup({ send = () => Promise.resolve({ ok: true }), log, visit, reducedMotion } = {}) {
  mock.timers.enable({ apis: ['setInterval', 'Date'], now: NOW });
  const { root, doc } = fakeDom();
  const sent = [];
  const view = createHudView({
    root,
    doc,
    send: (message) => {
      sent.push(message);
      return send(message);
    },
    everySecond,
    visit,
    reducedMotion,
    log,
  });
  return { root, doc, sent, view };
}

test('binder: renders, sets the bar segments via CSSOM and one click listener', () => {
  const { root, doc, view } = setup();
  view(state({}, seenAll(15)));
  assert.equal(root.sets, 1);
  assert.match(root.innerHTML, /Stabbur under bygging/);
  assert.equal(root.parts.seen.style.width, '25%');
  assert.equal(root.parts.seen.style.left, '0%');
  assert.equal(root.parts.new, null);
  assert.equal(doc.title, 'Focus App · Byen');
  assert.equal(root.listenerCount('click'), 1);
});

test('binder: unchanged snapshot (heartbeat) does not replace markup', () => {
  const { root, view } = setup();
  const s = running(1500000);
  view(s);
  view({ ...s, lastSeen: NOW + 30000 });
  mock.timers.tick(30000);
  view({ ...s, lastSeen: NOW + 30000 });
  assert.equal(root.sets, 1);
});

test('binder: the clock and title tick each second without replacing markup', () => {
  const { root, doc, view } = setup();
  view(running(61000));
  assert.equal(root.parts.clock.textContent, '1:01');
  assert.equal(doc.title, '2 min igjen · Focus App');
  mock.timers.tick(1000);
  assert.equal(root.parts.clock.textContent, '1:00');
  assert.equal(doc.title, '1 min igjen · Focus App');
  mock.timers.tick(1000);
  assert.equal(root.parts.clock.textContent, '0:59');
  assert.equal(doc.title, '59 sek igjen · Focus App');
  mock.timers.tick(120000);
  assert.equal(root.parts.clock.textContent, '0:00');
  assert.equal(doc.title, '0 sek igjen · Focus App');
  assert.equal(root.sets, 1);
});

test('binder: break ticks the title in minutes', () => {
  const { root, doc, view } = setup();
  view(state({ phase: 'break', breakEndsAt: NOW + 192000 }));
  assert.equal(root.parts.clock.textContent, '3:12');
  assert.equal(doc.title, 'Pause · 4 min igjen · Focus App');
  mock.timers.tick(13000);
  assert.equal(root.parts.clock.textContent, '2:59');
  assert.equal(doc.title, 'Pause · 3 min igjen · Focus App');
});

test('binder: phase change replaces markup; missing state empties HUD and resets title', () => {
  const { root, doc, view } = setup();
  view(running(60000));
  view(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 25 }));
  assert.equal(root.sets, 2);
  assert.equal(doc.title, 'Økta er ferdig · Focus App');
  view({});
  assert.equal(root.innerHTML, '');
  assert.equal(doc.title, 'Focus App · Byen');
});

test('binder: click on [data-intent] sends { type }; other clicks send nothing', async () => {
  const { sent, view, root } = setup();
  view(initialState());
  root.click('startSession');
  root.click(null);
  root.click('markSeen');
  root.click('stopSession');
  root.click('chooseBreak');
  await flush();
  assert.deepEqual(sent, [{ type: 'startSession' }, { type: 'stopSession' }, { type: 'chooseBreak' }]);
});

test('binder: rejected reply leaves the markup and logs nothing', async () => {
  const log = mock.fn();
  const { root, view } = setup({ send: () => Promise.resolve({ ok: false, reason: 'wrongPhase' }), log });
  view(initialState());
  const before = root.innerHTML;
  root.click('startSession');
  await flush();
  assert.equal(root.innerHTML, before);
  assert.equal(root.sets, 1);
  assert.equal(log.mock.callCount(), 0);
});

test('binder: a failing send is only logged', async () => {
  const log = mock.fn();
  const { root, view } = setup({ send: () => Promise.reject(new Error('no receiver')), log });
  view(initialState());
  root.click('startSession');
  await flush();
  assert.equal(log.mock.callCount(), 1);
  assert.equal(root.sets, 1);

  const log2 = mock.fn();
  mock.timers.reset();
  const thrown = setup({
    send: () => {
      throw new Error('sync');
    },
    log: log2,
  });
  thrown.view(initialState());
  thrown.root.click('stopSession');
  assert.equal(log2.mock.callCount(), 1);
});

// Story 1.6: three-part bar, running bar, «+N min siden sist»

const segments = (html) => [...html.matchAll(/<div class="(bar-[a-z]+)" data-left="([^"]+)" data-width="([^"]+)"><\/div>/g)].map((m) => [m[1], Number(m[2]), Number(m[3])]);

test('bar: seen white, new gold, in that order, as % of the requirement', () => {
  const html = render(state({}, { minutes: 35, seen: { finishedCount: 0, minutes: 10 } }));
  assert.deepEqual(segments(html), [
    ['bar-seen', 0, (10 / 60) * 100],
    ['bar-new', (10 / 60) * 100, (25 / 60) * 100],
  ]);
  assert.match(html, /aria-valuemax="60" aria-valuenow="35"/);
});

test('idle with new minutes: gold note «+N min siden sist» directly after the bar', () => {
  const html = render(state({}, { minutes: 25 }));
  assert.equal(text(html), 'Stabbur under bygging 25 / 60 min +25 min siden sist Start økt +25 min til stabburet');
  assert.match(html, /<\/div><\/div><p class="gain-note">\+25 min siden sist<\/p>/);
  assert.deepEqual(segments(html), [['bar-new', 0, (25 / 60) * 100]]);
});

test('idle carry-over: new minutes count finished buildings, newOn is capped at the current minutes', () => {
  const s = state({}, { minutes: 15, finished: [1], seen: { finishedCount: 0, minutes: 50 } });
  const model = hudModel(s, NOW);
  assert.equal(model.gainNote, '+25 min siden sist');
  assert.deepEqual(segments(hudHtml(model)), [['bar-new', 0, 25]]);
});

test('the seen argument (visit baseline) wins over the stored seen', () => {
  const s = state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } });
  assert.equal(hudModel(s, NOW).gainNote, null);
  assert.equal(hudModel(s, NOW, { finishedCount: 0, minutes: 0 }).gainNote, '+25 min siden sist');
});

test('first use has no gain note and an empty bar', () => {
  const html = render(initialState());
  assert.doesNotMatch(html, /gain-note|bar-seen|bar-new|bar-pending/);
});

test('running: bar after the figure with the pending session as an outline, clamped to the requirement', () => {
  const s = (minutes) =>
    state(
      { phase: 'running', session: { startedAt: NOW, lengthMin: 25, endsAt: NOW + 60000, resumed: false } },
      { minutes, seen: { finishedCount: 0, minutes } },
    );
  assert.deepEqual(segments(render(s(35))), [
    ['bar-seen', 0, (35 / 60) * 100],
    ['bar-pending', (35 / 60) * 100, (25 / 60) * 100],
  ]);
  assert.deepEqual(segments(render(s(50))), [
    ['bar-seen', 0, (50 / 60) * 100],
    ['bar-pending', (50 / 60) * 100, (10 / 60) * 100],
  ]);
  const html = render(s(35));
  assert.ok(html.indexOf('class="figure') < html.indexOf('class="bar"'));
  assert.ok(html.indexOf('class="bar"') < html.indexOf('class="lead"'));
  assert.equal(hudModel(s(35), NOW).gainNote, null);
});

test('choice keeps its own gain note, not «siden sist»', () => {
  const s = state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 25 });
  assert.equal(hudModel(s, NOW).gainNote, '+25 min til stabburet');
});

function visitDoc(visibilityState = 'visible') {
  return { visibilityState };
}

test('binder: gold bar grows from 0 at visit start, once; the note stays for the visit', () => {
  const doc = visitDoc();
  const visit = createVisit({ doc });
  const { root, view } = setup({ visit });
  view(state({}, { minutes: 25 }));
  const gold = root.parts.new;
  assert.deepEqual(gold.flushes, [{ left: '0%', width: '0%', transition: 'none' }]);
  assert.equal(gold.style.width, `${(25 / 60) * 100}%`);
  assert.equal(gold.style.transition, '');
  assert.match(root.innerHTML, /\+25 min siden sist/);
  // markSeen lands: stored seen catches up, the baseline keeps gold and note for this visit.
  view(state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } }));
  assert.equal(root.sets, 1);
  assert.equal(gold.flushes.length, 1);
  assert.match(root.innerHTML, /\+25 min siden sist/);
  // Next visit: all white, no note.
  doc.visibilityState = 'hidden';
  view(state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } }));
  doc.visibilityState = 'visible';
  visit.begin();
  view(state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } }));
  assert.doesNotMatch(root.innerHTML, /siden sist|bar-new/);
  assert.equal(root.parts.seen.style.width, `${(25 / 60) * 100}%`);
});

test('binder: gold growing within a visit animates from the previously drawn width', () => {
  const visit = createVisit({ doc: visitDoc() });
  const { root, view } = setup({ visit });
  view(state({}, { minutes: 10 }));
  view(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 35 }));
  assert.deepEqual(root.parts.new.flushes, [{ left: '0%', width: `${(10 / 60) * 100}%`, transition: 'none' }]);
  assert.equal(root.parts.new.style.width, `${(35 / 60) * 100}%`);
});

test('binder: reduced motion and hidden tabs set final values only', () => {
  const rm = setup({ visit: createVisit({ doc: visitDoc() }), reducedMotion: () => true });
  rm.view(state({}, { minutes: 25 }));
  assert.deepEqual(rm.root.parts.new.flushes, []);
  assert.equal(rm.root.parts.new.style.width, `${(25 / 60) * 100}%`);
  mock.timers.reset();
  const hidden = setup({ visit: createVisit({ doc: visitDoc('hidden') }) });
  hidden.view(state({}, { minutes: 25 }));
  assert.deepEqual(hidden.root.parts.new.flushes, []);
  assert.match(hidden.root.innerHTML, /\+25 min siden sist/);
});
