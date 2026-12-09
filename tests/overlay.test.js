// Stories 2.2–2.3: the overlay (overlay/overlay.js) and its warning window,
// run against a tiny fake DOM, chrome and clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, INTENTS } from '../extension/shared/messages.js';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'overlay', 'overlay.js');
const SOURCE = readFileSync(FILE, 'utf8');

const STAKE = '+25 min til naustet hvis du går tilbake';
const DOMAIN = 'youtube.com er på blokkeringslista.';
const HEADING = 'Økta di pågår';
const LINE = 'Forlat siden innen 10 sekunder, ellers avbrytes økta.';

function element(tag, state) {
  const el = {
    tagName: tag.toUpperCase(),
    children: [],
    attributes: {},
    listeners: {},
    textContent: '',
    className: '',
    parent: null,
    shadow: null,
    activeElement: null,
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
    getAttribute: (name) => el.attributes[name] ?? null,
    addEventListener: (type, fn, options) => { (el.listeners[type] ??= []).push(fn); el.listenerOptions[type] = options; },
    listenerOptions: {},
    click: () => (el.listeners.click ?? []).forEach((fn) => fn({ type: 'click' })),
    focus: () => {
      // Focus lands on the shadow root holding the element.
      let node = el;
      while (node.parent) node = node.parent;
      node.activeElement = el;
      state.focusCalls += 1;
    },
    attachShadow: (options) => {
      el.shadowMode = options.mode;
      el.shadow = element('#shadow-root', state);
      return el.shadow;
    },
  };
  return el;
}

// Loads overlay.js into a fresh fake page. Returns helpers to drive it.
function load({ runtimeId = 'abc', global = {} } = {}) {
  const state = { focusCalls: 0 };
  const documentElement = element('html', state);
  const document = {
    documentElement,
    createElement: (tag) => element(tag, state),
    createElementNS: (ns, tag) => { const el = element(tag, state); el.namespace = ns; return el; },
  };
  const keyListeners = [];
  global.addEventListener = (type, fn, capture) => keyListeners.push({ type, fn, capture });
  global.removeEventListener = (type, fn, capture) => {
    const i = keyListeners.findIndex((l) => l.type === type && l.fn === fn && l.capture === capture);
    if (i >= 0) keyListeners.splice(i, 1);
  };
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

  const all = () => {
    const host = page.host();
    if (!host) return [];
    const out = [];
    const walk = (el) => { out.push(el); el.children.forEach(walk); };
    walk(host.shadow);
    return out;
  };

  const page = {
    chrome, sent, listeners, intervals, global, documentElement, run, keyListeners, state,
    get now() { return now; },
    message: (message) => listeners.forEach((fn) => fn(message, {}, () => {})),
    // Moves the clock and fires every interval once.
    advance: (ms) => {
      now += ms;
      for (const { fn } of [...intervals.values()]) fn();
    },
    // Steps the clock in 250 ms intervals, like the real timer.
    run250: (ms) => { for (let t = 0; t < ms; t += 250) page.advance(250); },
    host: () => documentElement.children[0] ?? null,
    root: () => page.host()?.shadow ?? null,
    all,
    find: (pred) => all().find(pred) ?? null,
    byClass: (name) => page.find((el) => el.className === name),
    buttons: () => all().filter((el) => el.tagName === 'BUTTON'),
    abortButton: () => page.find((el) => el.tagName === 'BUTTON' && el.textContent === 'Avbryt økt'),
    closeButton: () => page.find((el) => el.tagName === 'BUTTON' && el.attributes['aria-label'] === 'Lukk og avbryt økta'),
    heading: () => page.find((el) => el.tagName === 'H2'),
    figure: () => page.byClass('figure')?.textContent ?? null,
    live: () => page.find((el) => el.attributes['aria-live'] === 'assertive'),
    active: () => page.root()?.activeElement ?? null,
    // Visible leaf texts (the live region is visually hidden, so it is left out).
    texts: () => all().filter((el) => el.tagName !== 'STYLE' && el.attributes['aria-live'] === undefined
      && el.textContent && el.children.length === 0).map((el) => el.textContent),
    // Dispatches a keydown to the capture listeners on the window. Returns the event.
    key: (key, { shiftKey = false } = {}) => {
      const event = {
        key, shiftKey, defaultPrevented: false, stopped: false,
        preventDefault() { this.defaultPrevented = true; },
        stopImmediatePropagation() { this.stopped = true; },
      };
      for (const l of [...keyListeners]) if (l.type === 'keydown') l.fn(event);
      return event;
    },
  };
  return page;
}

function showFull(page, deadline = page.now + 10000) {
  page.message({ type: 'showWarning', deadline, hostname: 'youtube.com', gainMin: 25, buildingName: 'naustet',
    buildingType: 'naust', minutes: 85, required: 120 });
}

