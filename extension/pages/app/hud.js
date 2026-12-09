// Byen HUD (Story 1.5): state → view model → markup, plus a small DOM binder.
// Pure helpers first; createHudView is the only part that touches the DOM.
// The view keeps the latest snapshot only to recompute the countdown (AD-1/AD-4).
import { remainingMs } from '../shared/snapshot.js';
import { buildingName } from '../../shared/text.js';
import { INTENTS } from '../../shared/messages.js';
import { requiredMinutes } from '../../core/buildings.js';
import { newMinutes, progressParts } from '../shared/island.js';

const DEFAULT_TITLE = 'Focus App · Byen';
const HUD_INTENTS = new Set([INTENTS.startSession, INTENTS.stopSession, INTENTS.chooseBreak]);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

// ['a'] → 'a', ['a','b'] → 'a og b', ['a','b','c'] → 'a, b og c', [] → ''.
export function joinDomains(list) {
  const items = Array.isArray(list) ? list.map(String) : [];
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} og ${items[items.length - 1]}`;
}

// m:ss below one hour, h:mm:ss from one hour. Seconds rounded up, never negative.
export function formatClock(ms) {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function activeProgress(snapshot) {
  if (!snapshot || typeof snapshot.phase !== 'string' || !snapshot.progress) return null;
  const p = snapshot.progress[snapshot.activeMode ?? 'real'];
  return p && typeof p === 'object' ? p : null;
}

function sessionEnd(snapshot) {
  const endsAt = snapshot.session?.endsAt;
  return Number.isFinite(endsAt) ? endsAt : null;
}

function breakEnd(snapshot) {
  return Number.isFinite(snapshot.breakEndsAt) ? snapshot.breakEndsAt : null;
}

export function tabTitle(snapshot, now) {
  if (!activeProgress(snapshot)) return DEFAULT_TITLE;
  if (snapshot.phase === 'running') {
    const end = sessionEnd(snapshot);
    if (end === null) return DEFAULT_TITLE;
    const ms = remainingMs(end, now);
    return ms >= 60000
      ? `${Math.ceil(ms / 60000)} min igjen · Focus App`
      : `${Math.ceil(ms / 1000)} sek igjen · Focus App`;
  }
  if (snapshot.phase === 'choice') return 'Økta er ferdig · Focus App';
  if (snapshot.phase === 'break') {
    const end = breakEnd(snapshot);
    if (end === null) return DEFAULT_TITLE;
    return `Pause · ${Math.ceil(remainingMs(end, now) / 60000)} min igjen · Focus App`;
  }
  return DEFAULT_TITLE;
}

const pctOf = (value, req) => Math.max(0, Math.min(100, (value / req) * 100));

// Bar model: the three segments (seen, new, pending) as % of the requirement, positioned left to right.
function barModel(finished, pick, minutes, seen, pendingMin) {
  const { req, seenOn, newOn, pendingOn } = progressParts({ finished, pick, minutes, seen, pendingMin });
  const s = pctOf(seenOn, req);
  const n = pctOf(newOn, req);
  const pend = pctOf(pendingOn, req);
  return {
    max: req,
    now: minutes,
    pct: pctOf(minutes, req),
    segments: [
      { cls: 'bar-seen', left: 0, width: s },
      { cls: 'bar-new', left: s, width: n },
      { cls: 'bar-pending', left: s + n, width: pend },
    ].filter((seg) => seg.width > 0),
    newPct: n,
  };
}

// Returns the view model for the current phase, or null when the state is missing.
// seen: the visit baseline (visit.js); defaults to the stored progress.seen.
export function hudModel(snapshot, now, seen) {
  const p = activeProgress(snapshot);
  if (!p) return null;
  const req = requiredMinutes(p.pick);
  const def = buildingName(p.pick, 'definite');
  const disp = buildingName(p.pick, 'display');
  if (req === undefined || def === undefined) return null;
  const minutes = Number.isFinite(p.minutes) ? p.minutes : 0;
  const finished = Array.isArray(p.finished) ? p.finished : [];
  const L = snapshot.settings?.lengthMin;
  const B = snapshot.settings?.breakMin;
  const seenValues = seen === undefined ? p.seen : seen;
  const pendingMin = snapshot.phase === 'running' && Number.isFinite(snapshot.session?.lengthMin) ? snapshot.session.lengthMin : 0;
  const bar = barModel(finished, p.pick, minutes, seenValues, pendingMin);
  const gained = newMinutes(finished, minutes, seenValues);
  const start = (label) => ({ label, sub: `+${L} min til ${def}`, intent: INTENTS.startSession });
  const base = {
    phase: snapshot.phase,
    headline: '',
    figure: null,
    clockMs: null,
    unit: '',
    bar: null,
    gainNote: null,
    lead: null,
    primary: null,
    secondary: null,
    note: null,
    stop: null,
  };

  switch (snapshot.phase) {
    case 'idle': {
      if (finished.length === 0 && minutes === 0) {
        const domains = joinDomains(snapshot.blocklist);
        const middle = domains ? ` ${domains} blokkeres under økta.` : '';
        return {
          ...base,
          phase: 'firstUse',
          headline: 'Øya di',
          figure: String(minutes),
          unit: `/ ${req} min`,
          bar,
          lead: 'Hver fullførte økt gir fokusminutter. Når bygget er ferdig, står det på øya.',
          primary: start('Start økt'),
          note: `Ingen oppsett trengs.${middle} Du kan endre lista senere.`,
        };
      }
      return {
        ...base,
        headline: `${disp} under bygging`,
        figure: String(minutes),
        unit: `/ ${req} min`,
        bar,
        gainNote: gained > 0 ? `+${gained} min siden sist` : null,
        primary: start('Start økt'),
      };
    }
    case 'running': {
      const end = sessionEnd(snapshot);
      if (end === null) return null;
      return {
        ...base,
        headline: 'Økt pågår',
        clockMs: remainingMs(end, now),
        unit: 'igjen',
        bar,
        lead: `Når tiden er ute, får ${def} ${snapshot.session.lengthMin} min. Blokkerte sider gir et varsel med 10 sekunder til å snu.`,
        note: snapshot.session.resumed === true ? 'Fortsatte etter pause i Chrome' : null,
        stop: { label: 'Stopp økt', intent: INTENTS.stopSession },
      };
    }
    case 'choice': {
      const gain = snapshot.lastChoice?.gainMin ?? L;
      return {
        ...base,
        headline: 'Økta er ferdig',
        figure: String(minutes),
        unit: `/ ${req} min`,
        bar,
        gainNote: `+${gain} min til ${def}`,
        lead: 'Blokkerte sider viser en påminnelse til du har valgt.',
        primary: start('Ny økt'),
        secondary: { label: `Ta pause · ${B} min`, intent: INTENTS.chooseBreak },
      };
    }
    case 'break': {
      const end = breakEnd(snapshot);
      if (end === null) return null;
      return {
        ...base,
        headline: 'Pause',
        clockMs: remainingMs(end, now),
        unit: 'igjen',
        lead: 'Ingenting er blokkert nå. Når pausen er over, starter du neste økt selv.',
        primary: start('Start økt nå'),
      };
    }
    default:
      return null;
  }
}

// Markup for a model. clockText fills the ticking figure (running, break); defaults to the model's time.
// The bar segment positions are set by the binder through CSSOM (no inline style attributes).
export function hudHtml(model, clockText) {
  if (!model) return '';
  const e = escapeHtml;
  const parts = [`<h1 id="hud-title" class="t-headline">${e(model.headline)}</h1>`];
  if (model.clockMs !== null) {
    const text = clockText ?? formatClock(model.clockMs);
    parts.push(
      `<p class="figure t-figure"><span data-clock aria-live="off">${e(text)}</span><span class="figure-unit">${e(model.unit)}</span></p>`,
    );
  } else if (model.figure !== null) {
    parts.push(`<p class="figure t-figure"><span>${e(model.figure)}</span><span class="figure-unit">${e(model.unit)}</span></p>`);
  }
  if (model.bar) {
    const segments = model.bar.segments
      .map((seg) => `<div class="${seg.cls}" data-left="${e(seg.left)}" data-width="${e(seg.width)}"></div>`)
      .join('');
    parts.push(
      `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${e(model.bar.max)}" aria-valuenow="${e(model.bar.now)}" aria-labelledby="hud-title">${segments}</div>`,
    );
  }
  if (model.gainNote) parts.push(`<p class="gain-note">${e(model.gainNote)}</p>`);
  if (model.lead) parts.push(`<p class="lead">${e(model.lead)}</p>`);
  if (model.primary || model.secondary) {
    const buttons = [];
    if (model.primary) {
      buttons.push(
        `<button type="button" class="btn btn-primary" data-intent="${e(model.primary.intent)}">${e(model.primary.label)}<span class="btn-sub">${e(model.primary.sub)}</span></button>`,
      );
    }
    if (model.secondary) {
      buttons.push(
        `<button type="button" class="btn btn-secondary" data-intent="${e(model.secondary.intent)}">${e(model.secondary.label)}</button>`,
      );
    }
    parts.push(`<div class="actions">${buttons.join('')}</div>`);
  }
  if (model.note) parts.push(`<p class="note">${e(model.note)}</p>`);
  if (model.stop) {
    parts.push(`<button type="button" class="btn btn-stop" data-intent="${e(model.stop.intent)}">${e(model.stop.label)}</button>`);
  }
  return parts.join('');
}

