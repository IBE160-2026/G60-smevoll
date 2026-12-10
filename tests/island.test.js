// Story 1.6 and Story 3.1: the pure island renderer (pages/shared/island.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  newMinutes,
  progressParts,
  place,
  formBounds,
  buildingThumbnail,
  islandAltText,
  islandSvg,
  animateIsland,
} from '../extension/pages/shared/island.js';

const ISLAND_JS = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'shared', 'island.js');
const PALETTE = new Set(['#b23a2c', '#8e2d22', '#3a3634', '#2b2827']);
// DESIGN.md world palette, plus the Naust door #5c241b, which is ported unchanged from the overlay copy.
const WORLD = new Set([
  '#7fb069', '#5a8a4c', '#e9e2cf', '#b9ae92', '#8c9a8f', '#4a98b8', '#b23a2c', '#8e2d22', '#e3b04b', '#b98a2f',
  '#f4f1ea', '#3a3634', '#2b2827', '#f2d48a', '#2a3b4c', '#5c241b',
]);

const data = (over = {}) => ({
  finished: [],
  pick: 1,
  minutes: 0,
  seen: { finishedCount: 0, minutes: 0 },
  pendingMin: 0,
  reducedMotion: false,
  width: 1440,
  height: 800,
  ...over,
});

const circles = (svg, cls) => [...svg.matchAll(new RegExp(`<circle class="${cls}[^"]*"[^>]*>`, 'g'))].map((m) => m[0]);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const title = (svg) => svg.match(/<title id="island-alt">([^<]*)<\/title>/)[1];

// Progress math

test('newMinutes counts carry-over across finished buildings and is never negative', () => {
  assert.equal(newMinutes([], 25, { finishedCount: 0, minutes: 0 }), 25);
  assert.equal(newMinutes([], 25, { finishedCount: 0, minutes: 25 }), 0);
  assert.equal(newMinutes([1], 15, { finishedCount: 0, minutes: 50 }), 25);
  assert.equal(newMinutes([1, 1], 15, { finishedCount: 1, minutes: 40 }), 35);
  assert.equal(newMinutes([], 10, { finishedCount: 0, minutes: 30 }), 0);
  assert.equal(newMinutes([], 10, undefined), 10);
});

test('progressParts: seen, new and pending segments', () => {
  assert.deepEqual(progressParts({ finished: [], pick: 1, minutes: 25, seen: { finishedCount: 0, minutes: 0 } }), {
    req: 60,
    seenOn: 0,
    newOn: 25,
    pendingOn: 0,
  });
  assert.deepEqual(progressParts({ finished: [1], pick: 1, minutes: 15, seen: { finishedCount: 0, minutes: 50 } }), {
    req: 60,
    seenOn: 0,
    newOn: 15,
    pendingOn: 0,
  });
  assert.deepEqual(
    progressParts({ finished: [], pick: 1, minutes: 35, seen: { finishedCount: 0, minutes: 35 }, pendingMin: 25 }),
    { req: 60, seenOn: 35, newOn: 0, pendingOn: 25 },
  );
  assert.equal(progressParts({ finished: [], pick: 1, minutes: 50, seen: { finishedCount: 0, minutes: 50 }, pendingMin: 25 }).pendingOn, 10);
});

// Text alternative

test('islandAltText: empty island, finished list and the building under construction', () => {
  assert.equal(islandAltText([], 1, 0), 'Øya er tom. Stabbur under bygging, 0 av 60 min.');
  assert.equal(islandAltText([1], 1, 15), '1 bygg på øya: stabbur. Stabbur under bygging, 15 av 60 min.');
  assert.equal(islandAltText([1, 1], 1, 15), '2 bygg på øya: stabbur, stabbur. Stabbur under bygging, 15 av 60 min.');
});

// Placement

const key = (e) => `${e.q},${e.r}`;
const LAND_RING2 = ['-1,2', '1,1', '2,0', '2,-1', '2,-2', '0,-2', '-1,-1', '-2,0', '-2,1'];

test('place: fresh island puts the Stabbur site on the centre', () => {
  assert.deepEqual(place([], 1), [{ q: 0, r: 0, kind: 'land', water: null }]);
});

test('place: Stabbur only fills land from the centre outward, as Story 1.6 did', () => {
  const p = place([1, 1, 1], 1);
  assert.deepEqual(p.map(key), ['0,0', '-1,1', '0,1', '1,0']);
  const s = place(Array(15).fill(1), 1).map(key);
  assert.equal(s[0], '0,0');
  assert.deepEqual(new Set(s.slice(1, 7)), new Set(['1,-1', '1,0', '0,1', '-1,1', '-1,0', '0,-1']));
  assert.deepEqual(new Set(s.slice(7)), new Set(LAND_RING2));
  for (const bad of ['1,-2', '-2,2', '0,2', '2,1', '1,2']) assert.ok(!s.includes(bad), bad);
  // When land runs out, new ring-3 tiles are added.
  const more = place(Array(20).fill(1), 1);
  for (const e of more.slice(16)) {
    assert.equal((Math.abs(e.q) + Math.abs(e.r) + Math.abs(e.q + e.r)) / 2, 3);
    assert.equal(e.kind, 'land');
  }
});

