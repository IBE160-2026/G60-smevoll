// Story 2.2: the minimal overlay (overlay/overlay.js), run against a tiny fake DOM, chrome and clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, INTENTS } from '../extension/shared/messages.js';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'overlay', 'overlay.js');
const SOURCE = readFileSync(FILE, 'utf8');

function element(tag) {
  const el = {
    tagName: tag.toUpperCase(),
    children: [],
    attributes: {},
    textContent: '',
    className: '',
    parent: null,
    shadow: null,
    append: (...nodes) => {
      for (const node of nodes) {
        node.parent = el;
        el.children.push(node);
      }
    },
    remove: () => {
      if (el.parent) el.parent.children = el.parent.children.filter((c) => c !== el);
      el.parent = null;
    },
    setAttribute: (name, value) => { el.attributes[name] = String(value); },
    attachShadow: (options) => {
      el.shadowMode = options.mode;
      el.shadow = element('#shadow-root');
      return el.shadow;
    },
  };
  return el;
}

// Loads overlay.js into a fresh fake page. Returns helpers to drive it.
function load({ runtimeId = 'abc', global = {} } = {}) {
  const documentElement = element('html');
  const document = { documentElement, createElement: (tag) => element(tag) };
  const listeners = [];
  const sent = [];
  const intervals = new Map();
  let nextId = 1;
  let now = 1_000_000;
  const chrome = {
    runtime: {
      id: runtimeId,
      onMessage: { addListener: (fn) => listeners.push(fn) },
      sendMessage: (message) => { sent.push(message); return Promise.reject(new Error('no receiver')); },
    },
  };
  const FakeDate = { now: () => now };
  const setInterval = (fn, ms) => { const id = nextId++; intervals.set(id, { fn, ms }); return id; };
  const clearInterval = (id) => { intervals.delete(id); };
  const run = () => new Function(
    'globalThis', 'document', 'chrome', 'setInterval', 'clearInterval', 'Date', SOURCE,
  )(global, document, chrome, setInterval, clearInterval, FakeDate);
  run();

  const page = {
    chrome, sent, listeners, intervals, global, documentElement, run,
    get now() { return now; },
    message: (message) => listeners.forEach((fn) => fn(message, {}, () => {})),
    // Moves the clock and fires every interval once.
    advance: (ms) => {
      now += ms;
      for (const { fn } of [...intervals.values()]) fn();
    },
    host: () => documentElement.children[0] ?? null,
    texts: () => {
      const host = page.host();
      if (!host) return [];
      const out = [];
      const walk = (el) => {
        if (el.tagName === 'STYLE') return;
        if (el.textContent && el.children.length === 0) out.push(el.textContent);
        el.children.forEach(walk);
      };
      walk(host.shadow);
      return out;
    },
  };
  return page;
}

test('overlay.js imports nothing and inlines the shared message strings', () => {
  assert.doesNotMatch(SOURCE, /\bimport\b/);
  assert.match(SOURCE, new RegExp(`'${COMMANDS.showWarning}'`));
  assert.match(SOURCE, new RegExp(`'${COMMANDS.hide}'`));
  assert.match(SOURCE, new RegExp(`'${INTENTS.countdownExpired}'`));
  assert.equal(COMMANDS.showWarning, 'showWarning');
  assert.equal(COMMANDS.hide, 'hide');
  assert.equal(INTENTS.countdownExpired, 'countdownExpired');
});

test('a second injection returns at once: one onMessage listener', () => {
  const page = load();
  page.run();
  page.run();
  assert.equal(page.listeners.length, 1);
});

test('showWarning shows «Økta di pågår» and the seconds left in a closed shadow root', () => {
  const page = load();
  page.message({ type: 'showWarning', deadline: page.now + 10000, hostname: 'youtube.com', buildingName: 'naustet' });
  const host = page.host();
  assert.ok(host);
  assert.equal(host.shadowMode, 'closed');
  assert.deepEqual(page.texts(), ['Økta di pågår', '10']);
  assert.equal(page.intervals.size, 1);
  assert.ok([...page.intervals.values()][0].ms <= 250);
  page.advance(250);
  assert.deepEqual(page.texts(), ['Økta di pågår', '10']);
  page.advance(1000);
  assert.deepEqual(page.texts(), ['Økta di pågår', '9']);
  page.advance(4250);
  assert.deepEqual(page.texts(), ['Økta di pågår', '5']);
});

test('the figure is clamped to 0..10', () => {
  const page = load();
  page.message({ type: 'showWarning', deadline: page.now + 60000 });
  assert.deepEqual(page.texts(), ['Økta di pågår', '10']);
  const late = load();
  late.message({ type: 'showWarning', deadline: late.now - 5000 });
  assert.deepEqual(late.texts(), ['Økta di pågår', '0']);
});

test('a showWarning with the deadline already shown is a no-op', () => {
  const page = load();
  const deadline = page.now + 10000;
  page.message({ type: 'showWarning', deadline });
  const host = page.host();
  page.message({ type: 'showWarning', deadline });
  assert.equal(page.host(), host);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.intervals.size, 1);
});

test('at 0 countdownExpired is sent once per deadline', () => {
  const page = load();
  const deadline = page.now + 10000;
  page.message({ type: 'showWarning', deadline });
  page.advance(9999);
  assert.deepEqual(page.sent, []);
  page.advance(1);
  assert.deepEqual(page.texts(), ['Økta di pågår', '0']);
  assert.deepEqual(page.sent, [{ type: 'countdownExpired' }]);
  page.advance(250);
  page.advance(250);
  assert.deepEqual(page.sent, [{ type: 'countdownExpired' }]);
  // A new deadline gets its own countdownExpired.
  page.message({ type: 'showWarning', deadline: page.now + 1000 });
  page.advance(1000);
  assert.deepEqual(page.sent, [{ type: 'countdownExpired' }, { type: 'countdownExpired' }]);
});

test('no countdownExpired once the extension context is gone; send errors are swallowed', () => {
  const page = load({ runtimeId: null });
  page.message({ type: 'showWarning', deadline: page.now + 1000 });
  page.advance(1000);
  assert.deepEqual(page.sent, []);

  const throwing = load();
  throwing.chrome.runtime.sendMessage = () => { throw new Error('Extension context invalidated'); };
  throwing.message({ type: 'showWarning', deadline: throwing.now + 1000 });
  assert.doesNotThrow(() => throwing.advance(1000));
});

test('hide removes the box and its timer; other types are ignored', () => {
  const page = load();
  page.message({ type: 'showReminder', gainMin: 25 });
  page.message({ type: 'showAborted' });
  page.message(null);
  assert.equal(page.host(), null);
  page.message({ type: 'showWarning', deadline: page.now + 10000 });
  assert.ok(page.host());
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.intervals.size, 0);
  // Shown again after a hide.
  page.message({ type: 'showWarning', deadline: page.now + 10000 });
  assert.ok(page.host());
});