// Binds the HUD to root. Returns (snapshot) => void for app.js's views list.
// Markup is replaced only when it changes apart from the clock text, so focus survives heartbeats.
// visit (visit.js) gives the seen baseline; the gold bar segment grows in once per visit unless reducedMotion.
export function createHudView({ root, doc, send, everySecond, visit = null, reducedMotion = false, log = console.error }) {
  const motionReduced = () => Boolean(typeof reducedMotion === 'function' ? reducedMotion() : reducedMotion);
  let latest = null;
  let lastKey = null;
  let goldVisit = null;
  let prevGold = 0;

  function placeSegments(model) {
    for (const seg of model?.bar?.segments ?? []) {
      const el = root.querySelector(`.${seg.cls}`);
      if (!el) continue;
      el.style.left = `${seg.left}%`;
      el.style.width = `${seg.width}%`;
    }
  }

  // Grows .bar-new from the previously drawn gold width (0 at visit start) to its final width.
  function animateGain(model) {
    if (!visit || !model?.bar || !visit.visible()) return;
    const vid = visit.id();
    if (goldVisit !== vid) {
      goldVisit = vid;
      prevGold = 0;
    }
    const target = model.bar.newPct;
    if (!motionReduced() && target > prevGold) {
      const el = root.querySelector('.bar-new');
      if (el) {
        el.style.transition = 'none';
        el.style.width = `${prevGold}%`;
        el.getBoundingClientRect();
        el.style.transition = '';
        el.style.width = `${target}%`;
      }
    }
    prevGold = target;
  }

  function render(now) {
    const seen = visit ? visit.seenFor(latest) : undefined;
    const model = hudModel(latest, now, seen);
    const key = hudHtml(model, '');
    if (key !== lastKey) {
      root.innerHTML = key;
      lastKey = key;
      placeSegments(model);
    }
    animateGain(model);
    if (model && model.clockMs !== null) {
      const clock = root.querySelector('[data-clock]');
      const text = formatClock(model.clockMs);
      if (clock && clock.textContent !== text) clock.textContent = text;
    }
    const title = tabTitle(latest, now);
    if (doc.title !== title) doc.title = title;
  }

  root.addEventListener('click', (event) => {
    const button = event.target?.closest?.('[data-intent]');
    if (!button) return;
    const type = button.getAttribute('data-intent');
    if (!HUD_INTENTS.has(type)) return;
    try {
      Promise.resolve(send({ type })).catch((error) => log('Focus App: intent failed', error));
    } catch (error) {
      log('Focus App: intent failed', error);
    }
  });

  everySecond((now) => {
    if (latest) render(now);
  });

  return function hudView(snapshot) {
    latest = snapshot;
    render(Date.now());
  };
}
