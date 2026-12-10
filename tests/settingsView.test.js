// Story 4.1 (FR-2), Story 4.2 (FR-5, FR-6) and Story 4.3 (FR-3), UX-DR19/22/24: the Innstillinger view in pages/app/settings.js.
import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createSettingsView,
  viewHtml,
  errorText,
  parseMinutes,
  LENGTH_FIELDS,
  SOUND_SWITCHES,
  TIMER_DISPLAYS,
  SAVED_MS,
  DEMO_TEXT,
  DEMO_LOCKED,
} from '../extension/pages/app/settings.js';
import { initialState } from '../extension/core/state.js';
import { createDoc, fakeElement, textOf } from './fakeDom.js';
import { cssRules, findRule } from './cssHelpers.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

afterEach(() => {
  mock.timers.reset();
});

const snapshot = (settings = {}) => {
  const s = initialState();
  return { ...s, settings: { ...s.settings, ...settings } };
};

// Builds the view on a fake root. reply(message) gives the shell's reply for each sent intent.
function setup({ reply = () => ({ ok: true }), settings = {} } = {}) {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = createDoc();
  const root = fakeElement(doc, 'main', { id: 'settings' });
  const sent = [];
  const log = mock.fn();
  const view = createSettingsView({
    root,
    doc,
    send: async (message) => {
      sent.push(message);
      return reply(message);
    },
    log,
  });
  const part = (key) => ({
    input: root.querySelector(`[data-field="${key}"]`),
    saved: root.querySelector(`[data-saved="${key}"]`),
    message: root.querySelector(`[data-message="${key}"]`),
  });
  view(snapshot(settings));
  // Types a value into a focused field and commits it with `change`.
  const change = async (key, value, { blur = false } = {}) => {
    const { input } = part(key);
    input.focus();
    input.value = value;
    input.dispatch('change');
    if (blur) leave(key);
    await flush();
  };
  const leave = (key) => {
    doc.activeElement = null;
    part(key).input.dispatch('blur');
  };
  return { doc, root, sent, log, view, part, change, leave };
}

// Pure helpers

test('errorText names each field\'s whole-minute range', () => {
  assert.equal(errorText(LENGTH_FIELDS[0]), 'Velg et helt tall fra 10 til 240.');
  assert.equal(errorText(LENGTH_FIELDS[1]), 'Velg et helt tall fra 1 til 60.');
});

test('parseMinutes: numbers, a decimal comma, and \'\' for an empty field', () => {
  assert.equal(parseMinutes('45'), 45);
  assert.equal(parseMinutes(' 5 '), 5);
  assert.equal(parseMinutes('12,5'), 12.5);
  assert.equal(parseMinutes('12.5'), 12.5);
  assert.equal(parseMinutes(''), '');
  assert.equal(parseMinutes('  '), '');
  for (const odd of ['abc', '1e2', '0x1e', '+45', '-5', '4 5', '12,5,0']) assert.equal(parseMinutes(odd), '', odd);
});

test('viewHtml: heading, «Øktlengde» and «Pauselengde» as whole-minute number inputs with unit and linked message', () => {
  const html = viewHtml();
  assert.match(html, /<h1 id="settings-title" class="t-headline">Innstillinger<\/h1>/);
  assert.match(html, /<label class="settings-label" for="settings-lengthMin">Øktlengde<\/label>/);
  assert.match(html, /<label class="settings-label" for="settings-breakMin">Pauselengde<\/label>/);
  assert.match(html, /id="settings-lengthMin"[^>]*type="number"[^>]*min="10" max="240" step="1"[^>]*aria-describedby="settings-lengthMin-unit settings-lengthMin-message"/);
  assert.match(html, /id="settings-breakMin"[^>]*type="number"[^>]*min="1" max="60" step="1"[^>]*aria-describedby="settings-breakMin-unit settings-breakMin-message"/);
  assert.match(html, /<span id="settings-lengthMin-unit" class="settings-unit">min<\/span>/);
  assert.match(html, /<p id="settings-lengthMin-message" class="settings-message" data-message="lengthMin" aria-live="polite"><\/p>/);
  assert.match(html, /data-saved="lengthMin" role="status"/);
  assert.match(textOf(html), /Endringer gjelder fra neste økt eller pause\./);
  // No Save button and no confirmation; the only button is «Nullstill demobyen» (Story 5.2).
  assert.equal([...html.matchAll(/<button/g)].length, 1);
  assert.doesNotMatch(html, /<form|Lagre\b|<dialog|confirm/);
  assert.doesNotMatch(html, /!/);
});

