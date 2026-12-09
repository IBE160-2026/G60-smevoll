// Story 1.6: Byen's island binder (pages/app/islandView.js) and the per-visit seen baseline (pages/app/visit.js).
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { summaryHtml, createIslandView } from '../extension/pages/app/islandView.js';
import { createVisit } from '../extension/pages/app/visit.js';
import { initialState } from '../extension/core/state.js';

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

// Fake element: records style values at each flush (getBoundingClientRect).
function fakeEl(attrs) {
  const el = {
    style: {},
    flushes: [],
    getAttribute: (n) => attrs[n] ?? null,
    getBoundingClientRect() {
      el.flushes.push({ ...el.style });
      return {};
    },
  };
  return el;
}

function fakeRoot() {
  let html = '';
  let parts = {};
  return {
    sets: 0,
    clientWidth: 1440,
    clientHeight: 800,
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      html = value;
      this.sets += 1;
      const lift = html.match(/class="build-site lift" data-x="([^"]+)" data-y="([^"]+)"/);
      const gain = html.match(/class="ring-new ring-gain" data-len="([^"]+)"/);
      parts = {
        svg: html.startsWith('<svg') ? { querySelector: (s) => ({ '.lift': parts.lift, '.ring-gain': parts.gain })[s] ?? null } : null,
        lift: lift ? fakeEl({ 'data-x': lift[1], 'data-y': lift[2] }) : null,
        gain: gain ? fakeEl({ 'data-len': gain[1] }) : null,
      };
    },
    querySelector(selector) {
      return selector === 'svg' ? parts.svg : null;
    },
    get parts() {
      return parts;
    },
  };
}

function setup({ visibility = 'visible', reducedMotion = false, send = () => Promise.resolve({ ok: true }), log } = {}) {
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = { visibilityState: visibility };
  const visit = createVisit({ doc });
  const root = fakeRoot();
  const summaryRoot = { innerHTML: '' };
  const sent = [];
  const view = createIslandView({
    root,
    summaryRoot,
    doc,
    send: (message) => {
      sent.push(message);
      return send(message);
    },
    visit,
    reducedMotion,
    log,
  });
  return { doc, visit, root, summaryRoot, sent, view };
}

const text = (html) => html.replace(/<[^>]+>/g, '');
const goldArc = (html) => html.match(/<circle class="ring-new[^>]*>/)?.[0] ?? null;

// Summary

test('summary: empty island and with finished buildings', () => {
  assert.equal(summaryHtml(initialState()), 'Øya er tom. Første bygg kommer etter 60 fokusminutter.');
  const html = summaryHtml(state({}, { finished: [1], minutes: 15 }));
  assert.equal(html, '<strong>1 bygg</strong> på øya · 75 fokusminutter');
  assert.equal(text(html), '1 bygg på øya · 75 fokusminutter');
  assert.equal(summaryHtml({}), '');
  assert.equal(summaryHtml({ phase: 'idle' }), '');
  assert.equal(summaryHtml(undefined), '');
});

// I/O matrix

test('first use: empty island, summary, no gold, no note, no markSeen', () => {
  const { root, summaryRoot, sent, view } = setup();
  view(initialState());
  assert.match(root.innerHTML, /<title id="island-alt">Øya er tom\. Stabbur under bygging, 0 av 60 min\.<\/title>/);
  assert.equal(summaryRoot.innerHTML, 'Øya er tom. Første bygg kommer etter 60 fokusminutter.');
  assert.doesNotMatch(root.innerHTML, /class="solid"|ring-seen|ring-new/);
  mock.timers.tick(5000);
  assert.deepEqual(sent, []);
});

test('one session seen later: gold arc grows in, markSeen {0,25} after 1900 ms', () => {
  const { root, sent, view } = setup();
  view(state({}, { minutes: 25 }));
  assert.match(goldArc(root.innerHTML), /stroke-dasharray="41\.667 58\.333"/);
  assert.deepEqual(root.parts.gain.flushes, [{ transition: 'none', strokeDasharray: '0 100' }]);
  assert.equal(root.parts.gain.style.strokeDasharray, '41.667 58.333');
  assert.deepEqual(root.parts.lift.flushes, [{ transition: 'none', transform: 'translate(0px, 0px)' }]);
  assert.equal(root.parts.lift.style.transform, 'translate(0px, -14px)');
  mock.timers.tick(1899);
  assert.deepEqual(sent, []);
  mock.timers.tick(1);
  assert.deepEqual(sent, [{ type: 'markSeen', finishedCount: 0, minutes: 25 }]);
});

test('heartbeat snapshots neither rebuild the island nor restart the markSeen timer', () => {
  const { root, sent, view } = setup();
  const s = state({}, { minutes: 25 });
  view(s);
  mock.timers.tick(1000);
  view({ ...s, lastSeen: 123 });
  assert.equal(root.sets, 1);
  mock.timers.tick(900);
  assert.equal(sent.length, 1);
});

test('same visit after markSeen lands: gold stays, no second send', () => {
  const { root, sent, view } = setup();
  view(state({}, { minutes: 25 }));
  mock.timers.tick(1900);
  view(state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } }));
  assert.ok(goldArc(root.innerHTML));
  // A heartbeat before storage catches up does not send again either.
  view(state({ lastSeen: 1 }, { minutes: 25 }));
  mock.timers.tick(5000);
  assert.equal(sent.length, 1);
});

