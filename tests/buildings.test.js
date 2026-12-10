import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUIRED_MINUTES, requiredMinutes, availableTypes, totalMinutes,
} from '../extension/core/buildings.js';
import { BUILDING_NAMES, buildingName } from '../extension/shared/text.js';
import { initialState } from '../extension/core/state.js';

test('REQUIRED_MINUTES is the frozen AD-13 table', () => {
  assert.deepEqual({ ...REQUIRED_MINUTES }, { 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 });
  assert.ok(Object.isFrozen(REQUIRED_MINUTES));
});

test('requiredMinutes looks up the table', () => {
  assert.equal(requiredMinutes(1), 60);
  assert.equal(requiredMinutes(4), 240);
  assert.equal(requiredMinutes(6), 360);
  assert.equal(requiredMinutes(7), undefined);
});

test('availableTypes returns all six, in a fresh array each call', () => {
  const progress = initialState().progress.real;
  const a = availableTypes(progress);
  assert.deepEqual(a, [1, 2, 3, 4, 5, 6]);
  a.push(99);
  assert.deepEqual(availableTypes(progress), [1, 2, 3, 4, 5, 6]);
});

test('totalMinutes sums finished requirements plus minutes', () => {
  assert.equal(totalMinutes([], 0), 0);
  assert.equal(totalMinutes([], 40), 40);
  assert.equal(totalMinutes([1, 2], 15), 195);
});

const NAMES = {
  1: ['Stabbur', 'stabbur', 'stabburet'],
  2: ['Naust', 'naust', 'naustet'],
  3: ['Våningshus', 'våningshus', 'våningshuset'],
  4: ['Låve', 'låve', 'låven'],
  5: ['Fyr', 'fyr', 'fyret'],
  6: ['Brygge', 'brygge', 'brygga'],
};

test('shared/text.js holds all 18 name forms, frozen', () => {
  assert.deepEqual(Object.keys(BUILDING_NAMES), ['1', '2', '3', '4', '5', '6']);
  assert.ok(Object.isFrozen(BUILDING_NAMES));
  for (const [type, [display, indefinite, definite]] of Object.entries(NAMES)) {
    assert.deepEqual({ ...BUILDING_NAMES[type] }, { display, indefinite, definite });
    assert.ok(Object.isFrozen(BUILDING_NAMES[type]));
    assert.equal(buildingName(Number(type), 'display'), display);
    assert.equal(buildingName(Number(type), 'indefinite'), indefinite);
    assert.equal(buildingName(Number(type), 'definite'), definite);
  }
});

test('buildingName gives undefined for an unknown type or form', () => {
  assert.equal(buildingName(7, 'display'), undefined);
  assert.equal(buildingName(1, 'plural'), undefined);
  assert.equal(buildingName(1, 'toString'), undefined);
});
