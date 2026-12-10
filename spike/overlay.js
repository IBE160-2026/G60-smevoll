// Focus App spike – overlay injected into the blocked page. Measures how fast it appears (Q2).
(() => {
  if (window.__focusSpike) return;
  window.__focusSpike = true;

  let host = null, root = null, timer = null, mode = null, lastFocus = null;

  const css = `
    :host { all: initial; }
    .scrim { position: fixed; inset: 0; background: rgba(22,50,74,.95); display: grid; place-items: center;
      font: 16px/1.45 system-ui, sans-serif; color: #16324a; z-index: 2147483647; }
    .card { background: #fbf7ef; border-radius: 14px; padding: 24px 28px; width: min(440px, calc(100vw - 32px));
      box-shadow: 0 12px 40px rgba(0,0,0,.35); display: grid; gap: 14px; position: relative; }
    h2 { margin: 0; font-size: 22px; } h2:focus { outline: none; }
    p { margin: 0; }
    .count { font-size: 56px; font-weight: 700; color: #d9534f; font-variant-numeric: tabular-nums; }
    .pulse { animation: p 1s ease-out; }
    @keyframes p { from { opacity: .45 } to { opacity: 1 } }
    @media (prefers-reduced-motion: reduce) { .pulse { animation: none; } }
    .stake { color: #9a6b00; font-weight: 600; }
    .muted { color: #4a5a68; font-size: 14px; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; }
    button { font: inherit; padding: 9px 16px; border-radius: 8px; border: 1px solid #16324a; background: #fff; cursor: pointer; }
    button.primary { background: #16324a; color: #fff; }
    button:focus-visible { outline: 3px solid #e0a800; outline-offset: 2px; }
    .close { position: absolute; top: 10px; right: 10px; border: 0; background: none; font-size: 22px; padding: 4px 10px; }
  `;

  function mount() {
    if (host) return;
    lastFocus = document.activeElement;
    host = document.createElement('div');
    root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style'); style.textContent = css;
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.innerHTML = `<div class="card" role="alertdialog" aria-modal="true" aria-labelledby="h"></div>`;
    root.append(style, scrim);
    (document.documentElement || document).appendChild(host);
    document.addEventListener('keydown', onKey, true);
  }

  function unmount() {
    clearInterval(timer); timer = null;
    document.removeEventListener('keydown', onKey, true);
    host?.remove(); host = null; root = null; mode = null;
    lastFocus?.focus?.();
  }

  function card() { return root.querySelector('.card'); }
  function focusHeading() { const h = root.getElementById('h'); h.tabIndex = -1; h.focus(); }

  function onKey(e) {
    if (!host) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (mode !== 'warning') unmount();             // Esc is ignored during the countdown
      return;
    }
    if (e.key === 'Tab') {                            // keep focus in the dialog
      const items = [...root.querySelectorAll('button')];
      const i = items.indexOf(root.activeElement);
      e.preventDefault(); e.stopPropagation();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      return;
    }
    e.stopPropagation();                              // the page must not react behind the dialog
  }

  const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});

  function showWarning(msg) {
    mount(); mode = 'warning';
    const shown = Date.now();
    card().innerHTML = `
      <button class="close" aria-label="Lukk og avbryt økta">×</button>
      <h2 id="h">Økta di pågår</h2>
      <p>Forlat siden innen 10 sekunder, ellers avbrytes økta.</p>
      <div class="count" aria-hidden="true">10</div>
      <p class="stake">${Math.max(1, Math.round(msg.remainingMs / 60000))} min igjen av økta hvis du går tilbake</p>
      <p class="muted">${msg.host} er på blokkeringslista.</p>
      <div class="row"><button class="abort">Avbryt økt</button></div>
      <p class="sr" role="status" aria-live="assertive" style="position:absolute;left:-9999px"></p>`;
    const count = root.querySelector('.count'), sr = root.querySelector('.sr');
    const abort = () => { send({ type: 'abort', reason: 'button' }); showAborted(); };
    root.querySelector('.close').onclick = abort;
    root.querySelector('.abort').onclick = abort;
    focusHeading();
    let last = 10;
    clearInterval(timer);
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((msg.warningMs - (Date.now() - shown)) / 1000));
      if (left !== last) {
        last = left; count.textContent = left;
        count.classList.remove('pulse'); void count.offsetWidth; count.classList.add('pulse');
        if (left === 5) sr.textContent = '5 sekunder igjen';
      }
      if (left === 0) { clearInterval(timer); send({ type: 'expired' }); showAborted(); }
    }, 100);
    sr.textContent = '10 sekunder til økta avbrytes';
    measure(msg);
  }

  function showAborted() {
    mount(); mode = 'aborted'; clearInterval(timer);
    card().innerHTML = `
      <button class="close" aria-label="Lukk">×</button>
      <h2 id="h">Økta ble avbrutt</h2>
      <p>Vil du starte en ny?</p>
      <div class="row"><button class="primary yes">Start ny økt</button><button class="no">Nei takk</button></div>`;
    root.querySelector('.close').onclick = unmount;
    root.querySelector('.no').onclick = unmount;
    root.querySelector('.yes').onclick = () => send({ type: 'restart' });
    focusHeading();
  }

  function showReminder(msg) {
    mount(); mode = 'reminder'; clearInterval(timer);
    card().innerHTML = `
      <button class="close" aria-label="Lukk">×</button>
      <h2 id="h">Økta er ferdig</h2>
      <p>Velg ny økt eller pause.</p>
      <p class="muted">Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.</p>
      <div class="row"><button class="primary new">Ny økt</button><button class="pause">Ta pause</button></div>`;
    root.querySelector('.close').onclick = unmount;
    root.querySelector('.new').onclick = () => send({ type: 'restart' });
    root.querySelector('.pause').onclick = () => { send({ type: 'break' }); unmount(); };
    focusHeading();
    if (msg) measure(msg);
  }

  // Q2: time from navigation start (new documents) and from the background event to the overlay on screen.
  function measure(msg) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      let audio = 'not tried';
      try { const ctx = new AudioContext(); audio = ctx.state; ctx.close(); } catch (e) { audio = 'error'; }
      send({ type: 'measure', data: {
        mode: msg.type, source: msg.source, host: location.hostname,
        sinceNavStartMs: msg.source === 'navigation' ? Math.round(performance.now()) : null,
        sinceEventMs: Date.now() - msg.eventAt,
        navType: nav?.type ?? null,
        contentScriptAudio: audio,
      } });
    }));
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'warning') showWarning(msg);
    else if (msg.type === 'reminder') showReminder(msg.eventAt ? msg : null);
    else if (msg.type === 'hide') unmount();
  });
})();
