// Focus App tab entry. Each view is a function (snapshot) => void that draws from the full storage snapshot.
// HUD (Story 1.5) and island (Story 1.6) share one visit, so the seen baseline is the same in both.
// The Blokkeringsliste (Story 2.1) and Innstillinger (Story 4.1) views live in the same tab; nav.js switches
// between the three in place.
import { subscribe, everySecond } from '../shared/snapshot.js';
import { createHudView } from './hud.js';
import { createIslandView } from './islandView.js';
import { createVisit } from './visit.js';
import { createBlocklistView } from './blocklist.js';
import { createSettingsView } from './settings.js';
import { createNav } from './nav.js';
import { createStreakView } from './streak.js';
import { createDemoBadgeView } from './demoBadge.js';

const RESIZE_DEBOUNCE_MS = 120;

// Sends an intent to the shell and resolves to its reply (undefined on failure, which is only logged).
// The HUD ignores replies; the island view uses them to allow a markSeen retry; the blocklist view shows
// its inline errors from them; the settings view shows «Lagret» or its inline message from them.
async function send(message) {
  try {
    return await chrome.runtime.sendMessage(message);
  } catch (error) {
    console.error('Focus App: could not send intent', error);
  }
}

const motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const reducedMotion = () => Boolean(motionQuery?.matches);
// Byen counts as seen only while its view is shown, not while Blokkeringsliste replaces it.
const byenRoot = document.getElementById('byen');
const visit = createVisit({ doc: document, shown: () => !byenRoot?.hidden });

const views = [
  createHudView({ root: document.getElementById('hud'), doc: document, send, everySecond, visit, reducedMotion }),
  createIslandView({
    root: document.getElementById('island'),
    summaryRoot: document.getElementById('summary'),
    doc: document,
    send,
    visit,
    reducedMotion,
  }),
];

const blocklistRoot = document.getElementById('blocklist');
if (blocklistRoot) views.push(createBlocklistView({ root: blocklistRoot, doc: document, send }));

const settingsRoot = document.getElementById('settings');
if (settingsRoot) views.push(createSettingsView({ root: settingsRoot, doc: document, send }));

// The streak (Story 3.4) sits in the top bar, so it shows in both views.
const streakRoot = document.getElementById('streak');
if (streakRoot) views.push(createStreakView({ root: streakRoot }));

// The demo badge (Story 5.2) sits in the top bar before the streak, so it also shows on every view.
const badgeRoot = document.getElementById('demo-badge');
if (badgeRoot) views.push(createDemoBadgeView({ root: badgeRoot }));

let latest = null;

function draw(snapshot) {
  latest = snapshot;
  for (const view of views) {
    try {
      view(snapshot);
    } catch (error) {
      console.error('Focus App: view failed', error);
    }
  }
}

subscribe(draw);

// Switching back to Byen redraws it: the island measures its slot, which is empty while Byen is hidden.
createNav({
  links: [
    { el: document.querySelector('.wordmark'), view: 'byen', tab: false },
    { el: document.querySelector('.tabs a[href="app.html"]'), view: 'byen', tab: true },
    { el: document.querySelector('.tabs a[href="#blokkeringsliste"]'), view: 'blocklist', tab: true },
    { el: document.querySelector('.tabs a[href="#innstillinger"]'), view: 'settings', tab: true },
  ],
  panels: { byen: byenRoot, blocklist: blocklistRoot, settings: settingsRoot },
  location: window.location,
  history: window.history,
  win: window,
  onChange: (view) => {
    if (view === 'byen' && latest) draw(latest);
  },
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') visit.begin();
  if (latest) draw(latest);
});

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeTimer = null;
    if (latest) draw(latest);
  }, RESIZE_DEBOUNCE_MS);
});
