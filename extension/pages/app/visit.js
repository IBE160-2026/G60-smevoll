// A "visit" is one stretch of Byen being visible (Story 1.6). The stored progress.seen is captured as the
// visit's baseline when the visit starts and kept for the whole visit, so the gold gain and the
// «+N min siden sist» note stay until the tab is hidden, even after markSeen lands. Shared by HUD and island.

function storedSeen(snapshot, mode) {
  const seen = snapshot?.progress?.[mode]?.seen;
  return seen && typeof seen === 'object' ? { finishedCount: seen.finishedCount, minutes: seen.minutes } : undefined;
}

// shown() says whether Byen itself is on screen (false while the Blokkeringsliste view replaces it).
export function createVisit({ doc, shown = () => true }) {
  let visitId = 0;
  let inVisit = false;
  const baselines = new Map();

  const visible = () => doc.visibilityState === 'visible' && shown();

  // Starts a new visit (called on first visible render and after every hidden → visible change).
  function begin() {
    visitId += 1;
    baselines.clear();
    inVisit = visible();
  }

  // The seen values to draw with: the visit baseline while visible, the stored values while hidden.
  function seenFor(snapshot) {
    const mode = snapshot?.activeMode ?? 'real';
    if (!visible()) {
      inVisit = false;
      return storedSeen(snapshot, mode);
    }
    if (!inVisit) begin();
    if (!baselines.has(mode)) {
      const seen = storedSeen(snapshot, mode);
      if (seen === undefined) return undefined; // nothing stored yet: capture on the next real snapshot
      baselines.set(mode, seen);
    }
    return baselines.get(mode);
  }

  return { visible, id: () => visitId, begin, seenFor };
}
