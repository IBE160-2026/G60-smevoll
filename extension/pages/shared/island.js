// The island renderer (Story 1.6, Story 3.1): pure progress math, placement, the six building forms,
// their thumbnails and SVG markup.
// Everything comes in as arguments (no chrome, no Date.now(), no DOM reads), and the markup has no
// event handlers, tabindex, links or inline styles, so the full-screen window (Story 4.4) reuses it.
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
  ochre: '#e3b04b',
  ochreShade: '#b98a2f',
  houseWhite: '#f4f1ea',
  roof: '#3a3634',
  roofShade: '#2b2827',
  windowLit: '#f2d48a',
  windowDark: '#2a3b4c',
  doorDark: '#5c241b',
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
  const list = Array.isArray(finished) ? finished : [];
  // Story 3.3: after new finishes every minute on the current building is new (the seen part is 0).
  const newOn = list.length > seenParts(seen).finishedCount ? m : Math.min(m, newMinutes(list, m, seen));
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

// ---------- Tiles and placement ----------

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
const KIND = new Map(ISLAND.map(([q, r, k]) => [`${q},${r}`, k]));
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const SOLID_GROUND = new Set(['land', 'shore', 'rock']);
// Pier directions: diagonal on screen only (dq ≠ 0), so a pier never reaches straight up or down.
const PIER_DIRS = DIRS.filter(([dq]) => dq !== 0);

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

// ISLAND land slots from the centre outward: [0,0], ring 1, ring-2 land.
const LAND_SLOTS = [0, 1, 2].flatMap((k) => ring(k).filter(([q, r]) => KIND.get(`${q},${r}`) === 'land'));

// Land-slot order, then expansion tiles ring by ring (k ≥ 3, never an ISLAND key). Endless: callers stop at
// the first free tile, which always exists because each ring adds new tiles and only finitely many are taken.
function* landOrder() {
  yield* LAND_SLOTS;
  for (let k = 3; ; k += 1) {
    for (const [q, r] of ring(k)) if (!KIND.has(`${q},${r}`)) yield [q, r];
  }
}

