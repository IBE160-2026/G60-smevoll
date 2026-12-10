// Overlay (Stories 2.2–2.7), injected on demand into a tab's top frame by the shell.
// Imports nothing: the message type strings are inlined below and tests/overlay.test.js checks
// them against shared/messages.js. Renders only its command payload, never reads storage.
// Story 2.3: the warning window — a modal alertdialog over a scrim with the countdown,
// «Avbryt økt» and a close button (both send abortSession), focus trap and a live region.
// Story 2.4: the HUD-lift panel that rises on arrival, the Soft Coral countdown ring draining
// clockwise around the pulsing figure, the vignette of the building under construction, the
// narrow layout (< 480px) and the reduced-motion rules, all in the shadow-root stylesheet.
// Story 2.6: the aborted prompt. showAborted changes an open window in place (same host, scrim,
// dialog and live region) or builds a fresh one; «Start ny økt» sends startSession, «Nei takk»,
// the close button and Esc close it locally. The prompt ignores hide until dismissed.
// Story 2.7: the reminder after a completed session. showReminder changes an open window in place
// or builds a fresh one; a showReminder with the payload already shown is a no-op. «Ny økt» sends
// startSession, «Ta pause» sends chooseBreak; the close button and Esc close it locally. Unlike the
// aborted prompt, hide removes it.
// Story 2.8: the edges. While a window is shown, a 1 s heartbeat checks the extension context:
// once chrome.runtime.id is gone (extension reloaded or updated) the overlay tears itself down
// (host, intervals, key listener, onMessage and pageshow listeners), and a host the page removed is
// dropped so keys reach the page again. A send finding no runtime id tears down the same way. The
// double-injection guard is orphan-aware: a live instance makes a second run return at once, a dead
// one is torn down and replaced. A page restored from the back/forward cache drops any shown window
// without sending anything; the shell's next pageShown shows it again if it still applies.
// Story 4.3: the corner timer. showCornerTimer { endsAt, buildingName } shows a small opaque plate fixed
// bottom-right with the remaining time (as the HUD: m:ss, h:mm:ss from one hour) and the building name.
// It is one button («Åpne Focus App, ‹tid› igjen») that sends openApp; no scrim, no key capture, no
// motion. It removes itself at 0:00, is replaced by any later show* and removed by hide. A repeat with the
// same endsAt and name is a no-op. Never shown on the extension's own pages.

