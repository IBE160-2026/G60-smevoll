// Story 3.4: core/streak.js, streak(dates, today) on local YYYY-MM-DD strings (TZ Europe/Oslo from setup.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streak } from '../extension/core/streak.js';
import { localDate } from '../extension/core/time.js';

test('empty list → 0', () => {
  assert.equal(streak([], '2026-03-10'), 0);
});

test('only today → 1', () => {
  assert.equal(streak(['2026-03-10'], '2026-03-10'), 1);
});

test('yesterday but not today → the days ending yesterday (today unbroken until midnight)', () => {
  assert.equal(streak(['2026-03-09'], '2026-03-10'), 1);
  assert.equal(streak(['2026-03-08', '2026-03-09'], '2026-03-10'), 2);
});

test('a gap day: the count restarts after the gap', () => {
  assert.equal(streak(['2026-03-06', '2026-03-08', '2026-03-09', '2026-03-10'], '2026-03-10'), 3);
  assert.equal(streak(['2026-03-06', '2026-03-08', '2026-03-09'], '2026-03-10'), 2);
});

test('two missing days → 0', () => {
  assert.equal(streak(['2026-03-07', '2026-03-08'], '2026-03-10'), 0);
  assert.equal(streak(['2026-03-08'], '2026-03-10'), 0);
});

test('unsorted and duplicate dates', () => {
  assert.equal(streak(['2026-03-10', '2026-03-08', '2026-03-09', '2026-03-10'], '2026-03-10'), 3);
  assert.equal(streak(['2026-03-09', '2026-03-09', '2026-03-09'], '2026-03-10'), 1);
});

test('dates after today are ignored by the count', () => {
  assert.equal(streak(['2026-03-11', '2026-03-10'], '2026-03-10'), 1);
});

test('month and year boundaries', () => {
  assert.equal(streak(['2026-12-31'], '2027-01-01'), 1);
  assert.equal(streak(['2026-12-31', '2027-01-01'], '2027-01-01'), 2);
  assert.equal(streak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-02'), 3);
  assert.equal(streak(['2026-04-30', '2026-05-01'], '2026-05-01'), 2);
  assert.equal(streak(['2027-02-28', '2027-03-01'], '2027-03-01'), 2);
});

test('leap day 2028-02-28 → 2028-02-29 → 2028-03-01', () => {
  assert.equal(streak(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01'), 3);
  assert.equal(streak(['2028-02-28', '2028-02-29'], '2028-03-01'), 2);
  assert.equal(streak(['2028-02-28', '2028-03-01'], '2028-03-01'), 1);
});

test('DST days 2026-03-29 and 2026-10-25 count as one calendar day each', () => {
  assert.equal(streak(['2026-03-28', '2026-03-29', '2026-03-30'], '2026-03-30'), 3);
  assert.equal(streak(['2026-10-24', '2026-10-25', '2026-10-26'], '2026-10-26'), 3);
  // With localDate on real Oslo instants: 12:00 local on each day.
  const dates = [Date.UTC(2026, 2, 28, 11), Date.UTC(2026, 2, 29, 10), Date.UTC(2026, 2, 30, 10)].map(localDate);
  assert.deepEqual(dates, ['2026-03-28', '2026-03-29', '2026-03-30']);
  assert.equal(streak(dates, localDate(Date.UTC(2026, 2, 30, 21, 59))), 3);
  const autumn = [Date.UTC(2026, 9, 24, 10), Date.UTC(2026, 9, 25, 11), Date.UTC(2026, 9, 26, 11)].map(localDate);
  assert.equal(streak(autumn, localDate(Date.UTC(2026, 9, 26, 22, 59))), 3);
});

test('a long streak across a year counts every day', () => {
  const dates = [];
  for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    dates.push(localDate(d.getTime()));
  }
  assert.equal(dates.length, 365);
  assert.equal(streak(dates.reverse(), '2026-12-31'), 365);
  assert.equal(streak(dates, '2027-01-01'), 365);
});

test('bad input (D1): non-array dates → 0, invalid entries ignored, invalid today → 0, never throws', () => {
  for (const dates of [null, undefined, '2026-03-10', 5, {}]) {
    assert.equal(streak(dates, '2026-03-10'), 0);
  }
  assert.equal(streak(['x', 5, null, '2026-3-9', '2026-02-30', '2026-03-10'], '2026-03-10'), 1);
  assert.equal(streak(['2026-03-09', { a: 1 }, '2026-03-10'], '2026-03-10'), 2);
  for (const today of ['x', '', null, undefined, 20260310, '2026-13-01', '2026-02-30']) {
    assert.equal(streak(['2026-03-10'], today), 0);
  }
});

test('core/streak.js imports nothing outside core/', () => {
  const source = readFileSync(new URL('../extension/core/streak.js', import.meta.url), 'utf8');
  for (const [, spec] of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    assert.match(spec, /^\.\/[^/]+\.js$/);
  }
});
