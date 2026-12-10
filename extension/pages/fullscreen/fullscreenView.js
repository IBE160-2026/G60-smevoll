// The full-screen timer window (FR-3, Story 4.4): state → view model → markup, plus a small DOM binder.
// Read-only (AD-1): it draws from the storage snapshot it is given, sends no intents and never markSeen.
// The island is the same module as Byen (pages/shared/island.js); the built part and the pending arc grow
// live with the elapsed whole minutes of the running session (AD-13: never finished before completion).
import { islandSvg, progressParts, animateIsland } from '../shared/island.js';
import { formatClock } from '../shared/clock.js';
import { remainingMs } from '../shared/snapshot.js';
import { buildingName } from '../../shared/text.js';
import { requiredMinutes, totalMinutes } from '../../core/buildings.js';
import { unitMs } from '../../core/time.js';

export const CHOICE_LINE = 'Velg ny økt eller pause i Focus App-fanen.';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
const BAR_SEGMENTS = ['bar-seen', 'bar-new', 'bar-pending'];

function activeProgress(snapshot) {
  if (!snapshot || typeof snapshot.phase !== 'string' || !snapshot.progress) return null;
  const p = snapshot.progress[snapshot.activeMode ?? 'real'];
  return p && typeof p === 'object' ? p : null;
}

// Elapsed whole minutes of the running session: lengthMin − remaining minutes rounded up, in 0..lengthMin.
// Computed from session.endsAt, so a gap-shifted session counts right; demo minutes are seconds (unitMs).
export function elapsedMinutes(snapshot, now) {
  const session = snapshot?.session;
  if (snapshot?.phase !== 'running' || !session) return 0;
  const { endsAt, lengthMin } = session;
  if (!Number.isFinite(endsAt) || !Number.isFinite(lengthMin) || lengthMin <= 0) return 0;
  const left = Math.ceil(remainingMs(endsAt, now) / unitMs(snapshot.activeMode === 'demo'));
  return Math.max(0, Math.min(lengthMin, lengthMin - left));
}

// The seen baseline the window draws with. It has no visits: everything stored counts as seen, except in
// choice, where the last session's gain is the gold part and its finished buildings get the gold outline.
export function fullscreenSeen(snapshot, finished, minutes) {
  const all = { finishedCount: finished.length, minutes };
  if (snapshot?.phase !== 'choice') return all;
  const gain = snapshot.lastChoice?.gainMin;
  if (!Number.isFinite(gain) || gain <= 0) return all;
  const types = Array.isArray(snapshot.lastChoice.finishedTypes) ? snapshot.lastChoice.finishedTypes : [];
  const finishedCount = Math.max(0, finished.length - types.length);
  const before = totalMinutes(finished, minutes) - gain - totalMinutes(finished.slice(0, finishedCount), 0);
  return { finishedCount, minutes: Number.isFinite(before) ? Math.max(0, before) : 0 };
}

const pctOf = (value, req) => Math.max(0, Math.min(100, (value / req) * 100));

// The bar: seen, new and pending segments as % of the requirement, left to right (as the Byen HUD).
function barModel(island) {
  const { req, seenOn, newOn, pendingOn } = progressParts(island);
  const s = pctOf(seenOn, req);
  const n = pctOf(newOn, req);
  const pend = pctOf(pendingOn, req);
  return {
    max: req,
    now: island.minutes,
    segments: [
      { cls: 'bar-seen', left: 0, width: s },
      { cls: 'bar-new', left: s, width: n },
      { cls: 'bar-pending', left: s + n, width: pend },
    ],
  };
}

// The view model for the current phase, or null when the state is missing or broken.
export function fullscreenModel(snapshot, now) {
  const p = activeProgress(snapshot);
  if (!p) return null;
  const req = requiredMinutes(p.pick);
  const disp = buildingName(p.pick, 'display');
  if (req === undefined || disp === undefined) return null;
  const minutes = Number.isFinite(p.minutes) && p.minutes > 0 ? p.minutes : 0;
  const finished = Array.isArray(p.finished) ? p.finished : [];
  const island = { finished, pick: p.pick, minutes, seen: fullscreenSeen(snapshot, finished, minutes), pendingMin: 0 };
  const base = { phase: snapshot.phase, headline: '', clockMs: null, figure: null, unit: '', bar: null, gainNote: null, lead: null, island };
  const progress = { figure: String(minutes), unit: `/ ${req} min` };

  switch (snapshot.phase) {
    case 'running': {
      const endsAt = snapshot.session?.endsAt;
      if (!Number.isFinite(endsAt)) return null;
      island.pendingMin = elapsedMinutes(snapshot, now);
      return { ...base, headline: `${disp} under bygging`, clockMs: remainingMs(endsAt, now), unit: 'igjen', bar: barModel(island) };
    }
    case 'choice': {
      // The same gain as the gold segment (fullscreenSeen): no fallback, so text and graphics agree.
      const gain = snapshot.lastChoice?.gainMin;
      return {
        ...base,
        ...progress,
        headline: 'Økta er ferdig',
        bar: barModel(island),
        gainNote: Number.isFinite(gain) && gain > 0 ? `+${gain} min` : null,
        lead: CHOICE_LINE,
      };
    }
    case 'break': {
      if (!Number.isFinite(snapshot.breakEndsAt)) return null;
      return { ...base, headline: 'Pause', clockMs: remainingMs(snapshot.breakEndsAt, now), unit: 'igjen' };
    }
    case 'idle':
      return { ...base, ...progress, headline: `${disp} under bygging`, bar: barModel(island) };
    default:
      return null;
  }
}

