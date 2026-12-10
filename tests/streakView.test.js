// Story 3.4: the top-bar streak view (pages/app/streak.js): text, plural, missing state, active mode,
// and the redraw at local midnight (TZ Europe/Oslo from setup.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/core/state.js';
import { streakHtml, streakFor, msToNextMidnight, createStreakView } from '../extension/pages/app/streak.js';

const textOf = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// 2026-03-10 12:00 Oslo (CET).
const NOON = Date.UTC(2026, 2, 10, 11, 0);

function snapshotWith(dates, mode = 'real') {
  const s = initialState();
  s.activeMode = mode;
  s.progress[mode].streakDates = dates;
  return s;
}

function fakeTimers() {
  const timers = [];
  return {
    timers,
    setTimer: (fn, ms) => {
      const t = { fn, ms, cleared: false };
      timers.push(t);
      return t;
    },
    clearTimer: (t) => {
      t.cleared = true;
    },
    live: () => timers.filter((t) => !t.cleared && !t.fired),
    fire(t) {
      t.fired = true;
      t.fn();
    },
  };
}

test('streakHtml: figure and label, plural «dager», singular «1 dag»', () => {
  assert.equal(streakHtml(0), '<strong class="streak-figure">0</strong> <span class="streak-label">dager på rad</span>');
  assert.equal(textOf(streakHtml(1)), '1 dag på rad');
  assert.equal(textOf(streakHtml(6)), '6 dager på rad');
  assert.doesNotMatch(streakHtml(6), /tabindex|button|href|onclick|gold/);
});

test('streakFor: first use → 0; today and yesterday; demo reads its own progress', () => {
  assert.equal(streakFor(initialState(), NOON), 0);
  assert.equal(streakFor(snapshotWith(['2026-03-09', '2026-03-10']), NOON), 2);
  assert.equal(streakFor(snapshotWith(['2026-03-09']), NOON), 1);
  const demo = snapshotWith([], 'demo');
  demo.progress.real.streakDates = ['2026-03-10'];
  assert.equal(streakFor(demo, NOON), 0);
  const noMode = snapshotWith(['2026-03-10']);
  delete noMode.activeMode;
  assert.equal(streakFor(noMode, NOON), 1);
});

test('streakFor: missing progress → null (D2); missing streakDates → 0', () => {
  assert.equal(streakFor(null, NOON), null);
  assert.equal(streakFor({}, NOON), null);
  assert.equal(streakFor({ activeMode: 'real', progress: {} }, NOON), null);
  const s = initialState();
  delete s.progress.real.streakDates;
  assert.equal(streakFor(s, NOON), 0);
});

test('msToNextMidnight: local midnight, 23 h on the spring DST day and 25 h in autumn', () => {
  assert.equal(msToNextMidnight(NOON), 12 * 3600e3);
  // Oslo midnight 2026-03-29 = 2026-03-28 23:00 UTC; the next is 2026-03-29 22:00 UTC.
  assert.equal(msToNextMidnight(Date.UTC(2026, 2, 28, 23, 0)), 23 * 3600e3);
  // Oslo midnight 2026-10-25 = 2026-10-24 22:00 UTC; the next is 2026-10-25 23:00 UTC.
  assert.equal(msToNextMidnight(Date.UTC(2026, 9, 24, 22, 0)), 25 * 3600e3);
  assert.equal(msToNextMidnight(Date.UTC(2026, 2, 10, 22, 59, 59)), 1000);
});

test('the view renders on each snapshot and skips an unchanged write', () => {
  const t = fakeTimers();
  let writes = 0;
  let html = '';
  const root = {
    get innerHTML() {
      return html;
    },
    set innerHTML(v) {
      writes += 1;
      html = v;
    },
  };
  const view = createStreakView({ root, now: () => NOON, setTimer: t.setTimer, clearTimer: t.clearTimer });
  view(initialState());
  assert.equal(textOf(root.innerHTML), '0 dager på rad');
  view(initialState());
  assert.equal(writes, 1);
  view(snapshotWith(['2026-03-10'])); // a completion added today (storage.onChanged)
  assert.equal(textOf(root.innerHTML), '1 dag på rad');
  view(null);
  assert.equal(root.innerHTML, '');
  assert.equal(t.live().length, 1, 'one midnight timer at a time');
});

test('local midnight redraws without a new snapshot: 1 stays 1 the first night, 0 after a day with none', () => {
  const t = fakeTimers();
  let clock = NOON;
  const root = { innerHTML: '' };
  const view = createStreakView({ root, now: () => clock, setTimer: t.setTimer, clearTimer: t.clearTimer });
  view(snapshotWith(['2026-03-10']));
  assert.equal(textOf(root.innerHTML), '1 dag på rad');
  // Fires each timer at the clock it asked for until the clock reaches `until`.
  function runUntil(until) {
    while (clock < until) {
      const [timer] = t.live();
      assert.ok(timer.ms > 0 && timer.ms <= 60000, 'the date is re-checked at least once a minute');
      clock += timer.ms;
      t.fire(timer);
    }
  }

  runUntil(Date.UTC(2026, 2, 10, 22, 59, 30)); // 23:59:30 Oslo
  assert.equal(textOf(root.innerHTML), '1 dag på rad');
  runUntil(Date.UTC(2026, 2, 10, 23, 0, 1)); // 2026-03-11 00:00:01
  assert.equal(textOf(root.innerHTML), '1 dag på rad');
  runUntil(Date.UTC(2026, 2, 11, 23, 0, 1)); // 2026-03-12 00:00:01
  assert.equal(textOf(root.innerHTML), '0 dager på rad');
  assert.equal(t.live().length, 1);
});

test('a timer that fires late (sleep over midnight) redraws with the current date', () => {
  const t = fakeTimers();
  let clock = Date.UTC(2026, 2, 10, 22, 59, 30); // 23:59:30 Oslo
  const root = { innerHTML: '' };
  const view = createStreakView({ root, now: () => clock, setTimer: t.setTimer, clearTimer: t.clearTimer });
  view(snapshotWith(['2026-03-09', '2026-03-10']));
  assert.equal(textOf(root.innerHTML), '2 dager på rad');
  clock = Date.UTC(2026, 2, 12, 7, 0); // woke up two days later
  t.fire(t.live()[0]);
  assert.equal(textOf(root.innerHTML), '0 dager på rad');
});