test('next visit: hidden → visible with seen {0,25} draws all white, no send', () => {
  const { doc, visit, root, sent, view } = setup();
  view(state({}, { minutes: 25 }));
  mock.timers.tick(1900);
  const after = state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } });
  doc.visibilityState = 'hidden';
  view(after);
  doc.visibilityState = 'visible';
  visit.begin();
  view(after);
  assert.equal(goldArc(root.innerHTML), null);
  assert.match(root.innerHTML, /<circle class="ring-seen"[^>]*stroke-dasharray="41\.667 58\.333"/);
  assert.deepEqual(root.parts.lift.flushes.length, 1); // the tile lifts again on the new visit
  mock.timers.tick(5000);
  assert.equal(sent.length, 1);
});

test('carry-over: finished [1], minutes 15, seen {0,50}: gold 15 from 0, no white, summary and alt', () => {
  const { root, summaryRoot, sent, view } = setup();
  view(state({}, { finished: [1], minutes: 15, seen: { finishedCount: 0, minutes: 50 } }));
  assert.match(goldArc(root.innerHTML), /stroke-dasharray="25 75" stroke-dashoffset="0"/);
  assert.doesNotMatch(root.innerHTML, /ring-seen/);
  assert.equal(text(summaryRoot.innerHTML), '1 bygg på øya · 75 fokusminutter');
  assert.match(root.innerHTML, /1 bygg på øya: stabbur\. Stabbur under bygging, 15 av 60 min\./);
  mock.timers.tick(1900);
  assert.deepEqual(sent, [{ type: 'markSeen', finishedCount: 1, minutes: 15 }]);
});

test('running: pending 25 min as a 3px arc, clamped to the requirement', () => {
  const { root, view } = setup();
  const running = (minutes) =>
    state({ phase: 'running', session: { startedAt: 0, lengthMin: 25, endsAt: 1, resumed: false } }, { minutes, seen: { finishedCount: 0, minutes } });
  view(running(35));
  assert.match(root.innerHTML, /<circle class="ring-pending"[^>]*stroke-width="3"[^>]*stroke-dasharray="41\.667 58\.333" stroke-dashoffset="-58\.333"/);
  view(running(50));
  assert.match(root.innerHTML, /<circle class="ring-pending"[^>]*stroke-dasharray="16\.667 83\.333" stroke-dashoffset="-83\.333"/);
});

test('hidden: draws with the stored seen, never sends, cancels a pending timer on hide', () => {
  const { doc, sent, root, view } = setup({ visibility: 'hidden' });
  view(state({}, { minutes: 25 }));
  assert.ok(goldArc(root.innerHTML));
  assert.deepEqual(root.parts.lift.flushes, []);
  assert.deepEqual(root.parts.gain.flushes, []);
  mock.timers.tick(5000);
  assert.deepEqual(sent, []);

  doc.visibilityState = 'visible';
  view(state({}, { minutes: 25 }));
  mock.timers.tick(1000);
  doc.visibilityState = 'hidden';
  view(state({}, { minutes: 25 }));
  mock.timers.tick(5000);
  assert.deepEqual(sent, []);
});

