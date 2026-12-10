// Small CSS and DESIGN.md helpers shared by the theme and app-frame tests. No dependencies.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

// Innermost rules as { selector, body, decls: Map }; at-rule wrappers (@media) are skipped, @font-face is kept.
export function cssRules(css) {
  const out = [];
  for (const match of stripCssComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim().replace(/\s+/g, ' ');
    const decls = new Map();
    for (const part of match[2].split(';')) {
      const colon = part.indexOf(':');
      if (colon < 0) continue;
      decls.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim().replace(/\s+/g, ' '));
    }
    out.push({ selector, body: match[2], decls });
  }
  return out;
}

export function selectorsOf(rule) {
  return rule.selector.split(',').map((s) => s.trim());
}

export function findRule(rules, selector) {
  return rules.find((rule) => selectorsOf(rule).includes(selector));
}

// Minimal YAML reader for the DESIGN.md frontmatter: nested maps by two-space indent, scalar values.
export function parseFrontmatter(markdown) {
  const block = markdown.split(/\r?\n---\r?\n/)[0].replace(/^---\r?\n/, '');
  const root = {};
  const stack = [{ indent: -1, node: root }];
  for (const line of block.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const indent = line.length - line.trimStart().length;
    const match = line.trim().match(/^([^:]+):\s*(.*)$/);
    if (!match) continue;
    while (stack.at(-1).indent >= indent) stack.pop();
    const parent = stack.at(-1).node;
    const [, key, raw] = match;
    if (raw === '') {
      parent[key] = {};
      stack.push({ indent, node: parent[key] });
    } else {
      parent[key] = raw.replace(/^"(.*)"$/, '$1');
    }
  }
  return root;
}

export function listFiles(dir, extension) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, extension));
    else if (entry.isFile() && entry.name.endsWith(extension)) out.push(full);
  }
  return out;
}
