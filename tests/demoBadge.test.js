// Story 5.2 (UX-DR3, FR-20): the top-bar demo badge in pages/app/demoBadge.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BADGE_TEXT, badgeText, createDemoBadgeView } from '../extension/pages/app/demoBadge.js';
import { initialState } from '../extension/core/state.js';

const state = (activeMode) => ({ ...initialState(), activeMode });

test('badgeText: «Demomodus · 1 sek = 1 min» in demo mode, empty in real mode, without a mode or a snapshot', () => {
  assert.equal(BADGE_TEXT, 'Demomodus · 1 sek = 1 min');
  assert.equal(badgeText(state('demo')), BADGE_TEXT);
  assert.equal(badgeText(state('real')), '');
  assert.equal(badgeText({ ...initialState(), activeMode: undefined }), '');
  assert.equal(badgeText(null), '');
  assert.equal(badgeText(undefined), '');
  assert.doesNotMatch(BADGE_TEXT, /!/);
});

test('the view shows the badge on demo, clears it on real, and writes only on a change', () => {
  let writes = 0;
  let text = '';
  const root = {
    get textContent() {
      return text;
    },
    set textContent(value) {
      writes += 1;
      text = value;
    },
  };
  const view = createDemoBadgeView({ root });
  view(state('real'));
  assert.equal(text, '');
  assert.equal(writes, 0);
  view(state('demo'));
  assert.equal(text, BADGE_TEXT);
  view(state('demo'));
  assert.equal(writes, 1, 'the same text is not written again');
  view(state('real'));
  assert.equal(text, '');
  assert.equal(writes, 2);
});

test('the badge module only reads the snapshot (AD-1)', () => {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app', 'demoBadge.js'), 'utf8');
  assert.doesNotMatch(source, /chrome\.|import /);
});
