// Enforces the dependency table from ARCHITECTURE-SPINE.md for every .js file in extension/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, relative, posix, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');

const PAGES_CORE_ALLOWED = new Set([
  'core/buildings.js',
  'core/blocklist.js',
  'core/streak.js',
  'core/time.js',
]);

// Static imports, side-effect imports, re-exports and dynamic import('…').
const SPECIFIER_PATTERNS = [
  /\bimport\s*[^'"`;()]*?\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s*[^'"`;()]*?\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export function extractSpecifiers(source) {
  const code = stripComments(source);
  const found = [];
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of code.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

// file: path relative to extension/, POSIX separators. Returns null if allowed, else a reason.
export function checkImport(file, specifier) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
    return 'bare or absolute specifier';
  }
  const target = posix.normalize(posix.join(posix.dirname(file), specifier));
  if (target.startsWith('../')) return 'resolves outside extension/';
  const top = file.split('/')[0];
  const targetTop = target.split('/')[0];

  if (top === 'overlay') return 'overlay/ may import nothing';
  if (top === 'shared') return 'shared/ may import nothing';
  if (top === 'core') return targetTop === 'core' ? null : 'core/ may import core/ only';
  if (top === 'shell') {
    return ['core', 'shell', 'shared'].includes(targetTop)
      ? null
      : 'shell/ may import core/, shared/ and shell/ only';
  }
  if (top === 'pages') {
    if (targetTop === 'shared') return null;
    if (target.startsWith('pages/shared/')) return null;
    if (PAGES_CORE_ALLOWED.has(target)) return null;
    const ownFolder = file.split('/').slice(0, 2).join('/') + '/';
    if (file.split('/').length > 2 && target.startsWith(ownFolder)) return null;
    return 'pages/ may import shared/, pages/shared/, its own folder and core/buildings|blocklist|streak|time.js only';
  }
  return `no dependency rule for ${top}/`;
}

function listJsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

test('every import in extension/ follows the dependency table', () => {
  const violations = [];
  for (const full of listJsFiles(ROOT)) {
    const file = relative(ROOT, full).split(sep).join('/');
    for (const specifier of extractSpecifiers(readFileSync(full, 'utf8'))) {
      const reason = checkImport(file, specifier);
      if (reason) violations.push(`${file} imports '${specifier}': ${reason}`);
    }
  }
  assert.deepEqual(violations, []);
});

test('the checker flags synthetic violations', () => {
  const bad = [
    ['shared/x.js', '../core/state.js'],
    ['shared/x.js', './messages.js'],
    ['core/x.js', '../shared/messages.js'],
    ['core/x.js', '../shell/effects.js'],
    ['pages/app/app.js', '../../core/reduce.js'],
    ['pages/app/app.js', '../../core/state.js'],
    ['pages/app/app.js', '../../shell/effects.js'],
    ['pages/app/app.js', '../fullscreen/fullscreen.js'],
    ['shell/background.js', '../pages/app/app.js'],
    ['shell/background.js', 'lodash'],
    ['core/x.js', 'node:fs'],
    ['overlay/overlay.js', '../shared/messages.js'],
    ['overlay/overlay.js', './helper.js'],
    ['core/x.js', '../../outside.js'],
  ];
  for (const [file, specifier] of bad) {
    assert.ok(checkImport(file, specifier), `${file} → ${specifier} should be a violation`);
  }
});

test('the checker allows legal imports', () => {
  const good = [
    ['core/reduce.js', './state.js'],
    ['shell/background.js', './effects.js'],
    ['shell/storage.js', '../core/state.js'],
    ['shell/storage.js', '../shared/storageKeys.js'],
    ['pages/app/app.js', '../../shared/messages.js'],
    ['pages/app/app.js', '../shared/island.js'],
    ['pages/app/app.js', './byen.js'],
    ['pages/app/app.js', '../../core/buildings.js'],
    ['pages/app/app.js', '../../core/blocklist.js'],
    ['pages/app/app.js', '../../core/streak.js'],
    ['pages/app/app.js', '../../core/time.js'],
    ['pages/shared/island.js', '../../core/buildings.js'],
  ];
  for (const [file, specifier] of good) {
    assert.equal(checkImport(file, specifier), null, `${file} → ${specifier} should be allowed`);
  }
});

test('the extractor finds every import form', () => {
  const source = [
    "import { a } from './a.js';",
    "import * as b from \"./b.js\";",
    "import c, { d } from './c.js';",
    "import './side.js';",
    "export { e } from './e.js';",
    "export * from './f.js';",
    "const g = await import('./g.js');",
    "import {\n  h,\n  i,\n} from './h.js';",
    "import{j}from'./j.js';",
    "export*from'./k.js';",
    "export{l}from'./l.js';",
    'const m = await import(`../core/reduce.js`);',
    "// import { x } from './commented.js';",
  ].join('\n');
  assert.deepEqual(
    extractSpecifiers(source).sort(),
    [
      '../core/reduce.js', './a.js', './b.js', './c.js', './e.js', './f.js', './g.js',
      './h.js', './j.js', './k.js', './l.js', './side.js',
    ],
  );
});
