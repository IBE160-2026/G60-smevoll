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
  assert.equal(
    text(hudHtml(model)),
    'Stabbur under bygging 0 / 60 min Velg neste bygg Stabbur · 60 min Naust · 120 min Våningshus · 180 min Låve · 240 min Fyr · 300 min Brygge · 360 min Start økt +25 min til stabburet',
  );
});

test('idle uses the current pick', () => {
  assert.equal(
    text(render(state({}, { minutes: 10, pick: 2, finished: [1], seen: { finishedCount: 1, minutes: 10 } }))),
    'Naust under bygging 10 / 120 min Velg neste bygg Stabbur · 60 min Naust · 120 min Våningshus · 180 min Låve · 240 min Fyr · 300 min Brygge · 360 min Start økt +25 min til naustet',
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

test('DOM order: headline, figure, bar, gain note, lead, picker, actions, lock note, note, stop', () => {
  const tags = /<(h1|p class="figure|div class="bar"|p class="gain-note|p class="lead|fieldset class="picker|div class="actions|p class="note lock-note|p class="note"|button type="button" class="btn btn-stop)/g;
  const order = (html) => [...html.matchAll(tags)].map((m) => m.index);
  const unlocked = { finished: [1], minutes: 10, pickLocked: false };
  const locked = { finished: [1], minutes: 10, pickLocked: true };
  const resumed = running(1000);
  resumed.session.resumed = true;
  resumed.progress.real.pickLocked = true;
  for (const s of [
    initialState(),
    running(1000),
    resumed,
    state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }),
    state({ phase: 'break', breakEndsAt: NOW + 1000 }),
    state({}, unlocked),
    state({}, locked),
    state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [1] } }, unlocked),
    state({ phase: 'break', breakEndsAt: NOW + 1000 }, unlocked),
  ]) {
    const idx = order(render(s));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  }
  // The picker sits after the lead and before the actions (D3).
  const html = render(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [1] } }, unlocked));
  assert.ok(html.indexOf('class="lead"') < html.indexOf('class="picker"'));
  assert.ok(html.indexOf('class="picker"') < html.indexOf('class="actions"'));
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
    state({}, { finished: [1], minutes: 10 }),
    state({}, { finished: [1], minutes: 10, pickLocked: true }),
    state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [1] } }, { finished: [1], minutes: 10 }),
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

// A pick radio: value, checked, focus() sets doc.activeElement.
function fakeRadio(doc, value, checked) {
  const radio = {
    value,
    checked,
    focused: 0,
    hasAttribute: (name) => name === 'data-pick',
    focus() {
      radio.focused += 1;
      doc.activeElement = radio;
    },
  };
  return radio;
}

function fakeDom() {
  const listeners = {};
  const doc = { title: 'Focus App · Byen', activeElement: null };
  let html = '';
  let parts = {};
  let radios = [];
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
      // Replacing the markup drops the old elements (and focus with them, like the real DOM).
      if (radios.includes(doc.activeElement)) doc.activeElement = null;
      radios = [...html.matchAll(/<input type="radio" name="pick" value="(\d+)" data-pick( checked)?>/g)].map((m) =>
        fakeRadio(doc, m[1], Boolean(m[2])),
      );
    },
    querySelectorAll(selector) {
      if (selector === '[data-pick]') return radios;
      return [];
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
    // A user pick: the browser checks the radio (and unchecks the rest), then fires change.
    pick(value) {
      const radio = radios.find((r) => r.value === String(value));
      for (const r of radios) r.checked = r === radio;
      for (const fn of listeners.change ?? []) fn({ target: radio });
    },
    change(target) {
      for (const fn of listeners.change ?? []) fn({ target });
    },
    get radios() {
      return radios;
    },
    get parts() {
      return parts;
    },
    listenerCount: (type) => (listeners[type] ?? []).length,
  };
  return { root, doc };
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

// Story 3.2: Byggvelger and the lock note

const PICK_TYPES = [1, 2, 3, 4, 5, 6];
const pickRows = (html) =>
  [...html.matchAll(/<label class="pick-row"><input type="radio" name="pick" value="(\d+)" data-pick( checked)?>(<svg[\s\S]*?<\/svg>)<span class="pick-name">([^<]+)<\/span><span class="pick-min">· (\d+) min<\/span><\/label>/g)]
    .map((m) => ({ type: Number(m[1]), checked: Boolean(m[2]), svg: m[3], name: m[4], min: Number(m[5]) }));
