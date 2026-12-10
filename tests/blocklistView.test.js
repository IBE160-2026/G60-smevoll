// Story 2.1: the Blokkeringsliste view (pages/app/blocklist.js) with a fake DOM and mocked timers.
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  previewText,
  errorText,
  rowsModel,
  rowsHtml,
  viewHtml,
  createBlocklistView,
  UNDO_MS,
} from '../extension/pages/app/blocklist.js';
import { initialState } from '../extension/core/state.js';
import { createDoc, fakeElement, textOf } from './fakeDom.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();
});

const snapshot = (blocklist) => ({ ...initialState(), blocklist });

// Builds the view on a fake root. reply(message) gives the shell's reply for each sent intent.
function setup({ reply = () => ({ ok: true }), blocklist = initialState().blocklist } = {}) {
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = createDoc();
  const root = fakeElement(doc, 'main', { id: 'blocklist' });
  const sent = [];
  const log = mock.fn();
  const view = createBlocklistView({
    root,
    doc,
    send: async (message) => {
      sent.push(message);
      return reply(message);
    },
    log,
  });
  const parts = {
    form: root.querySelector('[data-form]'),
    field: root.querySelector('[data-field]'),
    preview: root.querySelector('[data-preview]'),
    message: root.querySelector('[data-message]'),
    list: root.querySelector('[data-list]'),
  };
  view(snapshot(blocklist));
  const type = (value) => {
    parts.field.value = value;
    parts.field.dispatch('input');
  };
  const submit = async () => {
    const event = parts.form.dispatch('submit');
    await flush();
    return event;
  };
  const rowsText = () => textOf(parts.list.innerHTML);
  const button = (attribute, domain) => parts.list.querySelector(`[${attribute}="${domain}"]`);
  const click = async (el) => {
    parts.list.dispatch('click', { target: el });
    await flush();
  };
  return { doc, root, sent, log, view, ...parts, type, submit, rowsText, button, click };
}

// Pure helpers

test('previewText: «Lagres som <domain>» only for valid entries', () => {
  assert.equal(previewText('https://www.youtube.com/shorts/abc'), 'Lagres som youtube.com');
  assert.equal(previewText('Wikipedia.org'), 'Lagres som wikipedia.org');
  assert.equal(previewText('youtube'), '');
  assert.equal(previewText(''), '');
});

test('errorText: duplicate names the normalized domain; invalidPayload asks for a domain', () => {
  assert.equal(errorText('duplicate', 'www.youtube.com'), 'youtube.com er allerede på blokkeringslista.');
  assert.equal(errorText('invalidPayload', 'youtube'), 'Skriv et domene, for eksempel youtube.com.');
  assert.equal(errorText('wrongPhase', 'x.com'), '');
  assert.equal(errorText(undefined, 'x.com'), '');
});

test('rowsModel: union of stored and removed entries, sorted alphabetically', () => {
  assert.deepEqual(rowsModel(['youtube.com', 'reddit.com', 'instagram.com'], ['tiktok.com']), [
    { domain: 'instagram.com', removed: false },
    { domain: 'reddit.com', removed: false },
    { domain: 'tiktok.com', removed: true },
    { domain: 'youtube.com', removed: false },
  ]);
  assert.deepEqual(rowsModel(['youtube.com'], ['youtube.com']), [{ domain: 'youtube.com', removed: true }]);
  assert.deepEqual(rowsModel(undefined), []);
});

