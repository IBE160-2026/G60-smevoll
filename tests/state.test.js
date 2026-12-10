import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, SCHEMA_VERSION } from '../extension/core/state.js';
import { STORAGE_KEYS, STORAGE_AREA } from '../extension/shared/storageKeys.js';
import { normalize, matches } from '../extension/core/blocklist.js';

const PROGRESS = {
  minutes: 0,
  finished: [],
  pick: 1,
  pickLocked: false,
  streakDates: [],
  seen: { finishedCount: 0, minutes: 0 },
};

test('SCHEMA_VERSION is 1', () => {
  assert.equal(SCHEMA_VERSION, 1);
});

test('initialState() returns exactly the story values', () => {
  assert.deepEqual(initialState(), {
    schemaVersion: 1,
    settings: { lengthMin: 25, breakMin: 5, timerDisplay: 'corner', sound: true, warningSound: false },
    blocklist: ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com'],
    activeMode: 'real',
    phase: 'idle',
    session: null,
    breakEndsAt: null,
    lastChoice: null,
    progress: { real: PROGRESS, demo: PROGRESS },
    lastSeen: 0,
    warning: null,
  });
});

test('initialState() returns fresh objects on every call', () => {
  const a = initialState();
  const b = initialState();
  assert.notEqual(a, b);
  assert.notEqual(a.settings, b.settings);
  assert.notEqual(a.blocklist, b.blocklist);
  assert.notEqual(a.progress, b.progress);
  assert.notEqual(a.progress.real, a.progress.demo);
  assert.notEqual(a.progress.real.finished, a.progress.demo.finished);
  assert.notEqual(a.progress.real.streakDates, a.progress.demo.streakDates);
  assert.notEqual(a.progress.real.seen, a.progress.demo.seen);
  a.blocklist.push('example.com');
  a.progress.real.finished.push(1);
  a.settings.lengthMin = 50;
  assert.deepEqual(initialState(), b);
});

test('STORAGE_KEYS names equal the keys of initialState()', () => {
  const keys = Object.keys(initialState()).sort();
  assert.deepEqual(Object.keys(STORAGE_KEYS).sort(), keys);
  assert.deepEqual(Object.values(STORAGE_KEYS).sort(), keys);
  for (const [name, value] of Object.entries(STORAGE_KEYS)) assert.equal(value, name);
  assert.ok(Object.isFrozen(STORAGE_KEYS));
});

test('warning is stored in session, every other key in local', () => {
  assert.deepEqual(Object.keys(STORAGE_AREA).sort(), Object.keys(STORAGE_KEYS).sort());
  for (const key of Object.values(STORAGE_KEYS)) {
    assert.equal(STORAGE_AREA[key], key === 'warning' ? 'session' : 'local', key);
  }
  assert.ok(Object.isFrozen(STORAGE_AREA));
});

test('the default blocklist is the Story 2.1 list: normalized, none covered by another', () => {
  const list = initialState().blocklist;
  assert.deepEqual(list, ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']);
  for (const [i, entry] of list.entries()) {
    assert.equal(normalize(entry), entry);
    assert.equal(matches(entry, list.filter((_, j) => j !== i)), false, entry);
  }
});