const hasPicker = (html) => html.includes('class="picker"');
const unlockedAfter = (extra = {}) => ({ finished: [2], pick: 2, minutes: 15, pickLocked: false, ...extra });
const choiceState = (progress) => state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [2] } }, progress);
const breakState = (progress) => state({ phase: 'break', breakEndsAt: NOW + 192000 }, progress);

test('AC: idle, finished [2], pick 5, 15 min, unlocked: Fyr under bygging, 15 / 300, +25 min til fyret, Fyr checked', () => {
  const s = state({}, { finished: [2], pick: 5, minutes: 15, pickLocked: false, seen: { finishedCount: 1, minutes: 15 } });
  const model = hudModel(s, NOW);
  const html = hudHtml(model);
  assert.equal(model.headline, 'Fyr under bygging');
  assert.equal(model.figure, '15');
  assert.equal(model.unit, '/ 300 min');
  assert.equal(model.primary.sub, '+25 min til fyret');
  assert.match(html, /aria-valuemax="300" aria-valuenow="15"/);
  assert.deepEqual(pickRows(html).filter((r) => r.checked).map((r) => r.type), [5]);
  assert.equal(model.lock, null);
  assert.doesNotMatch(html, /låst/);
});

test('AC: idle, pickLocked, pick 2: no picker, the lock note names the naust', () => {
  const s = state({}, { finished: [1], pick: 2, minutes: 10, pickLocked: true, seen: { finishedCount: 1, minutes: 10 } });
  const model = hudModel(s, NOW);
  const html = hudHtml(model);
  assert.equal(model.picker, null);
  assert.equal(hasPicker(html), false);
  assert.equal(model.lock, 'Naustet er låst til det står ferdig. Etterpå velger du neste bygg.');
  assert.match(html, /<p class="note lock-note">Naustet er låst til det står ferdig\. Etterpå velger du neste bygg\.<\/p>/);
});

test('picker visibility: shown in idle, choice and break when unlocked after a finish; hidden otherwise', () => {
  assert.equal(hasPicker(render(state({}, unlockedAfter()))), true, 'idle');
  assert.equal(hasPicker(render(choiceState(unlockedAfter()))), true, 'choice');
  assert.equal(hasPicker(render(breakState(unlockedAfter()))), true, 'break');
  // First use, and idle with minutes but nothing finished.
  assert.equal(hasPicker(render(initialState())), false, 'first use');
  assert.equal(hasPicker(render(state({}, { minutes: 20 }))), false, 'nothing finished');
  // Running, even if unlocked.
  const run = running(60000);
  Object.assign(run.progress.real, unlockedAfter());
  assert.equal(hasPicker(render(run)), false, 'running unlocked');
  Object.assign(run.progress.real, { pickLocked: true });
  assert.equal(hasPicker(render(run)), false, 'running locked');
  // Locked in idle, choice and break.
  for (const s of [state({}, unlockedAfter({ pickLocked: true })), choiceState(unlockedAfter({ pickLocked: true })), breakState(unlockedAfter({ pickLocked: true }))]) {
    assert.equal(hasPicker(render(s)), false, s.phase);
  }
  // pickLocked must be exactly false.
  assert.equal(hasPicker(render(state({}, unlockedAfter({ pickLocked: undefined })))), false, 'missing lock flag');
});

test('picker markup: fieldset with the legend, six rows in availableTypes order, 56px thumbnails, names and minutes', () => {
  const html = render(state({}, unlockedAfter({ pick: 3 })));
  assert.match(html, /<fieldset class="picker"><legend>Velg neste bygg<\/legend><label class="pick-row">/);
  const rows = pickRows(html);
  assert.deepEqual(rows.map((r) => r.type), PICK_TYPES);
  assert.deepEqual(rows.map((r) => r.name), ['Stabbur', 'Naust', 'Våningshus', 'Låve', 'Fyr', 'Brygge']);
  assert.deepEqual(rows.map((r) => r.min), [60, 120, 180, 240, 300, 360]);
  for (const r of rows) {
    assert.match(r.svg, /width="56" height="56" aria-hidden="true" focusable="false"/);
    assert.match(r.svg, /<polygon/);
  }
  assert.deepEqual(rows.map((r) => r.checked), [false, false, true, false, false, false]);
  assert.equal((html.match(/ checked/g) ?? []).length, 1);
  assert.equal((html.match(/<label class="pick-row">/g) ?? []).length, 6);
  assert.doesNotMatch(html, /\sstyle=/);
});