test('rowsHtml: «Fjern» rows with accessible names, removed rows, empty state; escaped', () => {
  const html = rowsHtml(rowsModel(['youtube.com'], ['reddit.com']));
  assert.equal(textOf(html), 'reddit.com er fjernet. Angre youtube.com Fjern');
  assert.match(html, /<button type="button" class="btn btn-quiet" data-remove="youtube.com" aria-label="Fjern youtube.com">Fjern<\/button>/);
  assert.match(html, /<button type="button" class="btn btn-quiet" data-undo="reddit.com">Angre<\/button>/);
  assert.equal(textOf(rowsHtml([])), 'Ingen sider er blokkert. Legg til en side over.');
  assert.doesNotMatch(rowsHtml(rowsModel(['<b>"x'])), /<b>|"x/);
});

test('viewHtml: heading, labelled field described by preview and message, «Legg til» submit button', () => {
  const html = viewHtml();
  assert.match(html, /<h1 id="blocklist-title" class="t-headline">Blokkeringsliste<\/h1>/);
  assert.match(html, /<label class="blocklist-label" for="blocklist-field">Legg til en side<\/label>/);
  assert.match(html, /<input id="blocklist-field"[^>]*aria-describedby="blocklist-preview blocklist-message"/);
  assert.match(html, /<button type="submit" class="btn btn-primary">Legg til<\/button>/);
  assert.match(html, /<p id="blocklist-message"[^>]*aria-live="polite"><\/p>/);
  assert.doesNotMatch(html, /\sstyle=/);
});

// Binder

test('rows come from the snapshot, sorted, re-rendered only when they change', () => {
  const { view, list, rowsText, button } = setup();
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
  assert.equal(button('data-remove', 'youtube.com').getAttribute('aria-label'), 'Fjern youtube.com');
  const sets = list.innerHTMLSets;
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']));
  assert.equal(list.innerHTMLSets, sets);
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com', 'aftenposten.no']));
  assert.equal(rowsText(), 'aftenposten.no Fjern instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
});

test('empty list shows «Ingen sider er blokkert. Legg til en side over.»', () => {
  const { rowsText } = setup({ blocklist: [] });
  assert.equal(rowsText(), 'Ingen sider er blokkert. Legg til en side over.');
});

test('typing shows the preview for valid entries only and clears an error', () => {
  const { type, preview, message, field } = setup();
  type('https://www.youtube.com/shorts/abc');
  assert.equal(preview.textContent, 'Lagres som youtube.com');
  type('youtube');
  assert.equal(preview.textContent, '');
  message.textContent = 'old error';
  field.setAttribute('aria-invalid', 'true');
  type('youtube.');
  assert.equal(message.textContent, '');
  assert.equal(field.hasAttribute('aria-invalid'), false);
});

test('submit sends addBlocked with the raw field value; ok clears field, preview and error and keeps focus', async () => {
  const { type, submit, sent, field, preview, message, doc } = setup();
  field.focus();
  type(' https://Wikipedia.org/wiki/X ');
  const event = await submit();
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(sent, [{ type: 'addBlocked', domain: ' https://Wikipedia.org/wiki/X ' }]);
  assert.equal(field.value, '');
  assert.equal(preview.textContent, '');
  assert.equal(message.textContent, '');
  assert.equal(doc.activeElement, field);
});

test('duplicate keeps the text and shows the message linked by aria-describedby', async () => {
  const { type, submit, field, preview, message } = setup({ reply: () => ({ ok: false, reason: 'duplicate' }) });
  type('https://www.youtube.com/shorts/abc');
  assert.equal(preview.textContent, 'Lagres som youtube.com');
  await submit();
  assert.equal(field.value, 'https://www.youtube.com/shorts/abc');
  assert.equal(message.textContent, 'youtube.com er allerede på blokkeringslista.');
  assert.ok(field.getAttribute('aria-describedby').split(' ').includes(message.getAttribute('id')));
  assert.equal(field.getAttribute('aria-invalid'), 'true');
});

test('invalidPayload keeps the text and asks for a domain', async () => {
  const { type, submit, field, message } = setup({ reply: () => ({ ok: false, reason: 'invalidPayload' }) });
  type('youtube');
  await submit();
  assert.equal(field.value, 'youtube');
  assert.equal(message.textContent, 'Skriv et domene, for eksempel youtube.com.');
});

test('any other reply (or none) keeps the text and only logs', async () => {
  for (const answer of [undefined, { ok: false, reason: 'wrongPhase' }]) {
    const { type, submit, field, message, log } = setup({ reply: () => answer });
    type('example.com');
    await submit();
    assert.equal(field.value, 'example.com');
    assert.equal(message.textContent, '');
    assert.equal(log.mock.callCount(), 1);
    mock.timers.reset();
  }
});

test('«Fjern» sends removeBlocked at once and shows «<domain> er fjernet.» with focused «Angre»', async () => {
  const { button, click, sent, rowsText, doc, view } = setup();
  await click(button('data-remove', 'reddit.com'));
  assert.deepEqual(sent, [{ type: 'removeBlocked', domain: 'reddit.com' }]);
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com er fjernet. Angre tiktok.com Fjern youtube.com Fjern');
  assert.equal(doc.activeElement, button('data-undo', 'reddit.com'));
  // The snapshot without reddit.com keeps the removed row in its sorted place.
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com']));
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com er fjernet. Angre tiktok.com Fjern youtube.com Fjern');
  assert.equal(doc.activeElement, button('data-undo', 'reddit.com'));
});

test('after 5 s the removed row disappears and focus on its «Angre» moves to the field', async () => {
  const { button, click, rowsText, doc, view, field } = setup();
  await click(button('data-remove', 'reddit.com'));
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com']));
  mock.timers.tick(UNDO_MS - 1);
  assert.match(rowsText(), /reddit\.com er fjernet\./);
  mock.timers.tick(1);
  assert.equal(rowsText(), 'instagram.com Fjern tiktok.com Fjern youtube.com Fjern');
  assert.equal(doc.activeElement, field);
});

test('after 5 s focus elsewhere stays where it is', async () => {
  const { button, click, doc, view } = setup();
  await click(button('data-remove', 'reddit.com'));
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com']));
  button('data-remove', 'youtube.com').focus();
  mock.timers.tick(UNDO_MS);
  assert.equal(doc.activeElement, button('data-remove', 'youtube.com'));
});

test('«Angre» sends addBlocked with the same domain, drops the removed row and focuses the field', async () => {
  const { button, click, sent, rowsText, doc, view, field } = setup();
  await click(button('data-remove', 'reddit.com'));
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com']));
  await click(button('data-undo', 'reddit.com'));
  assert.deepEqual(sent.at(-1), { type: 'addBlocked', domain: 'reddit.com' });
  assert.doesNotMatch(rowsText(), /fjernet/);
  assert.equal(doc.activeElement, field);
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']));
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
  mock.timers.tick(UNDO_MS); // the cleared timer does nothing
  assert.equal(doc.activeElement, field);
});

test('the last entry removed: removed row, then the empty state after 5 s', async () => {
  const { button, click, rowsText, view } = setup({ blocklist: ['youtube.com'] });
  await click(button('data-remove', 'youtube.com'));
  view(snapshot([]));
  assert.equal(rowsText(), 'youtube.com er fjernet. Angre');
  mock.timers.tick(UNDO_MS);
  assert.equal(rowsText(), 'Ingen sider er blokkert. Legg til en side over.');
});

test('a non-ok removeBlocked reply drops the removed row so the entry shows again', async () => {
  const { button, click, rowsText, log } = setup({ reply: () => ({ ok: false, reason: 'notFound' }) });
  await click(button('data-remove', 'reddit.com'));
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
  assert.equal(log.mock.callCount(), 1);
});

test('the field, preview and message are not re-rendered by snapshots', async () => {
  const { type, root, view, field, preview } = setup();
  const sets = root.innerHTMLSets;
  type('example.co');
  field.focus();
  view(snapshot(['youtube.com', 'example.com']));
  assert.equal(root.innerHTMLSets, sets);
  assert.equal(field.value, 'example.co');
  assert.equal(preview.textContent, 'Lagres som example.co');
  assert.equal(root.querySelector('[data-field]'), field);
});

test('only addBlocked and removeBlocked are ever sent', async () => {
  const { type, submit, button, click, sent } = setup();
  type('example.com');
  await submit();
  await click(button('data-remove', 'youtube.com'));
  await click(button('data-undo', 'youtube.com'));
  assert.deepEqual(new Set(sent.map((m) => m.type)), new Set(['addBlocked', 'removeBlocked']));
});

test('duplicate for a subdomain names the covering entry', async () => {
  const { type, submit, message } = setup({ reply: () => ({ ok: false, reason: 'duplicate' }) });
  type('m.youtube.com');
  await submit();
  assert.equal(message.textContent, 'youtube.com er allerede på blokkeringslista.');
  assert.equal(errorText('duplicate', 'm.youtube.com', ['reddit.com', 'youtube.com']), 'youtube.com er allerede på blokkeringslista.');
  assert.equal(errorText('duplicate', 'm.youtube.com'), 'm.youtube.com er allerede på blokkeringslista.');
});

test('a late reply for text the user has since changed is ignored', async () => {
  for (const answer of [{ ok: true }, { ok: false, reason: 'duplicate' }]) {
    let resolve;
    const { type, field, preview, message, form, doc, button } = setup({
      reply: () => new Promise((r) => {
        resolve = r;
      }),
    });
    type('example.com');
    form.dispatch('submit');
    type('example.no');
    const other = button('data-remove', 'youtube.com');
    other.focus();
    resolve(answer);
    await flush();
    assert.equal(field.value, 'example.no');
    assert.equal(preview.textContent, 'Lagres som example.no');
    assert.equal(message.textContent, '');
    assert.equal(doc.activeElement, other);
    mock.timers.reset();
  }
});

test('re-adding a just-removed domain through the field drops its «er fjernet» row', async () => {
  const { button, click, type, submit, rowsText, view, field, doc } = setup();
  await click(button('data-remove', 'reddit.com'));
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com']));
  type('www.reddit.com');
  await submit();
  view(snapshot(['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com']));
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
  assert.equal(doc.activeElement, field);
  mock.timers.tick(UNDO_MS);
  assert.equal(rowsText(), 'instagram.com Fjern reddit.com Fjern tiktok.com Fjern youtube.com Fjern');
});

test('a redraw keeps focus on the same row button', async () => {
  const { button, click, view, doc, rowsText } = setup();
  await click(button('data-remove', 'reddit.com'));
  mock.timers.tick(1000);
  await click(button('data-remove', 'tiktok.com'));
  assert.equal(doc.activeElement, button('data-undo', 'tiktok.com'));
  view(snapshot(['youtube.com', 'instagram.com']));
  mock.timers.tick(UNDO_MS - 1000); // reddit.com's row expires and the list is redrawn
  assert.doesNotMatch(rowsText(), /reddit/);
  assert.equal(doc.activeElement, button('data-undo', 'tiktok.com'));

  const fjern = button('data-remove', 'youtube.com');
  fjern.focus();
  view(snapshot(['youtube.com', 'instagram.com', 'aftenposten.no']));
  assert.equal(doc.activeElement, button('data-remove', 'youtube.com'));
});
