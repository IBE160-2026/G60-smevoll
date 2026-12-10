// Full-screen timer window entry (FR-3, Story 4.4). Opened by the shell's openFullscreen effect as its own
// popup window. Read-only: it subscribes to storage, sends no intents and never markSeen. «Lukk» closes only
// this window; the session, its timers and the stored state are unchanged.
import { subscribe, everySecond } from '../shared/snapshot.js';
import { createFullscreenView } from './fullscreenView.js';

const RESIZE_DEBOUNCE_MS = 120;

const motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

const view = createFullscreenView({
  islandRoot: document.getElementById('island'),
  hudRoot: document.getElementById('hud-body'),
  everySecond,
  reducedMotion: () => Boolean(motionQuery?.matches),
});

let latest = null;

function draw(snapshot) {
  latest = snapshot;
  try {
    view(snapshot);
  } catch (error) {
    console.error('Focus App: full-screen view failed', error);
  }
}

subscribe(draw);

document.getElementById('close')?.addEventListener('click', () => window.close());

// The island measures its slot, so a resized window redraws it.
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeTimer = null;
    if (latest) draw(latest);
  }, RESIZE_DEBOUNCE_MS);
});