test('overlay.js imports nothing, inlines the shared message strings and never reads storage', () => {
  assert.doesNotMatch(SOURCE, /\bimport\b/);
  assert.match(SOURCE, new RegExp(`'${COMMANDS.showWarning}'`));
  assert.match(SOURCE, new RegExp(`'${COMMANDS.hide}'`));
  assert.match(SOURCE, new RegExp(`'${INTENTS.countdownExpired}'`));
  assert.match(SOURCE, new RegExp(`'${INTENTS.abortSession}'`));
  assert.equal(COMMANDS.showWarning, 'showWarning');
  assert.equal(COMMANDS.hide, 'hide');
  assert.equal(INTENTS.countdownExpired, 'countdownExpired');
  assert.equal(INTENTS.abortSession, 'abortSession');
  assert.doesNotMatch(SOURCE, /chrome\.storage/);
  assert.doesNotMatch(SOURCE, /innerHTML|outerHTML|insertAdjacentHTML/);
});

test('a second injection returns at once: one onMessage listener', () => {
  const page = load();
  page.run();
  page.run();
  assert.equal(page.listeners.length, 1);
});

test('showWarning shows the warning window in a closed shadow root on documentElement', () => {
  const page = load();
  showFull(page);
  const host = page.host();
  assert.ok(host);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(host.shadowMode, 'closed');
  assert.match(page.find((el) => el.tagName === 'STYLE').textContent, /:host \{ all: initial; \}/);
  assert.deepEqual(page.texts(), [HEADING, LINE, '10', STAKE, DOMAIN, 'Avbryt økt']);
  assert.equal(page.intervals.size, 1);
  assert.ok([...page.intervals.values()][0].ms <= 250);
});

test('the scrim covers the page and comes before the alertdialog', () => {
  const page = load();
  showFull(page);
  const root = page.root();
  const scrim = page.byClass('scrim');
  assert.ok(scrim);
  assert.ok(root.children.includes(scrim));
  const style = page.find((el) => el.tagName === 'STYLE').textContent;
  assert.match(style, /\.scrim \{[^}]*position: fixed; inset: 0; z-index: 2147483647;/);
  assert.match(style, /rgba\(22,50,74,\.95\)/);
  assert.match(style, /pointer-events: auto/);
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  assert.equal(dialog.parent, scrim);
  assert.equal(dialog.attributes['aria-modal'], 'true');
});

test('dialog semantics: labelled by the heading, described by the line, DOM order like the mock', () => {
  const page = load();
  showFull(page);
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  const heading = page.heading();
  assert.equal(heading.textContent, HEADING);
  assert.equal(heading.attributes.tabindex, '-1');
  assert.equal(dialog.attributes['aria-labelledby'], heading.attributes.id);
  const line = page.find((el) => el.attributes.id === dialog.attributes['aria-describedby']);
  assert.equal(line.textContent, LINE);

  const order = page.all().filter((el) => el === page.closeButton() || el === heading || el === line
    || el === page.byClass('figure') || el.textContent === STAKE || el.textContent === DOMAIN
    || el === page.abortButton() || el === page.live());
  assert.deepEqual(order.map((el) => el.textContent || el.attributes['aria-label'] || el.className), [
    'Lukk og avbryt økta', HEADING, LINE, '10', STAKE, DOMAIN, 'Avbryt økt', 'sr',
  ]);
  assert.equal(page.byClass('figure').attributes['aria-hidden'], 'true');
  assert.equal(page.live().className, 'sr');
});

