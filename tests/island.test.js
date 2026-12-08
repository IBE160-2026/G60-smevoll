// Story 1.6: the pure island renderer (pages/shared/island.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  newMinutes,
  progressParts,
  slotsFor,
  formBounds,
  islandAltText,
  islandSvg,
  animateIsland,
} from '../extension/pages/shared/island.js';

const ISLAND_JS = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'shared', 'island.js');
const PALETTE = new Set(['#b23a2c', '#8e2d22', '#3a3634', '#2b2827']);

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

test('slotsFor: land only, centre outward, fixed order, distinct', () => {
  const s = slotsFor(16);
  assert.deepEqual(s[0], [0, 0]);
  const ring1 = new Set(['1,-1', '1,0', '0,1', '-1,1', '-1,0', '0,-1']);
  assert.deepEqual(new Set(s.slice(1, 7).map((x) => x.join(','))), ring1);
  for (const [q, r] of s.slice(7)) assert.equal((Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2, 2);
  for (const bad of ['1,-2', '-2,2', '0,2', '2,1', '1,2']) assert.ok(!s.some((x) => x.join(',') === bad), bad);
  assert.deepEqual(slotsFor(16), s);
});

test('slotsFor: when land runs out, new tiles are added ring by ring, never [2,1]', () => {
  const s = slotsFor(21);
  assert.equal(s.length, 21);
  assert.equal(new Set(s.map((x) => x.join(','))).size, 21);
  assert.ok(!s.some((x) => x.join(',') === '2,1'));
  assert.ok(!s.some((x) => x.join(',') === '1,2'));
  for (const [q, r] of s.slice(16)) assert.equal((Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2, 3);
  assert.equal(slotsFor(40).length, 40);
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
  assert.equal(formBounds(2), null);
  assert.equal(formBounds(99), null);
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
  const svg = islandSvg(data({ finished: [2], minutes: 0, seen: { finishedCount: 1, minutes: 0 } }));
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