// Binder

test('the fields are filled from the snapshot and follow later snapshots', () => {
  const t = setup({ settings: { lengthMin: 30, breakMin: 7 } });
  assert.equal(t.part('lengthMin').input.value, '30');
  assert.equal(t.part('breakMin').input.value, '7');
  t.view(snapshot({ lengthMin: 45, breakMin: 10 }));
  assert.equal(t.part('lengthMin').input.value, '45');
  assert.equal(t.part('breakMin').input.value, '10');
});

test('a snapshot does not overwrite the field Ida is typing in', () => {
  const t = setup();
  const { input } = t.part('lengthMin');
  input.focus();
  input.value = '4';
  t.view(snapshot({ lengthMin: 30 }));
  assert.equal(input.value, '4');
  assert.equal(t.part('breakMin').input.value, '5');
});

test('change sends updateSettings with the number; ok shows «Lagret» for about 2 s; nothing else is sent', async () => {
  const t = setup();
  await t.change('lengthMin', '45');
  assert.deepEqual(t.sent, [{ type: 'updateSettings', lengthMin: 45 }]);
  const { saved, message, input } = t.part('lengthMin');
  assert.equal(saved.textContent, 'Lagret');
  assert.equal(message.textContent, '');
  assert.equal(input.hasAttribute('aria-invalid'), false);
  assert.equal(t.part('breakMin').saved.textContent, '');
  mock.timers.tick(SAVED_MS - 1);
  assert.equal(saved.textContent, 'Lagret');
  mock.timers.tick(1);
  assert.equal(saved.textContent, '');
  await t.change('breakMin', '10');
  assert.deepEqual(t.sent[1], { type: 'updateSettings', breakMin: 10 });
  assert.equal(t.part('breakMin').saved.textContent, 'Lagret');
});

test('Enter commits once; the change that follows for the same text is not sent again', async () => {
  const t = setup();
  const { input } = t.part('lengthMin');
  input.focus();
  input.value = '50';
  input.dispatch('keydown', { key: 'Enter' });
  input.dispatch('change');
  await flush();
  assert.deepEqual(t.sent, [{ type: 'updateSettings', lengthMin: 50 }]);
});

test('rejected values show the inline message, no «Lagret», and the last valid value on blur', async () => {
  const cases = [
    ['lengthMin', '5', 'outOfRange', 'Velg et helt tall fra 10 til 240.', 5],
    ['lengthMin', '300', 'outOfRange', 'Velg et helt tall fra 10 til 240.', 300],
    ['lengthMin', '12,5', 'outOfRange', 'Velg et helt tall fra 10 til 240.', 12.5],
    ['lengthMin', '', 'invalidPayload', 'Velg et helt tall fra 10 til 240.', ''],
    ['breakMin', '0', 'outOfRange', 'Velg et helt tall fra 1 til 60.', 0],
    ['breakMin', '', 'invalidPayload', 'Velg et helt tall fra 1 til 60.', ''],
  ];
  for (const [key, value, reason, text, sentValue] of cases) {
    const t = setup({ reply: () => ({ ok: false, reason }) });
    await t.change(key, value);
    assert.deepEqual(t.sent, [{ type: 'updateSettings', [key]: sentValue }], `${key} ${value}`);
    const { input, saved, message } = t.part(key);
    assert.equal(message.textContent, text);
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.equal(saved.textContent, '');
    assert.equal(input.value, value, 'kept while focused');
    t.leave(key);
    assert.equal(input.value, key === 'lengthMin' ? '25' : '5', 'last valid value on blur');
    assert.equal(message.textContent, text, 'message stays after blur');
  }
});

test('a rejection that arrives after Ida left the field restores the last valid value at once', async () => {
  const t = setup({ reply: () => ({ ok: false, reason: 'outOfRange' }) });
  await t.change('lengthMin', '5', { blur: true });
  assert.equal(t.part('lengthMin').input.value, '25');
  assert.equal(t.part('lengthMin').message.textContent, 'Velg et helt tall fra 10 til 240.');
});

test('the message goes away at the next accepted change', async () => {
  let ok = false;
  const t = setup({ reply: () => (ok ? { ok: true } : { ok: false, reason: 'outOfRange' }) });
  await t.change('lengthMin', '5');
  ok = true;
  await t.change('lengthMin', '45');
  const { input, message, saved } = t.part('lengthMin');
  assert.equal(message.textContent, '');
  assert.equal(input.hasAttribute('aria-invalid'), false);
  assert.equal(saved.textContent, 'Lagret');
});

