// Focus App tab entry. Each view is a function (snapshot) => void that draws from the full storage snapshot.
// HUD (Story 1.5) and island (Story 1.6) share one visit, so the seen baseline is the same in both.
import { subscribe, everySecond } from '../shared/snapshot.js';
import { createHudView } from './hud.js';
import { createIslandView } from './islandView.js';
import { createVisit } from './visit.js';

const RESIZE_DEBOUNCE_MS = 120;

// Sends an intent to the shell and resolves to its reply (undefined on failure, which is only logged).
// The HUD ignores replies; the island view uses them to allow a markSeen retry.
async function send(message) {
  try {
    return await chrome.runtime.sendMessage(message);
  } catch (error) {
    console.error('Focus App: could not send intent', error);
  }
}

const motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const reducedMotion = () => Boolean(motionQuery?.matches);
const visit = createVisit({ doc: document });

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