(() => {
  // A second injection into a page with a live instance returns at once, so there is one root and
  // one onMessage listener. An instance left by a reloaded extension (other runtime, or no id) is
  // torn down and replaced.
  const GUARD = '__focusAppOverlay';
  const previous = globalThis[GUARD];
  if (previous !== null && typeof previous === 'object' && previous.runtime === chrome.runtime && alive(chrome.runtime)) {
    return;
  }
  if (previous !== null && typeof previous === 'object' && typeof previous.teardown === 'function') {
    try {
      previous.teardown(true);
    } catch {
      // The old instance is gone either way; take over.
    }
  }
  const runtime = chrome.runtime;
  const record = { runtime, teardown: (orphan) => teardown(orphan) };
  globalThis[GUARD] = record;

  // True while the extension context behind `rt` is alive. Never throws.
  function alive(rt) {
    try {
      return Boolean(rt?.id);
    } catch {
      return false;
    }
  }

  const SHOW_WARNING = 'showWarning';
  const SHOW_ABORTED = 'showAborted';
  const HIDE = 'hide';
  const COUNTDOWN_EXPIRED = 'countdownExpired';
  const ABORT_SESSION = 'abortSession';
  const START_SESSION = 'startSession';
  const SHOW_REMINDER = 'showReminder';
  const CHOOSE_BREAK = 'chooseBreak';
  const SHOW_CORNER_TIMER = 'showCornerTimer';
  const OPEN_APP = 'openApp';

  const WARNING_SECONDS = 10;
  const UPDATE_MS = 250;
  const HEARTBEAT_MS = 1000;
  const ANNOUNCED_SECONDS = [10, 5, 0];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';

  const STYLE = [
    ':host { all: initial; }',
    '.scrim { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center;',
    '  justify-content: center; padding: 16px; box-sizing: border-box; background: rgba(22,50,74,.95);',
    `  pointer-events: auto; font: 15px/1.5 ${FONT}; }`,
    '.dialog { position: relative; box-sizing: border-box; width: 100%; max-width: 440px; padding: 24px;',
    '  display: flex; flex-direction: column; gap: 20px; background: #122a3e; border: 1px solid #2c5470;',
    '  border-radius: 12px; box-shadow: 0 18px 40px -12px rgba(5,15,25,.6); color: #eef3f6; text-align: left;',
    `  animation: fa-rise 0.5s ${EASE_OUT}; }`,
    '@keyframes fa-rise { from { transform: translateY(10px); } to { transform: none; } }',
    '.close { position: absolute; top: 12px; right: 12px; width: 36px; height: 36px; padding: 0; margin: 0;',
    '  display: flex; align-items: center; justify-content: center; border: 0; border-radius: 8px;',
    '  background: transparent; color: #b4c8d6; cursor: pointer; }',
    '.close:hover { color: #eef3f6; background: #183650; }',
    '.head { padding-right: 32px; }',
    '.head.has-vignette { display: grid; grid-template-columns: 112px 1fr; gap: 16px; align-items: center; }',
    '.vignette { display: block; width: 112px; height: 104px; }',
    `.heading { margin: 0; font: 700 26px/1.15 ${FONT}; letter-spacing: -0.01em; outline: none; }`,
    '.line { margin: 6px 0 0; font-size: 15px; color: #b4c8d6; }',
    '.count { display: grid; grid-template-columns: auto 1fr; gap: 18px; align-items: center;',
    '  padding-top: 20px; border-top: 1px solid #2c5470; }',
    '.dial { position: relative; width: 104px; height: 104px; }',
    '.dial svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }',
    '.track { fill: none; stroke: #2c5470; stroke-width: 4px; }',
    '.drain { fill: none; stroke: #f0a090; stroke-width: 4px; transition: stroke-dashoffset 1s linear; }',
    '.figure { position: absolute; inset: 0; margin: 0; display: flex; align-items: center; justify-content: center;',
    `  font: 700 52px/1 ${FONT}; letter-spacing: -0.02em; color: #f0a090; font-variant-numeric: tabular-nums; }`,
    `.figure.pulse-a { animation: fa-pulse-a 1s ${EASE_OUT}; }`,
    `.figure.pulse-b { animation: fa-pulse-b 1s ${EASE_OUT}; }`,
    '@keyframes fa-pulse-a { from { opacity: 0.4; } to { opacity: 1; } }',
    '@keyframes fa-pulse-b { from { opacity: 0.4; } to { opacity: 1; } }',
    '.facts { min-width: 0; }',
    '.stake { margin: 0; font-size: 15px; font-weight: 600; color: #e3b04b; overflow-wrap: anywhere; }',
    '.domain { margin: 4px 0 0; font-size: 14px; color: #b4c8d6; overflow-wrap: anywhere; }',
    '.abort { align-self: flex-start; margin: 0; padding: 10px 16px; border: 1px solid #2c5470; border-radius: 10px;',
    `  background: transparent; color: #b4c8d6; font: 600 15px/1.2 ${FONT}; text-align: left; cursor: pointer; }`,
    '.abort:hover { color: #eef3f6; border-color: #b4c8d6; }',
    '.close:focus-visible, .abort:focus-visible { outline: 2px solid #e3b04b; outline-offset: 3px; }',
    // Aborted prompt (mock varselvindu.html ?state=aborted): note, gold primary and quiet secondary.
    '.note { margin: 0; font-size: 14px; color: #b4c8d6; }',
    '.actions { display: flex; flex-direction: column; gap: 10px; }',
    '.btn { box-sizing: border-box; width: 100%; margin: 0; padding: 14px 18px; border: 1px solid transparent;',
    `  border-radius: 10px; font: 600 16px/1.2 ${FONT}; text-align: center; cursor: pointer;`,
    '  transition: background .2s, border-color .2s, transform .1s; }',
    '.btn:active { transform: translateY(1px); }',
    '.btn-primary { background: #e3b04b; color: #16324a; font-size: 17px; padding: 16px 18px; }',
    '.btn-primary:hover { background: #ecc068; }',
    '.btn .label, .btn .sub { display: block; }',
    '.btn-primary .sub { font-size: 13px; font-weight: 500; margin-top: 3px; opacity: .85; }',
    '.btn-secondary { background: transparent; color: #eef3f6; border-color: #2c5470; }',
    '.btn-secondary:hover { border-color: #b4c8d6; background: #183650; }',
    '.btn:focus-visible { outline: 2px solid #e3b04b; outline-offset: 3px; }',
    '.sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;',
    '  clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
    // Corner timer (Story 4.3, UX-DR16): the Fjord Panel plate, bottom-right, above the page.
    '.corner { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; box-sizing: border-box; margin: 0;',
    '  display: flex; flex-direction: column; align-items: flex-end; gap: 2px; min-width: 88px; padding: 8px 14px;',
    '  background: #122a3e; border: 1px solid #2c5470; border-radius: 10px; box-shadow: 0 8px 20px -8px rgba(5,15,25,.6);',
    `  color: #eef3f6; font: 500 13px/1.25 ${FONT}; text-align: right; cursor: pointer; pointer-events: auto; }`,
    '.corner:hover { border-color: #b4c8d6; }',
    '.corner:focus-visible { outline: 2px solid #e3b04b; outline-offset: 3px; }',
    `.corner-time { display: block; font: 700 20px/1.1 ${FONT}; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; }`,
    '.corner-name { display: block; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
    '  color: #b4c8d6; }',
    '@media (max-width: 479.98px) {',
    '  .dialog { padding: 20px; gap: 16px; }',
    '  .head { padding-right: 36px; }',
    '  .head.has-vignette { grid-template-columns: 80px 1fr; gap: 12px; }',
    '  .vignette { width: 80px; height: 74px; }',
    '  .dial { width: 88px; height: 88px; }',
    '  .figure { font-size: 44px; }',
    '  .heading { font-size: 22px; }',
    '}',
    '@media print { .corner { display: none; } }',
    '@media (prefers-reduced-motion: reduce) {',
    '  .dialog, .figure.pulse-a, .figure.pulse-b { animation: none; }',
    '  .drain { stroke-dashoffset: 0 !important; transition: none; }',
    '  .btn { transition: none; }',
    '}',
  ].join('\n');

  // ---------- Building forms ----------
  // The six forms are drawn a second time here (the overlay imports nothing); the other copy is
  // pages/shared/island.js (AD-20). Same slanted projection, plane helpers, planes, fills and
  // SCAFFOLD sizes; both copies must change together. Only the island turns the Brygge pier toward its
  // reserved water tile (planes with world x and y swapped); the vignette always draws it unturned.

  // World palette (DESIGN.md frontmatter): material on the island, not UI state.
  const C = Object.freeze({
    grass: '#7fb069',
    grassSide: '#5a8a4c',
    sand: '#e9e2cf',
    sandSide: '#b9ae92',
    rock: '#8c9a8f',
    faluRed: '#b23a2c',
    faluRedShade: '#8e2d22',
    ochre: '#e3b04b',
    ochreShade: '#b98a2f',
    houseWhite: '#f4f1ea',
    roof: '#3a3634',
    roofShade: '#2b2827',
    windowLit: '#f2d48a',
    windowDark: '#2a3b4c',
    doorDark: '#5c241b',
  });

  const P = (x, y, z) => [(x - y) * 0.82, (x + y) * 0.47 - z];

  function quad(face, u, v, w, h) {
    return face.side === 'L'
      ? [[u, face.k, v], [u + w, face.k, v], [u + w, face.k, v + h], [u, face.k, v + h]]
      : [[face.k, u, v], [face.k, u + w, v], [face.k, u + w, v + h], [face.k, u, v + h]];
  }

  function gable({ w, d, h, rh, ov = 3, z = 0, wl, wr, roof, roofBack }) {
    const eZ = z + h - ov * (rh / (d / 2));
    const top = z + h + rh;
    return [
      { pts: [[-w / 2 - ov, 0, top], [w / 2 + ov, 0, top], [w / 2 + ov, -d / 2 - ov, eZ], [-w / 2 - ov, -d / 2 - ov, eZ]], fill: roofBack },
      { pts: [[-w / 2, d / 2, z], [w / 2, d / 2, z], [w / 2, d / 2, z + h], [-w / 2, d / 2, z + h]], fill: wl },
      { pts: [[w / 2, -d / 2, z], [w / 2, d / 2, z], [w / 2, d / 2, z + h], [w / 2, 0, top], [w / 2, -d / 2, z + h]], fill: wr },
      { pts: [[-w / 2 - ov, 0, top], [w / 2 + ov, 0, top], [w / 2 + ov, d / 2 + ov, eZ], [-w / 2 - ov, d / 2 + ov, eZ]], fill: roof },
    ];
  }

  function box({ w, d, h, z = 0, l, r, t }) {
    return [
      { pts: [[-w / 2, d / 2, z], [w / 2, d / 2, z], [w / 2, d / 2, z + h], [-w / 2, d / 2, z + h]], fill: l },
      { pts: [[w / 2, -d / 2, z], [w / 2, d / 2, z], [w / 2, d / 2, z + h], [w / 2, -d / 2, z + h]], fill: r },
      { pts: [[-w / 2, -d / 2, z + h], [w / 2, -d / 2, z + h], [w / 2, d / 2, z + h], [-w / 2, d / 2, z + h]], fill: t },
    ];
  }

  const face = (f, u, v, w, h, fill) => ({ pts: quad(f, u, v, w, h), fill });

  // 1 Stabbur: posts, floor box, gabled body, door (as island.js stabbur()).
  function stabbur() {
    const planes = [];
    for (const [x, y] of [[-9, 9], [9, 9], [9, -9]]) {
      planes.push({ pts: [[x - 1.5, y, 0], [x + 1.5, y, 0], [x + 1.5, y, 8], [x - 1.5, y, 8]], fill: C.roofShade });
    }
    planes.push(...box({ w: 26, d: 24, h: 3, z: 8, l: C.roofShade, r: C.roof, t: C.roof }));
    planes.push(...gable({ w: 22, d: 20, h: 16, rh: 14, z: 11, wl: C.faluRedShade, wr: C.faluRed, roof: C.roof, roofBack: C.roofShade }));
    planes.push({ pts: quad({ side: 'R', k: 11 }, -3, 16, 6, 9), fill: C.roofShade });
    return planes;
  }

  // 2 Naust: long falu-red boathouse, white-framed gable door (as the mock's naust()).
  function naust() {
    const R = { side: 'R', k: 24 };
    return [
      ...gable({ w: 48, d: 26, h: 16, rh: 13, wl: C.faluRedShade, wr: C.faluRed, roof: C.roof, roofBack: C.roofShade }),
      face(R, -8, 0, 16, 17, C.houseWhite),
      face(R, -6.5, 0, 13, 15, C.doorDark),
    ];
  }

  // 3 Våningshus: two-storey ochre farmhouse, lit upper windows, dark roof.
  function vaaningshus() {
    const [back, wl, wr, roof] = gable({ w: 34, d: 20, h: 24, rh: 12, wl: C.ochreShade, wr: C.ochre, roof: C.roof, roofBack: C.roofShade });
    const L = { side: 'L', k: 10 };
    const R = { side: 'R', k: 17 };
    return [
      back,
      wl,
      face(L, -13, 13, 5, 6, C.windowLit), face(L, -2.5, 13, 5, 6, C.windowLit), face(L, 8, 13, 5, 6, C.windowLit),
      face(L, -13, 3, 5, 6, C.windowDark), face(L, 8, 3, 5, 6, C.windowDark), face(L, -2.5, 0, 5, 9, C.roofShade),
      wr,
      face(R, -6, 13, 4, 6, C.windowLit), face(R, 2, 13, 4, 6, C.windowLit), face(R, -2, 3, 4, 6, C.windowDark),
      roof,
    ];
  }

  // 4 Låve: large falu-red barn with an earth ramp (låvebru) up to the barn door.
  function laave() {
    const [back, wl, wr, roof] = gable({ w: 44, d: 30, h: 20, rh: 16, wl: C.faluRedShade, wr: C.faluRed, roof: C.roof, roofBack: C.roofShade });
    const L = { side: 'L', k: 15 };
    return [
      back,
      wl,
      face(L, -8, 6, 16, 9.5, C.houseWhite),
      face(L, -6.5, 6, 13, 8, C.roofShade),
      wr,
      face({ side: 'R', k: 22 }, -3, 0, 6, 9, C.faluRedShade),
      roof,
      { pts: [[-7, 15, 6], [7, 15, 6], [7, 27, 0], [-7, 27, 0]], fill: C.grass },
      { pts: [[7, 15, 0], [7, 27, 0], [7, 15, 6]], fill: C.grassSide },
    ];
  }

  // 5 Fyr: white and red stacked lighthouse with a gallery and a lit lantern.
  function fyr() {
    const white = { l: C.sand, r: C.houseWhite, t: C.houseWhite };
    const red = { l: C.faluRedShade, r: C.faluRed, t: C.faluRed };
    return [
      ...box({ w: 16, d: 16, h: 12, z: 0, ...white }),
      ...box({ w: 14, d: 14, h: 10, z: 12, ...red }),
      ...box({ w: 12, d: 12, h: 10, z: 22, ...white }),
      ...box({ w: 14, d: 14, h: 2, z: 32, l: C.roofShade, r: C.roof, t: C.roof }),
      ...box({ w: 8, d: 8, h: 7, z: 34, l: C.ochre, r: C.windowLit, t: C.windowLit }),
      { pts: [[-4, 4, 41], [4, 4, 41], [0, 0, 47]], fill: C.roofShade },
      { pts: [[4, -4, 41], [4, 4, 41], [0, 0, 47]], fill: C.roof },
    ];
  }

  // 6 Brygge: plank pier on piles.
  function brygge() {
    const planes = [];
    const pile = (x, y) => ({ pts: [[x - 1.2, y, 0], [x + 1.2, y, 0], [x + 1.2, y, 6], [x - 1.2, y, 6]], fill: C.roofShade });
    for (const y of [-6, 6]) for (const x of [-18, -6, 6, 18]) planes.push(pile(x, y));
    planes.push(...box({ w: 46, d: 14, h: 2, z: 6, l: C.roofShade, r: C.roof, t: C.sandSide }));
    for (let i = 1; i < 8; i += 1) {
      const x = -23 + (i * 46) / 8;
      planes.push({ pts: [[x - 0.35, -7, 8], [x + 0.35, -7, 8], [x + 0.35, 7, 8], [x - 0.35, 7, 8]], fill: C.roof });
    }
    return planes;
  }

  const FORMS = Object.freeze({ 1: stabbur(), 2: naust(), 3: vaaningshus(), 4: laave(), 5: fyr(), 6: brygge() });
  const SCAFFOLD = Object.freeze({
    1: { w: 13, d: 12 }, 2: { w: 26, d: 15 }, 3: { w: 19, d: 12 }, 4: { w: 24, d: 17 }, 5: { w: 10, d: 10 }, 6: { w: 23, d: 8 },
  });
  // Naust and Brygge stand on the shore, Fyr on the rock point, the rest on grass.
  const TILE_KIND = Object.freeze({ 1: 'land', 2: 'shore', 3: 'land', 4: 'land', 5: 'rock', 6: 'shore' });

  function formBounds(planes) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let zMax = 0;
    for (const { pts } of planes) {
      for (const p of pts) {
        const [x, y] = P(...p);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        zMax = Math.max(zMax, p[2]);
      }
    }
    return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY, zMax };
  }

  // ---------- Vignette ----------

  const VIEW = { x: -54, y: -70, w: 108, h: 100 };
  const TILE_R = 46;
  const TILE_SQ = 0.56;
  const TILE_THICK = 10;
  const TILE_Y = -4; // tile centre, where the form stands
  let clipSeq = 0;

  const fmt = (n, digits = 2) => String(Number(n.toFixed(digits)));
  const pointList = (list) => list.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(' ');

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
    return node;
  }

  function tileGroup(kind) {
    const g = svgEl('g', { class: 'tile' });
    g.append(svgEl('ellipse', { cx: 0, cy: TILE_Y + 18, rx: TILE_R, ry: fmt(TILE_R * 0.3), fill: '#0c2233', opacity: '.35' }));
    const top = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i;
      return [TILE_R * Math.cos(a), TILE_Y + TILE_R * Math.sin(a) * TILE_SQ];
    });
    const down = ([x, y]) => [x, y + TILE_THICK];
    const side = [top[0], top[1], top[2], top[3], down(top[3]), down(top[2]), down(top[1]), down(top[0])];
    const [fill, sideFill, line] = {
      land: [C.grass, C.grassSide, '#5f8f50'],
      shore: [C.sand, C.sandSide, '#cfc6ad'],
      rock: [C.rock, '#66736a', '#748278'],
    }[kind];
    g.append(svgEl('polygon', { points: pointList(side), fill: sideFill }));
    g.append(svgEl('polygon', { points: pointList(top), fill, stroke: line, 'stroke-width': '1.2' }));
    if (kind === 'rock') {
      const k = TILE_R / 58;
      const speck = (pts) => svgEl('polygon', { points: pointList(pts.map(([x, y]) => [x * k, TILE_Y + y * k])), fill: '#a3ada4' });
      g.append(speck([[-30, 6], [-18, -10], [-6, 4]]), speck([[18, 10], [30, -4], [40, 8]]));
    }
    return g;
  }

  function planesGroup(planes, attrs, withFill) {
    const g = svgEl('g', attrs);
    for (const pl of planes) {
      const poly = svgEl('polygon', { points: pointList(pl.pts.map((p) => P(...p))) });
      if (withFill) poly.setAttribute('fill', pl.fill);
      g.append(poly);
    }
    return g;
  }

  function scaffoldGroup(type, b, frac) {
    const { w: W, d: D } = SCAFFOLD[type];
    const top = b.zMax * Math.min(1, frac + 0.15);
    const g = svgEl('g', { class: 'scaffold', stroke: '#d8cfb8', 'stroke-width': '1.4', 'stroke-linecap': 'round' });
    const line = (a, c) => g.append(svgEl('line', { x1: fmt(a[0]), y1: fmt(a[1]), x2: fmt(c[0]), y2: fmt(c[1]) }));
    for (const [x, y] of [[-W, D], [W, D], [W, -D]]) line(P(x, y, 0), P(x, y, top));
    for (let z = 10; z < top; z += 10) {
      line(P(-W, D, z), P(W, D, z));
      line(P(W, D, z), P(W, -D, z));
    }
    return g;
  }

  // The building under construction on its lifted tile: dashed ghost, the solid clipped to exactly
  // frac of the form's projected height from its bottom, scaffolding while unfinished.
  function vignette(type, minutes, required) {
    const planes = FORMS[type];
    const b = formBounds(planes);
    const frac = Math.min(1, Math.max(0, minutes / required));
    const scale = Math.min(1.3, 50 / Math.max(-b.minX, b.maxX), 58 / Math.max(1, -b.minY));

    const svg = svgEl('svg', {
      class: 'vignette',
      viewBox: `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`,
      'aria-hidden': 'true',
      focusable: 'false',
    });
    svg.append(tileGroup(TILE_KIND[type]));
    const site = svgEl('g', { class: 'site', transform: `translate(0 ${TILE_Y}) scale(${fmt(scale, 4)})` });
    site.append(planesGroup(planes, {
      class: 'ghost', fill: 'none', stroke: C.sand, 'stroke-width': '1.5', 'stroke-dasharray': '5 5', opacity: '.7',
    }, false));
    if (frac > 0) {
      clipSeq += 1;
      const id = `fa-built-${clipSeq}`;
      const h = b.height * frac;
      const defs = svgEl('defs');
      const clip = svgEl('clipPath', { id });
      clip.append(svgEl('rect', {
        class: 'build-clip', x: fmt(b.minX, 3), y: fmt(b.maxY - h, 3), width: fmt(b.width, 3), height: fmt(h, 3),
      }));
      defs.append(clip);
      site.append(defs, planesGroup(planes, { class: 'solid', 'clip-path': `url(#${id})` }, true));
    }
    if (frac < 1) site.append(scaffoldGroup(type, b, frac));
    svg.append(site);
    return svg;
  }

  function hasVignette({ buildingType, minutes, required }) {
    return Number.isInteger(buildingType) && buildingType >= 1 && buildingType <= 6
      && Number.isFinite(minutes) && Number.isFinite(required) && required > 0;
  }

  // ---------- Countdown ring ----------

  // Visible arc is figure × 10 percent; the empty part grows clockwise from 12 o'clock.
  const drainOffset = (figure) => String(-(WARNING_SECONDS - figure) * 10 || 0);

  function dial(figureNow) {
    const wrap = el('div', 'dial');
    const svg = svgEl('svg', { viewBox: '0 0 104 104', 'aria-hidden': 'true', focusable: 'false' });
    svg.append(svgEl('circle', { class: 'track', cx: 52, cy: 52, r: 46, fill: 'none', 'stroke-width': 4 }));
    const drain = svgEl('circle', {
      class: 'drain', cx: 52, cy: 52, r: 46, fill: 'none', 'stroke-width': 4, 'stroke-linecap': 'butt',
      pathLength: 100, 'stroke-dasharray': '100 100', transform: 'rotate(-90 52 52)',
    });
    // Set before the element is inserted, so a late window starts part-drained without animating.
    drain.style.strokeDashoffset = drainOffset(figureNow);
    svg.append(drain);
    const figure = el('p', 'figure pulse-a', String(figureNow));
    figure.setAttribute('aria-hidden', 'true');
    wrap.append(svg, figure);
    return { wrap, drain, figure };
  }

  // ---------- Window ----------

  let host = null;
  let frame = null; // { root, dialog, live }: kept when the window changes mode in place
  let ui = null; // the current mode's parts: { heading, close, cycle, figure?, drain? }
  let mode = null; // 'warning' | 'aborted' | 'reminder' | null
  let timer = null;
  let heartbeat = null; // the 1 s context check; runs only while a window is shown
  let renderSeq = 0; // bumped on every render and removal; a late reply checks it
  let shownDeadline = null;
  let shownReminder = null; // the shown reminder's payload key; a repeat with the same key is a no-op
  let expiredDeadline = null;
  let shownFigure = null;
  let shownCorner = null; // the shown corner timer's `endsAt|name`; a repeat with the same key is a no-op
  let corner = null; // { plate, time, endsAt, text } while the corner timer is shown
  let pulseB = false;
  let announced = new Set();

  function secondsLeft(deadline) {
    const left = Math.ceil((deadline - Date.now()) / 1000);
    return Math.min(WARNING_SECONDS, Math.max(0, left));
  }

  // Sends one intent to the service worker; quiet if nobody answers. If the extension context is
  // gone, sends nothing and tears down.
  function send(type) {
    if (!alive(runtime)) {
      teardown(true);
      return;
    }
    try {
      const sent = runtime.sendMessage({ type });
      if (sent && typeof sent.catch === 'function') sent.catch(() => {});
    } catch {
      // The extension was reloaded or removed; nothing to tell.
    }
  }

  // Sends one intent and resolves to the reply, or undefined if the context is gone (then it tears
  // down), the send throws or rejects, or nobody answers. Never rejects.
  function request(type) {
    if (!alive(runtime)) {
      teardown(true);
      return Promise.resolve(undefined);
    }
    try {
      return Promise.resolve(runtime.sendMessage({ type })).catch(() => undefined);
    } catch {
      return Promise.resolve(undefined);
    }
  }

  function stopTimer() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function resetCountdown() {
    shownDeadline = null;
    shownFigure = null;
    pulseB = false;
    announced = new Set();
  }

  // The live region is mounted empty and only filled from interval ticks, so a screen reader
  // has seen it before its first announcement.
  function update(announce = false) {
    if (mode !== 'warning' || shownDeadline === null || ui === null) return;
    const left = secondsLeft(shownDeadline);
    if (left !== shownFigure) {
      shownFigure = left;
      ui.figure.textContent = String(left);
      ui.drain.style.strokeDashoffset = drainOffset(left);
      // Switching between two identical keyframes restarts the pulse without a forced reflow.
      pulseB = !pulseB;
      ui.figure.className = pulseB ? 'figure pulse-b' : 'figure pulse-a';
    }
    if (announce && ANNOUNCED_SECONDS.includes(left) && !announced.has(left)) {
      announced.add(left);
      frame.live.textContent = `${left} sekunder igjen.`;
    }
    if (left === 0 && expiredDeadline !== shownDeadline) {
      expiredDeadline = shownDeadline;
      send(COUNTDOWN_EXPIRED);
    }
  }

  // Capture phase on the window: sees every key before the page and keeps it from the page while shown.
  // Tab cycles the mode's buttons; Enter/Space act only on a focused button. Esc is ignored in the
  // warning and closes the aborted prompt and the reminder locally.
  function onKey(event) {
    if (ui === null) return;
    const active = frame.root.activeElement;
    const { cycle } = ui;
    const at = cycle.indexOf(active);
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (mode === 'aborted' || mode === 'reminder') remove();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      let next;
      if (at >= 0) next = cycle[(at + (event.shiftKey ? cycle.length - 1 : 1)) % cycle.length];
      else next = event.shiftKey ? cycle[cycle.length - 1] : cycle[0];
      next.focus();
    } else if ((event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') && at < 0) {
      event.preventDefault();
    }
    event.stopImmediatePropagation();
  }

  // The page removed the host: nothing is visible even though a mode is still set.
  function detached() {
    return host !== null && host.isConnected === false;
  }

  function stopHeartbeat() {
    if (heartbeat !== null) clearInterval(heartbeat);
    heartbeat = null;
  }

  // Each second while shown: an orphaned overlay (extension reloaded or updated) tears down fully;
  // a host the page removed is dropped so the capture key listener no longer traps keys.
  function beat() {
    if (!alive(runtime)) teardown(true);
    else if (detached()) teardown(false);
  }

  // Removes the window; when orphaned also the onMessage and pageshow listeners and this instance's
  // guard record. Never throws and sends nothing.
  function teardown(orphan = false) {
    try {
      remove();
    } catch {
      // Keep going: the listeners below must still go.
    }
    if (orphan !== true) return;
    try {
      runtime.onMessage.removeListener(onMessage);
    } catch {
      // The context is gone; the listener goes with it.
    }
    try {
      globalThis.removeEventListener('pageshow', onPageShow);
    } catch {
      // Nothing more to do.
    }
    try {
      if (globalThis[GUARD] === record) delete globalThis[GUARD];
    } catch {
      // Nothing more to do.
    }
  }

  function remove() {
    stopTimer();
    stopHeartbeat();
    if (host !== null) {
      globalThis.removeEventListener('keydown', onKey, true);
      host.remove();
    }
    host = null;
    frame = null;
    ui = null;
    mode = null;
    shownReminder = null;
    shownCorner = null;
    corner = null;
    renderSeq += 1;
    resetCountdown();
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

  function closeButton(label) {
    const close = el('button', 'close');
    close.setAttribute('type', 'button');
    close.setAttribute('aria-label', label);
    close.setAttribute('title', label);
    close.append(closeIcon());
    return close;
  }

  // The vignette (when its data is valid) beside the heading and its line.
  function headBlock(title, lineText, { buildingType, minutes, required }) {
    const withVignette = hasVignette({ buildingType, minutes, required });
    const head = el('div', withVignette ? 'head has-vignette' : 'head');
    const titles = el('div', 'titles');
    const heading = el('h2', 'heading', title);
    heading.setAttribute('id', 'fa-title');
    heading.setAttribute('tabindex', '-1');
    const line = el('p', 'line', lineText);
    line.setAttribute('id', 'fa-line');
    titles.append(heading, line);
    if (withVignette) head.append(vignette(buildingType, minutes, required));
    head.append(titles);
    return { head, heading };
  }

  // The frame shared by every mode: host, closed shadow root, scrim, dialog and live region.
  // Not yet in the page: mount() attaches it once the mode's contents are in.
  function buildFrame() {
    host = document.createElement('div');
    // The page's own rules on div must not restyle or hide the host.
    host.setAttribute('style', 'all: initial !important;');
    const root = host.attachShadow({ mode: 'closed' });
    const style = el('style', '', STYLE);

    const scrim = el('div', 'scrim');
    const dialog = el('section', 'dialog');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'fa-title');
    dialog.setAttribute('aria-describedby', 'fa-line');

    const live = el('p', 'sr');
    live.setAttribute('aria-live', 'assertive');

    // The page behind must not scroll under the scrim.
    const block = (event) => event.preventDefault();
    scrim.addEventListener('wheel', block, { passive: false });
    scrim.addEventListener('touchmove', block, { passive: false });

    dialog.append(live);
    scrim.append(dialog);
    root.append(style, scrim);
    frame = { root, dialog, live };
  }

  // Puts a mode's contents into the dialog before the live region. An open window keeps its host,
  // scrim, dialog and live region and only swaps the contents; otherwise a fresh frame is built.
  function mount(nodes) {
    // A host the page detached is no window: drop it and build a fresh one.
    if (detached()) remove();
    const fresh = host === null;
    if (fresh) buildFrame();
    const { dialog, live } = frame;
    for (const child of [...dialog.children]) if (child !== live) child.remove();
    for (const node of nodes) dialog.insertBefore(node, live);
    if (fresh) {
      document.documentElement.append(host);
      globalThis.addEventListener('keydown', onKey, true);
      stopHeartbeat();
      heartbeat = setInterval(beat, HEARTBEAT_MS);
    }
  }

  function showWarning(message) {
    const { deadline, hostname, gainMin, buildingName, buildingType, minutes, required } = message;
    if (!Number.isFinite(deadline)) return;
    if (mode === 'warning' && deadline === shownDeadline && !detached()) return;
    remove();

    const close = closeButton('Lukk og avbryt økta');
    const { head, heading } = headBlock('Økta di pågår', 'Forlat siden innen 10 sekunder, ellers avbrytes økta.',
      { buildingType, minutes, required });

    const first = secondsLeft(deadline);
    const count = el('div', 'count');
    const { wrap, drain, figure } = dial(first);
    const facts = el('div', 'facts');
    if (Number.isFinite(gainMin) && typeof buildingName === 'string' && buildingName !== '') {
      facts.append(el('p', 'stake', `+${gainMin} min til ${buildingName} hvis du går tilbake`));
    }
    if (typeof hostname === 'string' && hostname !== '') {
      facts.append(el('p', 'domain', `${hostname} er på blokkeringslista.`));
    }
    count.append(wrap, facts);

    const abort = el('button', 'abort', 'Avbryt økt');
    abort.setAttribute('type', 'button');

    // Each click sends once; the reducer decides (showAborted changes this window in place).
    abort.addEventListener('click', () => send(ABORT_SESSION));
    close.addEventListener('click', () => send(ABORT_SESSION));

    mount([close, head, count, abort]);

    mode = 'warning';
    renderSeq += 1;
    ui = { heading, figure, drain, close, cycle: [abort, close] };
    shownDeadline = deadline;
    shownFigure = first;
    pulseB = false;
    heading.focus({ preventScroll: true });
    update();
    timer = setInterval(() => update(true), UPDATE_MS);
  }

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const isName = (value) => typeof value === 'string' && value !== '';

  // Stops the warning's countdown before an in-place mode change and empties the live region. The
  // corner timer is no window to change in place: it is removed, and the caller builds a fresh one.
  function leaveCountdown() {
    if (mode === 'corner') {
      remove();
      return;
    }
    stopTimer();
    resetCountdown();
    if (frame !== null) frame.live.textContent = '';
  }

  // A choice button (aborted prompt, reminder): sends `type` once while waiting. On { ok: true } the
  // window stays until the reducer's next command replaces or hides it, and the button is clickable
  // again; any other reply removes the window, unless a newer window has replaced it meanwhile.
  function awaitReply(button, type, seq) {
    let waiting = false;
    button.addEventListener('click', () => {
      if (waiting) return;
      waiting = true;
      request(type).then((reply) => {
        if (reply !== null && typeof reply === 'object' && reply.ok === true) {
          waiting = false;
          return;
        }
        if (renderSeq === seq) remove();
      });
    });
  }

  // Focus to the heading; the live region announces `text` on the first tick, then the interval stops.
  function announceOnce(heading, text, seq) {
    heading.focus({ preventScroll: true });
    timer = setInterval(() => {
      stopTimer();
      if (renderSeq === seq && frame !== null) frame.live.textContent = text;
    }, UPDATE_MS);
  }

  function primaryButton(label, sub) {
    const button = el('button', 'btn btn-primary');
    button.setAttribute('type', 'button');
    button.append(el('span', 'label', label));
    if (sub !== null) button.append(el('span', 'sub', sub));
    return button;
  }

  function secondaryButton(label) {
    const button = el('button', 'btn btn-secondary', label);
    button.setAttribute('type', 'button');
    return button;
  }

  // The aborted prompt (FR-11, UX-DR13): neutral, no countdown, no red, nothing about loss.
  function showAborted(message) {
    const { buildingName, buildingType, minutes, required, lengthMin } = message;
    leaveCountdown();

    const close = closeButton('Lukk');
    const { head, heading } = headBlock('Økta ble avbrutt', 'Vil du starte en ny?', { buildingType, minutes, required });
    const named = isName(buildingName);

    const nodes = [close, head];
    if (named && Number.isFinite(minutes) && Number.isFinite(required)) {
      nodes.push(el('p', 'note', `${capitalize(buildingName)} står som før, med ${minutes} av ${required} min.`));
    }

    const actions = el('div', 'actions');
    const start = primaryButton('Start ny økt',
      named && Number.isFinite(lengthMin) ? `+${lengthMin} min til ${buildingName}` : null);
    const no = secondaryButton('Nei takk');
    actions.append(start, no);
    nodes.push(actions);

    mount(nodes);
    mode = 'aborted';
    renderSeq += 1;
    const seq = renderSeq;

    // «Start ny økt» sends once; the reducer's recheck then sends showWarning (or nothing).
    awaitReply(start, START_SESSION, seq);
    no.addEventListener('click', () => remove());
    close.addEventListener('click', () => remove());

    ui = { heading, close, cycle: [start, no, close] };
    announceOnce(heading, 'Økta ble avbrutt.', seq);
  }

  const REMINDER_FIELDS = ['gainMin', 'buildingType', 'buildingName', 'minutes', 'required', 'breakMin',
    'lengthMin', 'nextBuildingType', 'nextBuildingName'];

  // The reminder after a completed session (FR-12, UX-DR14): calm, no countdown, no red, no loss.
  function showReminder(message) {
    const key = JSON.stringify(REMINDER_FIELDS.map((field) => message[field] ?? null));
    // Route changes and rechecks on an open reminder neither rebuild it nor steal focus.
    if (mode === 'reminder' && key === shownReminder && !detached()) return;
    const { gainMin, buildingType, buildingName, minutes, required, breakMin, lengthMin, nextBuildingName } = message;
    leaveCountdown();

    const choose = 'Velg ny økt eller pause.';
    let lineText = choose;
    if (isName(buildingName) && Number.isFinite(gainMin) && Number.isFinite(minutes) && Number.isFinite(required)) {
      const stands = minutes === required ? 'står ferdig' : `står på ${minutes} av ${required} min`;
      lineText = `${capitalize(buildingName)} fikk ${gainMin} min og ${stands}. ${choose}`;
    }

    const close = closeButton('Lukk');
    const { head, heading } = headBlock('Økta er ferdig', lineText, { buildingType, minutes, required });
    const note = el('p', 'note', 'Du mister ingenting ved å bli her. Påminnelsen kommer på blokkerte sider til du har valgt.');

    const actions = el('div', 'actions');
    const start = primaryButton('Ny økt',
      isName(nextBuildingName) && Number.isFinite(lengthMin) ? `+${lengthMin} min til ${nextBuildingName}` : null);
    const pause = secondaryButton(Number.isFinite(breakMin) ? `Ta pause · ${breakMin} min` : 'Ta pause');
    actions.append(start, pause);

    mount([close, head, note, actions]);
    mode = 'reminder';
    shownReminder = key;
    renderSeq += 1;
    const seq = renderSeq;

    awaitReply(start, START_SESSION, seq);
    awaitReply(pause, CHOOSE_BREAK, seq);
    close.addEventListener('click', () => remove());

    ui = { heading, close, cycle: [start, pause, close] };
    announceOnce(heading, 'Økta er ferdig.', seq);
  }

  // ---------- Corner timer ----------

  // m:ss below one hour, h:mm:ss from one hour; seconds rounded up, never negative. A copy of formatClock
  // in pages/app/hud.js (the overlay imports nothing); tests/overlay.test.js checks both agree.
  function formatClock(ms) {
    const total = Math.ceil(Math.max(0, ms) / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
  }

  // The extension's own pages (the Focus App tab) never get the corner timer.
  function onExtensionPage() {
    try {
      return globalThis.location?.protocol === 'chrome-extension:';
    } catch {
      return false;
    }
  }

  // Each update: the time left from endsAt; at 0:00 the plate removes itself.
  function updateCorner() {
    if (mode !== 'corner' || corner === null) return;
    const left = corner.endsAt - Date.now();
    if (left <= 0) {
      remove();
      return;
    }
    const text = formatClock(left);
    if (text === corner.text) return;
    corner.text = text;
    corner.time.textContent = text;
    corner.plate.setAttribute('aria-label', `Åpne Focus App, ${text} igjen`);
  }

  function showCornerTimer(message) {
    const { endsAt, buildingName } = message;
    if (!Number.isFinite(endsAt) || onExtensionPage()) return;
    const name = isName(buildingName) ? buildingName : '';
    const key = `${endsAt}|${name}`;
    // Route changes and rechecks on a shown plate neither rebuild it nor move focus.
    if (mode === 'corner' && key === shownCorner && !detached()) return;
    remove();
    if (endsAt - Date.now() <= 0) return;

    host = document.createElement('div');
    host.setAttribute('style', 'all: initial !important;');
    const root = host.attachShadow({ mode: 'closed' });
    const plate = el('button', 'corner');
    plate.setAttribute('type', 'button');
    const time = el('span', 'corner-time');
    plate.append(time);
    if (name !== '') plate.append(el('span', 'corner-name', name));
    // Each click sends once; the reducer answers with focusApp.
    plate.addEventListener('click', () => send(OPEN_APP));
    root.append(el('style', '', STYLE), plate);

    frame = { root, dialog: null, live: null };
    mode = 'corner';
    shownCorner = key;
    renderSeq += 1;
    corner = { plate, time, endsAt, text: null };
    updateCorner();
    document.documentElement.append(host);
    stopHeartbeat();
    heartbeat = setInterval(beat, HEARTBEAT_MS);
    timer = setInterval(updateCorner, UPDATE_MS);
  }

  function onMessage(message) {
    if (message === null || typeof message !== 'object') return false;
    if (message.type === SHOW_WARNING) showWarning(message);
    else if (message.type === SHOW_ABORTED) showAborted(message);
    else if (message.type === SHOW_REMINDER) showReminder(message);
    else if (message.type === SHOW_CORNER_TIMER) showCornerTimer(message);
    else if (message.type === HIDE && mode !== 'aborted') remove();
    return false;
  }

  // A page restored from the back/forward cache drops any shown window (warning, aborted prompt,
  // reminder) without sending anything: it is stale. If a window still applies, the shell's next
  // pageShown shows it again (a still-current warning keeps its deadline; a new one gets 10 s).
  function onPageShow(event) {
    if (event !== null && typeof event === 'object' && event.persisted === true) remove();
  }

  runtime.onMessage.addListener(onMessage);
  globalThis.addEventListener('pageshow', onPageShow);
})();
