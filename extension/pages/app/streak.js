// The streak in Byen's top bar (Story 3.4, FR-17, FR-18, UX-DR3, UX-DR22): plain text, not a control,
// not gold, no warnings or praise. The value is streak(progress[activeMode].streakDates, today) with today
// the page's local date, so demo mode later shows the demo city's own streak with no extra code.
// It redraws on every snapshot (storage.onChanged and visibilitychange through app.js) and at local midnight.
import { streak } from '../../core/streak.js';
import { localDate } from '../../core/time.js';

const AFTER_MIDNIGHT_MS = 1000;
// Timers can fire late after sleep or a clock change, so the date is re-checked at least once a minute.
const MAX_CHECK_MS = 60000;

// «N dager på rad», singular «1 dag på rad».
export function streakHtml(n) {
  const label = n === 1 ? 'dag på rad' : 'dager på rad';
  return `<strong class="streak-figure">${n}</strong> <span class="streak-label">${label}</span>`;
}

// The streak for a snapshot on the local day of `now`, or null when the active progress is missing.
export function streakFor(snapshot, now) {
  const progress = snapshot?.progress?.[snapshot.activeMode ?? 'real'];
  if (!progress || typeof progress !== 'object') return null;
  return streak(progress.streakDates, localDate(now));
}

// Milliseconds from `now` to the next local midnight (calendar arithmetic, so DST days are 23 or 25 h).
export function msToNextMidnight(now) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - now;
}

export function createStreakView({
  root,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
}) {
  let latest = null;
  let lastHtml = null;
  let timer = null;

  function arm(at) {
    if (timer !== null) clearTimer(timer);
    timer = setTimer(() => {
      timer = null;
      render();
    }, Math.min(msToNextMidnight(at) + AFTER_MIDNIGHT_MS, MAX_CHECK_MS));
  }

  function render() {
    const at = now();
    const n = streakFor(latest, at);
    const html = n === null ? '' : streakHtml(n);
    if (html !== lastHtml) {
      root.innerHTML = html;
      lastHtml = html;
    }
    arm(at);
  }

  return function streakView(snapshot) {
    latest = snapshot;
    render();
  };
}