test('the checked row follows the stored pick, and the figure, bar and primary follow it too', () => {
  for (const pick of PICK_TYPES) {
    const s = choiceState(unlockedAfter({ pick }));
    const html = render(s);
    assert.deepEqual(pickRows(html).filter((r) => r.checked).map((r) => r.type), [pick]);
  }
  const fyr = text(render(choiceState(unlockedAfter({ pick: 5 }))));
  // Story 3.3: the finished state has no figure (D1); the primary sub-line names the new pick.
  assert.match(fyr, /^Bygg ferdig, velg neste /);
  assert.match(fyr, /Ny økt \+25 min til fyret Ta pause · 5 min /);
  assert.match(text(render(state({}, unlockedAfter({ pick: 5 })))), /^Fyr under bygging 15 \/ 300 min /);
  assert.match(text(render(breakState(unlockedAfter({ pick: 6 })))), /Start økt nå \+25 min til brygga$/);
});

test('lock note: every state but first use when locked, with the definite capitalised name', () => {
  const expected = (name) => `${name} er låst til det står ferdig. Etterpå velger du neste bygg.`;
  const run = running(60000);
  run.progress.real.pickLocked = true;
  run.progress.real.pick = 4;
  assert.equal(hudModel(run, NOW).lock, expected('Låven'));
  assert.match(text(render(run)), /Låven er låst til det står ferdig\. Etterpå velger du neste bygg\. Stopp økt$/);
  // Choice and break after a session that did not finish a building.
  assert.equal(hudModel(choiceState({ minutes: 50, pick: 3, pickLocked: true }), NOW).lock, expected('Våningshuset'));
  assert.equal(hudModel(breakState({ minutes: 50, pick: 6, pickLocked: true }), NOW).lock, expected('Brygga'));
  assert.equal(hudModel(state({}, { minutes: 5, pick: 1, pickLocked: true }), NOW).lock, expected('Stabburet'));
  // First use (stopped before any minutes): no lock note.
  const first = state({}, { pickLocked: true });
  assert.equal(hudModel(first, NOW).phase, 'firstUse');
  assert.equal(hudModel(first, NOW).lock, null);
  assert.doesNotMatch(render(first), /låst/);
  // Unlocked: no lock note.
  assert.equal(hudModel(state({}, unlockedAfter()), NOW).lock, null);
});

test('binder: a pick change sends pickBuilding with a numeric buildingType', async () => {
  const { root, sent, view } = setup();
  view(state({}, unlockedAfter()));
  assert.equal(root.listenerCount('change'), 1);
  root.pick(5);
  await flush();
  assert.deepEqual(sent, [{ type: 'pickBuilding', buildingType: 5 }]);
});

test('binder: a change on anything but a pick radio sends nothing', async () => {
  const { root, sent, view } = setup();
  view(state({}, unlockedAfter()));
  root.change({ hasAttribute: () => false, value: '3' });
  root.change(undefined);
  await flush();
  assert.deepEqual(sent, []);
});

test('binder: a rejected pick puts every radio back to the stored pick, without logging', async () => {
  const log = mock.fn();
  const { root, view } = setup({ send: () => Promise.resolve({ ok: false, reason: 'wrongPhase' }), log });
  view(state({}, unlockedAfter({ pick: 2 })));
  root.pick(4);
  assert.deepEqual(root.radios.map((r) => r.checked), [false, false, false, true, false, false]);
  await flush();
  assert.deepEqual(root.radios.map((r) => r.checked), [false, true, false, false, false, false]);
  assert.equal(log.mock.callCount(), 0);
  assert.equal(root.sets, 1);
});

test('binder: a failing or throwing pick send resyncs the radios and is logged', async () => {
  const log = mock.fn();
  const { root, view } = setup({ send: () => Promise.reject(new Error('no receiver')), log });
  view(state({}, unlockedAfter({ pick: 2 })));
  root.pick(6);
  await flush();
  assert.deepEqual(root.radios.map((r) => r.checked), [false, true, false, false, false, false]);
  assert.equal(log.mock.callCount(), 1);

  mock.timers.reset();
  const log2 = mock.fn();
  const thrown = setup({
    send: () => {
      throw new Error('sync');
    },
    log: log2,
  });
  thrown.view(state({}, unlockedAfter({ pick: 3 })));
  thrown.root.pick(1);
  assert.deepEqual(thrown.root.radios.map((r) => r.checked), [false, false, true, false, false, false]);
  assert.equal(log2.mock.callCount(), 1);
});

test('binder: an accepted pick re-renders from storage and keeps keyboard focus on the checked radio', async () => {
  const { root, doc, view } = setup();
  view(state({}, unlockedAfter({ pick: 2 })));
  root.radios[1].focus();
  root.pick(3);
  root.radios[2].focus(); // arrow keys move focus with the check
  await flush();
  view(state({}, unlockedAfter({ pick: 3 })));
  assert.equal(root.sets, 2);
  const checked = root.radios.find((r) => r.checked);
  assert.equal(checked.value, '3');
  assert.equal(doc.activeElement, checked);
  assert.equal(checked.focused, 1);
});

