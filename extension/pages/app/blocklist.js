// Blokkeringsliste view (Story 2.1, FR-8, UX-DR18/22/24): pure markup helpers plus a DOM binder.
// The view keeps no copy of the list beyond the latest snapshot and never writes storage: it only sends
// addBlocked/removeBlocked. Its one piece of local state is the set of just-removed rows («Angre», 5 s).
import { normalize, matches } from '../../core/blocklist.js';
import { INTENTS, REASONS } from '../../shared/messages.js';

export const UNDO_MS = 5000;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

// «Lagres som youtube.com» when the field holds a valid entry, otherwise ''.
export function previewText(value) {
  const domain = normalize(value);
  return typeof domain === 'string' ? `Lagres som ${domain}` : '';
}

// The inline error for a rejected addBlocked, '' for any other reason. A duplicate names the stored entry
// that covers the value (m.youtube.com → youtube.com), else the normalized value.
export function errorText(reason, value, blocklist = []) {
  if (reason === REASONS.duplicate) {
    const domain = normalize(value);
    const covering = typeof domain === 'string' && Array.isArray(blocklist)
      ? blocklist.find((entry) => matches(domain, [entry]))
      : undefined;
    const shown = covering ?? (typeof domain === 'string' ? domain : String(value).trim());
    return `${shown} er allerede på blokkeringslista.`;
  }
  if (reason === REASONS.invalidPayload) return 'Skriv et domene, for eksempel youtube.com.';
  return '';
}

// The stored entries plus the just-removed ones, sorted alphabetically; removed ones are flagged.
export function rowsModel(blocklist, removed = []) {
  const stored = Array.isArray(blocklist) ? blocklist.filter((entry) => typeof entry === 'string') : [];
  const gone = new Set(removed);
  const domains = [...new Set([...stored, ...gone])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return domains.map((domain) => ({ domain, removed: gone.has(domain) }));
}

export function rowsHtml(rows) {
  if (rows.length === 0) return '<li class="blocklist-empty">Ingen sider er blokkert. Legg til en side over.</li>';
  const e = escapeHtml;
  return rows
    .map(({ domain, removed }) =>
      removed
        ? `<li class="blocklist-row is-removed"><span class="blocklist-domain">${e(domain)} er fjernet.</span><button type="button" class="btn btn-quiet" data-undo="${e(domain)}">Angre</button></li>`
        : `<li class="blocklist-row"><span class="blocklist-domain">${e(domain)}</span><button type="button" class="btn btn-quiet" data-remove="${e(domain)}" aria-label="Fjern ${e(domain)}">Fjern</button></li>`,
    )
    .join('');
}

export function viewHtml() {
  return [
    '<section class="panel blocklist-panel" aria-labelledby="blocklist-title">',
    '<h1 id="blocklist-title" class="t-headline">Blokkeringsliste</h1>',
    '<form class="blocklist-form" data-form novalidate>',
    '<label class="blocklist-label" for="blocklist-field">Legg til en side</label>',
    '<div class="blocklist-entry">',
    '<input id="blocklist-field" class="blocklist-field" data-field type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="blocklist-preview blocklist-message">',
    '<button type="submit" class="btn btn-primary">Legg til</button>',
    '</div>',
    '<p id="blocklist-preview" class="blocklist-preview" data-preview></p>',
    '<p id="blocklist-message" class="blocklist-message" data-message aria-live="polite"></p>',
    '</form>',
    '<ul class="blocklist-rows" data-list></ul>',
    '</section>',
  ].join('');
}

// Binds the view to root. Returns (snapshot) => void for app.js's views list.
// Only the rows are redrawn from snapshots; the field, its preview and its message are left alone.
export function createBlocklistView({
  root,
  doc,
  send,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  log = console.error,
}) {
  root.innerHTML = viewHtml();
  const form = root.querySelector('[data-form]');
  const field = root.querySelector('[data-field]');
  const preview = root.querySelector('[data-preview]');
  const message = root.querySelector('[data-message]');
  const list = root.querySelector('[data-list]');

  let latest = null;
  let lastKey = null;
  const removed = new Map(); // domain → undo timer

  // Replacing the rows would drop focus from a row button; the same button gets it back if it still exists.
  function renderRows() {
    const key = rowsHtml(rowsModel(latest?.blocklist, [...removed.keys()]));
    if (key === lastKey) return;
    const active = doc.activeElement;
    const focused = active && typeof active.getAttribute === 'function'
      ? ['data-undo', 'data-remove'].map((name) => [name, active.getAttribute(name)]).find(([, value]) => value !== null)
      : undefined;
    list.innerHTML = key;
    lastKey = key;
    if (focused) findButton(focused[0], focused[1])?.focus();
  }

  function findButton(attribute, domain) {
    for (const button of list.querySelectorAll(`[${attribute}]`)) {
      if (button.getAttribute(attribute) === domain) return button;
    }
    return null;
  }

  const undoHasFocus = (domain) => {
    const active = doc.activeElement;
    return Boolean(active && typeof active.getAttribute === 'function' && active.getAttribute('data-undo') === domain);
  };

  function showError(text) {
    message.textContent = text;
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  // Drops a removed row; focus on its «Angre» moves to the field.
  function dropRemoved(domain, { focusField = false } = {}) {
    if (!removed.has(domain)) return;
    const hadFocus = undoHasFocus(domain);
    clearTimer(removed.get(domain));
    removed.delete(domain);
    renderRows();
    if (focusField || hadFocus) field.focus();
  }

  async function request(intent) {
    try {
      return await send(intent);
    } catch (error) {
      log('Focus App: intent failed', error);
      return undefined;
    }
  }

  async function submit() {
    const value = field.value;
    const reply = await request({ type: INTENTS.addBlocked, domain: value });
    // The field changed while the reply was pending: the reply is about text that is no longer there.
    if (field.value !== value) return;
    if (reply?.ok === true) {
      field.value = '';
      preview.textContent = '';
      showError('');
      const domain = normalize(value);
      if (typeof domain === 'string') dropRemoved(domain);
      field.focus();
      return;
    }
    const text = errorText(reply?.reason, value, latest?.blocklist);
    if (text) showError(text);
    else log('Focus App: addBlocked was not accepted', reply);
  }

  async function remove(domain) {
    if (removed.has(domain)) return;
    removed.set(
      domain,
      setTimer(() => dropRemoved(domain), UNDO_MS),
    );
    renderRows();
    findButton('data-undo', domain)?.focus();
    const reply = await request({ type: INTENTS.removeBlocked, domain });
    if (reply?.ok !== true) {
      log('Focus App: removeBlocked was not accepted', reply);
      dropRemoved(domain);
    }
  }

  function undo(domain) {
    dropRemoved(domain, { focusField: true });
    request({ type: INTENTS.addBlocked, domain }).then((reply) => {
      if (reply?.ok !== true) log('Focus App: undo was not accepted', reply);
    });
  }

  field.addEventListener('input', () => {
    preview.textContent = previewText(field.value);
    showError('');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  list.addEventListener('click', (event) => {
    const target = event.target;
    const removeButton = target?.closest?.('[data-remove]');
    if (removeButton) {
      remove(removeButton.getAttribute('data-remove'));
      return;
    }
    const undoButton = target?.closest?.('[data-undo]');
    if (undoButton) undo(undoButton.getAttribute('data-undo'));
  });

  return function blocklistView(snapshot) {
    latest = snapshot;
    renderRows();
  };
}
