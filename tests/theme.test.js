// UX-DR1/UX-DR2: pages/shared/theme.css carries every DESIGN.md token, the self-hosted font and the shared controls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssRules, findRule, selectorsOf, parseFrontmatter, listFiles, stripCssComments } from './cssHelpers.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = join(ROOT, 'extension');
const THEME_PATH = join(EXT, 'pages', 'shared', 'theme.css');
const APP_CSS_PATH = join(EXT, 'pages', 'app', 'app.css');
const MOCK_FONTS = join(ROOT, '.docs', 'planning-artifacts', 'ux-designs', 'ux-FocusApp-2026-11-16', 'mockups', 'fonts');
const FONT_FILES = ['familjen-grotesk-latin.woff2', 'familjen-grotesk-latin-ext.woff2'];

const design = parseFrontmatter(readFileSync(join(ROOT, 'DESIGN.md'), 'utf8'));
const themeCss = readFileSync(THEME_PATH, 'utf8');
const rules = cssRules(themeCss);
const root = findRule(rules, ':root').decls;

test('the DESIGN.md frontmatter parses into the four token groups', () => {
  for (const group of ['colors', 'typography', 'rounded', 'spacing']) {
    assert.ok(Object.keys(design[group] ?? {}).length > 0, `${group} has tokens`);
  }
  assert.equal(design.colors.gold, '#e3b04b');
  assert.equal(design.typography.figure.letterSpacing, '-0.02em');
});

test('every colour token is a --color-* property with the DESIGN.md value', () => {
  for (const [key, value] of Object.entries(design.colors)) {
    assert.equal(root.get(`--color-${key}`), value, `--color-${key}`);
  }
});

test('every rounded and spacing token is present with the DESIGN.md value', () => {
  for (const [key, value] of Object.entries(design.rounded)) {
    assert.equal(root.get(`--radius-${key}`), value, `--radius-${key}`);
  }
  for (const [key, value] of Object.entries(design.spacing)) {
    assert.equal(root.get(`--space-${key}`), value, `--space-${key}`);
  }
});

test('the font families are defined once', () => {
  assert.equal(root.get('--font-display'), '"Familjen Grotesk", system-ui, sans-serif');
  assert.equal(root.get('--font-ui'), 'system-ui, "Segoe UI", Roboto, sans-serif');
});

test('every typography style has family, size, weight, line and tracking tokens', () => {
  for (const [style, spec] of Object.entries(design.typography)) {
    const family = spec.fontFamily.includes('Familjen Grotesk') ? 'var(--font-display)' : 'var(--font-ui)';
    assert.equal(root.get(`--type-${style}-family`), family, `${style} family`);
    assert.equal(root.get(`--type-${style}-size`), spec.fontSize, `${style} size`);
    assert.equal(root.get(`--type-${style}-weight`), String(spec.fontWeight), `${style} weight`);
    assert.equal(root.get(`--type-${style}-line`), String(spec.lineHeight), `${style} line`);
    if (spec.letterSpacing) {
      assert.equal(root.get(`--type-${style}-tracking`), spec.letterSpacing, `${style} tracking`);
    } else {
      assert.equal(root.has(`--type-${style}-tracking`), false, `${style} has no tracking`);
    }
    assert.ok(findRule(rules, `.t-${style}`), `.t-${style} exists`);
  }
});

test('body sets tabular figures and the body type style', () => {
  const body = findRule(rules, 'body').decls;
  assert.equal(body.get('font-variant-numeric'), 'tabular-nums');
  assert.equal(body.get('font-family'), 'var(--type-body-family)');
  assert.equal(body.get('font-size'), 'var(--type-body-size)');
  assert.equal(body.get('font-weight'), 'var(--type-body-weight)');
  assert.equal(body.get('line-height'), 'var(--type-body-line)');
});

