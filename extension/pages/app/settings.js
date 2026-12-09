// Innstillinger view (Story 4.1, FR-2, UX-DR19/22/24): pure markup helpers plus a DOM binder.
// The view keeps no copy of the settings beyond the latest snapshot and never writes storage (AD-1): each
// committed field sends updateSettings, «Lagret» shows on { ok: true }, an inline message on a rejection.
// Stories 4.2 and 4.3 add their controls after the length fields, in the order fixed in Story 4.2.
import { INTENTS, REASONS } from '../../shared/messages.js';

export const SAVED_MS = 2000;

export const LENGTH_FIELDS = Object.freeze([
  Object.freeze({ key: 'lengthMin', label: 'Øktlengde', min: 10, max: 240 }),
  Object.freeze({ key: 'breakMin', label: 'Pauselengde', min: 1, max: 60 }),
]);

// The inline message for a rejected value of this field.
export function errorText(field) {
  return `Velg et helt tall fra ${field.min} til ${field.max}.`;
}

// The payload value for the field's text: plain digits with an optional decimal part become a number
// («45» → 45, «12,5» → 12.5, rejected as outOfRange); anything else, including an empty field and number
// spellings such as «1e2», becomes '' (rejected as invalidPayload). Chrome usually reports text it cannot
// parse as a number as an empty value already.
const PLAIN_NUMBER = /^\d+([.,]\d+)?$/;

export function parseMinutes(text) {
  const trimmed = String(text ?? '').trim();
  return PLAIN_NUMBER.test(trimmed) ? Number(trimmed.replace(',', '.')) : '';
}

const ids = (key) => ({
  input: `settings-${key}`,
  unit: `settings-${key}-unit`,
  message: `settings-${key}-message`,
});

function fieldHtml(field) {
  const id = ids(field.key);
  return [
    '<div class="settings-field">',
    `<label class="settings-label" for="${id.input}">${field.label}</label>`,
    '<div class="settings-entry">',
    `<input id="${id.input}" class="settings-input" data-field="${field.key}" type="number" inputmode="numeric" min="${field.min}" max="${field.max}" step="1" autocomplete="off" aria-describedby="${id.unit} ${id.message}">`,
    `<span id="${id.unit}" class="settings-unit">min</span>`,
    `<span class="settings-saved" data-saved="${field.key}" role="status"></span>`,
    '</div>',
    `<p id="${id.message}" class="settings-message" data-message="${field.key}" aria-live="polite"></p>`,
    '</div>',
  ].join('');
}

export function viewHtml() {
  return [
    '<section class="panel settings-panel" aria-labelledby="settings-title">',
    '<h1 id="settings-title" class="t-headline">Innstillinger</h1>',
    '<div class="settings-group" role="group" aria-labelledby="settings-lengths-title" aria-describedby="settings-lengths-note">',
    '<h2 id="settings-lengths-title" class="t-title settings-group-title">Lengde</h2>',
    '<p id="settings-lengths-note" class="settings-note">Endringer gjelder fra neste økt eller pause.</p>',
    ...LENGTH_FIELDS.map(fieldHtml),
    '</div>',
    '</section>',
  ].join('');
}

// Binds the view to root. Returns (snapshot) => void for app.js's views list.
export function createSettingsView({
  root,
  doc,
  send,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  log = console.error,
}) {
  root.innerHTML = viewHtml();
  let latest = null;

  const bindings = LENGTH_FIELDS.map((field) => {
    const input = root.querySelector(`[data-field="${field.key}"]`);
    const saved = root.querySelector(`[data-saved="${field.key}"]`);
    const message = root.querySelector(`[data-message="${field.key}"]`);
    const b = { field, input, saved, message, savedTimer: null, seq: 0, committed: null, accepted: null, pending: false };

    const stored = () => {
      const value = latest?.settings?.[field.key];
      return Number.isFinite(value) ? String(value) : '';
    };
    const focused = () => doc.activeElement === input;
    // Shows the stored value; before the first snapshot there is nothing to show yet.
    const restore = () => {
      if (latest === null) return;
      input.value = stored();
      b.committed = input.value;
      b.accepted = null;
    };

    function showSaved() {
      if (b.savedTimer !== null) clearTimer(b.savedTimer);
      // A second «Lagret» within the 2 s keeps the text (and is not announced again).
      saved.textContent = 'Lagret';
      b.savedTimer = setTimer(() => {
        b.savedTimer = null;
        saved.textContent = '';
      }, SAVED_MS);
    }

    function hideSaved() {
      if (b.savedTimer !== null) clearTimer(b.savedTimer);
      b.savedTimer = null;
      saved.textContent = '';
    }

    function showError(text) {
      message.textContent = text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }

    async function commit() {
      if (input.value === b.committed) return;
      b.committed = input.value;
      const seq = ++b.seq;
      let reply;
      b.pending = true;
      try {
        reply = await send({ type: INTENTS.updateSettings, [field.key]: parseMinutes(input.value) });
      } catch (error) {
        log('Focus App: updateSettings failed', error);
      }
      if (seq === b.seq) b.pending = false;
      // A later change is on its way: its reply decides what shows.
      if (seq !== b.seq) return;
      if (reply?.ok === true) {
        b.accepted = b.committed;
        showError('');
        showSaved();
        return;
      }
      hideSaved();
      if (reply?.reason === REASONS.outOfRange || reply?.reason === REASONS.invalidPayload) {
        showError(errorText(field));
      } else {
        // Not saved for another reason: the same text may be committed again.
        b.committed = null;
        log('Focus App: updateSettings was not accepted', reply);
      }
      if (!focused()) restore();
    }

    input.addEventListener('change', () => {
      commit();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') commit();
    });
    // Leaving the field shows the stored value again: the last valid value after a rejection or a failed
    // send, and any change from another tab that arrived while the field had focus. The message stays until
    // the next accepted change. While a change is pending its reply decides instead; a just-accepted value
    // stays while its snapshot is on the way.
    input.addEventListener('blur', () => {
      if (b.pending) return;
      if (b.accepted !== null && input.value === b.accepted && stored() !== input.value) return;
      restore();
    });

    b.render = () => {
      if (!focused()) restore();
      // The accepted value has arrived: from now on a differing stored value is a newer change.
      else if (stored() === b.accepted) b.accepted = null;
    };
    return b;
  });

  return function settingsView(snapshot) {
    latest = snapshot;
    for (const b of bindings) b.render();
  };
}