test('leaving with a pending valid change after an error keeps the typed value', async () => {
  let ok = false;
  let release;
  const t = setup({
    reply: () => (ok ? new Promise((resolve) => { release = () => resolve({ ok: true }); }) : { ok: false, reason: 'outOfRange' }),
  });
  await t.change('lengthMin', '5');
  ok = true;
  const { input } = t.part('lengthMin');
  input.focus();
  input.value = '45';
  input.dispatch('change');
  t.leave('lengthMin');
  assert.equal(input.value, '45', 'not reset while the reply is pending');
  release();
  await flush();
  assert.equal(t.part('lengthMin').saved.textContent, 'Lagret');
});

test('a failed send or an unexpected reply only logs and shows no «Lagret»', async () => {
  for (const reply of [() => undefined, () => ({ ok: false, reason: 'unknownEvent' }), () => { throw new Error('gone'); }]) {
    const t = setup({ reply });
    await t.change('lengthMin', '45', { blur: true });
    assert.equal(t.part('lengthMin').saved.textContent, '');
    assert.equal(t.part('lengthMin').message.textContent, '');
    assert.equal(t.part('lengthMin').input.value, '25');
    assert.ok(t.log.mock.callCount() >= 1);
  }
});

test('the view only sends updateSettings, setDemoMode and resetDemo and never touches chrome.storage (AD-1)', () => {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app', 'settings.js'), 'utf8');
  assert.doesNotMatch(source, /chrome\./);
  assert.doesNotMatch(source, /INTENTS\.(?!updateSettings|setDemoMode|resetDemo)/);
});

test('a failed send while the field keeps focus: Enter retries the same text, and blur shows the stored value', async () => {
  let fail = true;
  const t = setup({ reply: () => (fail ? undefined : { ok: true }) });
  await t.change('lengthMin', '45');
  const { input, saved } = t.part('lengthMin');
  assert.equal(saved.textContent, '');
  assert.equal(input.value, '45');
  fail = false;
  input.dispatch('keydown', { key: 'Enter' });
  await flush();
  assert.deepEqual(t.sent, [{ type: 'updateSettings', lengthMin: 45 }, { type: 'updateSettings', lengthMin: 45 }]);
  assert.equal(saved.textContent, 'Lagret');

  const u = setup({ reply: () => undefined });
  await u.change('lengthMin', '45');
  u.leave('lengthMin');
  assert.equal(u.part('lengthMin').input.value, '25', 'the unsaved value is not left showing');
});

test('a change from another tab while the field had focus shows when Ida leaves it', () => {
  const t = setup();
  const { input } = t.part('lengthMin');
  input.focus();
  t.view(snapshot({ lengthMin: 35 }));
  assert.equal(input.value, '25');
  t.leave('lengthMin');
  assert.equal(input.value, '35');
});

test('an accepted value stays on blur while its snapshot is on the way, then a newer change from elsewhere wins', async () => {
  const t = setup();
  await t.change('lengthMin', '45');
  const { input } = t.part('lengthMin');
  t.leave('lengthMin');
  assert.equal(input.value, '45', 'not reset to the old stored 25');
  t.view(snapshot({ lengthMin: 45 }));
  assert.equal(input.value, '45');
  input.focus();
  t.view(snapshot({ lengthMin: 30 }));
  t.leave('lengthMin');
  assert.equal(input.value, '30');
});

// --- Sound switches (Story 4.2, FR-5, FR-6, UX-DR19, UX-DR24) ------------------

const sw = (t, key) => ({
  input: t.root.querySelector(`[data-switch="${key}"]`),
  saved: t.root.querySelector(`[data-saved="${key}"]`),
});

// Toggles a switch like a click or Space: the checkbox flips, then `change` fires.
async function toggle(t, key) {
  const { input } = sw(t, key);
  input.checked = !input.checked;
  input.dispatch('change');
  await flush();
}