test('the grotesk is used only for figures, headlines, titles, headings, the wordmark and the streak figure', () => {
  const allowed = new Set([':root', '.t-figure', '.t-headline', '.t-title', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', '.wordmark', '.streak-figure']);
  const display = /var\(\s*--(font-display|type-(figure|headline|title)-family)\s*\)/;
  const offenders = [];
  for (const path of listFiles(join(EXT, 'pages'), '.css')) {
    for (const rule of cssRules(readFileSync(path, 'utf8'))) {
      if (!display.test(rule.body)) continue;
      for (const selector of selectorsOf(rule)) {
        if (!allowed.has(selector)) offenders.push(`${path}: ${selector}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
  assert.match(findRule(cssRules(readFileSync(APP_CSS_PATH, 'utf8')), '.wordmark').body, display);
});

test('the font files are byte-identical copies of the mockup fonts', () => {
  for (const name of FONT_FILES) {
    const copy = readFileSync(join(EXT, 'assets', 'fonts', name));
    const original = readFileSync(join(MOCK_FONTS, name));
    assert.ok(copy.equals(original), `${name} is identical`);
  }
});

test('two @font-face rules point at the self-hosted files', () => {
  const faces = rules.filter((rule) => rule.selector === '@font-face');
  assert.equal(faces.length, 2);
  const urls = [];
  for (const face of faces) {
    assert.equal(face.decls.get('font-family'), '"Familjen Grotesk"');
    assert.equal(face.decls.get('font-weight'), '500 700');
    assert.equal(face.decls.get('font-display'), 'swap');
    assert.ok(face.decls.get('unicode-range'), 'unicode-range is set');
    const url = face.decls.get('src').match(/url\("([^"]+)"\)/)[1];
    const target = resolve(dirname(THEME_PATH), url);
    assert.ok(existsSync(target), `${url} resolves`);
    urls.push(url.split('/').at(-1));
  }
  assert.deepEqual(urls.sort(), [...FONT_FILES].sort());
});

test('the focus ring is 2px gold, 3px offset, small radius', () => {
  const focus = findRule(rules, ':focus-visible').decls;
  assert.equal(focus.get('outline'), '2px solid var(--color-gold)');
  assert.equal(focus.get('outline-offset'), '3px');
  assert.equal(focus.get('border-radius'), 'var(--radius-sm)');
});

test('no stylesheet under pages/ removes the outline', () => {
  const offenders = [];
  for (const path of listFiles(join(EXT, 'pages'), '.css')) {
    if (/outline\s*:\s*(none|0)\b/.test(stripCssComments(readFileSync(path, 'utf8')))) offenders.push(path);
  }
  assert.deepEqual(offenders, []);
});

test('the shared button set and panel follow DESIGN.md', () => {
  const decls = (selector) => {
    const rule = findRule(rules, selector);
    assert.ok(rule, `${selector} exists`);
    return rule.decls;
  };
  const btn = decls('.btn');
  assert.equal(btn.get('font-family'), 'var(--type-button-family)');
  assert.equal(btn.get('border-radius'), 'var(--radius-md)');
  assert.equal(decls('.btn:active').get('transform'), 'translateY(1px)');

  const primary = decls('.btn-primary');
  assert.equal(primary.get('background'), 'var(--color-gold)');
  assert.equal(primary.get('color'), 'var(--color-gold-ink)');
  assert.equal(primary.get('font-size'), '17px');
  assert.equal(primary.get('padding'), '16px 18px');
  assert.equal(decls('.btn-primary:hover:not(:disabled)').get('background'), 'var(--color-gold-hover)');

  const sub = decls('.btn-primary .btn-sub');
  assert.equal(sub.get('display'), 'block');
  assert.equal(sub.get('font-size'), '13px');
  assert.equal(sub.get('font-weight'), '500');
  assert.equal(sub.get('opacity'), '.85');

  assert.equal(decls('.btn-secondary').get('color'), 'var(--color-text)');

  const stop = decls('.btn-stop');
  assert.equal(stop.get('margin-top'), '28px');
  assert.equal(stop.get('align-self'), 'flex-start');
  assert.equal(stop.get('color'), 'var(--color-danger)');
  assert.equal(stop.get('border-color'), 'var(--color-danger-line)');

  const quiet = decls('.btn-quiet');
  assert.equal(quiet.get('color'), 'var(--color-text-muted)');
  assert.equal(quiet.get('padding'), '10px 16px');

  for (const kind of ['primary', 'secondary', 'stop', 'quiet']) {
    assert.equal(findRule(rules, `.btn-${kind}:hover`), undefined, `.btn-${kind} hover skips disabled`);
    decls(`.btn-${kind}:hover:not(:disabled)`);
  }
  assert.equal(decls('.btn:focus-visible').get('border-radius'), 'var(--radius-sm)');

  const disabled = decls('.btn:disabled');
  assert.equal(disabled.get('opacity'), '.45');
  assert.equal(disabled.get('cursor'), 'not-allowed');

  const panel = decls('.panel');
  assert.equal(panel.get('background'), 'var(--color-panel)');
  assert.equal(panel.get('border'), '1px solid var(--color-panel-line)');
  assert.equal(panel.get('border-radius'), 'var(--radius-panel)');
  assert.equal(panel.get('padding'), 'var(--space-lg)');

  assert.equal(root.get('--shadow-hud'), '0 18px 40px -12px rgba(5,15,25,.6)');
});

test('reduced motion removes transitions', () => {
  assert.match(stripCssComments(themeCss), /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^@]*transition:\s*none/);
});
