// Top-bar navigation (Story 2.1, UX-DR3): «Byen» and «Blokkeringsliste» switch the view in place, without a
// reload. Exactly one view is visible; the current tab carries aria-current="page"; the URL hash follows
// through history.replaceState, and #blokkeringsliste on load opens the Blokkeringsliste view.

export const BLOCKLIST_HASH = '#blokkeringsliste';

export function viewForHash(hash) {
  return hash === BLOCKLIST_HASH ? 'blocklist' : 'byen';
}

// links: [{ el, view, tab }] (tab: true for the nav tabs that carry aria-current; the wordmark is not one).
// panels: { byen: el, blocklist: el }. onChange(view) runs after every switch to another view.
export function createNav({ links, panels, location, history, win = null, onChange = () => {} }) {
  let current = null;

  function show(view) {
    for (const [name, el] of Object.entries(panels)) {
      if (el) el.hidden = name !== view;
    }
    for (const { el, view: target, tab } of links) {
      if (!tab || !el) continue;
      if (target === view) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
    const changed = current !== null && current !== view;
    current = view;
    if (changed) onChange(view);
  }

  function navigate(view) {
    show(view);
    const hash = view === 'blocklist' ? BLOCKLIST_HASH : '';
    if ((location.hash || '') !== hash) {
      history.replaceState(null, '', hash || `${location.pathname}${location.search}`);
    }
  }

  for (const { el, view } of links) {
    if (!el) continue;
    el.addEventListener('click', (event) => {
      // Ctrl/Cmd/Shift-click and middle click keep the browser default (open in a new tab).
      if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      navigate(view);
    });
    el.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(view);
    });
  }

  win?.addEventListener('hashchange', () => show(viewForHash(location.hash)));

  show(viewForHash(location.hash));

  return { navigate, current: () => current };
}