test('viewHtml: the two sound switches come after the length fields, in order, as labelled role="switch" checkboxes', () => {
  const html = viewHtml();
  assert.deepEqual(SOUND_SWITCHES.map((s) => [s.key, s.label]), [
    ['sound', 'Lyd når økta eller pausen er ferdig'],
    ['warningSound', 'Lyd når varselvinduet vises'],
  ]);
  const order = ['Øktlengde', 'Pauselengde', 'Lyd når økta eller pausen er ferdig', 'Lyd når varselvinduet vises']
    .map((label) => html.indexOf(`>${label}</label>`));
  assert.ok(order.every((i) => i > 0), 'all labels present');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'fixed order');
  for (const { key, label } of SOUND_SWITCHES) {
    assert.match(html, new RegExp(`<input id="settings-${key}" class="settings-switch" data-switch="${key}" type="checkbox" role="switch" aria-describedby="settings-${key}-saved" disabled>`));
    assert.match(html, new RegExp(`<span id="settings-${key}-saved" class="settings-saved" data-saved="${key}" role="status">`));
    assert.match(html, new RegExp(`<label class="settings-switch-label" for="settings-${key}">${label}</label>`));
    assert.match(html, new RegExp(`data-saved="${key}" role="status"`));
  }
  assert.match(html, /role="group" aria-labelledby="settings-sounds-title"/);
  assert.match(html, /<h2 id="settings-sounds-title" class="t-title settings-group-title">Lyd<\/h2>/);
});

test('switches: checked follows the snapshot (defaults: end sound on, warning sound off)', () => {
  const t = setup();
  assert.equal(sw(t, 'sound').input.checked, true);
  assert.equal(sw(t, 'warningSound').input.checked, false);
  t.view(snapshot({ sound: false, warningSound: true }));
  assert.equal(sw(t, 'sound').input.checked, false);
  assert.equal(sw(t, 'warningSound').input.checked, true);
});

test('switches: a toggle sends updateSettings with the boolean and shows «Lagret» next to that switch for about 2 s', async () => {
  const t = setup();
  await toggle(t, 'sound');
  assert.deepEqual(t.sent, [{ type: 'updateSettings', sound: false }]);
  assert.equal(sw(t, 'sound').saved.textContent, 'Lagret');
  assert.equal(sw(t, 'warningSound').saved.textContent, '');
  assert.equal(t.part('lengthMin').saved.textContent, '');
  mock.timers.tick(SAVED_MS);
  assert.equal(sw(t, 'sound').saved.textContent, '');
  await toggle(t, 'warningSound');
  assert.deepEqual(t.sent[1], { type: 'updateSettings', warningSound: true });
  assert.equal(sw(t, 'warningSound').saved.textContent, 'Lagret');
  assert.equal(sw(t, 'warningSound').input.checked, true, 'stays on before its snapshot arrives');
  t.view(snapshot({ sound: false, warningSound: true }));
  assert.equal(sw(t, 'warningSound').input.checked, true);
  assert.equal(t.log.mock.callCount(), 0);
});

test('switches: a failed send, a rejection or a thrown error shows the stored value again, no «Lagret», and logs', async () => {
  for (const reply of [() => undefined, () => ({ ok: false, reason: 'invalidPayload' }), () => { throw new Error('gone'); }]) {
    const u = setup({ reply, settings: { warningSound: false } });
    await toggle(u, 'warningSound');
    assert.deepEqual(u.sent, [{ type: 'updateSettings', warningSound: true }]);
    assert.equal(sw(u, 'warningSound').input.checked, false);
    assert.equal(sw(u, 'warningSound').saved.textContent, '');
    assert.equal(u.log.mock.callCount(), 1, 'logged once');
  }
});

test('switches: a snapshot does not move a switch while its change is pending; the latest reply decides', async () => {
  const releases = [];
  const t = setup({ reply: () => new Promise((resolve) => releases.push(resolve)) });
  const { input } = sw(t, 'sound');
  input.checked = false;
  input.dispatch('change');
  t.view(snapshot({ sound: true }));
  assert.equal(input.checked, false, 'an older snapshot does not flip it back');
  input.checked = true;
  input.dispatch('change');
  assert.deepEqual(t.sent, [{ type: 'updateSettings', sound: false }, { type: 'updateSettings', sound: true }]);
  releases[0]({ ok: true });
  await flush();
  assert.equal(sw(t, 'sound').saved.textContent, '', 'the first reply is superseded');
  releases[1]({ ok: true });
  await flush();
  assert.equal(input.checked, true);
  assert.equal(sw(t, 'sound').saved.textContent, 'Lagret');
  // Not pending any more: a change from another tab moves the switch.
  t.view(snapshot({ sound: false }));
  assert.equal(input.checked, false);
});

