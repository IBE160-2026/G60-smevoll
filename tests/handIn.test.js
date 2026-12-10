// Story 5.4: the hand-in documents stay consistent with the code and with each other.
// Reads files only (no Chrome): the manual test plan's coverage tables and SM-1 results table,
// the test blocklist, the README and the manifest version that the v1 tag is named after.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMA_VERSION } from '../extension/core/state.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');

const PLAN = read('test-setup/manual-test-plan.md');
const BLOCKLIST = read('test-setup/test-blocklist.md');
const README = read('README.md');
const MANIFEST = JSON.parse(read('extension/manifest.json'));

// NFR-6: these FRs are checked by hand, the others by unit tests.
const MANUAL_FRS = [1, 2, 3, 5, 8, 9, 10, 11, 12, 13];
const UNIT_FRS = [4, 6, 7, 14, 15, 16, 17, 18, 19, 20, 21, 22];

const CASE_ID = /MT-\d+\.\d+-\d+/g;
// FR ids on a line, not NFR ids (NFR-4 must not count as FR-4).
const frsOn = (line) => new Set([...line.matchAll(/(?<![A-Z])FR-(\d+)\b/g)].map((m) => Number(m[1])));

// The body of a «## heading» section up to the next «## » heading.
function section(text, heading) {
  const start = text.indexOf(`\n## ${heading}\n`);
  assert.notEqual(start, -1, `section «${heading}» is missing`);
  const rest = text.slice(start + heading.length + 5);
  const end = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

// Table rows of a section whose first cell is FR-n: Map(n → the row's cells).
function frRows(body) {
  const rows = new Map();
  for (const line of body.split('\n')) {
    const m = line.match(/^\| FR-(\d+) \|(.*)\|$/);
    if (!m) continue;
    assert.ok(!rows.has(Number(m[1])), `FR-${m[1]} is listed twice`);
    rows.set(Number(m[1]), m[2].split('|').map((cell) => cell.trim()));
  }
  return rows;
}

// Every case heading in plan order, with the FRs on its «Krav» line.
function cases() {
  const list = [];
  let current = null;
  for (const line of PLAN.split('\n')) {
    const heading = line.match(/^### (MT-\d+\.\d+-\d+) — /);
    if (heading) {
      current = { id: heading[1], frs: new Set() };
      list.push(current);
    } else if (/^#{2,3} /.test(line)) {
      current = null; // a section or other heading ends the case
    } else if (current && line.startsWith('- **Krav:**')) {
      current.frs = frsOn(line);
    }
  }
  return list;
}

test('the plan has unique case ids, each with a «Krav» line', () => {
  const list = cases();
  assert.ok(list.length > 100);
  assert.equal(new Set(list.map((c) => c.id)).size, list.length, 'duplicate case id');
  const ids = new Set(list.map((c) => c.id));
  for (const id of ['MT-5.4-01', 'MT-5.4-02', 'MT-5.4-03', 'MT-5.4-04']) assert.ok(ids.has(id), id);
  for (const c of list) {
    const block = PLAN.slice(PLAN.indexOf(`### ${c.id} — `)).split(/\n#{2,3} /)[0];
    assert.match(block, /^- \*\*Krav:\*\*/m, `${c.id} has no Krav line`);
    assert.match(block, /^- \*\*Steg:\*\*/m, `${c.id} has no steps`);
    assert.match(block, /^- \*\*Forventet resultat:\*\*/m, `${c.id} has no expected result`);
  }
});

test('manual coverage: each manual FR has cases, and the table matches the cases\' «Krav» lines', () => {
  const rows = frRows(section(PLAN, 'Dekning: manuelle tester (NFR-6)'));
  assert.deepEqual([...rows.keys()], MANUAL_FRS);
  const list = cases();
  for (const fr of MANUAL_FRS) {
    const listed = rows.get(fr).at(-1).match(CASE_ID) ?? [];
    assert.ok(listed.length > 0, `FR-${fr} has no case`);
    const expected = list.filter((c) => c.frs.has(fr)).map((c) => c.id);
    assert.deepEqual(listed, expected, `FR-${fr}: the table must list exactly the cases whose Krav names it`);
  }
});

test('unit coverage: each unit-tested FR lists existing test files', () => {
  const rows = frRows(section(PLAN, 'Dekning: enhetstester (NFR-6)'));
  assert.deepEqual([...rows.keys()], UNIT_FRS);
  for (const fr of UNIT_FRS) {
    const files = [...rows.get(fr).at(-1).matchAll(/`(tests\/[\w.]+\.test\.js)`/g)].map((m) => m[1]);
    assert.ok(files.length > 0, `FR-${fr} has no test file`);
    for (const file of files) assert.ok(existsSync(join(ROOT, file)), `FR-${fr}: ${file} does not exist`);
  }
});

test('SM-1 results table has one row per case, in plan order', () => {
  const body = section(PLAN, 'Resultater (SM-1)');
  assert.match(body, /\| Test \| Resultat \| Dato \| Chrome-versjon \| Tester \| Kommentar \|/);
  const rows = body.split('\n').filter((line) => /^\| MT-/.test(line)).map((line) => line.match(CASE_ID)[0]);
  assert.deepEqual(rows, cases().map((c) => c.id));
});

test('version: manifest 1.0.0 and the README names the tag v + manifest.version', () => {
  assert.equal(MANIFEST.version, '1.0.0');
  const tag = `v${MANIFEST.version}`;
  assert.ok(README.includes(`git tag -a ${tag} `), 'README has the tag command');
  assert.ok(README.includes(`git push origin ${tag}`), 'README has the push command');
  assert.ok(README.includes(`(SCHEMA_VERSION ${SCHEMA_VERSION})`), 'the tag message names the current SCHEMA_VERSION');
  assert.ok(README.includes(`(nå \`${SCHEMA_VERSION}\`)`), 'README notes the current SCHEMA_VERSION');
  assert.ok(README.includes('core/migrate.js'), 'README has the AD-6 reminder');
});

// Hostname-like tokens: URL hosts, and backticked names ending in a common TLD (so code paths such as
// `progress.real.minutes` and file names are not taken for domains).
const TLD = /\.(com|org|net|no|be|io|dev|app|se|dk|fi|uk|de|eu|tv|me|co|info|edu|gov)$/;
function planHosts() {
  const hosts = new Set();
  for (const m of PLAN.matchAll(/https?:\/\/([^/\s`)]+)/g)) hosts.add(m[1].toLowerCase());
  for (const m of PLAN.matchAll(/`([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})`/g)) {
    if (TLD.test(m[1])) hosts.add(m[1]);
  }
  return hosts;
}

// First cells of the blocklist's two tables («Sidene» and «Midlertidige oppføringer»): Map(domain → row cells).
function blocklistRows() {
  const rows = new Map();
  for (const line of BLOCKLIST.split('\n')) {
    const m = line.match(/^\| `([a-z0-9.-]+)` \|(.*)\|$/);
    if (m) rows.set(m[1], m[2].split('|').map((cell) => cell.trim()));
  }
  return rows;
}

test('the test blocklist names every domain the plan uses', () => {
  const listed = blocklistRows();
  for (const host of planHosts()) {
    const bare = host.replace(/^www\./, '');
    assert.ok(listed.has(host) || listed.has(bare), `${host} is not in a table of test-blocklist.md`);
  }
  for (const entry of ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com', 'm.youtube.com', 'wikipedia.org']) {
    assert.ok(listed.has(entry), entry);
  }
});

test('the temporary blocklist entries name cases that exist and use that domain', () => {
  const temporary = BLOCKLIST.slice(BLOCKLIST.indexOf('## Midlertidige oppføringer'));
  const ids = new Set(cases().map((c) => c.id));
  let rows = 0;
  for (const line of temporary.split('\n')) {
    const m = line.match(/^\| `([a-z0-9.-]+)` \| (MT-[\d.-]+(?:, MT-[\d.-]+)*) \|/);
    if (!m) continue;
    rows += 1;
    for (const id of m[2].split(', ')) {
      assert.ok(ids.has(id), `${id} (for ${m[1]}) is not a case in the plan`);
    }
    const block = PLAN.slice(PLAN.indexOf(`### ${m[2].split(', ')[0]} — `)).split(/\n#{2,3} /)[0].toLowerCase();
    assert.ok(block.includes(m[1]), `${m[2]} does not use ${m[1]}`);
  }
  assert.ok(rows >= 4);
});

test('README covers the hand-in topics in bokmål', () => {
  for (const phrase of [
    'Chrome', '158', 'Node.js 26 LTS', 'chrome://extensions', 'Developer mode', 'Load unpacked', '`extension/`',
    'fest **Focus App**', 'Inkognito støttes ikke', 'npm test', '«Innstillinger»', '«For presentasjon»', '«Demomodus»',
    'test-setup/manual-test-plan.md', 'test-setup/test-blocklist.md', 'ingen nøkler, kontoer, server eller betalt tjeneste',
    'Ingenting om nettlesingen din lagres',
  ]) {
    assert.ok(README.includes(phrase), `README lacks «${phrase}»`);
  }
});
