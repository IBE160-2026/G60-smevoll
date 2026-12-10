// The countdown format shared by the Byen HUD and the full-screen window (Story 4.4). Pure, imports nothing.
// The overlay keeps its own copy (it may import nothing); tests/overlay.test.js compares the two.

// m:ss below one hour, h:mm:ss from one hour. Seconds rounded up, never negative.
export function formatClock(ms) {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