test('the close button is named «Lukk og avbryt økta» and holds an aria-hidden inline SVG', () => {
  const page = load();
  showFull(page);
  const close = page.closeButton();
  assert.ok(close);
  assert.equal(close.attributes.type, 'button');
  const svg = close.children[0];
  assert.equal(svg.tagName, 'SVG');
  assert.equal(svg.namespace, 'http://www.w3.org/2000/svg');
  assert.equal(svg.attributes['aria-hidden'], 'true');
  assert.equal(page.buttons().length, 2);
  const style = page.find((el) => el.tagName === 'STYLE').textContent;
  assert.match(style, /\.close \{[^}]*width: 36px; height: 36px;/);
  assert.match(style, /outline: 2px solid #e3b04b/);
});

test('missing payload data omits the stake and domain lines, never shows undefined', () => {
  const page = load();
  page.message({ type: 'showWarning', deadline: page.now + 10000 });
  assert.deepEqual(page.texts(), [HEADING, LINE, '10', 'Avbryt økt']);
  assert.equal(page.buttons().length, 2);

  const partial = load();
  partial.message({ type: 'showWarning', deadline: partial.now + 10000, gainMin: 'x', buildingName: 'naustet',
    hostname: '' });
  assert.deepEqual(partial.texts(), [HEADING, LINE, '10', 'Avbryt økt']);

  const noName = load();
  noName.message({ type: 'showWarning', deadline: noName.now + 10000, gainMin: 25, buildingName: '',
    hostname: 'reddit.com' });
  assert.deepEqual(noName.texts(), [HEADING, LINE, '10', 'reddit.com er på blokkeringslista.', 'Avbryt økt']);
  assert.ok(noName.all().every((el) => !String(el.textContent).includes('undefined')));
});

test('focus moves to the heading on show; the live region is mounted empty and announces 10 on the first tick', () => {
  const page = load();
  showFull(page);
  assert.equal(page.active(), page.heading());
  assert.equal(page.live().textContent, '');
  page.advance(250);
  assert.equal(page.figure(), '10');
  assert.equal(page.live().textContent, '10 sekunder igjen.');
});

test('ticks count down once per second; the live region changes only at 5 and 0', () => {
  const page = load();
  showFull(page);
  const seen = [];
  const live = [page.live().textContent];
  for (let i = 0; i < 40; i += 1) {
    page.advance(250);
    if (seen[seen.length - 1] !== page.figure()) seen.push(page.figure());
    if (live[live.length - 1] !== page.live().textContent) live.push(page.live().textContent);
  }
  assert.deepEqual(seen, ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0']);
  assert.deepEqual(live, ['', '10 sekunder igjen.', '5 sekunder igjen.', '0 sekunder igjen.']);
});

test('a late window starts below 10 and announces only 5 and 0', () => {
  const page = load();
  showFull(page, page.now + 6500);
  assert.equal(page.figure(), '7');
  assert.equal(page.live().textContent, '');
  page.advance(250);
  assert.equal(page.live().textContent, '');
  page.run250(1250);
  assert.equal(page.figure(), '5');
  assert.equal(page.live().textContent, '5 sekunder igjen.');
  page.run250(5000);
  assert.equal(page.figure(), '0');
  assert.equal(page.live().textContent, '0 sekunder igjen.');
});

test('the figure is clamped to 0..10', () => {
  const page = load();
  page.message({ type: 'showWarning', deadline: page.now + 60000 });
  assert.equal(page.figure(), '10');
  const late = load();
  late.message({ type: 'showWarning', deadline: late.now - 5000 });
  assert.equal(late.figure(), '0');
});

test('a showWarning with the deadline already shown is a no-op: no re-focus, no re-announce', () => {
  const page = load();
  const deadline = page.now + 10000;
  showFull(page, deadline);
  const host = page.host();
  page.abortButton().focus();
  const focusCalls = page.state.focusCalls;
  page.live().textContent = 'marker';
  showFull(page, deadline);
  assert.equal(page.host(), host);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.intervals.size, 1);
  assert.equal(page.state.focusCalls, focusCalls);
  assert.equal(page.active(), page.abortButton());
  assert.equal(page.live().textContent, 'marker');
  assert.equal(page.keyListeners.length, 1);
});

test('a different deadline replaces the window', () => {
  const page = load();
  showFull(page);
  const first = page.host();
  page.advance(3000);
  showFull(page, page.now + 10000);
  assert.notEqual(page.host(), first);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.intervals.size, 1);
  assert.equal(page.keyListeners.length, 1);
  assert.equal(page.figure(), '10');
  assert.equal(page.active(), page.heading());
  assert.equal(page.live().textContent, '');
  page.advance(250);
  assert.equal(page.live().textContent, '10 sekunder igjen.');
});

