// Top-bar navigation (Story 2.1, Story 4.1, UX-DR3): «Byen», «Blokkeringsliste» and «Innstillinger» switch
// the view in place, without a reload. Exactly one view is visible; the current tab carries
// aria-current="page"; the URL hash follows through history.replaceState, and #blokkeringsliste or
// #innstillinger on load opens that view. Byen has no hash.

export const BLOCKLIST_HASH = '#blokkeringsliste';
export const SETTINGS_HASH = '#innstillinger';

const HASHES = Object.freeze({ blocklist: BLOCKLIST_HASH, settings: SETTINGS_HASH });

export function viewForHash(hash) {
  for (const [view, viewHash] of Object.entries(HASHES)) if (hash === viewHash) return view;
  return 'byen';
}

// links: [{ el, view, tab }] (tab: true for the nav tabs that carry aria-current; the wordmark is not one).
// panels: { byen: el, blocklist: el, settings: el }. onChange(view) runs after every switch to another view.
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
    const hash = HASHES[view] ?? '';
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
