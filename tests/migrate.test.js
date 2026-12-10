// Stored-state migration (AD-17, Story 5.3): pure chain of one-version steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrate, tryMigrate, hasMigrationPath, MIGRATIONS } from '../extension/core/migrate.js';
import { initialState, SCHEMA_VERSION } from '../extension/core/state.js';

function storedState() {
  const state = initialState();
  state.progress.real.minutes = 137;
  state.progress.real.finished = [{ type: 1, at: 1 }];
  state.progress.real.streakDates = ['2026-12-08', '2026-12-09'];
  state.settings.lengthMin = 40;
  state.blocklist = ['example.com'];
  return state;
}

test('at the tag the step list is empty and frozen', () => {
  assert.deepEqual(Object.keys(MIGRATIONS), []);
  assert.ok(Object.isFrozen(MIGRATIONS));
});

test('a state at the current version passes through unchanged, as a copy', () => {
  const stored = storedState();
  const before = structuredClone(stored);
  const result = migrate(stored, SCHEMA_VERSION);
  assert.deepEqual(result, before);
  assert.notEqual(result, stored);
  assert.notEqual(result.progress, stored.progress);
  assert.deepEqual(stored, before);
  assert.equal(hasMigrationPath(SCHEMA_VERSION), true);
});

test('a version older than the tag resets with the real (empty) steps', () => {
  assert.deepEqual(migrate(storedState(), 0), initialState());
  assert.equal(hasMigrationPath(0), false);
});

test('a version newer than the code resets', () => {
  assert.deepEqual(migrate(storedState(), SCHEMA_VERSION + 1), initialState());
  assert.equal(hasMigrationPath(SCHEMA_VERSION + 1), false);
});

for (const bad of [undefined, null, '1', 1.5, -1, Number.NaN]) {
  test(`fromVersion ${String(bad)} resets`, () => {
    assert.deepEqual(migrate(storedState(), bad), initialState());
    assert.equal(hasMigrationPath(bad), false);
  });
}

test('a stored value that is not an object resets', () => {
  for (const stored of [null, undefined, 3, 'x', []]) {
    assert.deepEqual(migrate(stored, SCHEMA_VERSION), initialState());
  }
});

test('one test-only step is applied and schemaVersion set by migrate', () => {
  const stored = { ...storedState(), schemaVersion: 0, oldName: 'x' };
  const before = structuredClone(stored);
  const steps = {
    0: (s) => {
      s.renamed = s.oldName;
      delete s.oldName;
      return s;
    },
  };
  const result = migrate(stored, 0, { steps, toVersion: 1 });
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.renamed, 'x');
  assert.ok(!('oldName' in result));
  assert.deepEqual(result.progress, stored.progress);
  assert.deepEqual(stored, before);
  assert.equal(hasMigrationPath(0, { steps, toVersion: 1 }), true);
});

test('steps chain one version at a time from any start on the path', () => {
  const order = [];
  const steps = {
    1: (s) => { order.push(['a', s.schemaVersion]); return { ...s, a: true }; },
    2: (s) => { order.push(['b', s.schemaVersion]); return { ...s, b: true }; },
  };
  const fromOne = migrate({ ...storedState(), schemaVersion: 1 }, 1, { steps, toVersion: 3 });
  assert.deepEqual(fromOne, { ...storedState(), schemaVersion: 3, a: true, b: true });
  assert.deepEqual(order, [['a', 1], ['b', 2]]);
  order.length = 0;
  const fromTwo = migrate({ ...storedState(), schemaVersion: 2 }, 2, { steps, toVersion: 3 });
  assert.deepEqual(fromTwo, { ...storedState(), schemaVersion: 3, b: true });
  assert.deepEqual(order, [['b', 2]]);
});

test('a gap in the steps resets', () => {
  const steps = { 1: (s) => s };
  assert.equal(hasMigrationPath(1, { steps, toVersion: 3 }), false);
  assert.equal(tryMigrate(storedState(), 1, { steps, toVersion: 3 }), null);
  assert.deepEqual(migrate(storedState(), 1, { steps, toVersion: 3 }), initialState());
});

test('a step that throws, returns a non-object, a Promise or drops an AD-6 key resets, never throws', () => {
  const stored = { ...storedState(), schemaVersion: 0 };
  const before = structuredClone(stored);
  const broken = [
    () => { throw new Error('boom'); },
    () => null,
    () => undefined,
    () => 5,
    () => [],
    async (s) => s,
    (s) => { delete s.progress; return s; },
    (s) => ({ ...s, lastChoice: undefined }),
  ];
  for (const step of broken) {
    const options = { steps: { 0: step }, toVersion: 1 };
    assert.equal(tryMigrate(stored, 0, options), null);
    assert.deepEqual(migrate(stored, 0, options), initialState());
  }
  assert.deepEqual(stored, before);
});

test('tryMigrate returns null with no path and the state when it migrates', () => {
  assert.equal(tryMigrate(storedState(), 0), null);
  assert.equal(tryMigrate(storedState(), SCHEMA_VERSION + 1), null);
  assert.equal(tryMigrate(null, SCHEMA_VERSION), null);
  assert.deepEqual(tryMigrate(storedState(), SCHEMA_VERSION), storedState());
  assert.deepEqual(tryMigrate({ phase: 'idle' }, SCHEMA_VERSION), { phase: 'idle' });
});

// From the v1 tag on: raising SCHEMA_VERSION without adding the steps from 1 fails here.
test('a state stored at the tag version (1) always migrates to SCHEMA_VERSION with the real steps', () => {
  assert.equal(hasMigrationPath(1), true);
  const stored = { ...storedState(), schemaVersion: 1 };
  const result = tryMigrate(stored, 1);
  assert.notEqual(result, null);
  assert.equal(result.schemaVersion, SCHEMA_VERSION);
  assert.equal(result.progress.real.minutes, 137);
  assert.deepEqual(result.progress.real.streakDates, ['2026-12-08', '2026-12-09']);
});

test('migrate.js is pure: no chrome, no Date.now()', () => {
  const source = readFileSync(new URL('../extension/core/migrate.js', import.meta.url), 'utf8')
    .replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(source, /\bchrome\b/);
  assert.doesNotMatch(source, /Date\.now|new Date/);
});
