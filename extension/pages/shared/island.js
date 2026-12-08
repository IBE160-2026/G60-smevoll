// The island renderer (Story 1.6): pure progress math, slot placement, building forms and SVG markup.
// Everything comes in as arguments (no chrome, no Date.now(), no DOM reads), and the markup has no
// event handlers, tabindex, links or inline styles, so Story 4.4 (the full-screen window) can reuse it.
// animateIsland is the only function that touches the DOM, and only through CSSOM.
import { requiredMinutes, totalMinutes } from '../../core/buildings.js';
import { buildingName } from '../../shared/text.js';

// World palette (DESIGN.md frontmatter).
const C = Object.freeze({
  grass: '#7fb069',
  grassSide: '#5a8a4c',
  sand: '#e9e2cf',
  sandSide: '#b9ae92',
  rock: '#8c9a8f',
  shallow: '#4a98b8',
  faluRed: '#b23a2c',
  faluRedShade: '#8e2d22',
  houseWhite: '#f4f1ea',
  roof: '#3a3634',
  roofShade: '#2b2827',
  gold: '#e3b04b',
});
const GRASS = ['#7fb069', '#78a962', '#86b670'];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
const num = (n, digits = 2) => String(Number(n.toFixed(digits)));

// ---------- Progress ----------

function seenParts(seen) {
  const finishedCount = Number.isInteger(seen?.finishedCount) && seen.finishedCount > 0 ? seen.finishedCount : 0;
  const minutes = Number.isFinite(seen?.minutes) && seen.minutes > 0 ? seen.minutes : 0;
  return { finishedCount, minutes };
}

// Minutes gained since `seen`, counted over finished buildings too (carry-over counts as new). Never negative.
export function newMinutes(finished, minutes, seen) {
  const list = Array.isArray(finished) ? finished : [];
  const s = seenParts(seen);
  const diff = totalMinutes(list, minutes) - totalMinutes(list.slice(0, s.finishedCount), s.minutes);
  return Number.isFinite(diff) ? Math.max(0, diff) : 0;
}

// The three segments on the building under construction, in minutes: seen, new, pending.
export function progressParts({ finished, pick, minutes, seen, pendingMin = 0 }) {
  const req = requiredMinutes(pick);
  const m = Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
  const newOn = Math.min(m, newMinutes(finished, m, seen));
  const seenOn = m - newOn;
  const pending = Number.isFinite(pendingMin) && pendingMin > 0 ? pendingMin : 0;
  const pendingOn = req === undefined ? 0 : Math.min(pending, Math.max(0, req - m));
  return { req, seenOn, newOn, pendingOn };
}

// «Øya er tom.» or «N bygg på øya: a, b.» followed by «Stabbur under bygging, 15 av 60 min.»
export function islandAltText(finished, pick, minutes) {
  const list = Array.isArray(finished) ? finished : [];
  const first =
    list.length === 0
      ? 'Øya er tom.'
      : `${list.length} bygg på øya: ${list.map((t) => buildingName(t, 'indefinite') ?? 'bygg').join(', ')}.`;
  const display = buildingName(pick, 'display') ?? 'Bygg';
  return `${first} ${display} under bygging, ${minutes} av ${requiredMinutes(pick)} min.`;
}

// ---------- Tiles and slots ----------

const R = 58;
const SQ = 0.56;
const THICK = 16;
const LIFT = 14;

// Kept from the mockup: [q, r, kind].
const ISLAND = [
  [0, 0, 'land'], [1, -1, 'land'], [1, 0, 'land'], [0, 1, 'land'], [-1, 1, 'land'], [-1, 0, 'land'], [0, -1, 'land'],
  [2, -2, 'land'], [2, -1, 'land'], [-2, 1, 'land'], [-1, -1, 'land'], [1, -2, 'rock'], [0, -2, 'land'],
  [-2, 2, 'shallow'], [-1, 2, 'land'], [0, 2, 'shore'], [1, 1, 'land'], [2, 0, 'land'], [2, 1, 'shallow'],
  [1, 2, 'shore'], [-2, 0, 'land'],
];
const TREES = [[0, -2], [-2, 0], [-2, 1], [2, -2], [-1, -1], [2, 0]];
const RESERVED = '2,1';
const KIND = new Map(ISLAND.map(([q, r, k]) => [`${q},${r}`, k]));
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

