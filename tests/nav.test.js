// Story 2.1 / UX-DR3: in-place switching between Byen and Blokkeringsliste (pages/app/nav.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNav, viewForHash, BLOCKLIST_HASH } from '../extension/pages/app/nav.js';
import { createDoc, fakeElement } from './fakeDom.js';

function setup(hash = '') {
  const doc = createDoc();
  const wordmark = fakeElement(doc, 'a', { class: 'wordmark', href: 'app.html' });
  const byenTab = fakeElement(doc, 'a', { href: 'app.html', 'aria-current': 'page' });
  const listTab = fakeElement(doc, 'a', { href: BLOCKLIST_HASH });
  const byen = fakeElement(doc, 'main', { id: 'byen' });
  const blocklist = fakeElement(doc, 'main', { id: 'blocklist', hidden: '' });
  const location = { pathname: '/pages/app/app.html', search: '', hash };
  const replaced = [];
  const history = {
    replaceState: (state, title, url) => {
      replaced.push(url);
      location.hash = url.startsWith('#') ? url : '';
    },
  };
  const winListeners = {};
  const win = { addEventListener: (type, fn) => (winListeners[type] ??= []).push(fn) };
  const changes = [];
  const nav = createNav({
    links: [
      { el: wordmark, view: 'byen', tab: false },
      { el: byenTab, view: 'byen', tab: true },
      { el: listTab, view: 'blocklist', tab: true },
    ],
    panels: { byen, blocklist },
    location,
    history,
    win,
    onChange: (view) => changes.push(view),
  });
  return { nav, wordmark, byenTab, listTab, byen, blocklist, location, replaced, winListeners, changes };
}

function assertShowing(t, view) {
  const onList = view === 'blocklist';
  assert.equal(t.byen.hidden, onList);
  assert.equal(t.blocklist.hidden, !onList);
  assert.equal(t.byenTab.getAttribute('aria-current'), onList ? null : 'page');
  assert.equal(t.listTab.getAttribute('aria-current'), onList ? 'page' : null);
  assert.equal(t.wordmark.hasAttribute('aria-current'), false);
}

test('viewForHash: only #blokkeringsliste opens the list', () => {
  assert.equal(viewForHash('#blokkeringsliste'), 'blocklist');
  assert.equal(viewForHash(''), 'byen');
  assert.equal(viewForHash('#annet'), 'byen');
});

test('on load without a hash Byen shows and nothing is replaced', () => {
  const t = setup();
  assertShowing(t, 'byen');
  assert.deepEqual(t.replaced, []);
  assert.deepEqual(t.changes, []);
});

test('#blokkeringsliste on load opens the Blokkeringsliste view', () => {
  const t = setup('#blokkeringsliste');
  assertShowing(t, 'blocklist');
  assert.deepEqual(t.replaced, []);
});

test('a click on «Blokkeringsliste» switches in place, sets aria-current and the hash', () => {
  const t = setup();
  const event = t.listTab.dispatch('click');
  assert.equal(event.defaultPrevented, true);
  assertShowing(t, 'blocklist');
  assert.deepEqual(t.replaced, ['#blokkeringsliste']);
  assert.deepEqual(t.changes, ['blocklist']);
});

test('«Byen» and the wordmark bring back Byen and drop the hash', () => {
  for (const back of ['byenTab', 'wordmark']) {
    const t = setup('#blokkeringsliste');
    const event = t[back].dispatch('click');
    assert.equal(event.defaultPrevented, true);
    assertShowing(t, 'byen');
    assert.deepEqual(t.replaced, ['/pages/app/app.html']);
    assert.deepEqual(t.changes, ['byen']);
  }
});

test('Enter and Space on a tab switch too, without the default action', () => {
  for (const key of ['Enter', ' ']) {
    const t = setup();
    const event = t.listTab.dispatch('keydown', { key });
    assert.equal(event.defaultPrevented, true, key);
    assertShowing(t, 'blocklist');
    const back = t.byenTab.dispatch('keydown', { key });
    assert.equal(back.defaultPrevented, true, key);
    assertShowing(t, 'byen');
  }
});

test('other keys do nothing', () => {
  const t = setup();
  const event = t.listTab.dispatch('keydown', { key: 'Tab' });
  assert.equal(event.defaultPrevented, false);
  assertShowing(t, 'byen');
});

test('modified and middle clicks keep the browser default', () => {
  const t = setup();
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    const event = t.listTab.dispatch('click', init);
    assert.equal(event.defaultPrevented, false);
  }
  assertShowing(t, 'byen');
});

test('a second click on the current tab changes nothing', () => {
  const t = setup();
  t.byenTab.dispatch('click');
  assertShowing(t, 'byen');
  assert.deepEqual(t.replaced, []);
  assert.deepEqual(t.changes, []);
});

test('hashchange (typed URL) follows the hash', () => {
  const t = setup();
  t.location.hash = '#blokkeringsliste';
  for (const fn of t.winListeners.hashchange) fn();
  assertShowing(t, 'blocklist');
  t.location.hash = '';
  for (const fn of t.winListeners.hashchange) fn();
  assertShowing(t, 'byen');
});

test('Ctrl/Cmd/Shift/Alt + Enter or Space keep the browser default', () => {
  const t = setup();
  for (const key of ['Enter', ' ']) {
    for (const mod of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
      const event = t.listTab.dispatch('keydown', { key, [mod]: true });
      assert.equal(event.defaultPrevented, false, `${mod} ${key}`);
    }
  }
  assertShowing(t, 'byen');
});
