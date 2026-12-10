// Read-only view of stored state for pages (AD-1, AD-4, AD-11).
// Pages keep no copy of state: every render gets a fresh, full snapshot of both storage areas.

// Calls render(snapshot) once now and again after every storage change.
// Only the newest read renders; a failed read is logged and renders nothing.
// Returns unsubscribe().
export function subscribe(render, storage = chrome.storage) {
  let latest = 0;
  let active = true;

  async function read() {
    const id = ++latest;
    let local;
    let session;
    try {
      [local, session] = await Promise.all([storage.local.get(null), storage.session.get(null)]);
    } catch (error) {
      console.error('Focus App: could not read storage', error);
      return;
    }
    if (!active || id !== latest) return;
    try {
      render({ ...local, ...session });
    } catch (error) {
      console.error('Focus App: render failed', error);
    }
  }

  const onChanged = () => {
    read();
  };

  storage.onChanged.addListener(onChanged);
  read();

  return function unsubscribe() {
    active = false;
    storage.onChanged.removeListener(onChanged);
  };
}

// Milliseconds left until endAt, never negative.
export function remainingMs(endAt, now) {
  return Math.max(0, endAt - now);
}

// Calls callback(Date.now()) once per second. Returns a stop function.
export function everySecond(callback) {
  const id = setInterval(() => callback(Date.now()), 1000);
  return () => clearInterval(id);
}
