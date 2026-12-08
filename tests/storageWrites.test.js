// AD-1: only shell/ writes storage. Views (pages/, overlay/) never call set/remove/clear.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');
const WRITE = /storage\s*\.\s*(local|session|sync)\s*\.\s*(set|remove|clear)\b/;

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test('no file under pages/ or overlay/ writes chrome.storage', () => {
  const offenders = [];
  for (const folder of ['pages', 'overlay']) {
    for (const full of listFiles(join(ROOT, folder))) {
      const lines = readFileSync(full, 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (WRITE.test(line)) offenders.push(`${relative(ROOT, full).split(sep).join('/')}:${i + 1}`);
      });
    }
  }
  assert.deepEqual(offenders, []);
});

test('the pattern catches writes and ignores reads', () => {
  assert.ok(WRITE.test('chrome.storage.local.set({})'));
  assert.ok(WRITE.test('await chrome.storage.session.remove("x")'));
  assert.ok(WRITE.test('chrome.storage.sync.clear()'));
  assert.ok(!WRITE.test('chrome.storage.local.get(null)'));
  assert.ok(!WRITE.test('chrome.storage.onChanged.addListener(f)'));
});