test('switch styles: gold accent, 24px box, rows at least 48px; no outline override (global gold focus ring)', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app', 'app.css'), 'utf8');
  const rules = cssRules(css);
  const box = findRule(rules, '.settings-switch').decls;
  assert.equal(box.get('accent-color'), 'var(--color-gold)');
  assert.equal(box.get('width'), '24px');
  assert.equal(box.get('height'), '24px');
  assert.equal(findRule(rules, '.settings-switch-row').decls.get('min-height'), '48px');
  assert.doesNotMatch(css, /settings-switch[^{]*\{[^}]*outline:\s*none/);
});

test('switches: disabled until the first snapshot; a snapshot without the key leaves the switch as it is', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = createDoc();
  const root = fakeElement(doc, 'main', { id: 'settings' });
  const view = createSettingsView({ root, doc, send: async () => ({ ok: true }), log: () => {} });
  const input = root.querySelector('[data-switch="sound"]');
  assert.equal(input.hasAttribute('disabled'), true);
  view(snapshot());
  assert.equal(input.hasAttribute('disabled'), false);
  assert.equal(input.checked, true);
  view({ ...snapshot(), settings: {} });
  assert.equal(input.checked, true, 'not forced off by a missing value');
});

// --- Story 4.3: «Tidtaker under økta» (FR-3) ------------------------------------------

const radio = (t, value) => t.root.querySelector(`[data-display="${value}"]`);
const displaySaved = (t) => t.root.querySelector('[data-saved="timerDisplay"]');
const checkedDisplay = (t) => TIMER_DISPLAYS.map((d) => d.value).filter((v) => radio(t, v).checked);

// Chooses a display like a click or an arrow key: the new radio is checked, the others not, then change.
async function choose(t, value) {
  for (const d of TIMER_DISPLAYS) radio(t, d.value).checked = d.value === value;
  radio(t, value).dispatch('change');
  await flush();
}

test('viewHtml: «Tidtaker under økta» is a native radio group between the length fields and the sound switches', () => {
  const html = viewHtml();
  assert.deepEqual(TIMER_DISPLAYS.map((d) => [d.value, d.label]), [
    ['corner', 'Hjørne'], ['fullscreen', 'Fullskjerm'], ['hidden', 'Skjult'],
  ]);
  const order = ['>Pauselengde</label>', '>Tidtaker under økta</legend>', '>Hjørne</label>', '>Fullskjerm</label>',
    '>Skjult</label>', '>Lyd</h2>', '>Lyd når økta eller pausen er ferdig</label>'].map((part) => html.indexOf(part));
  assert.ok(order.every((i) => i > 0), 'all parts present');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'fixed order');
  assert.match(html, /<fieldset class="settings-group settings-radios" aria-describedby="settings-timerDisplay-saved">/);
  for (const { value, label } of TIMER_DISPLAYS) {
    assert.match(html, new RegExp(`<input id="settings-timerDisplay-${value}" class="settings-radio" data-display="${value}" type="radio" name="timerDisplay" value="${value}" disabled>`));
    assert.match(html, new RegExp(`<label class="settings-radio-label" for="settings-timerDisplay-${value}">${label}</label>`));
  }
  assert.match(html, /<span id="settings-timerDisplay-saved" class="settings-saved" data-saved="timerDisplay" role="status"><\/span>/);
  assert.equal((html.match(/name="timerDisplay"/g) ?? []).length, 3);
});

test('timer display: disabled until the first snapshot, then checked from the snapshot (default «Hjørne»)', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = createDoc();
  const root = fakeElement(doc, 'main', { id: 'settings' });
  const view = createSettingsView({ root, doc, send: async () => ({ ok: true }), log: () => {} });
  const t = { root };
  for (const d of TIMER_DISPLAYS) assert.equal(radio(t, d.value).hasAttribute('disabled'), true);
  view(snapshot());
  for (const d of TIMER_DISPLAYS) assert.equal(radio(t, d.value).hasAttribute('disabled'), false);
  assert.deepEqual(checkedDisplay(t), ['corner']);
  view(snapshot({ timerDisplay: 'hidden' }));
  assert.deepEqual(checkedDisplay(t), ['hidden']);
  // A snapshot without a known value leaves the choice as it is.
  view({ ...snapshot(), settings: {} });
  view(snapshot({ timerDisplay: 'Hjørne' }));
  assert.deepEqual(checkedDisplay(t), ['hidden']);
});