// HUD markup for a model. clockText fills the ticking figure; the bar segments are placed through CSSOM by
// the binder, so the markup (and the polite live region) changes only when the phase or the stored values do.
export function fullscreenHudHtml(model, clockText) {
  if (!model) return '';
  const parts = [`<h1 class="t-headline">${esc(model.headline)}</h1>`];
  if (model.clockMs !== null) {
    const text = clockText ?? formatClock(model.clockMs);
    parts.push(
      `<p class="figure t-figure"><span data-clock aria-live="off">${esc(text)}</span><span class="figure-unit">${esc(model.unit)}</span></p>`,
    );
  } else if (model.figure !== null) {
    parts.push(`<p class="figure t-figure"><span>${esc(model.figure)}</span><span class="figure-unit">${esc(model.unit)}</span></p>`);
  }
  if (model.bar) {
    const segments = BAR_SEGMENTS.map((cls) => `<div class="${cls}" data-segment="${cls}"></div>`).join('');
    parts.push(
      `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(model.bar.max)}" aria-valuenow="${esc(model.bar.now)}" aria-label="${esc(model.headline)}">${segments}</div>`,
    );
  }
  if (model.gainNote) parts.push(`<p class="gain-note">${esc(model.gainNote)}</p>`);
  if (model.lead) parts.push(`<p class="lead">${esc(model.lead)}</p>`);
  return parts.join('');
}

const isFn = (v) => typeof v === 'function';

// Binds the window to its island and HUD roots. Returns (snapshot) => void; everySecond(callback) drives the
// clock and the live growth. The lift plays once per page load and the gold gain once on entering choice,
// both only without reduced motion.
export function createFullscreenView({ islandRoot, hudRoot, everySecond, reducedMotion = false, now = () => Date.now() }) {
  const motionReduced = () => Boolean(isFn(reducedMotion) ? reducedMotion() : reducedMotion);
  let latest = null;
  let hudKey = null;
  let islandKey = null;
  let lifted = false;
  let lastPhase = null;

  function placeSegments(model) {
    for (const seg of model?.bar?.segments ?? []) {
      const el = hudRoot.querySelector(`[data-segment="${seg.cls}"]`);
      if (!el?.style) continue;
      const left = `${seg.left}%`;
      const width = `${seg.width}%`;
      if (el.style.left !== left) el.style.left = left;
      if (el.style.width !== width) el.style.width = width;
    }
  }

  function drawIsland(model) {
    if (!model) {
      if (islandKey !== '') islandRoot.innerHTML = '';
      islandKey = '';
      // lastPhase is kept: a brief empty read in choice must not replay the gold gain.
      return;
    }
    const rm = motionReduced();
    const width = islandRoot.clientWidth || 0;
    const height = islandRoot.clientHeight || 0;
    const data = { ...model.island, reducedMotion: rm, width, height, growPending: true };
    const key = JSON.stringify(data);
    const enteredChoice = model.phase === 'choice' && lastPhase !== 'choice';
    lastPhase = model.phase;
    if (key === islandKey) return;
    islandRoot.innerHTML = islandSvg(data);
    islandKey = key;
    if (rm) {
      lifted = true;
      return;
    }
    const lift = !lifted;
    lifted = true;
    const gainFrom = enteredChoice ? 0 : null;
    if (lift || gainFrom !== null) animateIsland(islandRoot.querySelector('svg'), { lift, gainFrom });
  }

  function render(at) {
    const model = fullscreenModel(latest, at);
    const key = fullscreenHudHtml(model, '');
    if (key !== hudKey) {
      hudRoot.innerHTML = key;
      hudKey = key;
    }
    placeSegments(model);
    if (model && model.clockMs !== null) {
      const clock = hudRoot.querySelector('[data-clock]');
      const text = formatClock(model.clockMs);
      if (clock && clock.textContent !== text) clock.textContent = text;
    }
    drawIsland(model);
  }

  if (isFn(everySecond)) {
    everySecond((at) => {
      if (latest) render(at);
    });
  }

  return function fullscreenView(snapshot) {
    latest = snapshot;
    render(now());
  };
}