// Hex ring k around the centre in a fixed order (starts at [-k, k], walks the six sides).
function ring(k) {
  if (k === 0) return [[0, 0]];
  const out = [];
  let q = -k;
  let r = k;
  for (const [dq, dr] of DIRS) {
    for (let j = 0; j < k; j += 1) {
      out.push([q, r]);
      q += dq;
      r += dr;
    }
  }
  return out;
}

// Land slots from the centre outward: [0,0], ring 1, ring-2 land; then new land tiles ring by ring (3, 4, …),
// skipping existing tiles and the reserved water tile [2,1]. Returns `count` distinct [q, r] pairs.
export function slotsFor(count) {
  const slots = [];
  for (let k = 0; k <= 2; k += 1) {
    for (const [q, r] of ring(k)) if (KIND.get(`${q},${r}`) === 'land') slots.push([q, r]);
  }
  for (let k = 3; slots.length < count; k += 1) {
    for (const [q, r] of ring(k)) {
      const key = `${q},${r}`;
      if (!KIND.has(key) && key !== RESERVED) slots.push([q, r]);
    }
  }
  return slots.slice(0, Math.max(0, count));
}

const axial = (q, r) => [1.5 * R * q, Math.sqrt(3) * R * (r + q / 2) * SQ];
const variant = (q, r) => (((q * 7 + r * 13) % 3) + 3) % 3;
const pointList = (a) => a.map(([x, y]) => `${num(x, 1)},${num(y, 1)}`).join(' ');

function hex(cx, cy) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a) * SQ];
  });
}

function tile(kind, cx, cy, v) {
  const top = hex(cx, cy);
  if (kind === 'shallow') return `<polygon points="${pointList(top)}" fill="${C.shallow}" opacity=".55"/>`;
  const side = [top[0], top[1], top[2], top[3], [top[3][0], top[3][1] + THICK], [top[2][0], top[2][1] + THICK], [top[1][0], top[1][1] + THICK], [top[0][0], top[0][1] + THICK]];
  const [fill, sideFill, line] = {
    land: [GRASS[v], C.grassSide, '#5f8f50'],
    shore: [C.sand, C.sandSide, '#cfc6ad'],
    rock: [C.rock, '#66736a', '#748278'],
  }[kind];
  let s = `<polygon points="${pointList(side)}" fill="${sideFill}"/><polygon points="${pointList(top)}" fill="${fill}" stroke="${line}" stroke-width="1.2"/>`;
  if (kind === 'rock') {
    s += `<polygon points="${pointList([[cx - 30, cy + 6], [cx - 18, cy - 10], [cx - 6, cy + 4]])}" fill="#a3ada4"/>`;
    s += `<polygon points="${pointList([[cx + 18, cy + 10], [cx + 30, cy - 4], [cx + 40, cy + 8]])}" fill="#a3ada4"/>`;
  }
  return s;
}

const tree = (x, y) =>
  `<polygon points="${pointList([[x, y - 30], [x - 9, y], [x + 9, y]])}" fill="#2f5e3a"/><polygon points="${pointList([[x, y - 30], [x + 9, y], [x, y]])}" fill="#264d30"/>`;

const boat = (x, y) =>
  `<g transform="translate(${x} ${y})"><polygon points="-18,0 18,0 12,8 -12,8" fill="${C.houseWhite}"/><polygon points="-18,0 18,0 16,3 -16,3" fill="${C.faluRed}"/><line x1="0" y1="0" x2="0" y2="-26" stroke="${C.sand}" stroke-width="1.5"/><polygon points="1,-24 1,-3 14,-3" fill="${C.sand}"/><path d="M-26 12q8-4 16 0M8 12q8-4 16 0" stroke="${C.sand}" stroke-width="1.2" fill="none" opacity=".5"/></g>`;

