// The demo badge in the top bar (Story 5.2, UX-DR3, FR-20): «Demomodus · 1 sek = 1 min» while the stored
// activeMode is 'demo', empty (and not shown) otherwise. The top bar is shared by Byen, Blokkeringsliste and
// Innstillinger, so the badge shows on every view of the tab. Text, not colour alone, says that demo mode is on.
export const BADGE_TEXT = 'Demomodus · 1 sek = 1 min';

// The badge text for a snapshot: BADGE_TEXT in demo mode, '' otherwise (also before the first snapshot).
export function badgeText(snapshot) {
  return snapshot?.activeMode === 'demo' ? BADGE_TEXT : '';
}

// Binds the badge to root. Returns (snapshot) => void for app.js's views list; writes only on a change.
export function createDemoBadgeView({ root }) {
  return function demoBadgeView(snapshot) {
    const text = badgeText(snapshot);
    if (root.textContent !== text) root.textContent = text;
  };
}