test('timer display: a choice sends updateSettings { timerDisplay } and shows «Lagret» for about 2 s', async () => {
  const t = setup();
  await choose(t, 'hidden');
  assert.deepEqual(t.sent, [{ type: 'updateSettings', timerDisplay: 'hidden' }]);
  assert.equal(displaySaved(t).textContent, 'Lagret');
  assert.equal(t.part('lengthMin').saved.textContent, '');
  assert.deepEqual(checkedDisplay(t), ['hidden'], 'stays before its snapshot arrives');
  t.view(snapshot({ timerDisplay: 'hidden' }));
  assert.deepEqual(checkedDisplay(t), ['hidden']);
  mock.timers.tick(SAVED_MS);
  assert.equal(displaySaved(t).textContent, '');
  await choose(t, 'fullscreen');
  assert.deepEqual(t.sent[1], { type: 'updateSettings', timerDisplay: 'fullscreen' });
  // A change event on a radio that is not checked (the one being left) sends nothing.
  radio(t, 'corner').dispatch('change');
  await flush();
  assert.equal(t.sent.length, 2);
  assert.equal(t.log.mock.callCount(), 0);
});

test('timer display: a failed send, a rejection or a thrown error shows the stored choice again and logs once', async () => {
  for (const reply of [() => undefined, () => ({ ok: false, reason: 'outOfRange' }), () => { throw new Error('gone'); }]) {
    const u = setup({ reply, settings: { timerDisplay: 'corner' } });
    await choose(u, 'hidden');
    assert.deepEqual(u.sent, [{ type: 'updateSettings', timerDisplay: 'hidden' }]);
    assert.deepEqual(checkedDisplay(u), ['corner']);
    assert.equal(displaySaved(u).textContent, '');
    assert.equal(u.log.mock.callCount(), 1);
  }
});

test('timer display: a snapshot does not move the choice while its change is pending; the latest reply decides', async () => {
  const releases = [];
  const t = setup({ reply: () => new Promise((resolve) => releases.push(resolve)) });
  for (const d of TIMER_DISPLAYS) radio(t, d.value).checked = d.value === 'hidden';
  radio(t, 'hidden').dispatch('change');
  t.view(snapshot({ timerDisplay: 'corner' }));
  assert.deepEqual(checkedDisplay(t), ['hidden'], 'an older snapshot does not move it back');
  for (const d of TIMER_DISPLAYS) radio(t, d.value).checked = d.value === 'fullscreen';
  radio(t, 'fullscreen').dispatch('change');
  releases[0]({ ok: true });
  await flush();
  assert.equal(displaySaved(t).textContent, '', 'the first reply is superseded');
  releases[1]({ ok: true });
  await flush();
  assert.deepEqual(checkedDisplay(t), ['fullscreen']);
  assert.equal(displaySaved(t).textContent, 'Lagret');
  // Not pending any more: a change from another tab moves the choice.
  t.view(snapshot({ timerDisplay: 'corner' }));
  assert.deepEqual(checkedDisplay(t), ['corner']);
});

test('timer display styles: fieldset without frame, gold accent, 24px radios, rows at least 48px, no outline override', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app', 'app.css'), 'utf8');
  const rules = cssRules(css);
  const group = findRule(rules, '.settings-radios').decls;
  assert.equal(group.get('border'), '0');
  assert.equal(group.get('padding'), '0');
  const box = findRule(rules, '.settings-radio').decls;
  assert.equal(box.get('accent-color'), 'var(--color-gold)');
  assert.equal(box.get('width'), '24px');
  assert.equal(findRule(rules, '.settings-radio-row').decls.get('min-height'), '48px');
  assert.doesNotMatch(css, /settings-radio[^{]*\{[^}]*outline:\s*none/);
});

// --- Story 5.2: «For presentasjon» (FR-19, FR-21, UX-DR20, UX-DR24) ---------------------

const demoSnap = ({ activeMode = 'real', phase = 'idle' } = {}) => ({ ...snapshot(), activeMode, phase });
const demo = (t) => ({
  input: t.root.querySelector('[data-demo-switch]'),
  reason: t.root.querySelector('[data-demo-reason]'),
  reset: t.root.querySelector('[data-demo-reset]'),
});
const disabled = (el) => el.hasAttribute('disabled');

async function toggleDemo(t) {
  const { input } = demo(t);
  input.checked = !input.checked;
  input.dispatch('change');
  await flush();
}