const MOUNTAINS =
  '<g><polygon points="-760,-150 -640,-290 -560,-230 -470,-340 -360,-215 -300,-250 -230,-150" fill="#1a3f56"/>' +
  '<polygon points="-640,-290 -615,-262 -598,-270 -560,-230 -584,-268" fill="#dfe8ec" opacity=".85"/>' +
  '<polygon points="-470,-340 -446,-306 -428,-318 -405,-290 -450,-326" fill="#dfe8ec" opacity=".85"/>' +
  '<g transform="translate(-150 40)"><polygon points="200,-190 300,-260 380,-215 470,-300 590,-200 680,-230 780,-190" fill="#1a3f56"/>' +
  '<polygon points="470,-300 490,-274 505,-283 526,-258 485,-290" fill="#dfe8ec" opacity=".85"/></g>' +
  '<rect x="-800" y="-152" width="1600" height="6" fill="#21506b" opacity=".6"/></g>';

const WAVES =
  `<g stroke="${C.sand}" stroke-width="1.5" fill="none" opacity=".35"><path d="M-330 150q20-9 40 0"/><path d="M260 230q20-9 40 0"/><path d="M-250 -110q20-9 40 0"/><path d="M330 -100q20-9 40 0"/></g>`;

// ---------- Building forms (unit coordinates, slanted projection) ----------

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

// Stabbur (type 1): posts, floor box, gabled body, door. Palette tokens only.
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

const FORMS = Object.freeze({ 1: stabbur() });
const SCAFFOLD = Object.freeze({ 1: { w: 13, d: 12 } });

function formPlanes(type) {
  return Object.hasOwn(FORMS, type) ? FORMS[type] : null;
}