test('binder: without focus on a pick radio, a re-render moves no focus', () => {
  const { root, doc, view } = setup();
  const other = { hasAttribute: () => false };
  doc.activeElement = other;
  view(state({}, unlockedAfter({ pick: 2 })));
  view(state({}, unlockedAfter({ pick: 3 })));
  assert.equal(doc.activeElement, other);
  assert.ok(root.radios.every((r) => r.focused === 0));
});

test('binder D5: a pick change draws the gold bar width at once, without growing it', () => {
  const visit = createVisit({ doc: visitDoc() });
  const { root, view } = setup({ visit });
  // Visit start: 15 new minutes on the naust grow in once.
  view(state({}, unlockedAfter({ pick: 2, seen: { finishedCount: 1, minutes: 0 } })));
  assert.equal(root.parts.new.flushes.length, 1);
  // Pick Stabbur: 15 / 60 is a wider gold part, drawn at its final width.
  view(state({}, unlockedAfter({ pick: 1, seen: { finishedCount: 1, minutes: 0 } })));
  assert.equal(root.sets, 2);
  assert.deepEqual(root.parts.new.flushes, []);
  assert.equal(root.parts.new.style.width, '25%');
  // Growth after that (same pick) animates from the drawn width again.
  view(state({}, unlockedAfter({ pick: 1, minutes: 30, seen: { finishedCount: 1, minutes: 0 } })));
  assert.deepEqual(root.parts.new.flushes, [{ left: '0%', width: '25%', transition: 'none' }]);
  assert.equal(root.parts.new.style.width, '50%');
});

test('binder: a rejected pick also moves focus from the rejected radio back to the stored one', async () => {
  const { root, doc, view } = setup({ send: () => Promise.resolve({ ok: false, reason: 'wrongPhase' }) });
  view(state({}, unlockedAfter({ pick: 2 })));
  root.radios[3].focus(); // arrow key to Låve: focus and check move together
  root.pick(4);
  await flush();
  assert.equal(root.radios.find((r) => r.checked).value, '2');
  assert.equal(doc.activeElement, root.radios[1]);
});

test('binder: a rejected pick without focus in the picker moves no focus', async () => {
  const { root, doc, view } = setup({ send: () => Promise.resolve({ ok: false, reason: 'wrongPhase' }) });
  view(state({}, unlockedAfter({ pick: 2 })));
  root.pick(4);
  await flush();
  assert.equal(doc.activeElement, null);
  assert.ok(root.radios.every((r) => r.focused === 0));
});

test('lock note during the first session ever: running, nothing finished, locked; no picker', () => {
  const s = running(60000);
  Object.assign(s.progress.real, { finished: [], minutes: 0, pick: 1, pickLocked: true });
  const model = hudModel(s, NOW);
  assert.equal(model.picker, null);
  assert.equal(model.lock, 'Stabburet er låst til det står ferdig. Etterpå velger du neste bygg.');
  const html = hudHtml(model);
  assert.equal(hasPicker(html), false);
  assert.match(html, /<p class="note lock-note">Stabburet er låst til det står ferdig\. Etterpå velger du neste bygg\.<\/p>/);
});

// Story 3.3: the «Building finished» state.

const finishedState = (finishedTypes, progress = {}) =>
  state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes } }, unlockedAfter(progress));

test('AC: choice, finished [2], pick 2, 15 min, lastChoice {25,[2]}: finished HUD with the reminder note last', () => {
  const model = hudModel(finishedState([2]), NOW);
  const html = hudHtml(model);
  assert.equal(model.phase, 'finished');
  assert.equal(model.headline, 'Bygg ferdig, velg neste');
  assert.equal(model.lead, 'Det har fått plass på øya. 15 minutter gikk videre til neste bygg.');
  assert.deepEqual(pickRows(html).filter((r) => r.checked).map((r) => r.type), [2]);
  assert.equal(model.primary.label, 'Ny økt');
  assert.equal(model.primary.sub, '+25 min til naustet');
  assert.deepEqual(model.secondary, { label: 'Ta pause · 5 min', intent: 'chooseBreak' });
  assert.equal(model.note, 'Blokkerte sider viser en påminnelse til du har valgt.');
  assert.deepEqual(intents(html), ['startSession', 'chooseBreak']);
  assert.match(html, /<\/div><p class="note">Blokkerte sider viser en påminnelse til du har valgt\.<\/p>$/);
  assert.equal(
    text(html),
    'Bygg ferdig, velg neste Det har fått plass på øya. 15 minutter gikk videre til neste bygg. Velg neste bygg '
      + 'Stabbur · 60 min Naust · 120 min Våningshus · 180 min Låve · 240 min Fyr · 300 min Brygge · 360 min '
      + 'Ny økt +25 min til naustet Ta pause · 5 min Blokkerte sider viser en påminnelse til du har valgt.',
  );
});