test('at 0 countdownExpired is sent once per deadline and the figure stays 0', () => {
  const page = load();
  const deadline = page.now + 10000;
  showFull(page, deadline);
  page.advance(9999);
  assert.deepEqual(page.sent, []);
  page.advance(1);
  assert.equal(page.figure(), '0');
  assert.deepEqual(page.sent, [{ type: 'countdownExpired' }]);
  page.advance(250);
  page.advance(5000);
  assert.equal(page.figure(), '0');
  assert.ok(page.host());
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

test('«Avbryt økt» and the close button send abortSession on every click; window and countdown go on', () => {
  const page = load();
  showFull(page);
  const host = page.host();
  page.abortButton().click();
  assert.deepEqual(page.sent, [{ type: 'abortSession' }]);
  page.closeButton().click();
  page.abortButton().click();
  assert.deepEqual(page.sent, [{ type: 'abortSession' }, { type: 'abortSession' }, { type: 'abortSession' }]);
  assert.equal(page.host(), host);
  assert.equal(page.intervals.size, 1);
  page.advance(1000);
  assert.equal(page.figure(), '9');
});

test('abort clicks: rejections and throws are swallowed, nothing sent without runtime.id', () => {
  const page = load({ runtimeId: null });
  showFull(page);
  page.abortButton().click();
  page.closeButton().click();
  assert.deepEqual(page.sent, []);

  const throwing = load();
  throwing.chrome.runtime.sendMessage = () => { throw new Error('Extension context invalidated'); };
  showFull(throwing);
  assert.doesNotThrow(() => throwing.abortButton().click());
  assert.ok(throwing.host());
});

test('Escape is prevented and ignored: window stays, nothing sent', () => {
  const page = load();
  showFull(page);
  const event = page.key('Escape');
  assert.equal(event.defaultPrevented, true);
  assert.equal(event.stopped, true);
  assert.ok(page.host());
  assert.deepEqual(page.sent, []);
  assert.equal(page.active(), page.heading());
});

test('Enter or Space on the heading does nothing; on a button the default activation is kept', () => {
  const page = load();
  showFull(page);
  for (const key of ['Enter', ' ']) {
    const event = page.key(key);
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.stopped, true);
  }
  assert.deepEqual(page.sent, []);
  page.abortButton().focus();
  for (const key of ['Enter', ' ']) {
    const onAbort = page.key(key);
    assert.equal(onAbort.defaultPrevented, false);
    assert.equal(onAbort.stopped, true);
  }
  page.closeButton().focus();
  for (const key of ['Enter', ' ']) {
    const onClose = page.key(key);
    assert.equal(onClose.defaultPrevented, false);
    assert.equal(onClose.stopped, true);
  }
});

test('wheel and touchmove on the scrim are prevented so the page behind does not scroll', () => {
  const page = load();
  showFull(page);
  const scrim = page.byClass('scrim');
  for (const type of ['wheel', 'touchmove']) {
    assert.equal(scrim.listeners[type].length, 1);
    assert.equal(scrim.listenerOptions[type].passive, false);
    const event = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    scrim.listeners[type][0](event);
    assert.equal(event.defaultPrevented, true);
  }
  const style = page.find((el) => el.tagName === 'STYLE').textContent;
  assert.match(style, /\.close:focus-visible, \.abort:focus-visible \{ outline: 2px solid #e3b04b/);
  assert.doesNotMatch(style, /:focus \{/);
});

test('Tab and Shift+Tab cycle only between «Avbryt økt» and the close button', () => {
  const page = load();
  showFull(page);
  const order = [];
  for (const shiftKey of [false, false, false, true]) {
    const event = page.key('Tab', { shiftKey });
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.stopped, true);
    order.push(page.active());
  }
  assert.deepEqual(order, [page.abortButton(), page.closeButton(), page.abortButton(), page.closeButton()]);

  // Shift+Tab from the heading goes to the close button.
  const back = load();
  showFull(back);
  back.key('Tab', { shiftKey: true });
  assert.equal(back.active(), back.closeButton());

  // Focus outside the dialog (a click on the scrim or page) is pulled back by the next Tab.
  const lost = load();
  showFull(lost);
  lost.root().activeElement = null;
  lost.key('Tab');
  assert.equal(lost.active(), lost.abortButton());
  lost.root().activeElement = null;
  lost.key('Tab', { shiftKey: true });
  assert.equal(lost.active(), lost.closeButton());
});

test('other keys are kept from the page but not prevented', () => {
  const page = load();
  showFull(page);
  const event = page.key('k');
  assert.equal(event.defaultPrevented, false);
  assert.equal(event.stopped, true);
});

test('one capture-phase keydown listener while shown; hide removes host, interval and key listener', () => {
  const page = load();
  assert.equal(page.keyListeners.length, 0);
  showFull(page);
  assert.equal(page.keyListeners.length, 1);
  assert.equal(page.keyListeners[0].type, 'keydown');
  assert.equal(page.keyListeners[0].capture, true);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.intervals.size, 0);
  assert.equal(page.keyListeners.length, 0);
  // Keys reach the page again.
  const event = page.key('Escape');
  assert.equal(event.defaultPrevented, false);
  assert.equal(event.stopped, false);
});

test('hide removes the window; other types are ignored; shown again after a hide', () => {
  const page = load();
  page.message({ type: 'showReminder', gainMin: 25 });
  page.message({ type: 'showAborted' });
  page.message({ type: 'somethingElse' });
  page.message(null);
  assert.equal(page.host(), null);
  assert.equal(page.keyListeners.length, 0);
  showFull(page);
  assert.ok(page.host());
  page.message({ type: 'showAborted' });
  page.message({ type: 'showReminder' });
  assert.ok(page.host());
  assert.equal(page.keyListeners.length, 1);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.intervals.size, 0);
  page.message({ type: 'hide' });
  showFull(page);
  assert.ok(page.host());
  assert.equal(page.figure(), '10');
});