test('viewHtml: «For presentasjon» is the last group: text, then the «Demomodus» switch, then the reason and «Nullstill demobyen»', () => {
  const html = viewHtml();
  assert.equal(
    DEMO_TEXT,
    'I demomodus teller 1 sekund som 1 minutt. Demomodus bruker en egen demoby. Når du slår den av, får du den vanlige byen og dagene på rad tilbake som de var.',
  );
  assert.equal(DEMO_LOCKED, 'Kan endres når ingen økt eller pause pågår.');
  const order = ['>Lyd når varselvinduet vises</label>', '>For presentasjon</h2>', DEMO_TEXT, '>Demomodus</label>', 'data-demo-reason', '>Nullstill demobyen</button>']
    .map((part) => html.indexOf(part));
  assert.ok(order.every((i) => i > 0), 'all parts present');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'fixed order');
  assert.ok(html.endsWith('>Nullstill demobyen</button></div></section>'), 'the group is the last one in the panel');
  assert.match(html, /<div class="settings-group settings-demo" role="group" aria-labelledby="settings-demo-title">/);
  assert.match(html, /<input id="settings-demoMode" class="settings-switch" data-demo-switch type="checkbox" role="switch" aria-describedby="settings-demo-text settings-demo-reason" disabled>/);
  assert.match(html, /<label class="settings-switch-label" for="settings-demoMode">Demomodus<\/label>/);
  assert.match(html, /<p id="settings-demo-reason" class="settings-demo-reason" data-demo-reason><\/p>/);
  assert.match(html, /<button type="button" class="btn btn-secondary settings-demo-reset" data-demo-reset aria-describedby="settings-demo-reason" disabled hidden>/);
  assert.doesNotMatch(textOf(html), /!/);
});

test('demo switch: disabled until the first snapshot, then follows activeMode; reset shown only in demo mode', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const doc = createDoc();
  const root = fakeElement(doc, 'main', { id: 'settings' });
  const view = createSettingsView({ root, doc, send: async () => ({ ok: true }), log: () => {} });
  const t = { root };
  assert.equal(disabled(demo(t).input), true);
  assert.equal(demo(t).reset.hidden, true);
  view(demoSnap({ activeMode: 'demo' }));
  assert.equal(disabled(demo(t).input), false);
  assert.equal(demo(t).input.checked, true);
  assert.equal(demo(t).reset.hidden, false);
  assert.equal(disabled(demo(t).reset), false);
  view(demoSnap({ activeMode: 'real' }));
  assert.equal(demo(t).input.checked, false);
  assert.equal(demo(t).reset.hidden, true);
  view({ ...demoSnap(), activeMode: undefined });
  assert.equal(demo(t).input.checked, false, 'a missing mode reads as real');
  assert.equal(demo(t).reset.hidden, true);
});

test('demo switch: turning it on sends setDemoMode { mode: demo } once, off sends mode real; no «Lagret», nothing logged', async () => {
  const t = setup();
  t.view(demoSnap());
  await toggleDemo(t);
  assert.deepEqual(t.sent, [{ type: 'setDemoMode', mode: 'demo' }]);
  assert.equal(demo(t).input.checked, true, 'stays on before its snapshot arrives');
  t.view(demoSnap({ activeMode: 'demo' }));
  await toggleDemo(t);
  assert.deepEqual(t.sent[1], { type: 'setDemoMode', mode: 'real' });
  assert.equal(t.sent.length, 2);
  assert.equal(t.log.mock.callCount(), 0);
});

test('demo switch: Enter toggles it with one send; Enter while disabled does nothing', async () => {
  const t = setup();
  t.view(demoSnap());
  const event = demo(t).input.dispatch('keydown', { key: 'Enter' });
  await flush();
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(t.sent, [{ type: 'setDemoMode', mode: 'demo' }]);
  assert.equal(demo(t).input.checked, true);
  demo(t).input.dispatch('keydown', { key: 'Enter', repeat: true });
  demo(t).input.dispatch('keydown', { key: 'a' });
  await flush();
  assert.equal(t.sent.length, 1, 'a held Enter (auto-repeat) and other keys send nothing');
  t.view(demoSnap({ activeMode: 'demo', phase: 'running' }));
  demo(t).input.dispatch('keydown', { key: 'Enter' });
  await flush();
  assert.equal(t.sent.length, 1);
  assert.equal(demo(t).input.checked, true);
});

