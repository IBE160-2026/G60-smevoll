import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INTENTS, COMMANDS, OFFSCREEN_TARGET, OFFSCREEN_PLAY_SOUND, REASONS } from '../extension/shared/messages.js';
import * as events from '../extension/core/events.js';
import * as effects from '../extension/core/effects.js';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');

function assertNameMap(map, names) {
  assert.deepEqual(Object.keys(map), names);
  for (const [name, value] of Object.entries(map)) assert.equal(value, name);
  assert.ok(Object.isFrozen(map));
}

const INTENT_NAMES = [
  'startSession', 'stopSession', 'abortSession', 'countdownExpired', 'chooseBreak',
  'pickBuilding', 'markSeen', 'updateSettings', 'addBlocked', 'removeBlocked',
  'setDemoMode', 'resetDemo', 'openApp',
];

test('messages: 13 intents, 5 commands, 6 reasons, offscreen target and play type', () => {
  assertNameMap(INTENTS, INTENT_NAMES);
  assertNameMap(COMMANDS, ['showWarning', 'showAborted', 'showReminder', 'showCornerTimer', 'hide']);
  assertNameMap(REASONS, ['wrongPhase', 'outOfRange', 'invalidPayload', 'unknownEvent', 'duplicate', 'notFound']);
  assert.equal(OFFSCREEN_TARGET, 'offscreen');
  assert.equal(OFFSCREEN_PLAY_SOUND, 'playSound');
});

test('events: 4 base events plus every intent in INTENTS', () => {
  assertNameMap(events.EVENTS, ['tick', 'startup', 'pageShown', 'tabRemoved', ...Object.keys(INTENTS)]);
  assertNameMap(events.PAGE_SHOWN_VIA, ['load', 'history', 'activate', 'recheck']);
});

test('events: constructors build { type, ...payload }', () => {
  assert.deepEqual(events.tick(), { type: 'tick' });
  assert.deepEqual(events.startup(), { type: 'startup' });
  assert.deepEqual(events.pageShown(7, 'youtube.com', 'load'), {
    type: 'pageShown', tabId: 7, hostname: 'youtube.com', via: 'load',
  });
  assert.deepEqual(events.tabRemoved(7), { type: 'tabRemoved', tabId: 7 });
});

test('effects: the fixed AD-19 list, in order', () => {
  assertNameMap(effects.EFFECTS, [
    'overlay', 'hide', 'hideAll', 'checkActiveTab', 'playSound', 'openFullscreen', 'focusApp',
  ]);
});

test('effects: core COMMANDS copy equals shared/messages.js COMMANDS', () => {
  assert.deepEqual({ ...effects.COMMANDS }, { ...COMMANDS });
  assert.deepEqual(Object.keys(effects.COMMANDS), Object.keys(COMMANDS));
  assert.ok(Object.isFrozen(effects.COMMANDS));
});

test('effects: constructors build { type, ...payload }', () => {
  const command = { type: 'hide' };
  assert.deepEqual(effects.overlay(3, command), { type: 'overlay', tabId: 3, command });
  assert.deepEqual(effects.hide(3), { type: 'hide', tabId: 3 });
  assert.deepEqual(effects.hideAll(), { type: 'hideAll' });
  assert.deepEqual(effects.hideAll(3), { type: 'hideAll', exceptTabId: 3 });
  assert.deepEqual(effects.checkActiveTab(), { type: 'checkActiveTab' });
  assert.deepEqual(effects.playSound('end'), { type: 'playSound', sound: 'end' });
  assert.deepEqual(effects.openFullscreen(), { type: 'openFullscreen' });
  assert.deepEqual(effects.focusApp(), { type: 'focusApp' });
});

test('manifest: MV3 fields, exact permissions, no forbidden keys, icons exist', () => {
  const manifest = JSON.parse(readFileSync(join(EXT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Focus App');
  assert.equal(manifest.minimum_chrome_version, '158');
  assert.deepEqual(
    [...manifest.permissions].sort(),
    ['alarms', 'offscreen', 'scripting', 'storage', 'tabs', 'webNavigation'],
  );
  assert.equal(manifest.permissions.length, 6);
  assert.deepEqual(manifest.host_permissions, ['<all_urls>']);
  assert.deepEqual(manifest.background, { service_worker: 'shell/background.js', type: 'module' });
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.web_accessible_resources, undefined);
  assert.ok(manifest.action, 'action exists');
  assert.equal(manifest.action.default_popup, undefined);
  assert.equal(manifest.action.default_title, 'Focus App');

  const sizes = ['16', '32', '48', '128'];
  for (const icons of [manifest.action.default_icon, manifest.icons]) {
    assert.deepEqual(Object.keys(icons).sort(), [...sizes].sort());
    for (const size of sizes) {
      assert.match(icons[size], /^assets\/icons\//);
      assert.ok(existsSync(join(EXT, icons[size])), `${icons[size]} exists`);
    }
  }
  assert.ok(existsSync(join(EXT, manifest.background.service_worker)));
});

test('app page: lang nb and title «Focus App · Byen»', () => {
  const html = readFileSync(join(EXT, 'pages', 'app', 'app.html'), 'utf8');
  assert.match(html, /<html lang="nb">/);
  assert.match(html, /<title>Focus App · Byen<\/title>/);
});

test('background.js registers its listeners at top level with static imports only', () => {
  const source = readFileSync(join(EXT, 'shell', 'background.js'), 'utf8');
  assert.doesNotMatch(source, /\bimport\s*\(/);
  assert.match(source, /^import \{[^}]*\bfocusApp\b[^}]*\} from '\.\/effects\.js';$/m);
  assert.match(source, /^chrome\.action\.onClicked\.addListener\(/m);
  assert.match(source, /^chrome\.runtime\.onMessage\.addListener\(/m);
  assert.match(source, /^chrome\.runtime\.onStartup\.addListener\(/m);
  assert.match(source, /^chrome\.runtime\.onInstalled\.addListener\(/m);
  assert.match(source, /^chrome\.alarms\.onAlarm\.addListener\(/m);
  assert.match(source, /^chrome\.webNavigation\.onCommitted\.addListener\(/m);
  assert.match(source, /^chrome\.webNavigation\.onHistoryStateUpdated\.addListener\(/m);
  assert.match(source, /^chrome\.tabs\.onActivated\.addListener\(/m);
  assert.match(source, /^chrome\.windows\.onFocusChanged\.addListener\(/m);
  assert.match(source, /^chrome\.tabs\.onRemoved\.addListener\(/m);
});
