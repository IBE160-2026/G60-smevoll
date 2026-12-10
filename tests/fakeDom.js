// A tiny fake DOM for the Blokkeringsliste view and nav tests. No dependencies.
// Setting innerHTML parses the start tags into flat child elements (attributes only, no text nodes),
// which querySelector/querySelectorAll find by '#id', '[attr]' or '[attr="value"]'.
// focus() sets doc.activeElement; dispatch(type, init) calls the listeners with a fake event.

const ATTR = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:="([^"]*)")?/g;

function decode(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function matchesSelector(el, selector) {
  const id = selector.match(/^#([-\w]+)$/);
  if (id) return el.getAttribute('id') === id[1];
  const attr = selector.match(/^\[([-\w]+)(?:="([^"]*)")?\]$/);
  if (attr) return attr[2] === undefined ? el.hasAttribute(attr[1]) : el.getAttribute(attr[1]) === attr[2];
  throw new Error(`fakeDom: unsupported selector ${selector}`);
}

export function createDoc() {
  const doc = { activeElement: null, title: 'Focus App · Byen' };
  doc.createElement = (tag = 'div', attributes = {}) => fakeElement(doc, tag, attributes, null);
  return doc;
}

export function fakeElement(doc, tag, attributes = {}, parent = null) {
  const attrs = new Map(Object.entries(attributes));
  const listeners = {};
  let html = '';
  let children = [];
  const el = {
    tagName: tag.toUpperCase(),
    parent,
    value: '',
    checked: false,
    textContent: '',
    innerHTMLSets: 0,
    get hidden() {
      return attrs.has('hidden');
    },
    set hidden(value) {
      if (value) attrs.set('hidden', '');
      else attrs.delete('hidden');
    },
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    hasAttribute: (name) => attrs.has(name),
    get innerHTML() {
      return html;
    },
    set innerHTML(value) {
      html = String(value);
      el.innerHTMLSets += 1;
      // Like a real DOM: a focused element that is replaced loses focus.
      if (children.includes(doc.activeElement)) doc.activeElement = null;
      children = [];
      for (const tagMatch of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)) {
        const parsed = {};
        for (const a of tagMatch[2].matchAll(ATTR)) parsed[a[1]] = a[2] === undefined ? '' : decode(a[2]);
        children.push(fakeElement(doc, tagMatch[1], parsed, el));
      }
    },
    get children() {
      return children;
    },
    querySelectorAll: (selector) => children.filter((child) => matchesSelector(child, selector)),
    querySelector: (selector) => children.find((child) => matchesSelector(child, selector)) ?? null,
    closest: (selector) => {
      for (let node = el; node; node = node.parent) if (matchesSelector(node, selector)) return node;
      return null;
    },
    focus: () => {
      doc.activeElement = el;
    },
    addEventListener: (type, fn) => {
      (listeners[type] ??= []).push(fn);
    },
    listenerCount: (type) => (listeners[type] ?? []).length,
    // Returns the event so tests can check defaultPrevented.
    dispatch: (type, init = {}) => {
      const event = {
        type,
        target: el,
        button: 0,
        defaultPrevented: false,
        preventDefault() {
          event.defaultPrevented = true;
        },
        ...init,
      };
      for (const fn of listeners[type] ?? []) fn(event);
      return event;
    },
  };
  return el;
}

// Visible text of markup: tags removed, entities decoded, whitespace collapsed.
export function textOf(markup) {
  return decode(markup.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}