// Analytic bounds of a form in its own projected unit coordinates (no getBBox). null for unknown types.
// zMax is the form's height above its base in world units.
export function formBounds(type) {
  const planes = formPlanes(type);
  if (!planes) return null;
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

const planeMarkup = (pl, withFill) =>
  `<polygon points="${pointList(pl.pts.map((p) => P(...p)))}"${withFill ? ` fill="${pl.fill}"` : ''}/>`;

function formSolid(type) {
  const planes = formPlanes(type);
  return planes ? planes.map((pl) => planeMarkup(pl, true)).join('') : '';
}

function formGhost(type) {
  const planes = formPlanes(type);
  if (!planes) return '';
  return `<g class="ghost" fill="none" stroke="${C.sand}" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7">${planes.map((pl) => planeMarkup(pl, false)).join('')}</g>`;
}

function scaffold(type, frac) {
  const b = formBounds(type);
  const { w: W, d: D } = SCAFFOLD[type];
  const top = b.zMax * Math.min(1, frac + 0.15);
  const line = (a, c) => `<line x1="${num(a[0])}" y1="${num(a[1])}" x2="${num(c[0])}" y2="${num(c[1])}"/>`;
  let s = '';
  for (const [x, y] of [[-W, D], [W, D], [W, -D]]) s += line(P(x, y, 0), P(x, y, top));
  for (let z = 10; z < top; z += 10) {
    s += line(P(-W, D, z), P(W, D, z));
    s += line(P(W, D, z), P(W, -D, z));
  }
  return `<g class="scaffold" stroke="#d8cfb8" stroke-width="1.4" stroke-linecap="round">${s}</g>`;
}

// The building under construction: ghost, the solid clipped to exactly frac of its height, scaffolding.
function underConstruction(type, frac) {
  if (!formPlanes(type)) return '';
  const b = formBounds(type);
  let s = formGhost(type);
  if (frac > 0) {
    const h = b.height * frac;
    s +=
      `<defs><clipPath id="island-clip"><rect class="build-clip" x="${num(b.minX, 3)}" y="${num(b.maxY - h, 3)}" width="${num(b.width, 3)}" height="${num(h, 3)}"/></clipPath></defs>` +
      `<g class="solid" clip-path="url(#island-clip)">${formSolid(type)}</g>`;
  }
  return s + scaffold(type, frac);
}

// ---------- Ring ----------

// The ring is drawn outside the scaled scene group, in viewBox units (1:1 with CSS px), with the radius
// scaled to 76 scene units. Chrome applies dashes of non-scaling strokes in screen space, so a ring under a
// scale() transform would repeat its pathLength="100" dash pattern; unscaled, arcs stay exact to the minute.
function ringMarkup(cx, cy, scale, req, parts, reducedMotion) {
  const r = 76 * scale;
  const pct = (v) => (v / req) * 100;
  const common = `cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}" fill="none" transform="rotate(-90 ${num(cx)} ${num(cy)})" vector-effect="non-scaling-stroke"`;
  const arc = (color, start, len, width, extra = '') => {
    if (!(len > 0)) return '';
    return `<circle ${extra}${common} pathLength="100" stroke="${color}" stroke-width="${width}" stroke-linecap="butt" stroke-dasharray="${num(len, 3)} ${num(100 - len, 3)}" stroke-dashoffset="${num(-start, 3)}"/>`;
  };
  const seen = pct(parts.seenOn);
  const gain = pct(parts.newOn);
  const pending = pct(parts.pendingOn);
  let s = `<g class="ring"><circle class="ring-track" ${common} pathLength="100" stroke="#0f2638" stroke-width="13" opacity=".55"/>`;
  s += arc(C.houseWhite, 0, seen, 9, 'class="ring-seen" ');
  s += arc(C.gold, seen, gain, 9, `class="ring-new${reducedMotion ? '' : ' ring-gain'}" data-len="${num(gain, 3)}" `);
  s += arc(C.gold, seen + gain, pending, 3, 'class="ring-pending" ');
  s += `<line class="ring-tick" x1="${num(cx)}" y1="${num(cy - r - 3 * scale)}" x2="${num(cx)}" y2="${num(cy - r + 11 * scale)}" stroke="${C.houseWhite}" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  return `${s}</g>`;
}

// ---------- Scene ----------

// data: { finished, pick, minutes, seen, pendingMin, reducedMotion, width, height }.
export function islandSvg(data) {
  const finished = Array.isArray(data.finished) ? data.finished : [];
  const minutes = Number.isFinite(data.minutes) && data.minutes > 0 ? data.minutes : 0;
  const W = Number.isFinite(data.width) && data.width > 0 ? Math.round(data.width) : 1440;
  const H = Number.isFinite(data.height) && data.height > 0 ? Math.round(data.height) : 800;
  const reducedMotion = Boolean(data.reducedMotion);
  const parts = progressParts({ finished, pick: data.pick, minutes, seen: data.seen, pendingMin: data.pendingMin });
  const frac = parts.req ? Math.min(1, minutes / parts.req) : 0;

  const narrow = W < 1000;
  const ox = narrow ? W / 2 : Math.min(W * 0.42, W - 460);
  const oy = H * (narrow ? 0.56 : 0.58);
  const sc = narrow ? Math.min(1.3, W / 560) : Math.min(1.6, W / 960);

  const slots = slotsFor(finished.length + 1);
  const keyOf = ([q, r]) => `${q},${r}`;
  const occupied = new Map(finished.map((t, i) => [keyOf(slots[i]), t]));
  const current = keyOf(slots[finished.length]);
  const treeKeys = new Set(TREES.map(keyOf));

  const all = ISLAND.map(([q, r, k]) => ({ q, r, k }));
  for (const [q, r] of slots) if (!KIND.has(`${q},${r}`)) all.push({ q, r, k: 'land' });
  const tiles = all
    .map((t) => ({ ...t, key: `${t.q},${t.r}`, v: variant(t.q, t.r), xy: axial(t.q, t.r) }))
    .sort((a, b) => a.xy[1] - b.xy[1] || a.xy[0] - b.xy[0]);

  let out = `<g transform="translate(${num(ox)} ${num(oy)}) scale(${num(sc, 4)})">${MOUNTAINS}${WAVES}`;
  out += narrow ? boat(-215, 175) : boat(-310, 120) + boat(250, 215);
  out += `<ellipse cx="0" cy="40" rx="${num(R * 4.1)}" ry="${num(R * 2.7)}" fill="#3d86a8" opacity=".35"/>`;
  let ring = '';
  for (const t of tiles) {
    const [x, y] = t.xy;
    if (t.key === current) {
      out += `<ellipse class="tile-lift" cx="${num(x)}" cy="${num(y + THICK * 0.6)}" rx="${num(R * 1.02)}" ry="${num(R * 0.62)}" fill="#0c2233" opacity=".35"/>`;
      out += `<g class="${reducedMotion ? 'build-site' : 'build-site lift'}" data-x="${num(x)}" data-y="${num(y)}" transform="translate(${num(x)} ${num(y - LIFT)})">`;
      out += `${tile(t.k, 0, 0, t.v)}<g transform="scale(1.25)">${underConstruction(data.pick, frac)}</g></g>`;
      const b = formBounds(data.pick);
      const cy = y - LIFT + (b ? 1.25 * ((b.minY + b.maxY) / 2) + 8 : -16);
      if (parts.req) ring = ringMarkup(ox + sc * x, oy + sc * cy, sc, parts.req, parts, reducedMotion);
      continue;
    }
    out += tile(t.k, x, y, t.v);
    if (occupied.has(t.key)) {
      const solid = formSolid(occupied.get(t.key));
      if (solid) out += `<g class="building" transform="translate(${num(x)} ${num(y)}) scale(1.25)">${solid}</g>`;
    } else if (t.k === 'land' && treeKeys.has(t.key)) {
      out += tree(x - 14, y + 4) + tree(x + 10, y - 6) + tree(x + 20, y + 8);
    }
  }
  out += `</g>${ring}`;

  const alt = islandAltText(finished, data.pick, minutes);
  return `<svg role="img" aria-labelledby="island-alt" viewBox="0 0 ${W} ${H}"><title id="island-alt">${esc(alt)}</title>${out}</svg>`;
}

// ---------- Animation (CSSOM only) ----------

// lift: animate the build site up from its tile position. gainFrom: animate the gold arc from this length
// (0–100) to its final data-len. Start values are set with transitions off, one style flush, then finals.
export function animateIsland(svgRoot, { lift = false, gainFrom = null } = {}) {
  if (!svgRoot) return;
  const steps = [];
  const site = lift ? svgRoot.querySelector('.lift') : null;
  if (site) {
    const x = Number(site.getAttribute('data-x'));
    const y = Number(site.getAttribute('data-y'));
    steps.push([site, 'transform', `translate(${x}px, ${y}px)`, `translate(${x}px, ${y - LIFT}px)`]);
  }
  const gain = gainFrom !== null ? svgRoot.querySelector('.ring-gain') : null;
  if (gain) {
    const len = Number(gain.getAttribute('data-len'));
    const from = Math.max(0, Math.min(len, gainFrom));
    steps.push([gain, 'strokeDasharray', `${from} ${100 - from}`, `${len} ${100 - len}`]);
  }
  if (steps.length === 0) return;
  for (const [el, prop, start] of steps) {
    el.style.transition = 'none';
    el.style[prop] = start;
  }
  for (const [el] of steps) el.getBoundingClientRect();
  for (const [el, prop, , end] of steps) {
    el.style.transition = '';
    el.style[prop] = end;
  }
}