test('the timer re-checks visibility when it fires', () => {
  const { doc, sent, view } = setup();
  view(state({}, { minutes: 25 }));
  doc.visibilityState = 'hidden'; // no redraw happened
  mock.timers.tick(1900);
  assert.deepEqual(sent, []);
});

test('values changing before the timer fires reschedule with the new values', () => {
  const { sent, view } = setup();
  view(state({}, { minutes: 25 }));
  mock.timers.tick(1000);
  view(state({}, { minutes: 50 }));
  mock.timers.tick(1000);
  assert.deepEqual(sent, []);
  mock.timers.tick(900);
  assert.deepEqual(sent, [{ type: 'markSeen', finishedCount: 0, minutes: 50 }]);
});

test('gold growing within a visit animates from the previously drawn length', () => {
  const { root, view } = setup();
  view(state({}, { minutes: 10 }));
  view(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { minutes: 35 }));
  assert.equal(root.parts.gain.flushes.length, 1);
  const [start] = root.parts.gain.flushes;
  assert.equal(start.transition, 'none');
  assert.ok(Math.abs(Number(start.strokeDasharray.split(' ')[0]) - (10 / 60) * 100) < 0.01);
  assert.equal(root.parts.lift.flushes.length, 0); // lift only on the first draw of a visit
});

test('reduced motion: no lift/ring-gain classes, no animation, markSeen sent at once', () => {
  const { root, sent, view } = setup({ reducedMotion: () => true });
  view(state({}, { minutes: 25 }));
  assert.doesNotMatch(root.innerHTML, /build-site lift|ring-gain/);
  assert.equal(root.parts.lift, null);
  assert.equal(root.parts.gain, null);
  assert.deepEqual(sent, [{ type: 'markSeen', finishedCount: 0, minutes: 25 }]);
  view(state({ lastSeen: 1 }, { minutes: 25 }));
  assert.equal(sent.length, 1);
});

test('20 finished: 21 distinct slots, none on [2,1]', () => {
  const { root, view } = setup();
  view(state({}, { finished: Array(20).fill(1), minutes: 0, seen: { finishedCount: 20, minutes: 0 } }));
  assert.equal((root.innerHTML.match(/<g class="building"/g) ?? []).length, 20);
  assert.match(root.innerHTML, /20 bygg på øya: /);
});

test('missing state empties #island and #summary', () => {
  const { root, summaryRoot, sent, view } = setup();
  view(state({}, { minutes: 25 }));
  view({});
  assert.equal(root.innerHTML, '');
  assert.equal(summaryRoot.innerHTML, '');
  view({ progress: initialState().progress });
  assert.equal(root.innerHTML, '');
  mock.timers.tick(5000);
  assert.deepEqual(sent, []);
});

test('send failure is only logged', async () => {
  const log = mock.fn();
  const { view } = setup({ send: () => Promise.reject(new Error('no receiver')), log });
  view(state({}, { minutes: 25 }));
  mock.timers.tick(1900);
  await flush();
  assert.equal(log.mock.callCount(), 1);
});

test('a rejected send or an ok:false reply allows a retry in the same visit', async () => {
  const replies = [Promise.reject(new Error('no receiver')), Promise.resolve({ ok: false, reason: 'invalidPayload' }), Promise.resolve({ ok: true })];
  const log = mock.fn();
  const { sent, view } = setup({ send: () => replies.shift(), log });
  const s = state({}, { minutes: 25 });
  view(s);
  mock.timers.tick(1900);
  await flush();
  assert.equal(sent.length, 1);
  assert.equal(log.mock.callCount(), 1);
  view({ ...s, lastSeen: 1 });
  mock.timers.tick(1900);
  await flush();
  assert.equal(sent.length, 2);
  view({ ...s, lastSeen: 2 });
  mock.timers.tick(1900);
  await flush();
  assert.equal(sent.length, 3);
  view({ ...s, lastSeen: 3 });
  mock.timers.tick(5000);
  await flush();
  assert.equal(sent.length, 3); // accepted: no further sends while storage catches up
  assert.deepEqual(sent[2], { type: 'markSeen', finishedCount: 0, minutes: 25 });
});