test('demo controls: locked in running, choice and break with the reason; enabled again in idle without a reload', () => {
  const t = setup();
  for (const phase of ['running', 'choice', 'break']) {
    t.view(demoSnap({ activeMode: 'demo', phase }));
    assert.equal(disabled(demo(t).input), true, phase);
    assert.equal(disabled(demo(t).reset), true, phase);
    assert.equal(demo(t).reset.hidden, false, phase);
    assert.equal(demo(t).reason.textContent, DEMO_LOCKED, phase);
  }
  t.view(demoSnap({ activeMode: 'demo', phase: 'idle' }));
  assert.equal(disabled(demo(t).input), false);
  assert.equal(disabled(demo(t).reset), false);
  assert.equal(demo(t).reason.textContent, '');
  t.view(demoSnap({ activeMode: 'real', phase: 'break' }));
  assert.equal(disabled(demo(t).input), true);
  assert.equal(demo(t).reason.textContent, DEMO_LOCKED);
});

test('demo switch: a stale click answered wrongPhase shows the stored mode again and logs nothing', async () => {
  const t = setup({ reply: () => ({ ok: false, reason: 'wrongPhase' }) });
  t.view(demoSnap());
  await toggleDemo(t);
  assert.deepEqual(t.sent, [{ type: 'setDemoMode', mode: 'demo' }]);
  assert.equal(demo(t).input.checked, false);
  assert.equal(t.log.mock.callCount(), 0);
});

test('demo switch: a failed send, no reply or another reason shows the stored mode again and logs once', async () => {
  for (const reply of [() => undefined, () => ({ ok: false, reason: 'invalidPayload' }), () => { throw new Error('gone'); }]) {
    const u = setup({ reply });
    u.view(demoSnap({ activeMode: 'demo' }));
    await toggleDemo(u);
    assert.deepEqual(u.sent, [{ type: 'setDemoMode', mode: 'real' }]);
    assert.equal(demo(u).input.checked, true);
    assert.equal(u.log.mock.callCount(), 1, 'logged once');
  }
});

test('demo switch: a snapshot does not move it while its change is pending; the latest reply decides', async () => {
  const releases = [];
  const t = setup({ reply: () => new Promise((resolve) => releases.push(resolve)) });
  t.view(demoSnap());
  const { input } = demo(t);
  input.checked = true;
  input.dispatch('change');
  t.view(demoSnap());
  assert.equal(input.checked, true, 'an older snapshot does not flip it back');
  input.checked = false;
  input.dispatch('change');
  releases[0]({ ok: true });
  await flush();
  assert.equal(input.checked, false, 'the first reply is superseded');
  releases[1]({ ok: false, reason: 'wrongPhase' });
  await flush();
  assert.equal(input.checked, false, 'stored mode real');
  t.view(demoSnap({ activeMode: 'demo' }));
  assert.equal(input.checked, true, 'not pending any more: a change from another tab moves it');
});

test('«Nullstill demobyen»: one click sends resetDemo at once; a failure only logs; a disabled button sends nothing', async () => {
  const t = setup();
  t.view(demoSnap({ activeMode: 'demo' }));
  demo(t).reset.dispatch('click');
  await flush();
  assert.deepEqual(t.sent, [{ type: 'resetDemo' }]);
  assert.equal(t.log.mock.callCount(), 0);
  t.view(demoSnap({ activeMode: 'demo', phase: 'choice' }));
  demo(t).reset.dispatch('click');
  await flush();
  assert.equal(t.sent.length, 1);
  for (const [reply, logs] of [[() => ({ ok: false, reason: 'wrongPhase' }), 0], [() => undefined, 1], [() => { throw new Error('gone'); }, 1]]) {
    const u = setup({ reply });
    u.view(demoSnap({ activeMode: 'demo' }));
    demo(u).reset.dispatch('click');
    await flush();
    assert.deepEqual(u.sent, [{ type: 'resetDemo' }]);
    assert.equal(u.log.mock.callCount(), logs);
  }
});

test('demo styles: the reason hides while empty, the reset button keeps its width and hides with [hidden]', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app', 'app.css'), 'utf8');
  const rules = cssRules(css);
  assert.equal(findRule(rules, '.settings-demo-reason:empty').decls.get('display'), 'none');
  assert.equal(findRule(rules, '.settings-demo-reset').decls.get('align-self'), 'flex-start');
  assert.equal(findRule(rules, '.settings-demo-reset[hidden]').decls.get('display'), 'none');
  assert.doesNotMatch(css, /settings-demo[^{]*\{[^}]*outline:\s*none/);
});