// One tile per finished building in order, then the site of `pick`: [{ q, r, kind, water }]. Each entry
// depends only on the buildings before it, so a placed building never moves when later ones finish or the
// pick changes. Naust prefers the shore, the first Fyr the rock point, Brygge a shore tile reaching into its
// own reserved water tile (always a diagonal neighbour); everything else (and every fallback) fills land
// slots, then grows the island. A reserved water tile is never used as land.
export function place(finished, pick) {
  const list = Array.isArray(finished) ? finished : [];
  const used = new Set();
  const reserved = new Set();
  const keyOf = (q, r) => `${q},${r}`;
  const free = (q, r) => !used.has(keyOf(q, r)) && !reserved.has(keyOf(q, r));
  const isWater = (q, r) => !SOLID_GROUND.has(KIND.get(keyOf(q, r))) && free(q, r);
  const firstLand = () => {
    for (const [q, r] of landOrder()) if (free(q, r)) return [q, r, null];
    throw new Error('place: no free land'); // never happens: landOrder is endless
  };
  const site = (type) => {
    if (type === 2) {
      for (const [q, r] of [[0, 2], [1, 2]]) if (free(q, r)) return [q, r, null];
      return firstLand();
    }
    if (type === 5) return free(1, -2) ? [1, -2, null] : firstLand();
    if (type === 6) {
      for (const [q, r, w] of [[1, 2, [2, 1]], [0, 2, [-1, 3]]]) if (free(q, r) && isWater(...w)) return [q, r, w];
      for (const [q, r] of landOrder()) {
        if (!free(q, r)) continue;
        const dir = PIER_DIRS.find(([dq, dr]) => isWater(q + dq, r + dr));
        if (dir) return [q, r, [q + dir[0], r + dir[1]]];
      }
      // Never reached: the loop always returns, because each new ring has free diagonal water beyond it.
      throw new Error('place: no free pier site');
    }
    return firstLand();
  };
  const out = [];
  for (const type of [...list, pick]) {
    const [q, r, water] = site(type);
    used.add(keyOf(q, r));
    if (water) reserved.add(keyOf(...water));
    out.push({ q, r, kind: KIND.get(keyOf(q, r)) ?? 'land', water });
  }
  return out;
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
// The six forms are drawn a second time in overlay/overlay.js for the vignette (the overlay imports nothing).
// Both copies must change together: same planes, fills and SCAFFOLD sizes (AD-20).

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

// 1 Stabbur: posts, floor box, gabled body, door.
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

// swap: the planes with world x and y swapped (a Brygge pier running along world y).
function formPlanes(type, swap = false) {
  if (!Number.isInteger(type) || !Object.hasOwn(FORMS, type)) return null;
  return swap ? FORMS[type].map((pl) => ({ pts: pl.pts.map(([x, y, z]) => [y, x, z]), fill: pl.fill })) : FORMS[type];
}

function planesBounds(planes) {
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

// Analytic bounds of a form in its own projected unit coordinates (no getBBox). null for unknown types.
// zMax is the form's height above its base in world units.
export function formBounds(type) {
  const planes = formPlanes(type);
  return planes ? planesBounds(planes) : null;
}

// Form planes keep two decimals (as the overlay copy), so both copies match within 0.05.
const planeMarkup = (pl, withFill) =>
  `<polygon points="${pl.pts.map((p) => P(...p).map((n) => num(n)).join(',')).join(' ')}"${withFill ? ` fill="${pl.fill}"` : ''}/>`;

// The finished form: one filled polygon per plane. Shared by the island and buildingThumbnail.
function formSolid(type, swap = false) {
  const planes = formPlanes(type, swap);
  return planes ? planes.map((pl) => planeMarkup(pl, true)).join('') : '';
}

function formGhost(type, swap) {
  const planes = formPlanes(type, swap);
  if (!planes) return '';
  return `<g class="ghost" fill="none" stroke="${C.sand}" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7">${planes.map((pl) => planeMarkup(pl, false)).join('')}</g>`;
}

function scaffold(type, frac, swap) {
  const b = formBounds(type);
  const { w: W, d: D } = SCAFFOLD[type];
  const top = b.zMax * Math.min(1, frac + 0.15);
  const at = (x, y, z) => (swap ? P(y, x, z) : P(x, y, z));
  const line = (a, c) => `<line x1="${num(a[0])}" y1="${num(a[1])}" x2="${num(c[0])}" y2="${num(c[1])}"/>`;
  let s = '';
  for (const [x, y] of [[-W, D], [W, D], [W, -D]]) s += line(at(x, y, 0), at(x, y, top));
  for (let z = 10; z < top; z += 10) {
    s += line(at(-W, D, z), at(W, D, z));
    s += line(at(W, D, z), at(W, -D, z));
  }
  return `<g class="scaffold" stroke="#d8cfb8" stroke-width="1.4" stroke-linecap="round">${s}</g>`;
}

// The building under construction: ghost, the solid clipped to exactly frac of its height, scaffolding.
function underConstruction(type, frac, swap = false) {
  const planes = formPlanes(type, swap);
  if (!planes) return '';
  const b = planesBounds(planes);
  let s = formGhost(type, swap);
  if (frac > 0) {
    const h = b.height * frac;
    s +=
      `<defs><clipPath id="island-clip"><rect class="build-clip" x="${num(b.minX, 3)}" y="${num(b.maxY - h, 3)}" width="${num(b.width, 3)}" height="${num(h, 3)}"/></clipPath></defs>` +
      `<g class="solid" clip-path="url(#island-clip)">${formSolid(type, swap)}</g>`;
  }
  return s + scaffold(type, frac, swap);
}

// A standalone picture of the finished form (the 56px picker thumbnail, Story 3.2). '' for unknown types.
// No ids, so any number of thumbnails can share a page.
export function buildingThumbnail(type, size = 56) {
  const b = formBounds(type);
  if (!b) return '';
  const m = 2;
  const px = Number.isFinite(size) && size > 0 ? size : 56;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${num(b.minX - m)} ${num(b.minY - m)} ${num(b.width + 2 * m)} ${num(b.height + 2 * m)}"` +
    ` width="${num(px)}" height="${num(px)}" aria-hidden="true" focusable="false">${formSolid(type)}</svg>`
  );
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

// data: { finished, pick, minutes, seen, pendingMin, reducedMotion, width, height, growPending }.
// growPending (the full-screen window, Story 4.4): the built part also covers the pending minutes, capped at
// full height; the building stays under construction (scaffold, ghost) until a completion finishes it.
export function islandSvg(data) {
  const finished = Array.isArray(data.finished) ? data.finished : [];
  const minutes = Number.isFinite(data.minutes) && data.minutes > 0 ? data.minutes : 0;
  const W = Number.isFinite(data.width) && data.width > 0 ? Math.round(data.width) : 1440;
  const H = Number.isFinite(data.height) && data.height > 0 ? Math.round(data.height) : 800;
  const reducedMotion = Boolean(data.reducedMotion);
  const parts = progressParts({ finished, pick: data.pick, minutes, seen: data.seen, pendingMin: data.pendingMin });
  const built = data.growPending === true ? minutes + parts.pendingOn : minutes;
  const frac = parts.req ? Math.min(1, built / parts.req) : 0;

  const narrow = W < 1000;
  const ox = narrow ? W / 2 : Math.min(W * 0.42, W - 460);
  const oy = H * (narrow ? 0.56 : 0.58);
  const sc = narrow ? Math.min(1.3, W / 560) : Math.min(1.6, W / 960);

  const placed = place(finished, data.pick);
  const keyOf = (q, r) => `${q},${r}`;
  const site = placed[finished.length];
  const siteKey = keyOf(site.q, site.r);
  const occupied = new Map(finished.map((t, i) => [keyOf(placed[i].q, placed[i].r), t]));
  const indexAt = new Map(finished.map((_, i) => [keyOf(placed[i].q, placed[i].r), i]));
  // Story 3.3: buildings finished since the visit baseline get one gold outline (not animated).
  const firstNew = seenParts(data.seen).finishedCount;
  const isNew = (i) => i >= firstNew && i < finished.length;
  const outline = (cx, cy) =>
    `<ellipse class="finished-outline" cx="${num(cx)}" cy="${num(cy)}" rx="${num(R * 0.86)}" ry="${num(R * SQ * 0.86)}" fill="none" stroke="${C.gold}" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
  const treeKeys = new Set(TREES.map(([q, r]) => keyOf(q, r)));
  const isBrygge = (type) => type === 6;

  // ISLAND tiles, used expansion tiles as land and Brygge water tiles outside ISLAND as shallow: one y-order,
  // each tile once.
  const all = ISLAND.map(([q, r, k]) => ({ q, r, k }));
  const seenKeys = new Set(ISLAND.map(([q, r]) => keyOf(q, r)));
  const add = (q, r, k) => {
    if (seenKeys.has(keyOf(q, r))) return;
    seenKeys.add(keyOf(q, r));
    all.push({ q, r, k });
  };
  for (const { q, r } of placed) add(q, r, 'land');
  for (const { water } of placed) if (water) add(water[0], water[1], 'shallow');
  const tiles = all
    .map((t) => ({ ...t, key: keyOf(t.q, t.r), v: variant(t.q, t.r), xy: axial(t.q, t.r) }))
    .sort((a, b) => a.xy[1] - b.xy[1] || a.xy[0] - b.xy[0]);
  const order = new Map(tiles.map((t, i) => [t.key, i]));

  // Each Brygge pier (and the build site when the pick is Brygge) is drawn right after the later-drawn of its
  // two tiles, so land behind it never covers it, and whatever is drawn later (in front) does. It stands at
  // the midpoint of the two tile centres, along world x when the screen dx·dy > 0, otherwise along world y.
  const piersAfter = new Map();
  placed.forEach((p, i) => {
    const isSite = i === finished.length;
    if (!isBrygge(isSite ? data.pick : finished[i]) || !p.water) return;
    const [x, y] = axial(p.q, p.r);
    const [wx, wy] = axial(...p.water);
    const own = keyOf(p.q, p.r);
    const waterKey = keyOf(...p.water);
    const anchor = order.get(own) > order.get(waterKey) ? own : waterKey;
    const pier = { isSite, isNew: !isSite && isNew(i), x, y, fx: (wx - x) / 2, fy: (wy - y) / 2, swap: !((wx - x) * (wy - y) > 0) };
    piersAfter.set(anchor, [...(piersAfter.get(anchor) ?? []), pier]);
  });

  let out = `<g transform="translate(${num(ox)} ${num(oy)}) scale(${num(sc, 4)})">${MOUNTAINS}${WAVES}`;
  out += narrow ? boat(-215, 175) : boat(-310, 120) + boat(250, 215);
  out += `<ellipse cx="0" cy="40" rx="${num(R * 4.1)}" ry="${num(R * 2.7)}" fill="#3d86a8" opacity=".35"/>`;
  let ring = '';

  // The build site: shadow, then the lifted tile with the form under construction. For a Brygge the form
  // stands at (fx, fy) relative to the tile centre, over the water tile.
  const buildSite = (t, fx = 0, fy = 0, swap = false) => {
    const [x, y] = t.xy;
    let s = `<ellipse class="tile-lift" cx="${num(x)}" cy="${num(y + THICK * 0.6)}" rx="${num(R * 1.02)}" ry="${num(R * 0.62)}" fill="#0c2233" opacity=".35"/>`;
    s += `<g class="${reducedMotion ? 'build-site' : 'build-site lift'}" data-x="${num(x)}" data-y="${num(y)}" transform="translate(${num(x)} ${num(y - LIFT)})">`;
    s += `${tile(t.k, 0, 0, t.v)}<g transform="translate(${num(fx)} ${num(fy)}) scale(1.25)">${underConstruction(data.pick, frac, swap)}</g></g>`;
    const b = formBounds(data.pick);
    const cy = y + fy - LIFT + (b ? 1.25 * ((b.minY + b.maxY) / 2) + 8 : -16);
    if (parts.req) ring = ringMarkup(ox + sc * (x + fx), oy + sc * cy, sc, parts.req, parts, reducedMotion);
    return s;
  };
  const siteTile = tiles[order.get(siteKey)];

  for (const t of tiles) {
    const [x, y] = t.xy;
    if (t.key === siteKey) {
      if (!isBrygge(data.pick) || !site.water) out += buildSite(t);
    } else {
      out += tile(t.k, x, y, t.v);
      if (occupied.has(t.key)) {
        const type = occupied.get(t.key);
        const solid = isBrygge(type) ? '' : formSolid(type);
        // D3: the outline sits on the tile top, before the building (a Brygge's goes before its pier).
        if (solid && isNew(indexAt.get(t.key))) out += outline(x, y);
        if (solid) out += `<g class="building" transform="translate(${num(x)} ${num(y)}) scale(1.25)">${solid}</g>`;
      } else if (t.k === 'land' && treeKeys.has(t.key)) {
        out += tree(x - 14, y + 4) + tree(x + 10, y - 6) + tree(x + 20, y + 8);
      }
    }
    for (const pr of piersAfter.get(t.key) ?? []) {
      if (pr.isSite) {
        out += buildSite(siteTile, pr.fx, pr.fy, pr.swap);
      } else {
        if (pr.isNew) out += outline(pr.x + pr.fx, pr.y + pr.fy);
        out += `<g class="building" transform="translate(${num(pr.x + pr.fx)} ${num(pr.y + pr.fy)}) scale(1.25)">${formSolid(6, pr.swap)}</g>`;
      }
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