test('size changes rebuild the markup with the new viewBox, without a second lift', () => {
  const { root, view } = setup();
  const s = state({}, { minutes: 25 });
  view(s);
  root.clientWidth = 800;
  root.clientHeight = 440;
  view(s);
  assert.equal(root.sets, 2);
  assert.match(root.innerHTML, /viewBox="0 0 800 440"/);
  assert.equal(root.parts.lift.flushes.length, 0);
  assert.equal(root.parts.gain.flushes.length, 0);
});

// visit.js

test('visit: baseline captured at the first visible render, kept for the visit, per mode', () => {
  const doc = { visibilityState: 'visible' };
  const visit = createVisit({ doc });
  const a = state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 0 } });
  assert.deepEqual(visit.seenFor(a), { finishedCount: 0, minutes: 0 });
  assert.equal(visit.id(), 1);
  const b = state({}, { minutes: 25, seen: { finishedCount: 0, minutes: 25 } });
  assert.deepEqual(visit.seenFor(b), { finishedCount: 0, minutes: 0 });
  const demo = { ...b, activeMode: 'demo', progress: { ...b.progress, demo: { ...b.progress.real, seen: { finishedCount: 0, minutes: 7 } } } };
  assert.deepEqual(visit.seenFor(demo), { finishedCount: 0, minutes: 7 });
  doc.visibilityState = 'hidden';
  assert.deepEqual(visit.seenFor(b), { finishedCount: 0, minutes: 25 });
  doc.visibilityState = 'visible';
  assert.deepEqual(visit.seenFor(b), { finishedCount: 0, minutes: 25 });
  assert.equal(visit.id(), 2);
  visit.begin();
  assert.equal(visit.id(), 3);
  assert.equal(visit.visible(), true);
});

test('visit: a snapshot without progress does not fix the baseline', () => {
  const visit = createVisit({ doc: { visibilityState: 'visible' } });
  assert.equal(visit.seenFor({}), undefined);
  assert.deepEqual(visit.seenFor(state({}, { seen: { finishedCount: 0, minutes: 5 }, minutes: 5 })), { finishedCount: 0, minutes: 5 });
});

// Story 3.2 (D5): a pick change moves the lifted tile and ring at once, with no gold growth.

test('a pick change redraws the island with the new pick and does not animate the gold arc', () => {
  const { root, view } = setup();
  const progress = (pick) => ({ finished: [2], pick, minutes: 15, pickLocked: false, seen: { finishedCount: 1, minutes: 0 } });
  view(state({}, progress(2)));
  assert.equal(root.parts.gain.flushes.length, 1); // visit start: the gold grows in once
  // Stabbur: 15 / 60 = 25 %, wider than 12.5 % for the naust, but drawn at once.
  view(state({}, progress(1)));
  assert.equal(root.sets, 2);
  assert.match(goldArc(root.innerHTML), /stroke-dasharray="25 75"/);
  assert.match(root.innerHTML, /Stabbur under bygging, 15 av 60 min\./);
  assert.deepEqual(root.parts.gain.flushes, []);
  assert.deepEqual(root.parts.lift.flushes, []);
  // Fyr: 5 %, narrower: still no animation.
  view(state({}, progress(5)));
  assert.deepEqual(root.parts.gain.flushes, []);
  assert.match(root.innerHTML, /Fyr under bygging, 15 av 300 min\./);
  // Growth with the same pick afterwards animates from the drawn width again.
  view(state({ phase: 'choice', lastChoice: { gainMin: 25, finishedTypes: [] } }, { ...progress(5), minutes: 40 }));
  assert.deepEqual(root.parts.gain.flushes, [{ transition: 'none', strokeDasharray: '5 95' }]);
});
