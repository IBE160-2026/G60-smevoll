// Stories 2.2–2.7: the overlay (overlay/overlay.js) and its warning window,
// run against a tiny fake DOM, chrome and clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, INTENTS } from '../extension/shared/messages.js';
import { formBounds, buildingThumbnail } from '../extension/pages/shared/island.js';
import { formatClock } from '../extension/pages/app/hud.js';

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
    style: {},
    parent: null,
    shadow: null,
    activeElement: null,
    append: (...nodes) => {
      for (const node of nodes) {
        node.parent = el;
        el.children.push(node);
      }
    },
    insertBefore: (node, ref) => {
      if (node.parent) node.remove();
      node.parent = el;
      const at = el.children.indexOf(ref);
      el.children.splice(at < 0 ? el.children.length : at, 0, node);
      return node;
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
  // In the page while the top of its parent chain is the document element.
  Object.defineProperty(el, 'isConnected', {
    get: () => {
      let node = el;
      while (node.parent) node = node.parent;
      return node.tagName === 'HTML';
    },
  });
  return el;
}

// Loads overlay.js into a fresh fake page. Returns helpers to drive it.
// `reply(message)` is what chrome.runtime.sendMessage returns (default: a rejected promise,
// as when nobody answers); page.reply can be swapped later.
function load({ runtimeId = 'abc', global = {}, reply = () => Promise.reject(new Error('no receiver')) } = {}) {
  const state = { focusCalls: 0 };
  const documentElement = element('html', state);
  const document = {
    documentElement,
    createElement: (tag) => element(tag, state),
    createElementNS: (ns, tag) => { const el = element(tag, state); el.namespace = ns; return el; },
  };
  // keydown listeners and the others (pageshow) are kept apart.
  const keyListeners = [];
  const pageListeners = [];
  const listFor = (type) => (type === 'keydown' ? keyListeners : pageListeners);
  global.addEventListener = (type, fn, capture) => listFor(type).push({ type, fn, capture });
  global.removeEventListener = (type, fn, capture) => {
    const list = listFor(type);
    const i = list.findIndex((l) => l.type === type && l.fn === fn && l.capture === capture);
    if (i >= 0) list.splice(i, 1);
  };
  const listeners = [];
  const sent = [];
  // The 1000 ms heartbeat is kept apart from the countdown/announce intervals and fires once per
  // full second of advanced time; the others fire once per advance.
  const intervals = new Map();
  const heartbeats = new Map();
  let nextId = 1;
  let now = 1_000_000;
  const makeRuntime = (id) => ({
    id,
    onMessage: {
      addListener: (fn) => listeners.push(fn),
      removeListener: (fn) => {
        const i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      },
    },
    sendMessage: (message) => { sent.push(message); return page.reply(message); },
  });
  const chrome = { runtime: makeRuntime(runtimeId) };
  const FakeDate = { now: () => now };
  const setInterval = (fn, ms) => {
    const id = nextId++;
    if (ms === 1000) heartbeats.set(id, { fn, ms, acc: 0 });
    else intervals.set(id, { fn, ms });
    return id;
  };
  const clearInterval = (id) => { intervals.delete(id); heartbeats.delete(id); };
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
    reply,
    chrome, sent, listeners, intervals, heartbeats, global, documentElement, run, keyListeners, pageListeners,
    state, makeRuntime,
    get now() { return now; },
    message: (message) => [...listeners].forEach((fn) => fn(message, {}, () => {})),
    // Moves the clock, fires every countdown/announce interval once and each heartbeat once per
    // full second it has accumulated.
    advance: (ms) => {
      now += ms;
      for (const { fn } of [...intervals.values()]) fn();
      for (const [id, beat] of [...heartbeats.entries()]) {
        beat.acc += ms;
        while (beat.acc >= beat.ms && heartbeats.has(id)) {
          beat.acc -= beat.ms;
          beat.fn();
        }
      }
    },
    // Fires a pageshow event on the window.
    pageshow: (persisted) => {
      for (const l of [...pageListeners]) if (l.type === 'pageshow') l.fn({ type: 'pageshow', persisted });
    },
    // Steps the clock in 250 ms intervals, like the real timer.
    run250: (ms) => { for (let t = 0; t < ms; t += 250) page.advance(250); },
    host: () => documentElement.children[0] ?? null,
    root: () => page.host()?.shadow ?? null,
    all,
    find: (pred) => all().find(pred) ?? null,
    // Matches a class token on HTML (className) or SVG (class attribute) elements.
    byClass: (name) => page.find((el) => hasClass(el, name)),
    allByClass: (name) => all().filter((el) => hasClass(el, name)),
    style: () => page.find((el) => el.tagName === 'STYLE')?.textContent ?? '',
    drain: () => page.byClass('drain'),
    vignette: () => page.byClass('vignette'),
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

const hasClass = (el, name) => `${el.className} ${el.attributes.class ?? ''}`.split(/\s+/).includes(name);

function showFull(page, deadline = page.now + 10000, extra = {}) {
  page.message({ type: 'showWarning', deadline, hostname: 'youtube.com', gainMin: 25, buildingName: 'naustet',
    buildingType: 2, minutes: 85, required: 120, ...extra });
}

test('overlay.js imports nothing, inlines the shared message strings and never reads storage', () => {
  assert.doesNotMatch(SOURCE, /\bimport\b/);
  assert.match(SOURCE, new RegExp(`'${COMMANDS.showWarning}'`));
  assert.match(SOURCE, new RegExp(`'${COMMANDS.hide}'`));
  assert.match(SOURCE, new RegExp(`'${INTENTS.countdownExpired}'`));
  assert.match(SOURCE, new RegExp(`'${INTENTS.abortSession}'`));
  assert.match(SOURCE, new RegExp(`const SHOW_ABORTED = '${COMMANDS.showAborted}';`));
  assert.match(SOURCE, new RegExp(`const START_SESSION = '${INTENTS.startSession}';`));
  assert.match(SOURCE, new RegExp(`const SHOW_REMINDER = '${COMMANDS.showReminder}';`));
  assert.match(SOURCE, new RegExp(`const CHOOSE_BREAK = '${INTENTS.chooseBreak}';`));
  assert.equal(COMMANDS.showReminder, 'showReminder');
  assert.equal(INTENTS.chooseBreak, 'chooseBreak');
  assert.equal(COMMANDS.showWarning, 'showWarning');
  assert.equal(COMMANDS.showAborted, 'showAborted');
  assert.equal(INTENTS.startSession, 'startSession');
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

test('reinjection while live (same runtime, id set) returns at once: same window, one of each listener', () => {
  const page = load();
  const record = page.global.__focusAppOverlay;
  assert.equal(record.runtime, page.chrome.runtime);
  assert.equal(typeof record.teardown, 'function');
  showFull(page);
  const host = page.host();
  page.run();
  assert.equal(page.global.__focusAppOverlay, record);
  assert.equal(page.host(), host);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.listeners.length, 1);
  assert.equal(page.pageListeners.length, 1);
  assert.equal(page.keyListeners.length, 1);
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
  // Without runtime.id the click sends nothing and tears the orphaned overlay down.
  for (const button of ['abortButton', 'closeButton']) {
    const page = load({ runtimeId: null });
    showFull(page);
    assert.doesNotThrow(() => page[button]().click());
    assert.deepEqual(page.sent, []);
    assert.equal(page.host(), null);
  }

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
  page.message({ type: 'showCornerTimer', gainMin: 25 });
  page.message({ type: 'somethingElse' });
  page.message(null);
  assert.equal(page.host(), null);
  assert.equal(page.keyListeners.length, 0);
  showFull(page);
  assert.ok(page.host());
  page.message({ type: 'showCornerTimer' });
  page.message({ type: 'somethingElse' });
  assert.ok(page.host());
  assert.equal(page.heading().textContent, HEADING);
  assert.equal(page.keyListeners.length, 1);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.intervals.size, 0);
  page.message({ type: 'hide' });
  showFull(page);
  assert.ok(page.host());
  assert.equal(page.figure(), '10');
});

// ---------- Story 2.4: ring, vignette, narrow layout, reduced motion ----------

// Bounds of the projected points of a group's polygons.
function polygonBounds(group) {
  const ys = [];
  const xs = [];
  for (const poly of group.children.filter((c) => c.tagName === 'POLYGON')) {
    for (const pair of poly.attributes.points.split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      xs.push(x);
      ys.push(y);
    }
  }
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

const rule = (style, selector) => {
  const at = style.indexOf(`${selector} {`);
  assert.ok(at >= 0, `missing rule ${selector}`);
  return style.slice(at, style.indexOf('}', at) + 1);
};

const mediaBlock = (style, query) => {
  const at = style.indexOf(`@media ${query} {`);
  assert.ok(at >= 0, `missing @media ${query}`);
  const end = style.indexOf('\n}', at);
  return style.slice(at, end + 2);
};

test('the ring: 104px SVG with track and drain, full at 10, drain offset set before insertion', () => {
  const page = load();
  const realAppend = page.documentElement.append;
  let offsetAtInsert = null;
  page.documentElement.append = (...nodes) => {
    const walk = (el) => [el, ...(el.shadow ? walk(el.shadow) : []), ...el.children.flatMap(walk)];
    const drain = nodes.flatMap(walk).find((el) => hasClass(el, 'drain'));
    offsetAtInsert = drain?.style.strokeDashoffset ?? null;
    realAppend(...nodes);
  };
  showFull(page);
  assert.equal(offsetAtInsert, '0');
  const dial = page.byClass('dial');
  const svg = dial.children[0];
  assert.equal(svg.tagName, 'SVG');
  assert.equal(svg.attributes.viewBox, '0 0 104 104');
  assert.equal(svg.attributes['aria-hidden'], 'true');
  const track = page.byClass('track');
  const drain = page.drain();
  for (const circle of [track, drain]) {
    assert.equal(circle.tagName, 'CIRCLE');
    assert.equal(circle.attributes.r, '46');
    assert.equal(circle.attributes['stroke-width'], '4');
  }
  assert.equal(drain.attributes.pathLength, '100');
  assert.equal(drain.attributes['stroke-dasharray'], '100 100');
  assert.equal(drain.attributes.transform, 'rotate(-90 52 52)');
  assert.equal(drain.style.strokeDashoffset, '0');
  // The figure sits in the dial, after the ring.
  assert.equal(dial.children[1], page.byClass('figure'));
  assert.equal(page.figure(), '10');
});

test('a late window starts at 7 with the ring 70% full; each tick drains 10% and restarts the pulse', () => {
  const page = load();
  showFull(page, page.now + 6500);
  assert.equal(page.figure(), '7');
  assert.equal(page.drain().style.strokeDashoffset, '-30');
  const figure = page.byClass('figure');
  const before = figure.className;
  assert.match(before, /^figure pulse-[ab]$/);
  page.advance(250);
  assert.equal(figure.className, before);
  page.run250(750);
  assert.equal(page.figure(), '6');
  assert.equal(page.drain().style.strokeDashoffset, '-40');
  assert.match(figure.className, /^figure pulse-[ab]$/);
  assert.notEqual(figure.className, before);
  page.run250(1000);
  assert.equal(page.figure(), '5');
  assert.equal(figure.className, before);
});

test('at 0 the ring is empty and countdownExpired is still sent once', () => {
  const page = load();
  showFull(page);
  const offsets = [];
  for (let i = 0; i < 44; i += 1) {
    page.advance(250);
    const o = page.drain().style.strokeDashoffset;
    if (offsets[offsets.length - 1] !== o) offsets.push(o);
  }
  assert.deepEqual(offsets, ['0', '-10', '-20', '-30', '-40', '-50', '-60', '-70', '-80', '-90', '-100']);
  assert.deepEqual(page.sent, [{ type: 'countdownExpired' }]);
});

test('a repeated showWarning with the same deadline keeps the pulse and ring as they are', () => {
  const page = load();
  const deadline = page.now + 10000;
  showFull(page, deadline);
  page.run250(1000);
  const figure = page.byClass('figure');
  const cls = figure.className;
  const offset = page.drain().style.strokeDashoffset;
  showFull(page, deadline);
  assert.equal(page.byClass('figure'), figure);
  assert.equal(figure.className, cls);
  assert.equal(page.drain().style.strokeDashoffset, offset);
});

test('the vignette sits before the heading block: tile, ghost, solid clipped to 85/120, scaffold', () => {
  const page = load();
  showFull(page);
  const head = page.byClass('head');
  assert.ok(hasClass(head, 'has-vignette'));
  const vignette = page.vignette();
  assert.equal(head.children[0], vignette);
  assert.ok(head.children[1].children.includes(page.heading()));
  assert.equal(vignette.tagName, 'SVG');
  assert.equal(vignette.namespace, 'http://www.w3.org/2000/svg');
  assert.equal(vignette.attributes['aria-hidden'], 'true');
  // Naust stands on a shore tile under a dark lift ellipse.
  const tile = page.byClass('tile');
  assert.equal(tile.children[0].tagName, 'ELLIPSE');
  assert.equal(tile.children[0].attributes.fill, '#0c2233');
  assert.equal(tile.children[0].attributes.opacity, '.35');
  assert.equal(tile.children.at(-1).attributes.fill, '#e9e2cf');

  const ghost = page.byClass('ghost');
  assert.equal(ghost.attributes.fill, 'none');
  assert.equal(ghost.attributes.stroke, '#e9e2cf');
  assert.equal(ghost.attributes['stroke-width'], '1.5');
  assert.equal(ghost.attributes['stroke-dasharray'], '5 5');
  assert.equal(ghost.attributes.opacity, '.7');
  assert.ok(ghost.children.every((c) => c.attributes.fill === undefined));

  const solid = page.byClass('solid');
  assert.ok(solid.children.length > 0);
  assert.ok(solid.children.every((c) => typeof c.attributes.fill === 'string'));
  const clipPath = page.find((el) => el.tagName === 'CLIPPATH');
  assert.equal(solid.attributes['clip-path'], `url(#${clipPath.attributes.id})`);
  const b = polygonBounds(ghost);
  const rect = page.byClass('build-clip');
  const h = Number(rect.attributes.height);
  assert.ok(Math.abs(h - ((b.maxY - b.minY) * 85) / 120) < 0.05);
  assert.ok(Math.abs(Number(rect.attributes.y) + h - b.maxY) < 0.05);
  assert.ok(Math.abs(Number(rect.attributes.x) - b.minX) < 0.05);

  const scaffold = page.byClass('scaffold');
  assert.equal(scaffold.attributes.stroke, '#d8cfb8');
  assert.equal(scaffold.attributes['stroke-width'], '1.4');
  assert.ok(scaffold.children.length >= 3);
  // Texts are unchanged: the SVG adds none.
  assert.deepEqual(page.texts(), [HEADING, LINE, '10', STAKE, DOMAIN, 'Avbryt økt']);
});

test('every building type 1..6 draws a tile, a ghost and a non-empty solid group', () => {
  const tiles = {};
  for (let type = 1; type <= 6; type += 1) {
    const page = load();
    showFull(page, page.now + 10000, { buildingType: type, minutes: 30, required: 60 });
    const vignette = page.vignette();
    assert.ok(vignette, `type ${type}`);
    assert.ok(page.byClass('ghost').children.length > 0, `ghost ${type}`);
    assert.ok(page.byClass('solid').children.length > 0, `solid ${type}`);
    assert.ok(page.byClass('scaffold'), `scaffold ${type}`);
    // The tile's top face is the polygon with a hairline.
    tiles[type] = page.byClass('tile').children.find((c) => c.attributes.stroke).attributes.fill;
    assert.equal(page.allByClass('vignette').length, 1);
  }
  assert.deepEqual(tiles, { 1: '#7fb069', 2: '#e9e2cf', 3: '#7fb069', 4: '#7fb069', 5: '#8c9a8f', 6: '#e9e2cf' });
});

test('the Stabbur vignette copies island.js: three posts, floor box, gable, door', () => {
  const page = load();
  showFull(page, page.now + 10000, { buildingType: 1, minutes: 15, required: 60 });
  const solid = page.byClass('solid');
  assert.equal(solid.children.length, 3 + 3 + 4 + 1);
  const fills = new Set(solid.children.map((c) => c.attributes.fill));
  assert.deepEqual([...fills].sort(), ['#2b2827', '#3a3634', '#8e2d22', '#b23a2c']);
  const b = polygonBounds(page.byClass('ghost'));
  const h = Number(page.byClass('build-clip').attributes.height);
  assert.ok(Math.abs(h - (b.maxY - b.minY) / 4) < 0.05);
});

test('clip-path ids are unique across windows', () => {
  const page = load();
  showFull(page);
  const first = page.find((el) => el.tagName === 'CLIPPATH').attributes.id;
  page.advance(1000);
  showFull(page, page.now + 10000);
  const second = page.find((el) => el.tagName === 'CLIPPATH').attributes.id;
  assert.notEqual(first, second);
});

test('frac 0 draws ghost and scaffold but no solid; frac over 1 is full with no scaffold', () => {
  const empty = load();
  showFull(empty, empty.now + 10000, { minutes: 0 });
  assert.ok(empty.byClass('ghost'));
  assert.ok(empty.byClass('scaffold'));
  assert.equal(empty.byClass('solid'), null);
  assert.equal(empty.find((el) => el.tagName === 'CLIPPATH'), null);

  const over = load();
  showFull(over, over.now + 10000, { minutes: 200, required: 120 });
  assert.ok(over.byClass('ghost'));
  assert.equal(over.byClass('scaffold'), null);
  const b = polygonBounds(over.byClass('ghost'));
  assert.ok(Math.abs(Number(over.byClass('build-clip').attributes.height) - (b.maxY - b.minY)) < 0.05);
});

test('no vignette data: no vignette element, the rest of the window is shown', () => {
  const cases = [
    { buildingType: undefined }, { buildingType: 0 }, { buildingType: 7 }, { buildingType: 'naust' },
    { buildingType: 2.5 }, { required: 0 }, { required: undefined }, { minutes: undefined },
    { minutes: Number.NaN }, { minutes: Infinity }, { required: -60 },
  ];
  for (const extra of cases) {
    const page = load();
    assert.doesNotThrow(() => showFull(page, page.now + 10000, extra));
    assert.equal(page.vignette(), null, JSON.stringify(extra));
    assert.equal(page.find((el) => el.tagName === 'SVG' && el.attributes.class === 'vignette'), null);
    assert.ok(!hasClass(page.byClass('head'), 'has-vignette'));
    assert.deepEqual(page.texts(), [HEADING, LINE, '10', STAKE, DOMAIN, 'Avbryt økt']);
    assert.ok(page.drain());
    assert.equal(page.buttons().length, 2);
  }
});

test('stylesheet: dialog, rise, close, heading and figure follow DESIGN.md', () => {
  const page = load();
  showFull(page);
  const style = page.style();
  const dialog = rule(style, '.dialog');
  assert.match(dialog, /max-width: 440px/);
  assert.match(dialog, /background: #122a3e/);
  assert.match(dialog, /border: 1px solid #2c5470/);
  assert.match(dialog, /border-radius: 12px/);
  assert.match(dialog, /box-shadow: 0 18px 40px -12px rgba\(5,15,25,\.6\)/);
  assert.match(dialog, /padding: 24px/);
  assert.match(dialog, /gap: 20px/);
  assert.match(dialog, /animation: fa-rise 0\.5s cubic-bezier\(\.16,1,\.3,1\)/);
  assert.match(style, /@keyframes fa-rise \{ from \{ transform: translateY\(10px\); \} to \{ transform: none; \} \}/);
  const close = rule(style, '.close');
  assert.match(close, /width: 36px; height: 36px/);
  assert.match(close, /top: 12px; right: 12px/);
  assert.match(close, /border-radius: 8px/);
  assert.match(close, /color: #b4c8d6/);
  assert.match(rule(style, '.close:hover'), /color: #eef3f6; background: #183650/);
  const heading = rule(style, '.heading');
  assert.match(heading, /font: 700 26px\/1\.15 /);
  assert.match(heading, /letter-spacing: -0\.01em/);
  assert.match(rule(style, '.head.has-vignette'), /grid-template-columns: 112px 1fr; gap: 16px/);
  assert.match(rule(style, '.vignette'), /width: 112px; height: 104px/);
  const figure = rule(style, '.figure');
  assert.match(figure, /font: 700 52px\/1 /);
  assert.match(figure, /letter-spacing: -0\.02em/);
  assert.match(figure, /color: #f0a090/);
  assert.match(figure, /font-variant-numeric: tabular-nums/);
});

test('stylesheet: ring, pulse, count row, stake, domain and the quiet abort button', () => {
  const page = load();
  showFull(page);
  const style = page.style();
  assert.match(rule(style, '.dial'), /width: 104px; height: 104px/);
  assert.match(rule(style, '.track'), /stroke: #2c5470; stroke-width: 4px/);
  const drain = rule(style, '.drain');
  assert.match(drain, /stroke: #f0a090; stroke-width: 4px/);
  assert.match(drain, /transition: stroke-dashoffset 1s linear/);
  assert.match(rule(style, '.figure.pulse-a'), /animation: fa-pulse-a 1s /);
  assert.match(rule(style, '.figure.pulse-b'), /animation: fa-pulse-b 1s /);
  for (const name of ['fa-pulse-a', 'fa-pulse-b']) {
    assert.match(style, new RegExp(`@keyframes ${name} \\{ from \\{ opacity: 0\\.4; \\} to \\{ opacity: 1; \\} \\}`));
  }
  const count = rule(style, '.count');
  assert.match(count, /gap: 18px/);
  assert.match(count, /padding-top: 20px; border-top: 1px solid #2c5470/);
  const stake = rule(style, '.stake');
  assert.match(stake, /font-size: 15px; font-weight: 600; color: #e3b04b/);
  assert.match(stake, /overflow-wrap: anywhere/);
  assert.match(rule(style, '.domain'), /font-size: 14px; color: #b4c8d6/);
  assert.match(rule(style, '.domain'), /overflow-wrap: anywhere/);
  assert.match(rule(style, '.facts'), /min-width: 0/);
  // The heading clears the 36px close button (12px inset) by 8px at 24px dialog padding.
  assert.match(rule(style, '.head'), /padding-right: 32px/);
  const abort = rule(style, '.abort');
  assert.match(abort, /padding: 10px 16px; border: 1px solid #2c5470; border-radius: 10px/);
  assert.match(abort, /background: transparent; color: #b4c8d6; font: 600 15px/);
  assert.match(abort, /align-self: flex-start/);
  assert.match(rule(style, '.abort:hover'), /color: #eef3f6; border-color: #b4c8d6/);
  assert.match(style, /\.close:focus-visible, \.abort:focus-visible \{ outline: 2px solid #e3b04b; outline-offset: 3px; \}/);
});

test('stylesheet: narrow layout below 480px', () => {
  const page = load();
  showFull(page);
  const narrow = mediaBlock(page.style(), '(max-width: 479.98px)');
  assert.match(narrow, /\.dialog \{ padding: 20px; gap: 16px; \}/);
  assert.match(narrow, /\.head\.has-vignette \{ grid-template-columns: 80px 1fr; gap: 12px; \}/);
  assert.match(narrow, /\.vignette \{ width: 80px; height: 74px; \}/);
  assert.match(narrow, /\.head \{ padding-right: 36px; \}/);
  assert.match(narrow, /\.dial \{ width: 88px; height: 88px; \}/);
  assert.match(narrow, /\.figure \{ font-size: 44px; \}/);
  assert.match(narrow, /\.heading \{ font-size: 22px; \}/);
});

test('stylesheet: reduced motion removes rise and pulse and keeps the ring full and static', () => {
  const page = load();
  showFull(page);
  const reduced = mediaBlock(page.style(), '(prefers-reduced-motion: reduce)');
  assert.match(reduced, /\.dialog, \.figure\.pulse-a, \.figure\.pulse-b \{ animation: none; \}/);
  assert.match(reduced, /\.drain \{ stroke-dashoffset: 0 !important; transition: none; \}/);
  // No JS media branching: CSS only.
  assert.doesNotMatch(SOURCE, /matchMedia/);
});

test('Soft Coral #f0a090 is the only red UI colour in the stylesheet', () => {
  const page = load();
  showFull(page);
  const hexes = new Set(page.style().match(/#[0-9a-f]{6}\b/gi).map((h) => h.toLowerCase()));
  const reddish = [...hexes].filter((hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min || max !== r) return false;
    const hue = (60 * ((g - b) / (max - min)) + 360) % 360;
    const sat = (max - min) / max;
    return sat > 0.2 && (hue < 25 || hue > 335);
  });
  assert.deepEqual(reddish, ['#f0a090']);
  // No web fonts or external assets.
  assert.doesNotMatch(page.style(), /@font-face|url\(/);
});

test('the host element carries an inline all: initial reset as well as :host', () => {
  const page = load();
  showFull(page);
  assert.equal(page.host().attributes.style, 'all: initial !important;');
  assert.match(page.style(), /:host \{ all: initial; \}/);
});

test('every ghost (types 1–6) has the same bounds as island.js formBounds(type)', () => {
  const required = { 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 };
  for (const type of [1, 2, 3, 4, 5, 6]) {
    const page = load();
    showFull(page, page.now + 10000, { buildingType: type, minutes: 15, required: required[type] });
    const b = polygonBounds(page.byClass('ghost'));
    const island = formBounds(type);
    for (const key of ['minX', 'maxX', 'minY', 'maxY']) {
      assert.ok(Math.abs(b[key] - island[key]) < 0.05, `type ${type} ${key}: ${b[key]} vs ${island[key]}`);
    }
  }
});

test('every solid (types 1–6) has the same planes and fills as island.js buildingThumbnail(type)', () => {
  const required = { 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 };
  const parse = (points) => points.split(' ').map((pair) => pair.split(',').map(Number));
  for (const type of [1, 2, 3, 4, 5, 6]) {
    const page = load();
    showFull(page, page.now + 10000, { buildingType: type, minutes: 15, required: required[type] });
    const overlay = page.byClass('solid').children.filter((c) => c.tagName === 'POLYGON');
    const island = [...buildingThumbnail(type).matchAll(/<polygon points="([^"]+)" fill="([^"]+)"\/>/g)];
    assert.equal(overlay.length, island.length, `type ${type}: plane count`);
    overlay.forEach((poly, i) => {
      assert.equal(poly.attributes.fill, island[i][2], `type ${type} plane ${i}: fill`);
      const a = parse(poly.attributes.points);
      const b = parse(island[i][1]);
      assert.equal(a.length, b.length, `type ${type} plane ${i}: points`);
      a.forEach(([x, y], j) => {
        assert.ok(Math.abs(x - b[j][0]) < 0.05 && Math.abs(y - b[j][1]) < 0.05, `type ${type} plane ${i} point ${j}`);
      });
    });
  }
});

// SCAFFOLD sizes shared by both copies (island.js and overlay.js).
const SCAFFOLD = { 1: { w: 13, d: 12 }, 2: { w: 26, d: 15 }, 3: { w: 19, d: 12 }, 4: { w: 24, d: 17 }, 5: { w: 10, d: 10 }, 6: { w: 23, d: 8 } };

test('scaffolding (types 1–6): posts at each SCAFFOLD footprint, top just above the built height', () => {
  const P = (x, y, z) => [(x - y) * 0.82, (x + y) * 0.47 - z];
  const required = { 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 };
  for (const type of [1, 2, 3, 4, 5, 6]) {
    const { w: W, d: D } = SCAFFOLD[type];
    const zMax = formBounds(type).zMax;
    for (const frac of [0.25, 0.5]) {
      const page = load();
      showFull(page, page.now + 10000, { buildingType: type, minutes: required[type] * frac, required: required[type] });
      const lines = page.byClass('scaffold').children;
      const ys = lines.flatMap((l) => [Number(l.attributes.y1), Number(l.attributes.y2)]);
      const top = Math.min(...ys);
      const highestPost = Math.min(...[[-W, D], [W, D], [W, -D]].map(([x, y]) => P(x, y, zMax * (frac + 0.15))[1]));
      assert.ok(Math.abs(top - highestPost) < 0.05, `type ${type}: top ${top} vs ${highestPost}`);
      assert.ok(top < Number(page.byClass('build-clip').attributes.y), `type ${type}: above the built part`);
      const posts = lines.slice(0, 3).map((l) => [Number(l.attributes.x1), Number(l.attributes.y1)]);
      const expected = [P(-W, D, 0), P(W, D, 0), P(W, -D, 0)];
      posts.forEach(([x, y], i) => {
        assert.ok(Math.abs(x - expected[i][0]) < 0.05 && Math.abs(y - expected[i][1]) < 0.05, `type ${type} post ${i}`);
      });
      lines.slice(0, 3).forEach((l) => assert.equal(l.attributes.x1, l.attributes.x2));
    }
  }
});

// ---------- Story 2.6: the aborted prompt ----------

const ABORTED_HEADING = 'Økta ble avbrutt';
const ABORTED_LINE = 'Vil du starte en ny?';
const ABORTED_NOTE = 'Naustet står som før, med 85 av 120 min.';
const START = 'Start ny økt';
const START_SUB = '+25 min til naustet';
const ABORTED_TEXTS = [ABORTED_HEADING, ABORTED_LINE, ABORTED_NOTE, START, START_SUB, 'Nei takk'];

function showAbortedFull(page, extra = {}) {
  page.message({ type: 'showAborted', buildingType: 2, buildingName: 'naustet', minutes: 85, required: 120,
    lengthMin: 25, ...extra });
}

const startButton = (page) => page.find((el) => el.tagName === 'BUTTON' && hasClass(el, 'btn-primary'));
const noButton = (page) => page.find((el) => el.tagName === 'BUTTON' && el.textContent === 'Nei takk');
const lukkButton = (page) => page.find((el) => el.tagName === 'BUTTON' && el.attributes['aria-label'] === 'Lukk');
// Lets pending promise callbacks run.
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('showAborted with no window open builds a fresh prompt with the exact texts', () => {
  const page = load();
  showAbortedFull(page);
  const host = page.host();
  assert.ok(host);
  assert.equal(host.shadowMode, 'closed');
  assert.equal(page.documentElement.children.length, 1);
  assert.deepEqual(page.texts(), ABORTED_TEXTS);
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  assert.equal(dialog.attributes['aria-modal'], 'true');
  assert.equal(dialog.attributes['aria-labelledby'], page.heading().attributes.id);
  assert.equal(page.find((el) => el.attributes.id === dialog.attributes['aria-describedby']).textContent, ABORTED_LINE);
  assert.ok(page.vignette());
  assert.equal(page.byClass('figure'), null);
  assert.equal(page.drain(), null);
  assert.equal(page.byClass('dial'), null);
  assert.equal(page.abortButton(), null);
  assert.equal(page.buttons().length, 3);
  assert.equal(page.keyListeners.length, 1);
  assert.equal(page.active(), page.heading());
  assert.equal(page.heading().attributes.tabindex, '-1');
  assert.equal(page.all().filter((el) => el.attributes['aria-live'] === 'assertive').length, 1);
  assert.ok(page.all().every((el) => !String(el.textContent).includes('undefined')));
  assert.ok(page.texts().every((t) => !/mist|tap|tapt/i.test(t)));
});

test('the aborted close button is named «Lukk», the primary holds the gain line, DOM order like the mock', () => {
  const page = load();
  showAbortedFull(page);
  const close = lukkButton(page);
  assert.ok(close);
  assert.equal(close.attributes.title, 'Lukk');
  assert.equal(close.attributes.type, 'button');
  assert.equal(close.children[0].tagName, 'SVG');
  assert.equal(page.closeButton(), null);
  const start = startButton(page);
  assert.deepEqual(start.children.map((c) => [c.className, c.textContent]), [['label', START], ['sub', START_SUB]]);
  assert.equal(start.attributes.type, 'button');
  assert.equal(noButton(page).attributes.type, 'button');
  assert.ok(hasClass(noButton(page), 'btn-secondary'));
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  assert.equal(dialog.children[0], close);
  assert.equal(dialog.children.at(-1), page.live());
  const actions = page.byClass('actions');
  assert.deepEqual(actions.children, [start, noButton(page)]);
});

test('showAborted over the warning changes it in place: same host, interval stopped, live region reused', () => {
  const page = load();
  showFull(page);
  page.run250(5000);
  const host = page.host();
  const scrim = page.byClass('scrim');
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  const live = page.live();
  assert.equal(live.textContent, '5 sekunder igjen.');
  page.abortButton().click();
  assert.deepEqual(page.sent, [{ type: 'abortSession' }]);
  showAbortedFull(page);
  assert.equal(page.host(), host);
  assert.equal(page.byClass('scrim'), scrim);
  assert.equal(page.find((el) => el.attributes.role === 'alertdialog'), dialog);
  assert.equal(page.live(), live);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);
  assert.deepEqual(page.texts(), ABORTED_TEXTS);
  assert.equal(page.byClass('figure'), null);
  assert.equal(page.drain(), null);
  assert.equal(page.active(), page.heading());
  assert.equal(live.textContent, '');
  // One interval for the announcement, gone after the first tick.
  assert.equal(page.intervals.size, 1);
  page.advance(250);
  assert.equal(live.textContent, 'Økta ble avbrutt.');
  assert.equal(page.intervals.size, 0);
  page.run250(20000);
  // No countdownExpired from the stopped countdown.
  assert.deepEqual(page.sent, [{ type: 'abortSession' }]);
  assert.equal(live.textContent, 'Økta ble avbrutt.');
});

test('a fresh prompt announces «Økta ble avbrutt.» on the first tick only', () => {
  const page = load();
  showAbortedFull(page);
  assert.equal(page.live().textContent, '');
  page.advance(250);
  assert.equal(page.live().textContent, 'Økta ble avbrutt.');
  assert.equal(page.intervals.size, 0);
});

test('the aborted prompt ignores hide; it stays until dismissed', () => {
  const page = load();
  showAbortedFull(page);
  const host = page.host();
  page.message({ type: 'hide' });
  page.message({ type: 'hide', tabId: 3 });
  assert.equal(page.host(), host);
  assert.equal(page.keyListeners.length, 1);
  assert.deepEqual(page.texts(), ABORTED_TEXTS);
});

test('a showWarning replaces the aborted prompt; a new showAborted replaces it too', () => {
  const page = load();
  const deadline = page.now + 10000;
  showFull(page, deadline);
  showAbortedFull(page);
  // The same deadline is a no-op only in warning mode: here it is a new warning.
  showFull(page, deadline);
  assert.equal(page.heading().textContent, HEADING);
  assert.equal(page.figure(), '10');
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);
  assert.equal(page.intervals.size, 1);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);

  const again = load();
  showAbortedFull(again);
  const host = again.host();
  showAbortedFull(again, { buildingType: 1, buildingName: 'stabburet', minutes: 15, required: 60, lengthMin: 30 });
  assert.equal(again.host(), host);
  assert.deepEqual(again.texts(), [ABORTED_HEADING, ABORTED_LINE, 'Stabburet står som før, med 15 av 60 min.',
    START, '+30 min til stabburet', 'Nei takk']);
  assert.equal(again.buttons().length, 3);
  assert.equal(again.allByClass('vignette').length, 1);
  assert.equal(again.intervals.size, 1);
});

test('«Nei takk», the close button and Esc remove the prompt locally and send nothing', () => {
  for (const how of ['no', 'close', 'esc']) {
    const page = load();
    showFull(page);
    showAbortedFull(page);
    if (how === 'no') noButton(page).click();
    else if (how === 'close') lukkButton(page).click();
    else {
      const event = page.key('Escape');
      assert.equal(event.defaultPrevented, true);
    }
    assert.equal(page.host(), null, how);
    assert.equal(page.documentElement.children.length, 0);
    assert.equal(page.intervals.size, 0);
    assert.equal(page.keyListeners.length, 0);
    assert.deepEqual(page.sent, [], how);
    // Page keys are free again.
    const event = page.key('Escape');
    assert.equal(event.defaultPrevented, false);
    assert.equal(event.stopped, false);
  }
});

test('aborted keys: Tab cycles «Start ny økt» → «Nei takk» → close; Enter/Space act only on a button', () => {
  const page = load();
  showAbortedFull(page);
  const order = [];
  for (let i = 0; i < 4; i += 1) {
    const event = page.key('Tab');
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.stopped, true);
    order.push(page.active());
  }
  assert.deepEqual(order, [startButton(page), noButton(page), lukkButton(page), startButton(page)]);
  page.key('Tab', { shiftKey: true });
  assert.equal(page.active(), lukkButton(page));
  page.key('Tab', { shiftKey: true });
  assert.equal(page.active(), noButton(page));

  const back = load();
  showAbortedFull(back);
  back.key('Tab', { shiftKey: true });
  assert.equal(back.active(), lukkButton(back));

  const keys = load();
  showAbortedFull(keys);
  for (const key of ['Enter', ' ']) {
    const event = keys.key(key);
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.stopped, true);
  }
  noButton(keys).focus();
  for (const key of ['Enter', ' ']) {
    const event = keys.key(key);
    assert.equal(event.defaultPrevented, false);
    assert.equal(event.stopped, true);
  }
  assert.ok(keys.host());
  assert.deepEqual(keys.sent, []);
});

test('«Start ny økt» sends startSession once while waiting; on { ok: true } the prompt stays', async () => {
  const page = load({ reply: () => Promise.resolve({ ok: true }) });
  showAbortedFull(page);
  const host = page.host();
  startButton(page).click();
  startButton(page).click();
  assert.deepEqual(page.sent, [{ type: 'startSession' }]);
  await settle();
  assert.equal(page.host(), host);
  // The reducer's recheck then sends showWarning, which replaces the prompt.
  showFull(page);
  assert.equal(page.heading().textContent, HEADING);
  assert.equal(page.figure(), '10');
});

test('«Start ny økt» not ok: rejected, undefined, a rejected or throwing send, or no runtime.id remove the prompt', async () => {
  const replies = [
    () => Promise.resolve({ ok: false, reason: 'wrongPhase' }),
    () => Promise.resolve(undefined),
    () => undefined,
    () => Promise.reject(new Error('no receiver')),
    () => { throw new Error('Extension context invalidated'); },
  ];
  for (const [i, reply] of replies.entries()) {
    const page = load({ reply });
    showAbortedFull(page);
    assert.doesNotThrow(() => startButton(page).click());
    await settle();
    assert.equal(page.host(), null, `reply ${i}`);
    assert.equal(page.keyListeners.length, 0);
    assert.deepEqual(page.sent, [{ type: 'startSession' }]);
  }
  const gone = load({ runtimeId: null });
  showAbortedFull(gone);
  startButton(gone).click();
  await settle();
  assert.equal(gone.host(), null);
  assert.deepEqual(gone.sent, []);
});

test('after an { ok: true } reply with no showWarning following, a second click sends startSession again', async () => {
  const page = load({ reply: () => Promise.resolve({ ok: true }) });
  showAbortedFull(page);
  startButton(page).click();
  await settle();
  startButton(page).click();
  await settle();
  assert.deepEqual(page.sent, [{ type: 'startSession' }, { type: 'startSession' }]);
  assert.ok(page.host());
});

test('a late rejection does not remove a newer window', async () => {
  let answer;
  const page = load({ reply: () => new Promise((resolve) => { answer = resolve; }) });
  showAbortedFull(page);
  startButton(page).click();
  showFull(page);
  answer({ ok: false, reason: 'wrongPhase' });
  await settle();
  assert.ok(page.host());
  assert.equal(page.heading().textContent, HEADING);

  const prompt = load({ reply: () => new Promise((resolve) => { answer = resolve; }) });
  showAbortedFull(prompt);
  startButton(prompt).click();
  showAbortedFull(prompt);
  answer(undefined);
  await settle();
  assert.ok(prompt.host());
  assert.equal(prompt.heading().textContent, ABORTED_HEADING);
});

test('missing data omits the note and the gain line, never shows undefined', () => {
  const cases = [
    { type: 'showAborted' },
    { type: 'showAborted', buildingName: '', minutes: 85, required: 120, lengthMin: 25 },
    { type: 'showAborted', buildingName: 'naustet', minutes: 'x', required: 120, lengthMin: 'y' },
  ];
  for (const message of cases) {
    const page = load();
    page.message(message);
    assert.deepEqual(page.texts(), [ABORTED_HEADING, ABORTED_LINE, START, 'Nei takk'], JSON.stringify(message));
    assert.equal(page.vignette(), null);
    assert.equal(page.buttons().length, 3);
    assert.ok(page.all().every((el) => !String(el.textContent).includes('undefined')));
  }
  const noNote = load();
  noNote.message({ type: 'showAborted', buildingName: 'naustet', lengthMin: 25 });
  assert.deepEqual(noNote.texts(), [ABORTED_HEADING, ABORTED_LINE, START, START_SUB, 'Nei takk']);
  const noSub = load();
  noSub.message({ type: 'showAborted', buildingType: 2, buildingName: 'naustet', minutes: 85, required: 120 });
  assert.deepEqual(noSub.texts(), [ABORTED_HEADING, ABORTED_LINE, ABORTED_NOTE, START, 'Nei takk']);
  assert.ok(noSub.vignette());
});

test('the overlay sends only abortSession, countdownExpired, openApp, startSession and chooseBreak', () => {
  // Calls of send()/request() and awaitReply(button, TYPE, seq), not their definitions; awaitReply
  // passes its own `type` parameter to request().
  const direct = [...SOURCE.matchAll(/(?<!function )\b(?:send|request)\((\w+)\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(direct)].sort(), ['ABORT_SESSION', 'COUNTDOWN_EXPIRED', 'OPEN_APP', 'type']);
  const viaReply = [...SOURCE.matchAll(/(?<!function )\bawaitReply\(\w+, (\w+), \w+\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(viaReply)].sort(), ['CHOOSE_BREAK', 'START_SESSION']);
  assert.equal(SOURCE.match(/\brequest\(/g).length, 2, 'request is called only inside awaitReply');
  // runtime.sendMessage (the instance's captured chrome.runtime) is called only inside send() and request().
  assert.equal(SOURCE.match(/\bsendMessage\(/g).length, 2);
  for (const name of ['send', 'request']) {
    const at = SOURCE.indexOf(`function ${name}(type)`);
    const end = SOURCE.slice(at).search(/\r?\n  \}\r?\n/);
    const body = SOURCE.slice(at, at + end);
    assert.match(body, /\bruntime\.sendMessage\(\{ type \}\)/, name);
  }
});

test('stylesheet: aborted note, actions and buttons per the mock; no red in the aborted rules', () => {
  const page = load();
  showAbortedFull(page);
  const style = page.style();
  assert.match(rule(style, '.note'), /font-size: 14px; color: #b4c8d6/);
  assert.match(rule(style, '.actions'), /display: flex; flex-direction: column; gap: 10px/);
  const btn = rule(style, '.btn');
  assert.match(btn, /padding: 14px 18px/);
  assert.match(btn, /border-radius: 10px; font: 600 16px\/1\.2 /);
  const primary = rule(style, '.btn-primary');
  assert.match(primary, /background: #e3b04b; color: #16324a; font-size: 17px; padding: 16px 18px/);
  assert.match(rule(style, '.btn-primary:hover'), /background: #ecc068/);
  assert.match(rule(style, '.btn-primary .sub'), /font-size: 13px; font-weight: 500/);
  assert.match(rule(style, '.btn-secondary'), /background: transparent; color: #eef3f6; border-color: #2c5470/);
  assert.match(rule(style, '.btn-secondary:hover'), /border-color: #b4c8d6; background: #183650/);
  assert.match(rule(style, '.btn:focus-visible'), /outline: 2px solid #e3b04b; outline-offset: 3px/);
  const aborted = ['.note', '.actions', '.btn', '.btn:active', '.btn-primary', '.btn-primary:hover',
    '.btn .label, .btn .sub', '.btn-primary .sub', '.btn-secondary', '.btn-secondary:hover', '.btn:focus-visible']
    .map((sel) => rule(style, sel)).join('\n');
  assert.doesNotMatch(aborted, /#f0a090|#b23a2c|#8e2d22|red/i);
  assert.match(mediaBlock(style, '(prefers-reduced-motion: reduce)'), /\.btn \{ transition: none; \}/);
});

// ---------- Story 2.7: the reminder after a completed session ----------

const REMINDER_HEADING = 'Økta er ferdig';
const REMINDER_LINE = 'Naustet fikk 25 min og står på 110 av 120 min. Velg ny økt eller pause.';
const REMINDER_NOTE = 'Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.';
const NEW_SESSION = 'Ny økt';
const NEW_SUB = '+25 min til naustet';
const PAUSE = 'Ta pause · 5 min';
const REMINDER_TEXTS = [REMINDER_HEADING, REMINDER_LINE, REMINDER_NOTE, NEW_SESSION, NEW_SUB, PAUSE];

function reminderPayload(extra = {}) {
  return { type: 'showReminder', gainMin: 25, buildingType: 2, buildingName: 'naustet', minutes: 110, required: 120,
    breakMin: 5, lengthMin: 25, nextBuildingType: 2, nextBuildingName: 'naustet', ...extra };
}
const showReminderFull = (page, extra = {}) => page.message(reminderPayload(extra));
const pauseButton = (page) => page.find((el) => el.tagName === 'BUTTON' && hasClass(el, 'btn-secondary'));

test('showReminder with no window open builds a fresh reminder with the exact texts', () => {
  const page = load();
  showReminderFull(page);
  const host = page.host();
  assert.ok(host);
  assert.equal(host.shadowMode, 'closed');
  assert.equal(page.documentElement.children.length, 1);
  assert.deepEqual(page.texts(), REMINDER_TEXTS);
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  assert.equal(dialog.attributes['aria-modal'], 'true');
  assert.equal(page.find((el) => el.attributes.id === dialog.attributes['aria-describedby']).textContent, REMINDER_LINE);
  assert.ok(page.vignette());
  assert.equal(page.byClass('dial'), null);
  assert.equal(page.byClass('figure'), null);
  assert.equal(page.abortButton(), null);
  assert.equal(page.buttons().length, 3);
  const close = lukkButton(page);
  assert.ok(close);
  assert.equal(close.attributes.title, 'Lukk');
  assert.equal(dialog.children[0], close);
  assert.equal(dialog.children.at(-1), page.live());
  const start = startButton(page);
  assert.deepEqual(start.children.map((c) => [c.className, c.textContent]), [['label', NEW_SESSION], ['sub', NEW_SUB]]);
  assert.deepEqual(page.byClass('actions').children, [start, pauseButton(page)]);
  assert.equal(pauseButton(page).textContent, PAUSE);
  assert.equal(page.active(), page.heading());
  assert.equal(page.heading().attributes.tabindex, '-1');
  assert.equal(page.keyListeners.length, 1);
  assert.ok(page.all().every((el) => !String(el.textContent).includes('undefined')));
  assert.ok(page.texts().every((t) => !/tap|tapt|avbr/i.test(t)));
});

test('the reminder line says «står ferdig» when minutes equal required; other payload values follow', () => {
  const page = load();
  showReminderFull(page, { gainMin: 40, buildingType: 1, buildingName: 'stabburet', minutes: 60, required: 60,
    breakMin: 10, lengthMin: 40, nextBuildingType: 6, nextBuildingName: 'brygga' });
  assert.deepEqual(page.texts(), [REMINDER_HEADING, 'Stabburet fikk 40 min og står ferdig. Velg ny økt eller pause.',
    REMINDER_NOTE, NEW_SESSION, '+40 min til brygga', 'Ta pause · 10 min']);
  // Finished: full solid, no scaffold.
  assert.equal(page.byClass('scaffold'), null);
});

test('reminder missing data: plain line, no sub, «Ta pause», never undefined', () => {
  const cases = [
    { type: 'showReminder' },
    reminderPayload({ buildingName: '', nextBuildingName: '', breakMin: undefined }),
    reminderPayload({ gainMin: 'x', nextBuildingName: undefined, breakMin: 'y' }),
    reminderPayload({ minutes: null, lengthMin: null, breakMin: null }),
  ];
  for (const message of cases) {
    const page = load();
    page.message(message);
    assert.deepEqual(page.texts(), [REMINDER_HEADING, 'Velg ny økt eller pause.', REMINDER_NOTE, NEW_SESSION, 'Ta pause'],
      JSON.stringify(message));
    assert.equal(page.buttons().length, 3);
    assert.ok(page.all().every((el) => !String(el.textContent).includes('undefined')));
  }
  const noVignette = load();
  noVignette.message({ type: 'showReminder' });
  assert.equal(noVignette.vignette(), null);
});

test('showReminder over the warning changes it in place: same host, interval stopped, live region announces', () => {
  const page = load();
  showFull(page);
  page.run250(5000);
  const host = page.host();
  const scrim = page.byClass('scrim');
  const dialog = page.find((el) => el.attributes.role === 'alertdialog');
  const live = page.live();
  assert.equal(live.textContent, '5 sekunder igjen.');
  showReminderFull(page);
  assert.equal(page.host(), host);
  assert.equal(page.byClass('scrim'), scrim);
  assert.equal(page.find((el) => el.attributes.role === 'alertdialog'), dialog);
  assert.equal(page.live(), live);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);
  assert.deepEqual(page.texts(), REMINDER_TEXTS);
  assert.equal(page.drain(), null);
  assert.equal(page.active(), page.heading());
  assert.equal(live.textContent, '');
  assert.equal(page.intervals.size, 1);
  page.advance(250);
  assert.equal(live.textContent, 'Økta er ferdig.');
  assert.equal(page.intervals.size, 0);
  page.run250(20000);
  // The stopped countdown never sends countdownExpired.
  assert.deepEqual(page.sent, []);
});

test('a fresh reminder announces «Økta er ferdig.» on the first tick only', () => {
  const page = load();
  showReminderFull(page);
  assert.equal(page.live().textContent, '');
  page.advance(250);
  assert.equal(page.live().textContent, 'Økta er ferdig.');
  assert.equal(page.intervals.size, 0);
});

test('hide removes the reminder', () => {
  const page = load();
  showReminderFull(page);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.keyListeners.length, 0);
  assert.equal(page.intervals.size, 0);
  showReminderFull(page);
  assert.ok(page.host());
});

test('a showReminder with the payload already shown is a no-op: no rebuild, focus kept', () => {
  const page = load();
  showReminderFull(page);
  const heading = page.heading();
  const host = page.host();
  pauseButton(page).focus();
  const calls = page.state.focusCalls;
  page.advance(250);
  showReminderFull(page);
  assert.equal(page.host(), host);
  assert.equal(page.heading(), heading);
  assert.equal(page.active(), pauseButton(page));
  assert.equal(page.state.focusCalls, calls);
  assert.equal(page.intervals.size, 0);
  assert.equal(page.live().textContent, 'Økta er ferdig.');
  // A different payload replaces it in place.
  showReminderFull(page, { minutes: 115 });
  assert.equal(page.host(), host);
  assert.notEqual(page.heading(), heading);
  assert.equal(page.active(), page.heading());
  assert.match(page.texts()[1], /115 av 120 min/);
  assert.equal(page.allByClass('vignette').length, 1);
  assert.equal(page.buttons().length, 3);
});

test('showWarning and showAborted replace the reminder; a reminder after another mode is rebuilt', () => {
  const page = load();
  showReminderFull(page);
  showFull(page);
  assert.equal(page.heading().textContent, HEADING);
  assert.equal(page.figure(), '10');
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);

  const aborted = load();
  showReminderFull(aborted);
  const host = aborted.host();
  showAbortedFull(aborted);
  assert.equal(aborted.host(), host);
  assert.deepEqual(aborted.texts(), ABORTED_TEXTS);
  // The same reminder payload after another mode is shown again.
  showReminderFull(aborted);
  assert.deepEqual(aborted.texts(), REMINDER_TEXTS);
});

test('reminder: the close button and Esc remove it locally and send nothing', () => {
  for (const how of ['close', 'esc']) {
    const page = load();
    showReminderFull(page);
    if (how === 'close') lukkButton(page).click();
    else assert.equal(page.key('Escape').defaultPrevented, true);
    assert.equal(page.host(), null, how);
    assert.equal(page.intervals.size, 0);
    assert.equal(page.keyListeners.length, 0);
    assert.deepEqual(page.sent, [], how);
    // Shown again on the next blocked page.
    showReminderFull(page);
    assert.ok(page.host());
  }
});

test('reminder keys: Tab cycles «Ny økt» → «Ta pause» → close; Enter/Space act only on a button', () => {
  const page = load();
  showReminderFull(page);
  const order = [];
  for (let i = 0; i < 4; i += 1) {
    const event = page.key('Tab');
    assert.equal(event.defaultPrevented, true);
    order.push(page.active());
  }
  assert.deepEqual(order, [startButton(page), pauseButton(page), lukkButton(page), startButton(page)]);
  page.key('Tab', { shiftKey: true });
  assert.equal(page.active(), lukkButton(page));
  page.heading().focus();
  for (const key of ['Enter', ' ']) assert.equal(page.key(key).defaultPrevented, true);
  pauseButton(page).focus();
  for (const key of ['Enter', ' ']) assert.equal(page.key(key).defaultPrevented, false);
  assert.deepEqual(page.sent, []);
});

test('«Ny økt» and «Ta pause» each send once while waiting; on { ok: true } the reminder stays', async () => {
  for (const [button, type] of [[startButton, 'startSession'], [pauseButton, 'chooseBreak']]) {
    const page = load({ reply: () => Promise.resolve({ ok: true }) });
    showReminderFull(page);
    const host = page.host();
    button(page).click();
    button(page).click();
    assert.deepEqual(page.sent, [{ type }]);
    await settle();
    assert.equal(page.host(), host);
    // Clickable again if no command follows.
    button(page).click();
    assert.deepEqual(page.sent, [{ type }, { type }]);
    await settle();
    // The reducer's hideAll then removes it.
    page.message({ type: 'hide' });
    assert.equal(page.host(), null);
  }
});

test('«Ny økt» / «Ta pause» not ok: rejected, undefined, a rejected or throwing send remove the reminder', async () => {
  const replies = [
    () => Promise.resolve({ ok: false, reason: 'wrongPhase' }),
    () => Promise.resolve(undefined),
    () => undefined,
    () => Promise.reject(new Error('no receiver')),
    () => { throw new Error('Extension context invalidated'); },
  ];
  for (const [button, type] of [[startButton, 'startSession'], [pauseButton, 'chooseBreak']]) {
    for (const [i, reply] of replies.entries()) {
      const page = load({ reply });
      showReminderFull(page);
      assert.doesNotThrow(() => button(page).click());
      await settle();
      assert.equal(page.host(), null, `${type} reply ${i}`);
      assert.deepEqual(page.sent, [{ type }]);
    }
    const gone = load({ runtimeId: null });
    showReminderFull(gone);
    button(gone).click();
    await settle();
    assert.equal(gone.host(), null);
    assert.deepEqual(gone.sent, []);
  }
});

test('a late not-ok reply to the reminder does not remove a newer window', async () => {
  let answer;
  const page = load({ reply: () => new Promise((resolve) => { answer = resolve; }) });
  showReminderFull(page);
  pauseButton(page).click();
  showFull(page);
  answer({ ok: false, reason: 'wrongPhase' });
  await settle();
  assert.ok(page.host());
  assert.equal(page.heading().textContent, HEADING);

  const again = load({ reply: () => new Promise((resolve) => { answer = resolve; }) });
  showReminderFull(again);
  startButton(again).click();
  showReminderFull(again, { minutes: 115 });
  answer(undefined);
  await settle();
  assert.ok(again.host());
  assert.equal(again.heading().textContent, REMINDER_HEADING);
});

test('no red in the reminder: no countdown, no Soft Coral, no loss wording', () => {
  const page = load();
  showReminderFull(page);
  for (const el of page.all()) {
    assert.doesNotMatch(String(el.className), /\b(drain|figure|dial|abort|stake|domain)\b/);
  }
  const style = page.style();
  const used = ['.note', '.actions', '.btn', '.btn-primary', '.btn-secondary', '.line', '.heading', '.close']
    .map((sel) => rule(style, sel)).join('\n');
  assert.doesNotMatch(used, /#f0a090|#b23a2c|#8e2d22|red/i);
});

// ---------- Story 2.8: heartbeat, orphan teardown, orphan-aware guard, bfcache ----------

const MODES = [
  ['warning', (page) => showFull(page)],
  ['aborted', (page) => showAbortedFull(page)],
  ['reminder', (page) => showReminderFull(page)],
];

// Nothing of the window is left: no host, no interval of any kind, no key listener.
function assertGone(page, label) {
  assert.equal(page.host(), null, label);
  assert.equal(page.documentElement.children.length, 0, label);
  assert.equal(page.intervals.size, 0, label);
  assert.equal(page.heartbeats.size, 0, label);
  assert.equal(page.keyListeners.length, 0, label);
}

// An orphan teardown also drops onMessage, pageshow and its own guard record.
function assertTornDown(page, label) {
  assertGone(page, label);
  assert.equal(page.listeners.length, 0, label);
  assert.equal(page.pageListeners.length, 0, label);
  assert.equal(page.global.__focusAppOverlay, undefined, label);
}

test('no heartbeat while nothing is shown; one 1000 ms heartbeat while shown, also across mode changes', () => {
  const page = load();
  assert.equal(page.heartbeats.size, 0);
  page.advance(5000);
  assert.equal(page.heartbeats.size, 0);
  showFull(page);
  assert.equal(page.heartbeats.size, 1);
  assert.equal([...page.heartbeats.values()][0].ms, 1000);
  assert.equal(page.intervals.size, 1, 'the warning keeps its own 250 ms timer');
  showAbortedFull(page);
  assert.equal(page.heartbeats.size, 1);
  showReminderFull(page);
  assert.equal(page.heartbeats.size, 1);
  showFull(page, page.now + 10000);
  assert.equal(page.heartbeats.size, 1);
  page.message({ type: 'hide' });
  assert.equal(page.heartbeats.size, 0);
  showReminderFull(page);
  page.key('Escape');
  assert.equal(page.heartbeats.size, 0);
  showAbortedFull(page);
  noButton(page).click();
  assert.equal(page.heartbeats.size, 0);
});

test('a live heartbeat with the host in the page changes nothing', () => {
  for (const [name, show] of MODES) {
    const page = load();
    show(page);
    const host = page.host();
    page.advance(1000);
    page.advance(1000);
    assert.equal(page.host(), host, name);
    assert.equal(page.heartbeats.size, 1, name);
    assert.equal(page.listeners.length, 1, name);
  }
});

test('orphaned while shown: within 1 s everything is torn down, nothing is sent, nothing throws', () => {
  for (const [name, show] of MODES) {
    const page = load();
    show(page);
    page.chrome.runtime.id = undefined;
    page.advance(999);
    assert.ok(page.host(), `${name}: still shown before the heartbeat`);
    assert.doesNotThrow(() => page.advance(1));
    assertTornDown(page, name);
    assert.deepEqual(page.sent, [], name);
    // Keys reach the page again, and later commands find no listener.
    assert.equal(page.key('Tab').stopped, false, name);
    page.message({ type: 'showWarning', deadline: page.now + 10000 });
    assert.equal(page.host(), null, name);
    page.advance(15000);
    assert.deepEqual(page.sent, [], name);
  }
});

test('orphan teardown never throws when onMessage.removeListener throws', () => {
  const page = load();
  showFull(page);
  page.chrome.runtime.onMessage.removeListener = () => { throw new Error('Extension context invalidated'); };
  page.chrome.runtime.id = undefined;
  assert.doesNotThrow(() => page.advance(1000));
  assertGone(page, 'removeListener throws');
  assert.equal(page.pageListeners.length, 0);
  assert.equal(page.global.__focusAppOverlay, undefined);
  assert.deepEqual(page.sent, []);
});

test('the page removes the host: the next heartbeat tears down and keys reach the page', () => {
  for (const [name, show] of MODES) {
    const page = load();
    show(page);
    page.host().remove();
    assert.equal(page.keyListeners.length, 1, `${name}: key listener until the heartbeat`);
    page.advance(1000);
    assertGone(page, name);
    // Not orphaned: the instance stays and the next command shows exactly one window.
    assert.equal(page.listeners.length, 1, name);
    assert.equal(page.key('Tab').stopped, false, name);
    showFull(page);
    assert.equal(page.documentElement.children.length, 1, name);
    assert.equal(page.keyListeners.length, 1, name);
    assert.equal(page.heartbeats.size, 1, name);
  }
});

test('send while orphaned: «Avbryt økt» with no runtime.id tears down and sends nothing', () => {
  const page = load();
  showFull(page);
  page.chrome.runtime.id = undefined;
  assert.doesNotThrow(() => page.abortButton().click());
  assertTornDown(page, 'abort click');
  assert.deepEqual(page.sent, []);
});

test('request while orphaned: «Start ny økt» and «Ta pause» with no runtime.id tear down and send nothing', async () => {
  for (const [show, button] of [[showAbortedFull, startButton], [showReminderFull, startButton],
    [showReminderFull, pauseButton]]) {
    const page = load({ reply: () => Promise.resolve({ ok: true }) });
    show(page);
    page.chrome.runtime.id = undefined;
    assert.doesNotThrow(() => button(page).click());
    await settle();
    assertTornDown(page, 'request');
    assert.deepEqual(page.sent, []);
  }
});

test('reinjection after an orphan: the old instance is torn down, the new one works, one listener live', () => {
  const page = load();
  showFull(page);
  const oldRecord = page.global.__focusAppOverlay;
  // The extension was reloaded: the page now sees a new runtime (the old instance keeps its own).
  page.chrome.runtime = page.makeRuntime('new');
  page.run();
  assert.notEqual(page.global.__focusAppOverlay, oldRecord);
  assert.equal(page.global.__focusAppOverlay.runtime, page.chrome.runtime);
  assert.equal(page.host(), null);
  assert.equal(page.keyListeners.length, 0);
  assert.equal(page.intervals.size, 0);
  assert.equal(page.heartbeats.size, 0);
  assert.equal(page.listeners.length, 1);
  assert.equal(page.pageListeners.length, 1);
  showFull(page);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);
  page.abortButton().click();
  assert.deepEqual(page.sent, [{ type: 'abortSession' }]);
  // The old record's teardown, if called again, leaves the new instance alone.
  oldRecord.teardown(true);
  assert.equal(page.listeners.length, 1);
  assert.ok(page.host());
  assert.equal(page.global.__focusAppOverlay.runtime, page.chrome.runtime);
});

test('reinjection with the same runtime but no id replaces the old instance', () => {
  const page = load();
  const oldRecord = page.global.__focusAppOverlay;
  page.chrome.runtime.id = undefined;
  page.run();
  const record = page.global.__focusAppOverlay;
  assert.notEqual(record, oldRecord);
  assert.equal(record.runtime, page.chrome.runtime);
  assert.equal(page.listeners.length, 1);
  assert.equal(page.pageListeners.length, 1);
  showFull(page);
  assert.ok(page.host());
  assert.equal(page.documentElement.children.length, 1);
});

test('reinjection proceeds when the old teardown throws, and over a plain true flag', () => {
  const page = load();
  page.global.__focusAppOverlay.teardown = () => { throw new Error('dead'); };
  page.chrome.runtime = page.makeRuntime('new');
  assert.doesNotThrow(() => page.run());
  assert.equal(page.global.__focusAppOverlay.runtime, page.chrome.runtime);
  // The new instance registered its own listener (the stubbed old teardown removed nothing).
  assert.equal(page.listeners.length, 2);
  assert.equal(page.pageListeners.length, 2);

  const flagged = load({ global: { __focusAppOverlay: true } });
  assert.equal(flagged.listeners.length, 1);
  assert.equal(flagged.global.__focusAppOverlay.runtime, flagged.chrome.runtime);
});

test('bfcache restore (pageshow persisted) removes any shown window and sends nothing, ever', () => {
  for (const [name, show] of MODES) {
    const page = load({ reply: () => Promise.resolve({ ok: true }) });
    show(page);
    page.pageshow(true);
    assertGone(page, name);
    assert.equal(page.listeners.length, 1, name);
    assert.equal(page.pageListeners.length, 1, name);
    page.advance(15000);
    assert.deepEqual(page.sent, [], `${name}: no countdownExpired later`);
    // The shell's next pageShown can show a window again.
    showFull(page);
    assert.equal(page.documentElement.children.length, 1, name);
  }
});

test('pageshow that is not a bfcache restore keeps the window', () => {
  for (const [name, show] of MODES) {
    const page = load();
    show(page);
    const host = page.host();
    page.pageshow(false);
    assert.equal(page.host(), host, name);
    assert.equal(page.heartbeats.size, 1, name);
  }
  const idle = load();
  assert.doesNotThrow(() => idle.pageshow(true));
  assert.equal(idle.host(), null);
});

test('a show before the heartbeat after the page detached the host builds one connected window', () => {
  for (const [name, show] of MODES) {
    for (const [next, showNext] of MODES) {
      const page = load();
      show(page);
      const old = page.host();
      old.remove();
      showNext(page);
      const host = page.host();
      assert.ok(host, `${name} → ${next}`);
      assert.notEqual(host, old, `${name} → ${next}`);
      assert.equal(host.isConnected, true, `${name} → ${next}`);
      assert.equal(page.documentElement.children.length, 1, `${name} → ${next}`);
      assert.equal(page.keyListeners.length, 1, `${name} → ${next}`);
      assert.equal(page.heartbeats.size, 1, `${name} → ${next}`);
      page.advance(1000);
      assert.equal(page.host(), host, `${name} → ${next}: the heartbeat keeps the new window`);
    }
  }
});

test('an identical repeat after the page detached the host is not a no-op: one connected window', () => {
  const page = load();
  const deadline = page.now + 10000;
  showFull(page, deadline);
  page.host().remove();
  showFull(page, deadline);
  assert.equal(page.host()?.isConnected, true);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.keyListeners.length, 1);
  assert.equal(page.intervals.size, 1);
  assert.equal(page.heartbeats.size, 1);

  const reminder = load();
  showReminderFull(reminder);
  reminder.host().remove();
  showReminderFull(reminder);
  assert.equal(reminder.host()?.isConnected, true);
  assert.equal(reminder.documentElement.children.length, 1);
  assert.equal(reminder.keyListeners.length, 1);
  assert.equal(reminder.heartbeats.size, 1);
});

// --- Story 4.3: the corner timer (FR-3, AD-9, AD-20, UX-DR16) -----------------------------

function showCorner(page, endsAt = page.now + 25 * 60000, buildingName = 'Naust', extra = {}) {
  page.message({ type: 'showCornerTimer', endsAt, buildingType: 2, buildingName, ...extra });
}
const plate = (page) => page.find((el) => el.tagName === 'BUTTON' && el.className === 'corner');

test('corner timer: message constants are inlined and match shared/messages.js', () => {
  assert.match(SOURCE, new RegExp(`const SHOW_CORNER_TIMER = '${COMMANDS.showCornerTimer}';`));
  assert.match(SOURCE, new RegExp(`const OPEN_APP = '${INTENTS.openApp}';`));
});

test('corner timer: the overlay formatClock copy matches the HUD', () => {
  // Pull the overlay's copy out of the source and compare it with pages/app/hud.js on many values.
  const at = SOURCE.indexOf('function formatClock(ms)');
  const end = SOURCE.slice(at).search(/\r?\n  \}\r?\n/);
  const copy = new Function(`${SOURCE.slice(at, at + end)}\n  }\n  return formatClock;`)();
  for (const ms of [-5, 0, 1, 999, 1000, 1001, 59_000, 59_001, 60_000, 599_000, 3_599_000, 3_599_001, 3_600_000, 4_000_000, 14_400_000]) {
    assert.equal(copy(ms), formatClock(ms), String(ms));
  }
});

test('corner timer: one opaque plate bottom-right with time and name, one button, no scrim, no key trap', () => {
  const page = load();
  showCorner(page);
  assert.ok(page.host());
  assert.equal(page.host().shadowMode, 'closed');
  assert.equal(page.byClass('scrim'), null);
  assert.equal(page.buttons().length, 1);
  assert.deepEqual(page.texts(), ['25:00', 'Naust']);
  assert.equal(plate(page).attributes['aria-label'], 'Åpne Focus App, 25:00 igjen');
  assert.equal(plate(page).attributes.type, 'button');
  assert.equal(page.keyListeners.length, 0, 'keys reach the page');
  assert.equal(page.state.focusCalls, 0, 'never steals focus');
  const style = page.style();
  const corner = style.slice(style.indexOf('.corner {'), style.indexOf('}', style.indexOf('.corner {')));
  assert.match(corner, /position: fixed; right: 16px; bottom: 16px/);
  assert.match(corner, /background: #122a3e/);
  assert.match(style, /\.corner:focus-visible \{ outline: 2px solid #e3b04b; outline-offset: 3px; \}/);
  assert.doesNotMatch(style, /@font-face|url\(/);
});

test('corner timer: counts down from endsAt, h:mm:ss from one hour, and removes itself at 0:00', () => {
  const page = load();
  showCorner(page, page.now + 3_600_000 + 1500);
  assert.equal(page.texts()[0], '1:00:02');
  page.run250(1000);
  assert.equal(page.texts()[0], '1:00:01');
  page.run250(1000);
  assert.equal(page.texts()[0], '1:00:00');
  page.run250(1000);
  assert.equal(page.texts()[0], '59:59');
  assert.equal(plate(page).attributes['aria-label'], 'Åpne Focus App, 59:59 igjen');

  const short = load();
  showCorner(short, short.now + 1500);
  assert.equal(short.texts()[0], '0:02');
  short.run250(1000);
  assert.equal(short.texts()[0], '0:01');
  short.run250(500);
  assert.equal(short.host(), null, 'gone at 0:00');
  assert.equal(short.intervals.size, 0);
  assert.equal(short.heartbeats.size, 0);
});

test('corner timer: a past or malformed endsAt shows nothing; a missing name shows only the time', () => {
  for (const endsAt of [undefined, null, '123', NaN, Infinity]) {
    const page = load();
    page.message({ type: 'showCornerTimer', endsAt, buildingName: 'Naust' });
    assert.equal(page.host(), null, String(endsAt));
  }
  const past = load();
  showCorner(past, past.now - 1);
  assert.equal(past.host(), null);
  const noName = load();
  noName.message({ type: 'showCornerTimer', endsAt: noName.now + 61_000, buildingType: 2 });
  assert.deepEqual(noName.texts(), ['1:01']);
  assert.ok(noName.all().every((el) => !String(el.textContent).includes('undefined')));
});

test('corner timer: a repeat with the same endsAt and name is a no-op; a new endsAt rebuilds it', () => {
  const page = load();
  const endsAt = page.now + 10 * 60000;
  showCorner(page, endsAt);
  const host = page.host();
  showCorner(page, endsAt);
  assert.equal(page.host(), host);
  assert.equal(page.intervals.size, 1);
  showCorner(page, endsAt + 2 * 60000);
  assert.notEqual(page.host(), host);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.texts()[0], '12:00');
  assert.equal(page.intervals.size, 1);
  assert.equal(page.heartbeats.size, 1);
});

test('corner timer: click sends openApp once per click and keeps the plate', () => {
  const page = load({ reply: () => Promise.resolve({ ok: true }) });
  showCorner(page);
  plate(page).click();
  assert.deepEqual(page.sent, [{ type: 'openApp' }]);
  plate(page).click();
  assert.deepEqual(page.sent, [{ type: 'openApp' }, { type: 'openApp' }]);
  assert.ok(page.host());
});

test('corner timer: hide removes it; a later warning, reminder or aborted prompt replaces it', () => {
  const page = load();
  showCorner(page);
  page.message({ type: 'hide' });
  assert.equal(page.host(), null);
  assert.equal(page.intervals.size, 0);

  showCorner(page);
  showFull(page);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(plate(page), null);
  assert.equal(page.heading().textContent, HEADING);
  assert.equal(page.intervals.size, 1);

  for (const message of [
    { type: 'showReminder', gainMin: 25, buildingType: 2, buildingName: 'naustet', minutes: 25, required: 120 },
    { type: 'showAborted', buildingType: 2, buildingName: 'naustet', minutes: 85, required: 120, lengthMin: 25 },
  ]) {
    const p = load();
    showCorner(p);
    p.message(message);
    assert.equal(p.documentElement.children.length, 1, message.type);
    assert.equal(plate(p), null, message.type);
    assert.ok(p.byClass('dialog'), message.type);
    assert.equal(p.keyListeners.length, 1, message.type);
  }

  // And back: leaving the warning shows the plate again in place of the window.
  showCorner(page);
  assert.ok(plate(page));
  assert.equal(page.byClass('scrim'), null);
  assert.equal(page.keyListeners.length, 0);
});

test('corner timer: never on the extension\'s own pages', () => {
  const page = load({ global: { location: { protocol: 'chrome-extension:' } } });
  showCorner(page);
  assert.equal(page.host(), null);
  const web = load({ global: { location: { protocol: 'https:' } } });
  showCorner(web);
  assert.ok(web.host());
});

test('corner timer: after the page detached the host, an identical repeat rebuilds it and the heartbeat drops it', () => {
  const page = load();
  const endsAt = page.now + 10 * 60000;
  showCorner(page, endsAt);
  page.host().remove();
  showCorner(page, endsAt);
  assert.ok(page.host());
  assert.equal(page.host().isConnected, true);
  assert.equal(page.documentElement.children.length, 1);
  assert.equal(page.intervals.size, 1);
  assert.equal(page.heartbeats.size, 1);

  const dropped = load();
  showCorner(dropped);
  dropped.host().remove();
  dropped.advance(1000);
  assert.equal(dropped.intervals.size, 0);
  assert.equal(dropped.heartbeats.size, 0);
  assert.equal(dropped.listeners.length, 1, 'still listening for the next command');
  showCorner(dropped);
  assert.ok(dropped.host());
});

test('corner timer: hidden when printing', () => {
  const page = load();
  showCorner(page);
  assert.match(page.style(), /@media print \{ \.corner \{ display: none; \} \}/);
});

test('corner timer: a bfcache restore drops it; an orphaned overlay tears it down', () => {
  const page = load();
  showCorner(page);
  page.pageshow(true);
  assert.equal(page.host(), null);

  const orphan = load();
  showCorner(orphan);
  orphan.chrome.runtime.id = undefined;
  orphan.advance(1000);
  assert.equal(orphan.host(), null);
  assert.equal(orphan.listeners.length, 0);
  assert.equal(orphan.intervals.size, 0);
});
