// UX-DR3/UX-DR23: the Focus App tab frame (top bar, world, empty slots) in pages/app/app.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssRules, findRule } from './cssHelpers.js';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension', 'pages', 'app');
const html = readFileSync(join(APP, 'app.html'), 'utf8');

const textOf = (fragment) => fragment.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

test('both stylesheets and the app module are linked and exist', () => {
  for (const href of ['../shared/theme.css', 'app.css']) {
    assert.match(html, new RegExp(`<link rel="stylesheet" href="${href.replace(/\./g, '\\.')}">`));
    assert.ok(existsSync(join(APP, href)), `${href} exists`);
  }
  assert.match(html, /<script type="module" src="app\.js"><\/script>/);
  assert.ok(existsSync(join(APP, 'app.js')));
});

test('the wordmark reads «Focus App» and links to app.html', () => {
  const match = html.match(/<a class="wordmark" href="app\.html">([\s\S]*?)<\/a>/);
  assert.ok(match, 'wordmark link exists');
  assert.equal(textOf(match[1]), 'Focus App');
  assert.match(match[1], /<svg width="26" height="26"[^>]*aria-hidden="true"/);
});

test('the nav has two tabs: «Byen» (current page) then «Blokkeringsliste»', () => {
  const nav = html.match(/<nav class="tabs">([\s\S]*?)<\/nav>/);
  assert.ok(nav, 'nav exists');
  const links = [...nav[1].matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, 2);
  assert.equal(textOf(links[0][2]), 'Byen');
  assert.match(links[0][1], /href="app\.html"/);
  assert.match(links[0][1], /aria-current="page"/);
  assert.equal(textOf(links[1][2]), 'Blokkeringsliste');
  assert.match(links[1][1], /href="#blokkeringsliste"/);
  assert.doesNotMatch(links[1][1], /aria-current/);
});

test('the Blokkeringsliste view slot is a sibling of the world, hidden at first', () => {
  assert.match(html, /<main class="blocklist-page" id="blocklist" hidden><\/main>/);
  const rules = cssRules(readFileSync(join(APP, 'app.css'), 'utf8'));
  assert.equal(findRule(rules, '.world[hidden]').decls.get('display'), 'none');
});

test('no later-story content in the frame', () => {
  for (const text of [/Innstillinger/, /streak/i, /demo/i, /på rad/, /aria-label/]) {
    assert.doesNotMatch(html, text);
  }
});

test('the world holds the island, HUD and summary slots', () => {
  assert.match(html, /<main class="world" id="byen">/);
  assert.match(html, /<section class="panel hud" id="hud" aria-live="polite"><\/section>/);
  assert.match(html, /<p class="summary" id="summary"><\/p>/);
  assert.match(html, /id="island"/);
});

test('no inline scripts or styles (MV3 CSP)', () => {
  for (const script of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    assert.match(script[1], /\bsrc="/);
    assert.equal(script[2].trim(), '');
  }
  assert.doesNotMatch(html, /\sstyle=/);
  assert.doesNotMatch(html, /<style/);
});

test('the top bar, HUD slot and summary follow DESIGN.md', () => {
  const rules = cssRules(readFileSync(join(APP, 'app.css'), 'utf8'));
  const topbar = findRule(rules, '.topbar').decls;
  assert.equal(topbar.get('height'), '64px');
  assert.equal(topbar.get('background'), 'var(--color-panel)');
  assert.equal(topbar.get('border-bottom'), '1px solid var(--color-panel-line)');
  const current = findRule(rules, '.tabs a[aria-current="page"]').decls;
  assert.equal(current.get('background'), 'var(--color-gold)');
  assert.equal(current.get('color'), 'var(--color-gold-ink)');
  assert.equal(findRule(rules, '.tabs a:focus-visible').decls.get('border-radius'), 'var(--radius-sm)');
  assert.equal(findRule(rules, 'body').decls.has('overflow-x'), false);
  const hud = findRule(rules, '.hud').decls;
  assert.equal(hud.get('width'), '360px');
  assert.equal(hud.get('box-shadow'), 'var(--shadow-hud)');
  assert.equal(findRule(rules, '.hud:empty').decls.get('display'), 'none');
  assert.equal(findRule(rules, '.summary:empty').decls.get('display'), 'none');
});
