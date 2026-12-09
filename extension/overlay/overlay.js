// Overlay (Stories 2.2–2.3), injected on demand into a tab's top frame by the shell.
// Imports nothing: the message type strings are inlined below and tests/overlay.test.js checks
// them against shared/messages.js. Renders only its command payload, never reads storage.
// Story 2.3: the warning window — a modal alertdialog over a scrim with the countdown,
// «Avbryt økt» and a close button (both send abortSession), focus trap and a live region.
// Story 2.4 adds the ring, vignette, narrow layout and reduced motion.

(() => {
  // A second injection into the same page returns at once, so there is one onMessage listener.
  const GUARD = '__focusAppOverlay';
  if (globalThis[GUARD]) return;
  globalThis[GUARD] = true;

  const SHOW_WARNING = 'showWarning';
  const HIDE = 'hide';
  const COUNTDOWN_EXPIRED = 'countdownExpired';
  const ABORT_SESSION = 'abortSession';

  const WARNING_SECONDS = 10;
  const UPDATE_MS = 250;
  const ANNOUNCED_SECONDS = [10, 5, 0];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const STYLE = [
    ':host { all: initial; }',
    '.scrim { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center;',
    '  justify-content: center; padding: 16px; box-sizing: border-box; background: rgba(22,50,74,.95);',
    '  pointer-events: auto; font: 16px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }',
    '.dialog { position: relative; box-sizing: border-box; width: 100%; max-width: 440px; padding: 24px;',
    '  display: flex; flex-direction: column; gap: 20px; background: #122a3e; border: 1px solid #2c5470;',
    '  border-radius: 12px; color: #eef3f6; text-align: left; }',
    '.close { position: absolute; top: 12px; right: 12px; width: 36px; height: 36px; padding: 0; margin: 0;',
    '  display: flex; align-items: center; justify-content: center; border: 0; border-radius: 8px;',
    '  background: transparent; color: #b4c8d6; cursor: pointer; }',
    '.close:hover { color: #eef3f6; }',
    '.heading { margin: 0; padding-right: 40px; font-size: 24px; line-height: 1.25; font-weight: 600; outline: none; }',
    '.line { margin: 6px 0 0; font-size: 16px; color: #b4c8d6; }',
    '.count { display: flex; align-items: center; gap: 20px; }',
    '.figure { margin: 0; min-width: 64px; font-size: 52px; line-height: 1; font-weight: 600;',
    '  color: #f0a090; text-align: center; font-variant-numeric: tabular-nums; }',
    '.stake { margin: 0; font-size: 15px; font-weight: 600; color: #e3b04b; }',
    '.domain { margin: 4px 0 0; font-size: 14px; color: #b4c8d6; }',
    '.abort { align-self: flex-start; min-height: 36px; padding: 8px 16px; margin: 0; border: 1px solid #2c5470;',
    '  border-radius: 8px; background: transparent; color: #eef3f6; font: inherit; font-size: 15px; cursor: pointer; }',
    '.abort:hover { border-color: #b4c8d6; }',
    '.close:focus-visible, .abort:focus-visible { outline: 2px solid #e3b04b; outline-offset: 2px; }',
    '.sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;',
    '  clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
  ].join('\n');

  let host = null;
  let ui = null; // { root, heading, figure, live, abort, close }
  let timer = null;
  let shownDeadline = null;
  let expiredDeadline = null;
  let shownFigure = null;
  let announced = new Set();

  function secondsLeft(deadline) {
    const left = Math.ceil((deadline - Date.now()) / 1000);
    return Math.min(WARNING_SECONDS, Math.max(0, left));
  }

  // Sends one intent to the service worker; quiet if the extension context is gone or nobody answers.
  function send(type) {
    try {
      if (!chrome.runtime?.id) return;
      const sent = chrome.runtime.sendMessage({ type });
      if (sent && typeof sent.catch === 'function') sent.catch(() => {});
    } catch {
      // The extension was reloaded or removed; nothing to tell.
    }
  }

  // The live region is mounted empty and only filled from interval ticks, so a screen reader
  // has seen it before its first announcement.
  function update(announce = false) {
    if (shownDeadline === null || ui === null) return;
    const left = secondsLeft(shownDeadline);
    if (left !== shownFigure) {
      shownFigure = left;
      ui.figure.textContent = String(left);
    }
    if (announce && ANNOUNCED_SECONDS.includes(left) && !announced.has(left)) {
      announced.add(left);
      ui.live.textContent = `${left} sekunder igjen.`;
    }
    if (left === 0 && expiredDeadline !== shownDeadline) {
      expiredDeadline = shownDeadline;
      send(COUNTDOWN_EXPIRED);
    }
  }

  // Capture phase on the window: sees every key before the page and keeps it from the page while shown.
  function onKey(event) {
    if (ui === null) return;
    const active = ui.root.activeElement;
    const onButton = active === ui.abort || active === ui.close;
    if (event.key === 'Escape') {
      event.preventDefault();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      let next;
      if (active === ui.abort) next = ui.close;
      else if (active === ui.close) next = ui.abort;
      else next = event.shiftKey ? ui.close : ui.abort;
      next.focus();
    } else if ((event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') && !onButton) {
      event.preventDefault();
    }
    event.stopImmediatePropagation();
  }

  function remove() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    if (ui !== null) globalThis.removeEventListener('keydown', onKey, true);
    if (host !== null) host.remove();
    host = null;
    ui = null;
    shownDeadline = null;
    shownFigure = null;
    announced = new Set();
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function closeIcon() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M3 3l10 10M13 3L3 13');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('fill', 'none');
    svg.append(path);
    return svg;
  }

  function showWarning(message) {
    const { deadline, hostname, gainMin, buildingName } = message;
    if (!Number.isFinite(deadline)) return;
    if (host !== null && deadline === shownDeadline) return;
    remove();

    host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    const style = el('style', '', STYLE);

    const scrim = el('div', 'scrim');
    const dialog = el('section', 'dialog');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'fa-title');
    dialog.setAttribute('aria-describedby', 'fa-line');

    const close = el('button', 'close');
    close.setAttribute('type', 'button');
    close.setAttribute('aria-label', 'Lukk og avbryt økta');
    close.setAttribute('title', 'Lukk og avbryt økta');
    close.append(closeIcon());

    const head = el('div', 'head');
    const heading = el('h2', 'heading', 'Økta di pågår');
    heading.setAttribute('id', 'fa-title');
    heading.setAttribute('tabindex', '-1');
    const line = el('p', 'line', 'Forlat siden innen 10 sekunder, ellers avbrytes økta.');
    line.setAttribute('id', 'fa-line');
    head.append(heading, line);

    const count = el('div', 'count');
    const figure = el('p', 'figure');
    figure.setAttribute('aria-hidden', 'true');
    const facts = el('div', 'facts');
    if (Number.isFinite(gainMin) && typeof buildingName === 'string' && buildingName !== '') {
      facts.append(el('p', 'stake', `+${gainMin} min til ${buildingName} hvis du går tilbake`));
    }
    if (typeof hostname === 'string' && hostname !== '') {
      facts.append(el('p', 'domain', `${hostname} er på blokkeringslista.`));
    }
    count.append(figure, facts);

    const abort = el('button', 'abort', 'Avbryt økt');
    abort.setAttribute('type', 'button');

    const live = el('p', 'sr');
    live.setAttribute('aria-live', 'assertive');

    // Each click sends once; the reducer decides. No local hide, the countdown goes on.
    abort.addEventListener('click', () => send(ABORT_SESSION));
    close.addEventListener('click', () => send(ABORT_SESSION));

    // The page behind must not scroll under the scrim.
    const block = (event) => event.preventDefault();
    scrim.addEventListener('wheel', block, { passive: false });
    scrim.addEventListener('touchmove', block, { passive: false });

    dialog.append(close, head, count, abort, live);
    scrim.append(dialog);
    root.append(style, scrim);
    document.documentElement.append(host);

    ui = { root, heading, figure, live, abort, close };
    shownDeadline = deadline;
    globalThis.addEventListener('keydown', onKey, true);
    heading.focus({ preventScroll: true });
    update();
    timer = setInterval(() => update(true), UPDATE_MS);
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message === null || typeof message !== 'object') return false;
    if (message.type === SHOW_WARNING) showWarning(message);
    else if (message.type === HIDE) remove();
    return false;
  });
})();
