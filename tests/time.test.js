import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitMs, localDate } from '../extension/core/time.js';

test('unitMs: 60 000 real, 1 000 demo', () => {
  assert.equal(unitMs(false), 60000);
  assert.equal(unitMs(true), 1000);
});

test('localDate: zero-padded local YYYY-MM-DD in Europe/Oslo', () => {
  assert.equal(process.env.TZ, 'Europe/Oslo');
  // 2026-01-05 12:00 UTC = 13:00 Oslo (CET, +1).
  assert.equal(localDate(Date.UTC(2026, 0, 5, 12, 0, 0)), '2026-01-05');
});

test('localDate: just before and after Oslo midnight in winter (UTC+1)', () => {
  // Oslo midnight 2026-01-06 = 2026-01-05 23:00 UTC.
  const midnight = Date.UTC(2026, 0, 5, 23, 0, 0);
  assert.equal(localDate(midnight - 1), '2026-01-05');
  assert.equal(localDate(midnight), '2026-01-06');
});

test('localDate: just before and after Oslo midnight in summer (UTC+2)', () => {
  // Oslo midnight 2026-07-01 = 2026-06-30 22:00 UTC.
  const midnight = Date.UTC(2026, 5, 30, 22, 0, 0);
  assert.equal(localDate(midnight - 1), '2026-06-30');
  assert.equal(localDate(midnight), '2026-07-01');
});

test('localDate: across the spring DST change (2026-03-29)', () => {
  // 01:59:59 CET → 03:00 CEST at 01:00 UTC.
  assert.equal(localDate(Date.UTC(2026, 2, 29, 0, 59, 59)), '2026-03-29');
  assert.equal(localDate(Date.UTC(2026, 2, 29, 1, 0, 0)), '2026-03-29');
  // Oslo midnight 2026-03-30 = 2026-03-29 22:00 UTC (now CEST).
  assert.equal(localDate(Date.UTC(2026, 2, 29, 21, 59, 59)), '2026-03-29');
  assert.equal(localDate(Date.UTC(2026, 2, 29, 22, 0, 0)), '2026-03-30');
});