test('place: waterside types go to shore, pier water and rock', () => {
  assert.deepEqual(place([2, 6, 5], 1), [
    { q: 0, r: 2, kind: 'shore', water: null },
    { q: 1, r: 2, kind: 'shore', water: [2, 1] },
    { q: 1, r: -2, kind: 'rock', water: null },
    { q: 0, r: 0, kind: 'land', water: null },
  ]);
  assert.deepEqual(place([6, 6], 2).slice(0, 2), [
    { q: 1, r: 2, kind: 'shore', water: [2, 1] },
    { q: 0, r: 2, kind: 'shore', water: [-1, 3] },
  ]);
  assert.deepEqual(place([6], 6)[1], { q: 0, r: 2, kind: 'shore', water: [-1, 3] });
});

test('place: the second of each falls back to land slots; a later Brygge finds free water', () => {
  const p = place([2, 2, 2, 5, 5], 6);
  assert.deepEqual(p.slice(0, 2).map(key), ['0,2', '1,2']);
  assert.equal(p[2].kind, 'land');
  assert.equal(p[3].kind, 'rock');
  assert.equal(p[4].kind, 'land');
  const site = p[5];
  assert.ok(site.water);
  const wk = site.water.join(',');
  assert.ok(!['land', 'shore', 'rock'].includes(ISLAND_KIND.get(wk)), wk);
  assert.ok(!p.some((e) => key(e) === wk));
  const [dq, dr] = [site.water[0] - site.q, site.water[1] - site.r];
  assert.equal((Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2, 1, 'water is a neighbour');
  assert.notEqual(dq, 0, 'water is a diagonal neighbour');
});

const ISLAND_KIND = new Map([
  ['0,0', 'land'], ['1,-1', 'land'], ['1,0', 'land'], ['0,1', 'land'], ['-1,1', 'land'], ['-1,0', 'land'], ['0,-1', 'land'],
  ['2,-2', 'land'], ['2,-1', 'land'], ['-2,1', 'land'], ['-1,-1', 'land'], ['1,-2', 'rock'], ['0,-2', 'land'],
  ['-2,2', 'shallow'], ['-1,2', 'land'], ['0,2', 'shore'], ['1,1', 'land'], ['2,0', 'land'], ['2,1', 'shallow'],
  ['1,2', 'shore'], ['-2,0', 'land'],
]);

function checkLayout(p, label) {
  const tiles = p.map(key);
  assert.equal(new Set(tiles).size, p.length, `${label}: distinct tiles`);
  assert.ok(!tiles.includes('2,1') && !tiles.includes('-2,2'), `${label}: shallow is never land`);
  const waters = p.filter((e) => e.water).map((e) => e.water.join(','));
  assert.equal(new Set(waters).size, waters.length, `${label}: distinct water keys`);
  for (const w of waters) assert.ok(!tiles.includes(w), `${label}: water ${w} is not a tile`);
  for (const e of p) {
    const k = ISLAND_KIND.get(key(e));
    assert.equal(e.kind, k ?? 'land', `${label}: kind of ${key(e)}`);
    if (e.water) {
      const [dq, dr] = [e.water[0] - e.q, e.water[1] - e.r];
      assert.equal((Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2, 1, `${label}: water next to ${key(e)}`);
      assert.notEqual(dq, 0, `${label}: the pier at ${key(e)} never reaches straight up or down`);
      assert.ok(!['land', 'shore', 'rock'].includes(ISLAND_KIND.get(e.water.join(','))), `${label}: water ${e.water}`);
    }
  }
}

test('place: 40 of each type and 40 mixed stay distinct and never build on water', () => {
  for (const t of [1, 2, 3, 4, 5, 6, 99]) {
    const p = place(Array(40).fill(t), t);
    assert.equal(p.length, 41);
    checkLayout(p, `type ${t}`);
    if (t === 6) assert.ok(p.every((e) => e.water), 'every Brygge has its water');
    else assert.ok(p.every((e) => e.water === null));
  }
  const mixed = Array.from({ length: 40 }, (_, i) => [6, 2, 5, 1, 6, 3, 4, 6, 2][i % 9]);
  const p = place(mixed, 6);
  assert.equal(p.length, 41);
  checkLayout(p, 'mixed');
});

test('place: prefix-stable when buildings finish and when the pick changes', () => {
  const f = [6, 2, 5, 1, 6, 3, 4, 6, 2, 5, 6, 1, 1, 6];
  for (const n of [0, 1, 5, f.length]) {
    const head = f.slice(0, n);
    const base = place(head, 1);
    assert.equal(base.length, n + 1);
    for (const x of [1, 2, 3, 4, 5, 6]) {
      for (const q of [1, 6]) assert.deepEqual(place([...head, x], q).slice(0, n), base.slice(0, n));
    }
    for (const pick of [2, 3, 4, 5, 6]) assert.deepEqual(place(head, pick).slice(0, n), base.slice(0, n));
  }
  assert.deepEqual(place(f, 6), place(f, 6));
});

// Markup

test('svg root: role img, labelled by its title, viewBox from the size', () => {
  const svg = islandSvg(data({ width: 1200, height: 700 }));
  assert.match(svg, /^<svg role="img" aria-labelledby="island-alt" viewBox="0 0 1200 700"><title id="island-alt">/);
  assert.equal(title(svg), 'Øya er tom. Stabbur under bygging, 0 av 60 min.');
});

test('first use: ghost and scaffold, no solid group, no seen/new arcs, track and tick present', () => {
  const svg = islandSvg(data());
  assert.match(svg, /<g class="ghost" fill="none" stroke="#e9e2cf" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7">/);
  assert.match(svg, /<g class="scaffold" stroke="#d8cfb8"/);
  assert.doesNotMatch(svg, /class="solid"|clipPath/);
  assert.deepEqual(circles(svg, 'ring-seen'), []);
  assert.deepEqual(circles(svg, 'ring-new'), []);
  assert.deepEqual(circles(svg, 'ring-pending'), []);
  assert.equal(circles(svg, 'ring-track').length, 1);
  assert.match(svg, /<line class="ring-tick"[^>]*stroke="#f4f1ea" stroke-width="3"/);
});

test('ring: radius 76 scene units, pathLength 100, rotated to 12 o clock, 13/9/3 strokes, non-scaling', () => {
  // width 560 (narrow) gives scale 1, so the radius is exactly 76.
  const svg = islandSvg(data({ width: 560, height: 440, minutes: 35, seen: { finishedCount: 0, minutes: 10 }, pendingMin: 25 }));
  const [track] = circles(svg, 'ring-track');
  const [seen] = circles(svg, 'ring-seen');
  const [gain] = circles(svg, 'ring-new');
  const [pending] = circles(svg, 'ring-pending');
  for (const c of [track, seen, gain, pending]) {
    assert.equal(attr(c, 'r'), '76');
    assert.equal(attr(c, 'pathLength'), '100');
    assert.equal(attr(c, 'vector-effect'), 'non-scaling-stroke');
    assert.match(attr(c, 'transform'), /^rotate\(-90 /);
  }
  assert.equal(attr(track, 'stroke-width'), '13');
  assert.equal(attr(track, 'stroke'), '#0f2638');
  assert.equal(attr(track, 'opacity'), '.55');
  assert.equal(attr(seen, 'stroke-width'), '9');
  assert.equal(attr(seen, 'stroke'), '#f4f1ea');
  assert.equal(attr(seen, 'stroke-dasharray'), '16.667 83.333');
  assert.equal(attr(seen, 'stroke-dashoffset'), '0');
  assert.equal(attr(gain, 'stroke-width'), '9');
  assert.equal(attr(gain, 'stroke'), '#e3b04b');
  assert.equal(attr(gain, 'stroke-linecap'), 'butt');
  assert.equal(attr(gain, 'stroke-dasharray'), '41.667 58.333');
  assert.equal(attr(gain, 'stroke-dashoffset'), '-16.667');
  assert.equal(attr(gain, 'class'), 'ring-new ring-gain');
  assert.equal(attr(pending, 'stroke-width'), '3');
  assert.equal(attr(pending, 'stroke-dasharray'), '41.667 58.333');
  assert.equal(attr(pending, 'stroke-dashoffset'), '-58.333');
  assert.match(svg, /<line class="ring-tick"[^>]*vector-effect="non-scaling-stroke"/);
  // Ring order: track, seen, new, pending.
  assert.ok(svg.indexOf(track) < svg.indexOf(seen) && svg.indexOf(seen) < svg.indexOf(gain) && svg.indexOf(gain) < svg.indexOf(pending));
});

test('ring radius scales with the scene: 76 × scale', () => {
  const svg = islandSvg(data({ width: 1536, height: 800 })); // wide: scale min(1.6, 1536/960) = 1.6
  assert.ok(Math.abs(Number(attr(circles(svg, 'ring-track')[0], 'r')) - 76 * 1.6) < 0.01);
  assert.match(svg, /<g transform="translate\(645\.12 464\) scale\(1\.6\)">/);
});

test('carry-over: newOn 15 gold from 0, no seen arc, alt text lists the finished stabbur', () => {
  const svg = islandSvg(data({ finished: [1], minutes: 15, seen: { finishedCount: 0, minutes: 50 } }));
  assert.deepEqual(circles(svg, 'ring-seen'), []);
  assert.equal(attr(circles(svg, 'ring-new')[0], 'stroke-dasharray'), '25 75');
  assert.equal(title(svg), '1 bygg på øya: stabbur. Stabbur under bygging, 15 av 60 min.');
  assert.equal((svg.match(/<g class="building" transform="translate\([^)]*\) scale\(1\.25\)">/g) ?? []).length, 1);
});

test('clip: the solid is clipped to exactly minutes / required of the analytic form height, from the bottom', () => {
  const b = formBounds(1);
  const svg = islandSvg(data({ minutes: 35, seen: { finishedCount: 0, minutes: 35 } }));
  const rect = svg.match(/<rect class="build-clip"[^>]*>/)[0];
  const h = Number(attr(rect, 'height'));
  const y = Number(attr(rect, 'y'));
  assert.ok(Math.abs(h - (b.height * 35) / 60) < 0.001);
  assert.ok(Math.abs(y + h - b.maxY) < 0.002);
  assert.match(svg, /<g class="solid" clip-path="url\(#island-clip\)">/);
});

test('formBounds is analytic and null for unknown types', () => {
  const b = formBounds(1);
  assert.equal(b.zMax, 41);
  assert.ok(b.height > 50 && b.height < 60);
  for (const t of [1, 2, 3, 4, 5, 6]) assert.ok(formBounds(t) && formBounds(t).height > 0, `type ${t}`);
  for (const t of [0, 7, 99, 2.5, '1', undefined]) assert.equal(formBounds(t), null);
});

test('under construction: build site lifted 14px over the tile-lift ellipse, lift class unless reduced motion', () => {
  const svg = islandSvg(data({ minutes: 25 }));
  const site = svg.match(/<g class="build-site lift" data-x="([^"]+)" data-y="([^"]+)" transform="translate\(([^ ]+) ([^)]+)\)">/);
  assert.ok(site);
  assert.equal(Number(site[4]), Number(site[2]) - 14);
  assert.match(svg, /<ellipse class="tile-lift"[^>]*fill="#0c2233" opacity=".35"\/><g class="build-site/);
  const rm = islandSvg(data({ minutes: 25, reducedMotion: true }));
  assert.doesNotMatch(rm, /build-site lift|ring-gain/);
  assert.match(rm, /<g class="build-site" data-x/);
  assert.match(rm, /class="ring-new" /);
});

test('the Stabbur solid uses only palette colours, no gradients or strokes', () => {
  const svg = islandSvg(data({ finished: [1] }));
  const building = svg.match(/<g class="building"[^>]*>(.*?)<\/g>/)[1];
  const fills = new Set([...building.matchAll(/fill="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(fills.size >= 3);
  for (const f of fills) assert.ok(PALETTE.has(f), f);
  assert.doesNotMatch(building, /stroke|Gradient/);
  assert.doesNotMatch(svg, /Gradient/);
});

test('unknown finished types draw no building, but keep their slot', () => {
  const svg = islandSvg(data({ finished: [99], minutes: 0, seen: { finishedCount: 1, minutes: 0 } }));
  assert.doesNotMatch(svg, /class="building"/);
});

test('slots run out: 20 finished all drawn on distinct tiles, extra land tiles added', () => {
  const finished = Array(20).fill(1);
  const svg = islandSvg(data({ finished, minutes: 5, seen: { finishedCount: 20, minutes: 5 } }));
  const spots = [...svg.matchAll(/<g class="building" transform="translate\(([^)]*)\)/g)].map((m) => m[1]);
  assert.equal(spots.length, 20);
  assert.equal(new Set(spots).size, 20);
  assert.equal((svg.match(/class="build-site/g) ?? []).length, 1);
  const small = islandSvg(data());
  assert.ok((svg.match(/stroke="#5f8f50"/g) ?? []).length > (small.match(/stroke="#5f8f50"/g) ?? []).length);
});

test('markup is not interactive and carries no inline styles', () => {
  for (const d of [data(), data({ finished: [1, 1], minutes: 35, pendingMin: 25 }), data({ reducedMotion: true })]) {
    const svg = islandSvg(d);
    assert.doesNotMatch(svg, /\son[a-z]+=/i);
    assert.doesNotMatch(svg, /tabindex|<a[\s>]|\sstyle=|<foreignObject|<script/i);
  }
});

test('alt text is escaped in the title', () => {
  assert.doesNotMatch(islandSvg(data()), /<title id="island-alt">[^<]*[<>&"][^<]*<\/title>/);
});

test('island.js imports only shared/ and core/buildings.js, and uses no chrome or Date.now()', () => {
  const source = readFileSync(ISLAND_JS, 'utf8');
  const specs = [...source.matchAll(/^import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.equal(specs.length, 2);
  assert.doesNotMatch(source, /\bimport\s*\(/);
  for (const s of specs) assert.ok(s === '../../core/buildings.js' || /^\.\.\/\.\.\/shared\/[A-Za-z]+\.js$/.test(s), s);
  const code = source.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\bchrome\b|Date\.now|addEventListener|innerHTML/);
});

// Story 3.1: all six forms on the island

const REQ = { 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 };
const buildings = (svg) => [...svg.matchAll(/<g class="building"[^>]*>(.*?)<\/g>/g)].map((m) => m[1]);
const isPier = (inner) => inner.includes('fill="#b9ae92"');

test('a build site for every type: ghost, solid clipped to minutes/required, scaffold, lifted tile', () => {
  for (const t of [1, 2, 3, 4, 5, 6]) {
    const minutes = REQ[t] / 3;
    const svg = islandSvg(data({ pick: t, minutes, seen: { finishedCount: 0, minutes } }));
    assert.match(svg, /<g class="ghost"/, `type ${t}`);
    assert.match(svg, /<g class="scaffold"/, `type ${t}`);
    assert.match(svg, /<ellipse class="tile-lift"[^>]*\/><g class="build-site lift"/, `type ${t}`);
    assert.match(svg, /<g class="solid" clip-path="url\(#island-clip\)">/, `type ${t}`);
    const h = Number(attr(svg.match(/<rect class="build-clip"[^>]*>/)[0], 'height'));
    assert.ok(Math.abs(h - (formBounds(t).height * minutes) / REQ[t]) < 0.001, `type ${t}: ${h}`);
    assert.equal((svg.match(/class="build-site/g) ?? []).length, 1);
    assert.equal(circles(svg, 'ring-track').length, 1);
    const rm = islandSvg(data({ pick: t, minutes, reducedMotion: true }));
    assert.doesNotMatch(rm, /build-site lift|class="lift|ring-gain/, `type ${t}`);
    assert.match(rm, /<g class="build-site" data-x/);
  }
});

test('six finished types: six building groups, palette fills only, no gradients or strokes', () => {
  const svg = islandSvg(data({ finished: [1, 2, 3, 4, 5, 6], pick: 5, minutes: 90, seen: { finishedCount: 6, minutes: 90 } }));
  const groups = buildings(svg);
  assert.equal(groups.length, 6);
  for (const inner of groups) {
    assert.doesNotMatch(inner, /stroke|Gradient/);
    for (const [, f] of inner.matchAll(/fill="([^"]+)"/g)) assert.ok(WORLD.has(f), f);
  }
  assert.doesNotMatch(svg, /Gradient/);
  assert.equal(groups.filter(isPier).length, 1);
  assert.equal(title(svg), '6 bygg på øya: stabbur, naust, våningshus, låve, fyr, brygge. Fyr under bygging, 90 av 300 min.');
});

const AX = (q, r) => [1.5 * 58 * q, Math.sqrt(3) * 58 * (r + q / 2) * 0.56];
const n1 = (n) => String(Number(n.toFixed(1)));
const n2 = (n) => String(Number(n.toFixed(2)));
// The build site's lifted tile is drawn in local coordinates (centre 0,0); blank it out (same length, so
// indices hold) before looking tiles up by position.
const maskSite = (svg) => {
  const from = svg.indexOf('class="build-site');
  if (from < 0) return svg;
  const to = svg.indexOf('</g></g></g>', svg.indexOf('<g class="scaffold"', from)) + 12;
  return svg.slice(0, from) + ' '.repeat(to - from) + svg.slice(to);
};
// Index of a tile in the markup: every tile's first polygon starts at its rightmost hex corner.
const tileAt = (svg, q, r) => {
  const [x, y] = AX(q, r);
  return maskSite(svg).indexOf(`points="${n1(x + 58)},${n1(y)} `);
};
const pierAt = (svg, e) => {
  const [x, y] = AX(e.q, e.r);
  const [wx, wy] = AX(...e.water);
  return svg.indexOf(`<g class="building" transform="translate(${n2((x + wx) / 2)} ${n2((y + wy) / 2)}) scale(1.25)">`);
};

test('pier depth: each pier comes right after the later of its two tiles, before every tile in front', () => {
  const svg3 = islandSvg(data({ finished: [6, 6, 6], minutes: 10 }));
  const third = place([6, 6, 6], 1)[2];
  assert.deepEqual([third.q, third.r, third.water], [-1, 1, [-2, 2]]);
  const at = pierAt(svg3, third);
  assert.ok(at > 0);
  assert.ok(tileAt(svg3, -1, 1) < at && tileAt(svg3, -2, 2) < at, 'after both its tiles');
  assert.ok(at < tileAt(svg3, -1, 2), 'before the tile [-1,2] in front');

  for (const finished of [[6, 6, 6], [6, 1, 6, 1, 1, 6], Array(20).fill(6), [2, 6, 5, 1, 6, 3, 4, 6]]) {
    const svg = islandSvg(data({ finished, minutes: 10 }));
    const p = place(finished, 1);
    const keys = new Set([...ISLAND_KIND.keys(), ...p.map(key), ...p.filter((e) => e.water).map((e) => e.water.join(','))]);
    const site = svg.indexOf('class="tile-lift"');
    for (const e of p.slice(0, finished.length).filter((x) => x.water)) {
      const at2 = pierAt(svg, e);
      assert.ok(at2 > 0, `pier ${key(e)}`);
      const yFront = Math.max(AX(e.q, e.r)[1], AX(...e.water)[1]);
      const yBack = Math.min(AX(e.q, e.r)[1], AX(...e.water)[1]);
      for (const k of keys) {
        const [q, r] = k.split(',').map(Number);
        const i = q === p.at(-1).q && r === p.at(-1).r ? site : tileAt(svg, q, r);
        assert.ok(i >= 0, `tile ${k}`);
        if (AX(q, r)[1] > yFront + 0.01) assert.ok(i > at2, `${k} in front of the pier at ${key(e)}`);
        if (AX(q, r)[1] < yBack - 0.01) assert.ok(i < at2, `${k} behind the pier at ${key(e)}`);
      }
      assert.ok(tileAt(svg, e.q, e.r) < at2 && tileAt(svg, ...e.water) < at2, `pier ${key(e)} after its tiles`);
    }
    // Each tile is drawn once: no stacked semi-transparent water.
    for (const k of keys) {
      const [q, r] = k.split(',').map(Number);
      const [x, y] = AX(q, r);
      assert.ok(maskSite(svg).split(`points="${n1(x + 58)},${n1(y)} `).length <= 3, `tile ${k} drawn once`);
    }
    const shallow = (svg.match(/fill="#4a98b8" opacity=".55"/g) ?? []).length;
    assert.equal(shallow, new Set(['-2,2', '2,1', ...p.filter((e) => e.water).map((e) => e.water.join(','))]).size);
  }
});

test('a Brygge build site stands midway to its water, turned by the dx·dy rule, with the ring on its centre', () => {
  for (const finished of [[], [1, 6, 2]]) {
    const minutes = 120;
    const svg = islandSvg(data({ finished, pick: 6, minutes, seen: { finishedCount: finished.length, minutes } }));
    const e = place(finished, 6).at(-1);
    const [x, y] = AX(e.q, e.r);
    const [wx, wy] = AX(...e.water);
    const [fx, fy] = [(wx - x) / 2, (wy - y) / 2];
    assert.equal((svg.match(/class="build-site/g) ?? []).length, 1);
    assert.equal((svg.match(/class="build-site lift"/g) ?? []).length, 1);
    const group = svg.slice(svg.indexOf('class="build-site'));
    assert.match(group, new RegExp(`^class="build-site lift" data-x="${n2(x)}" data-y="${n2(y)}" transform="translate\\(${n2(x)} ${n2(y - 14)}\\)"`));
    const inner = group.match(/<g transform="translate\(([^ ]+) ([^)]+)\) scale\(1\.25\)">/);
    assert.ok(Math.abs(Number(inner[1]) - fx) < 0.01 && Math.abs(Number(inner[2]) - fy) < 0.01, `offset ${inner[1]},${inner[2]}`);
    const solid = group.match(/<g class="solid"[^>]*>(.*?)<\/g>/)[1];
    const pts = solid.match(/points="([^"]+)" fill="#b9ae92"/)[1].split(' ').map((q) => q.split(',').map(Number));
    const lean = Math.sign((pts[1][0] - pts[0][0]) * (pts[1][1] - pts[0][1]));
    assert.equal(lean, (wx - x) * (wy - y) > 0 ? 1 : -1);
    // The site is drawn after its water tile, and the island has no other pier for it.
    assert.ok(tileAt(svg, ...e.water) < svg.indexOf('class="tile-lift"'));
    // Ring centre (1440×800: ox 604.8, oy 464, scale 1.5).
    const b = formBounds(6);
    const track = circles(svg, 'ring-track')[0];
    assert.ok(Math.abs(Number(attr(track, 'cx')) - (604.8 + 1.5 * (x + fx))) < 0.01, 'ring cx');
    const cy = 464 + 1.5 * (y + fy - 14 + 1.25 * ((b.minY + b.maxY) / 2) + 8);
    assert.ok(Math.abs(Number(attr(track, 'cy')) - cy) < 0.01, 'ring cy');
  }
});

test('island scaffolding: posts at each type\'s SCAFFOLD footprint (Brygge turned with its pier)', () => {
  const SCAFFOLD = { 1: { w: 13, d: 12 }, 2: { w: 26, d: 15 }, 3: { w: 19, d: 12 }, 4: { w: 24, d: 17 }, 5: { w: 10, d: 10 }, 6: { w: 23, d: 8 } };
  const P = (x, y, z) => [(x - y) * 0.82, (x + y) * 0.47 - z];
  for (const t of [1, 2, 3, 4, 5, 6]) {
    const svg = islandSvg(data({ pick: t, minutes: REQ[t] / 4 }));
    const e = place([], t)[0];
    let swap = false;
    if (e.water) {
      const [x, y] = AX(e.q, e.r);
      const [wx, wy] = AX(...e.water);
      swap = !((wx - x) * (wy - y) > 0);
    }
    const at = (x, y, z) => (swap ? P(y, x, z) : P(x, y, z));
    const { w: W, d: D } = SCAFFOLD[t];
    const lines = [...svg.match(/<g class="scaffold"[^>]*>(.*?)<\/g>/)[1].matchAll(/<line ([^>]*)\/>/g)].map((m) => m[0]);
    const expected = [at(-W, D, 0), at(W, D, 0), at(W, -D, 0)];
    lines.slice(0, 3).forEach((l, i) => {
      assert.ok(Math.abs(Number(attr(l, 'x1')) - expected[i][0]) < 0.05, `type ${t} post ${i} x`);
      assert.ok(Math.abs(Number(attr(l, 'y1')) - expected[i][1]) < 0.05, `type ${t} post ${i} y`);
    });
  }
});

test('each pier sits midway to its water tile, along world x when the screen dx·dy > 0, else along world y', () => {
  const axial = (q, r) => [1.5 * 58 * q, Math.sqrt(3) * 58 * (r + q / 2) * 0.56];
  const finished = Array(40).fill(6);
  const p = place(finished, 1);
  const svg = islandSvg(data({ finished, minutes: 5, width: 560, height: 440 }));
  const piers = [...svg.matchAll(/<g class="building" transform="translate\(([^ ]+) ([^)]+)\) scale\(1\.25\)">(.*?)<\/g>/g)];
  assert.equal(piers.length, 40);
  const signs = new Set();
  for (const e of p.slice(0, 40)) {
    const [x, y] = axial(e.q, e.r);
    const [wx, wy] = axial(...e.water);
    const [mx, my] = [(x + wx) / 2, (y + wy) / 2];
    const m = piers.find((g) => Math.abs(Number(g[1]) - mx) < 0.01 && Math.abs(Number(g[2]) - my) < 0.01);
    assert.ok(m, `pier for ${e.q},${e.r}`);
    // The deck top face (#b9ae92): its first edge runs along the deck's long axis.
    const pts = m[3].match(/points="([^"]+)" fill="#b9ae92"/)[1].split(' ').map((q) => q.split(',').map(Number));
    const lean = Math.sign((pts[1][0] - pts[0][0]) * (pts[1][1] - pts[0][1]));
    const expected = (wx - x) * (wy - y) > 0 ? 1 : -1;
    assert.equal(lean, expected, `pier at ${e.q},${e.r} toward ${e.water}`);
    signs.add(lean);
  }
  assert.deepEqual(signs, new Set([1, -1]), 'both orientations occur');
});

test('trees stand only on unused TREES land that is not the site', () => {
  const trees = (svg) => (svg.match(/fill="#2f5e3a"/g) ?? []).length;
  assert.equal(trees(islandSvg(data())), 18);
  // 12 Stabbur use [2,0] and [2,-2]; the site is [0,-2]: three tree tiles remain.
  assert.equal(trees(islandSvg(data({ finished: Array(12).fill(1), minutes: 5 }))), 9);
  assert.equal(key(place(Array(12).fill(1), 1)[12]), '0,-2');
  assert.equal(trees(islandSvg(data({ finished: Array(16).fill(1), minutes: 5 }))), 0);
  // A finished Brygge's own land tile gets no trees: six Brygge put the 5th on the tree tile [2,0].
  assert.equal(key(place(Array(6).fill(6), 1)[4]), '2,0');
  assert.equal(trees(islandSvg(data({ finished: Array(6).fill(6), minutes: 5 }))), 15);
});

test('placed buildings are drawn on their place() tiles', () => {
  const finished = [2, 6, 5, 1, 3, 4];
  const svg = islandSvg(data({ finished, pick: 1, width: 560, height: 440 }));
  const spots = [...svg.matchAll(/<g class="building" transform="translate\(([^ ]+) ([^)]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(spots.length, 6);
  const axial = (q, r) => [1.5 * 58 * q, Math.sqrt(3) * 58 * (r + q / 2) * 0.56];
  const p = place(finished, 1);
  for (const [i, t] of finished.entries()) {
    let [x, y] = axial(p[i].q, p[i].r);
    if (t === 6) {
      const [wx, wy] = axial(...p[i].water);
      [x, y] = [(x + wx) / 2, (y + wy) / 2];
    }
    assert.ok(spots.some(([sx, sy]) => Math.abs(sx - x) < 0.01 && Math.abs(sy - y) < 0.01), `type ${t}`);
  }
});

test('buildingThumbnail: the finished form only, fitted viewBox, sized, hidden, no ids', () => {
  for (const t of [1, 2, 3, 4, 5, 6]) {
    const svg = buildingThumbnail(t);
    assert.match(svg, /^<svg [^>]*>.*<\/svg>$/);
    assert.equal(attr(svg, 'width'), '56');
    assert.equal(attr(svg, 'height'), '56');
    assert.equal(attr(svg, 'aria-hidden'), 'true');
    assert.equal(attr(svg, 'focusable'), 'false');
    assert.doesNotMatch(svg, /\sid=|ghost|scaffold|clip|<g/);
    const b = formBounds(t);
    const [x, y, w, h] = attr(svg, 'viewBox').split(' ').map(Number);
    assert.ok(x < b.minX && y < b.minY && x + w > b.maxX && y + h > b.maxY);
    assert.ok(x > b.minX - 5 && y > b.minY - 5);
    // The island draws the same polygons. The first Brygge pier is turned toward its water tile (planes with
    // world x and y swapped), so the Brygge thumbnail is compared with the overlay copy instead (overlay.test.js).
    const island = islandSvg(data({ finished: [t], minutes: 1 }));
    const inner = svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    assert.ok(buildings(island).includes(inner) || t === 6, `type ${t}`);
  }
  assert.equal(attr(buildingThumbnail(3, 40), 'width'), '40');
  for (const t of [0, 7, 99, undefined]) assert.equal(buildingThumbnail(t), '');
});

// animateIsland

function el(attrs) {
  const e = {
    style: {},
    flushes: [],
    getAttribute: (n) => attrs[n] ?? null,
    getBoundingClientRect() {
      e.flushes.push({ ...e.style });
      return {};
    },
  };
  return e;
}

test('animateIsland: lift from the tile position, gold arc from gainFrom, one flush, then finals', () => {
  const site = el({ 'data-x': '10', 'data-y': '20' });
  const gain = el({ 'data-len': '41.667' });
  const root = { querySelector: (s) => ({ '.lift': site, '.ring-gain': gain })[s] ?? null };
  animateIsland(root, { lift: true, gainFrom: 0 });
  assert.deepEqual(site.flushes, [{ transition: 'none', transform: 'translate(10px, 20px)' }]);
  assert.equal(site.style.transform, 'translate(10px, 6px)');
  assert.equal(site.style.transition, '');
  assert.deepEqual(gain.flushes, [{ transition: 'none', strokeDasharray: '0 100' }]);
  assert.equal(gain.style.strokeDasharray, '41.667 58.333');
});

test('animateIsland: nothing requested touches nothing', () => {
  const site = el({ 'data-x': '1', 'data-y': '2' });
  const root = { querySelector: () => site };
  animateIsland(root, {});
  assert.deepEqual(site.style, {});
  assert.doesNotThrow(() => animateIsland(null, { lift: true }));
});

// Story 3.3: gold outlines on buildings finished since the visit baseline, and the new-finish ring rule.

const outlines = (svg) => [...svg.matchAll(/<ellipse class="finished-outline"[^>]*>/g)].map((m) => m[0]);

test('progressParts: after new finishes every minute is new (seenOn 0), otherwise unchanged', () => {
  // seen.minutes above the new finish's requirement: the old rule gave newOn 1 (60 + 120 + 15 − 60 − 134).
  assert.deepEqual(progressParts({ finished: [1, 2], pick: 2, minutes: 15, seen: { finishedCount: 1, minutes: 134 } }), {
    req: 120, seenOn: 0, newOn: 15, pendingOn: 0,
  });
  // Exact finish: 0 minutes after new finishes gives an empty ring.
  assert.deepEqual(progressParts({ finished: [1, 2], pick: 2, minutes: 0, seen: { finishedCount: 1, minutes: 110 } }), {
    req: 120, seenOn: 0, newOn: 0, pendingOn: 0,
  });
  assert.deepEqual(progressParts({ finished: [1], pick: 1, minutes: 30, seen: { finishedCount: 0, minutes: 55 } }), {
    req: 60, seenOn: 0, newOn: 30, pendingOn: 0,
  });
  assert.deepEqual(progressParts({ finished: [1, 1], pick: 1, minutes: 15, seen: { finishedCount: 0, minutes: 50 } }), {
    req: 60, seenOn: 0, newOn: 15, pendingOn: 0,
  });
  // A missing seen counts as 0 finished.
  assert.equal(progressParts({ finished: [2], pick: 2, minutes: 15 }).newOn, 15);
  // No new finishes: the Epic 1 rule.
  assert.deepEqual(progressParts({ finished: [1], pick: 1, minutes: 35, seen: { finishedCount: 1, minutes: 10 } }), {
    req: 60, seenOn: 10, newOn: 25, pendingOn: 0,
  });
  assert.deepEqual(progressParts({ finished: [1], pick: 1, minutes: 35, seen: { finishedCount: 2, minutes: 10 } }), {
    req: 60, seenOn: 10, newOn: 25, pendingOn: 0,
  });
});

test('outlines: one per building at index ≥ seen.finishedCount, 3px gold, non-scaling, no fill', () => {
  const finished = [1, 1, 3, 4];
  const svg = islandSvg(data({ finished, pick: 1, minutes: 10, seen: { finishedCount: 2, minutes: 0 } }));
  const list = outlines(svg);
  assert.equal(list.length, 2);
  for (const tag of list) {
    assert.equal(attr(tag, 'fill'), 'none');
    assert.equal(attr(tag, 'stroke'), '#e3b04b');
    assert.equal(attr(tag, 'stroke-width'), '3');
    assert.equal(attr(tag, 'vector-effect'), 'non-scaling-stroke');
    assert.doesNotMatch(tag, /class="[^"]*(lift|gain)/);
  }
  // Indexes 2 and 3: centred on those buildings' place() tiles, each right before its building.
  const placed = place(finished, 1);
  const R = 58;
  const SQ = 0.56;
  const centre = ({ q, r }) => [1.5 * R * q, Math.sqrt(3) * R * (r + q / 2) * SQ];
  const centres = list.map((tag) => [Number(attr(tag, 'cx')), Number(attr(tag, 'cy'))]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const expected = [placed[2], placed[3]].map(centre).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (let i = 0; i < 2; i += 1) {
    assert.ok(Math.abs(centres[i][0] - expected[i][0]) < 0.01 && Math.abs(centres[i][1] - expected[i][1]) < 0.01);
  }
  for (const m of svg.matchAll(/<ellipse class="finished-outline"[^>]*>/g)) {
    assert.match(svg.slice(m.index + m[0].length), /^<g class="building"/);
  }
});

test('outlines: none when seen ≥ finished.length, all when seen is missing; same under reduced motion', () => {
  assert.equal(outlines(islandSvg(data({ finished: [1, 1, 1, 1], seen: { finishedCount: 4, minutes: 0 } }))).length, 0);
  assert.equal(outlines(islandSvg(data({ finished: [1, 1, 1, 1], seen: { finishedCount: 6, minutes: 0 } }))).length, 0);
  assert.equal(outlines(islandSvg(data({ finished: [1, 2], seen: undefined }))).length, 2);
  assert.equal(outlines(islandSvg(data({ finished: [] }))).length, 0);
  const d = { finished: [1, 2, 5], pick: 3, minutes: 20, seen: { finishedCount: 1, minutes: 0 } };
  assert.deepEqual(outlines(islandSvg(data({ ...d, reducedMotion: true }))), outlines(islandSvg(data(d))));
});

test('outlines: a new Brygge is outlined around its pier, drawn right before the pier', () => {
  const svg = islandSvg(data({ finished: [6], pick: 1, minutes: 0, seen: { finishedCount: 0, minutes: 0 } }));
  const list = outlines(svg);
  assert.equal(list.length, 1);
  const [p] = place([6], 1);
  const R = 58;
  const SQ = 0.56;
  const axial = (q, r) => [1.5 * R * q, Math.sqrt(3) * R * (r + q / 2) * SQ];
  const [x, y] = axial(p.q, p.r);
  const [wx, wy] = axial(...p.water);
  assert.ok(Math.abs(Number(attr(list[0], 'cx')) - (x + wx) / 2) < 0.01);
  assert.ok(Math.abs(Number(attr(list[0], 'cy')) - (y + wy) / 2) < 0.01);
  const at = svg.indexOf(list[0]) + list[0].length;
  assert.match(svg.slice(at), /^<g class="building"/);
});

test('AC: idle, finished [1,1], 15 min, seen {0, 50}: two outlines and the ring gold is all 15 minutes', () => {
  const svg = islandSvg(data({ finished: [1, 1], pick: 1, minutes: 15, seen: { finishedCount: 0, minutes: 50 } }));
  assert.equal(outlines(svg).length, 2);
  assert.deepEqual(circles(svg, 'ring-seen'), []);
  assert.equal(attr(circles(svg, 'ring-new')[0], 'stroke-dasharray'), '25 75');
});

test('Story 4.4: growPending also builds the pending minutes, capped at full height and never finished', () => {
  const clipHeight = (svg) => Number(attr(svg.match(/<rect class="build-clip"[^>]*>/)[0], 'height'));
  const full = formBounds(1).height;
  // Byen (default): only the stored minutes are built; the pending arc does not add height.
  const byen = islandSvg(data({ minutes: 15, pendingMin: 6 }));
  assert.ok(Math.abs(clipHeight(byen) - (full * 15) / 60) < 0.001);
  // The full-screen window: 15 stored + 6 elapsed = 21 of 60.
  const live = islandSvg(data({ minutes: 15, pendingMin: 6, growPending: true }));
  assert.ok(Math.abs(clipHeight(live) - (full * 21) / 60) < 0.001);
  assert.equal(circles(live, 'ring-pending').length, 1);
  // Nothing stored yet: the elapsed minutes alone start the solid.
  assert.ok(Math.abs(clipHeight(islandSvg(data({ pendingMin: 30, growPending: true }))) - full / 2) < 0.001);
  // Pending covering the requirement: full height, still under construction (ghost, scaffold, no building).
  const capped = islandSvg(data({ minutes: 50, pendingMin: 25, growPending: true }));
  assert.ok(Math.abs(clipHeight(capped) - full) < 0.001);
  assert.match(capped, /<g class="scaffold"/);
  assert.match(capped, /<g class="ghost"/);
  assert.equal(buildings(capped).length, 0);
  assert.match(title(capped), /Stabbur under bygging, 50 av 60 min\./);
});
