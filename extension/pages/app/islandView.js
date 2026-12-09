// Byen's island binder (Story 1.6): draws the island SVG into #island and the city summary into #summary,
// animates new progress once per visit, and sends markSeen with the values it has just drawn.
import { islandSvg, progressParts, animateIsland } from '../shared/island.js';
import { requiredMinutes, totalMinutes } from '../../core/buildings.js';
import { INTENTS } from '../../shared/messages.js';

const SEEN_DELAY_MS = 1900; // 0.5 s delay + 1.4 s gold animation

function activeProgress(snapshot) {
  if (!snapshot || typeof snapshot.phase !== 'string' || !snapshot.progress) return null;
  const p = snapshot.progress[snapshot.activeMode ?? 'real'];
  return p && typeof p === 'object' ? p : null;
}

function readProgress(snapshot) {
  const p = activeProgress(snapshot);
  if (!p) return null;
  const req = requiredMinutes(p.pick);
  if (req === undefined) return null;
  return {
    p,
    req,
    finished: Array.isArray(p.finished) ? p.finished : [],
    minutes: Number.isFinite(p.minutes) ? p.minutes : 0,
  };
}

// The city summary plate. Empty string when the state is missing.
export function summaryHtml(snapshot) {
  const data = readProgress(snapshot);
  if (!data) return '';
  const { finished, minutes, req } = data;
  if (finished.length === 0) return `Øya er tom. Første bygg kommer etter ${req} fokusminutter.`;
  return `<strong>${finished.length} bygg</strong> på øya · ${totalMinutes(finished, minutes)} fokusminutter`;
}

const isFn = (v) => typeof v === 'function';

export function createIslandView({
  root,
  summaryRoot,
  doc,
  send,
  visit,
  reducedMotion = false,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  log = console.error,
}) {
  const motionReduced = () => Boolean(isFn(reducedMotion) ? reducedMotion() : reducedMotion);
  let lastKey = null;
  let lastSummary = null;
  let liftedVisit = null;
  let goldVisit = null;
  let prevGold = 0;
  let lastPick = null;
  let timer = null;
  let timerTarget = null;
  let sentKey = null;

  function cancel() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    timerTarget = null;
  }

  // sentKey blocks a second send of the same values in a visit; a failed or rejected send clears it to allow a retry.
  function markSeen(finishedCount, minutes, vid) {
    const key = `${vid}:${finishedCount},${minutes}`;
    sentKey = key;
    const failed = () => {
      if (sentKey === key) sentKey = null;
    };
    try {
      Promise.resolve(send({ type: INTENTS.markSeen, finishedCount, minutes })).then(
        (reply) => {
          if (reply?.ok !== true) failed();
        },
        (error) => {
          failed();
          log('Focus App: markSeen failed', error);
        },
      );
    } catch (error) {
      failed();
      log('Focus App: markSeen failed', error);
    }
  }

  function clear() {
    cancel();
    if (lastKey !== '') root.innerHTML = '';
    if (lastSummary !== '') summaryRoot.innerHTML = '';
    lastKey = '';
    lastSummary = '';
  }

  return function islandView(snapshot) {
    const data = readProgress(snapshot);
    if (!data) {
      clear();
      return;
    }
    const { p, req, finished, minutes } = data;
    const seen = visit.seenFor(snapshot);
    const visible = visit.visible();
    const vid = visit.id();
    const rm = motionReduced();
    const pendingMin = snapshot.phase === 'running' && Number.isFinite(snapshot.session?.lengthMin) ? snapshot.session.lengthMin : 0;
    const width = root.clientWidth || 0;
    const height = root.clientHeight || 0;

    const key = JSON.stringify([finished, p.pick, minutes, seen ?? null, pendingMin, rm, width, height, vid, visible]);
    if (key !== lastKey) {
      root.innerHTML = islandSvg({ finished, pick: p.pick, minutes, seen, pendingMin, reducedMotion: rm, width, height });
      lastKey = key;
      const parts = progressParts({ finished, pick: p.pick, minutes, seen, pendingMin });
      const gold = (parts.newOn / req) * 100;
      if (visible) {
        if (goldVisit !== vid) {
          goldVisit = vid;
          prevGold = 0;
          lastPick = null;
        }
        // D5: a pick change draws the new gold arc at once (no gainFrom) instead of growing it.
        const pickChanged = lastPick !== null && p.pick !== lastPick;
        lastPick = p.pick;
        const lift = !rm && liftedVisit !== vid;
        const gainFrom = !rm && !pickChanged && gold > prevGold ? prevGold : null;
        liftedVisit = vid;
        prevGold = gold;
        if (lift || gainFrom !== null) animateIsland(root.querySelector('svg'), { lift, gainFrom });
      }
    }

    const summary = summaryHtml(snapshot);
    if (summary !== lastSummary) {
      summaryRoot.innerHTML = summary;
      lastSummary = summary;
    }

    // markSeen: only while visible, only when the drawn values differ from the stored ones.
    const fc = finished.length;
    const target = `${fc},${minutes}`;
    const stored = p.seen;
    const differs = !stored || stored.finishedCount !== fc || stored.minutes !== minutes;
    if (!visible || !differs || sentKey === `${vid}:${target}`) {
      cancel();
      return;
    }
    if (rm) {
      cancel();
      markSeen(fc, minutes, vid);
      return;
    }
    if (timer !== null && timerTarget === target) return;
    cancel();
    timerTarget = target;
    timer = setTimer(() => {
      timer = null;
      timerTarget = null;
      if (!visit.visible() || visit.id() !== vid) return;
      markSeen(fc, minutes, vid);
    }, SEEN_DELAY_MS);
  };
}
