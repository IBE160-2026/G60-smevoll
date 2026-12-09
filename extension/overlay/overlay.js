// Minimal overlay (Story 2.2), injected on demand into a tab's top frame by the shell.
// Imports nothing: the message type strings are inlined below and tests/overlay.test.js checks
// them against shared/messages.js. Renders only its command payload, never reads storage.
// Story 2.3 replaces the plain box with the real warning window.

(() => {
  // A second injection into the same page returns at once, so there is one onMessage listener.
  const GUARD = '__focusAppOverlay';
  if (globalThis[GUARD]) return;
  globalThis[GUARD] = true;

  const SHOW_WARNING = 'showWarning';
  const HIDE = 'hide';
  const COUNTDOWN_EXPIRED = 'countdownExpired';

  const WARNING_SECONDS = 10;
  const UPDATE_MS = 250;

  let host = null;
  let figure = null;
  let timer = null;
  let shownDeadline = null;
  let expiredDeadline = null;

  function secondsLeft(deadline) {
    const left = Math.ceil((deadline - Date.now()) / 1000);
    return Math.min(WARNING_SECONDS, Math.max(0, left));
  }

  function sendExpired() {
    try {
      if (!chrome.runtime?.id) return;
      const sent = chrome.runtime.sendMessage({ type: COUNTDOWN_EXPIRED });
      if (sent && typeof sent.catch === 'function') sent.catch(() => {});
    } catch {
      // The extension was reloaded or removed; nothing to tell.
    }
  }

  function update() {
    if (shownDeadline === null || figure === null) return;
    const left = secondsLeft(shownDeadline);
    figure.textContent = String(left);
    if (left === 0 && expiredDeadline !== shownDeadline) {
      expiredDeadline = shownDeadline;
      sendExpired();
    }
  }

  function remove() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    if (host !== null) host.remove();
    host = null;
    figure = null;
    shownDeadline = null;
  }

  function showWarning(deadline) {
    if (!Number.isFinite(deadline)) return;
    if (host !== null && deadline === shownDeadline) return;
    remove();

    host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = [
      ':host { all: initial; }',
      '.box { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); z-index: 2147483647;',
      '  padding: 24px; border-radius: 12px; background: #16324a; color: #f4efe6;',
      '  font: 16px/1.4 system-ui, sans-serif; text-align: center; }',
      '.heading { margin: 0 0 8px; font-size: 20px; font-weight: 600; }',
      '.figure { margin: 0; font-size: 40px; font-weight: 600; color: #f08a7e; }',
    ].join('\n');
    const box = document.createElement('div');
    box.className = 'box';
    box.setAttribute('role', 'alertdialog');
    const heading = document.createElement('h2');
    heading.className = 'heading';
    heading.textContent = 'Økta di pågår';
    figure = document.createElement('p');
    figure.className = 'figure';
    box.append(heading, figure);
    root.append(style, box);
    document.documentElement.append(host);

    shownDeadline = deadline;
    update();
    timer = setInterval(update, UPDATE_MS);
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message === null || typeof message !== 'object') return false;
    if (message.type === SHOW_WARNING) showWarning(message.deadline);
    else if (message.type === HIDE) remove();
    return false;
  });
})();