test('finished state D1: no figure, bar or gain note; the reminder is not the lead (D2)', () => {
  const model = hudModel(finishedState([2]), NOW);
  assert.equal(model.figure, null);
  assert.equal(model.bar, null);
  assert.equal(model.gainNote, null);
  const html = hudHtml(model);
  assert.doesNotMatch(html, /class="figure|class="bar"|gain-note|progressbar/);
  assert.doesNotMatch(model.lead, /påminnelse/);
});

test('finished state order: headline, lead, picker, actions, note', () => {
  const html = render(finishedState([2]));
  const idx = ['<h1', 'class="lead"', 'class="picker"', 'class="actions"', '<p class="note">'].map((t) => html.indexOf(t));
  assert.ok(idx.every((i) => i >= 0));
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
});

test('finished state: several buildings are named with indefinite names', () => {
  assert.equal(hudModel(finishedState([1, 1], { finished: [1, 1], pick: 1 }), NOW).headline, '2 bygg står ferdig: stabbur og stabbur');
  assert.equal(
    hudModel(finishedState([1, 2, 1], { finished: [1, 2, 1], pick: 1 }), NOW).headline,
    '3 bygg står ferdig: stabbur, naust og stabbur',
  );
});

test('finished state carry-over line: N minutter, 1 minutt, and only the first sentence for 0', () => {
  assert.equal(hudModel(finishedState([2], { minutes: 15 }), NOW).lead, 'Det har fått plass på øya. 15 minutter gikk videre til neste bygg.');
  assert.equal(hudModel(finishedState([2], { minutes: 1 }), NOW).lead, 'Det har fått plass på øya. 1 minutt gikk videre til neste bygg.');
  assert.equal(hudModel(finishedState([2], { minutes: 0 }), NOW).lead, 'Det har fått plass på øya.');
});

test('finished state follows settings: L and B in the actions', () => {
  const s = finishedState([2]);
  s.settings.lengthMin = 40;
  s.settings.breakMin = 10;
  const model = hudModel(s, NOW);
  assert.equal(model.primary.sub, '+40 min til naustet');
  assert.equal(model.secondary.label, 'Ta pause · 10 min');
});

test('choice without finished types keeps «Økta er ferdig»: [], missing, lastChoice null', () => {
  for (const lastChoice of [{ gainMin: 25, finishedTypes: [] }, { gainMin: 25 }, null]) {
    const model = hudModel(state({ phase: 'choice', lastChoice }, { minutes: 25 }), NOW);
    assert.equal(model.phase, 'choice');
    assert.equal(model.headline, 'Økta er ferdig');
    assert.equal(model.lead, 'Blokkerte sider viser en påminnelse til du har valgt.');
  }
});

test('break and idle keep the picker while unlocked after a finish', () => {
  for (const s of [breakState(unlockedAfter({ pick: 4 })), state({}, unlockedAfter({ pick: 4 }))]) {
    const html = render(s);
    assert.equal(hasPicker(html), true, s.phase);
    assert.deepEqual(pickRows(html).filter((r) => r.checked).map((r) => r.type), [4]);
  }
});

test('AC: idle after unseen finishes [1,1], 15 min, seen {0, 50}: bar gold is all 15, «+85 min siden sist»', () => {
  const s = state({}, { finished: [1, 1], pick: 1, minutes: 15, pickLocked: false, seen: { finishedCount: 0, minutes: 50 } });
  const model = hudModel(s, NOW);
  assert.equal(model.gainNote, '+85 min siden sist');
  assert.deepEqual(segments(hudHtml(model)), [['bar-new', 0, 25]]);
});

test('Story 4.1: changed lengths show in idle and choice labels; a running HUD keeps the session length', () => {
  const idle = state({}, { minutes: 25 });
  idle.settings.lengthMin = 45;
  assert.match(text(render(idle)), /Start økt \+45 min til stabburet/);
  const choice = state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 25 });
  choice.settings.lengthMin = 45;
  choice.settings.breakMin = 10;
  assert.match(text(render(choice)), /Ny økt \+45 min til stabburet Ta pause · 10 min/);
  const before = running(600000);
  const after = running(600000);
  after.settings.lengthMin = 45;
  assert.equal(render(after), render(before));
});
