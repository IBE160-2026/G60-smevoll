// Shell side of the end sound (Story 1.7): one offscreen document, one play message.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureOffscreen, playSound, OFFSCREEN_PATH } from '../extension/shell/sound.js';
import { OFFSCREEN_TARGET, OFFSCREEN_PLAY_SOUND } from '../extension/shared/messages.js';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');

let calls;
let logged;
let originalError;

function stubChrome({ contexts = [], getContexts, createDocument, sendMessage } = {}) {
  calls = { getContexts: [], create: [], send: [] };
  let existing = [...contexts];
  globalThis.chrome = {
    runtime: {
      getContexts: getContexts ?? (async (filter) => {
        calls.getContexts.push(filter);
        return existing;
      }),
      sendMessage: sendMessage ?? (async (message) => {
        calls.send.push(message);
        return { ok: true };
      }),
    },
    offscreen: {
      createDocument: createDocument ?? (async (options) => {
        calls.create.push(options);
        existing = [{ contextType: 'OFFSCREEN_DOCUMENT' }];
      }),
    },
  };
}

beforeEach(() => {
  logged = [];
  originalError = console.error;
  console.error = (...args) => logged.push(args);
});

afterEach(() => {
  console.error = originalError;
  delete globalThis.chrome;
});

test('constants: OFFSCREEN_PATH and the play message type', () => {
  assert.equal(OFFSCREEN_PATH, 'pages/offscreen/offscreen.html');
  assert.equal(OFFSCREEN_TARGET, 'offscreen');
  assert.equal(OFFSCREEN_PLAY_SOUND, 'playSound');
});

test('no document yet: creates it once, then sends the play message', async () => {
  stubChrome();
  await playSound('end');
  assert.deepEqual(calls.getContexts, [{ contextTypes: ['OFFSCREEN_DOCUMENT'] }]);
  assert.equal(calls.create.length, 1);
  assert.equal(calls.create[0].url, 'pages/offscreen/offscreen.html');
  assert.deepEqual(calls.create[0].reasons, ['AUDIO_PLAYBACK']);
  assert.equal(typeof calls.create[0].justification, 'string');
  assert.ok(calls.create[0].justification.length > 0);
  assert.deepEqual(calls.send, [{ target: 'offscreen', type: 'playSound', sound: 'end' }]);
  assert.deepEqual(logged, []);
});

test('document exists: no createDocument, message sent', async () => {
  stubChrome({ contexts: [{ contextType: 'OFFSCREEN_DOCUMENT' }] });
  await playSound('end');
  assert.equal(calls.create.length, 0);
  assert.deepEqual(calls.send, [{ target: 'offscreen', type: 'playSound', sound: 'end' }]);
  assert.deepEqual(logged, []);
});

test('two calls in a row: at most one document, two messages', async () => {
  stubChrome();
  await Promise.all([playSound('end'), playSound('end')]);
  assert.equal(calls.create.length, 1);
  assert.equal(calls.send.length, 2);
  assert.deepEqual(logged, []);
});

test('ensureOffscreen shares one in-flight promise and runs again afterwards', async () => {
  stubChrome();
  await Promise.all([ensureOffscreen(), ensureOffscreen()]);
  assert.equal(calls.getContexts.length, 1);
  assert.equal(calls.create.length, 1);
  await ensureOffscreen();
  assert.equal(calls.getContexts.length, 2);
  assert.equal(calls.create.length, 1);
});

test('create fails: no message, resolves, one error logged', async () => {
  stubChrome({ createDocument: async () => { throw new Error('no offscreen'); } });
  await assert.doesNotReject(playSound('end'));
  assert.deepEqual(calls.send, []);
  assert.equal(logged.length, 1);
});

test('after a failed create, the next play creates the document and sends', async () => {
  let fail = true;
  stubChrome();
  const create = chrome.offscreen.createDocument;
  chrome.offscreen.createDocument = async (options) => {
    if (fail) { fail = false; throw new Error('busy'); }
    return create(options);
  };
  await playSound('end');
  assert.deepEqual(calls.send, []);
  await playSound('end');
  assert.equal(calls.create.length, 1);
  assert.deepEqual(calls.send, [{ target: 'offscreen', type: 'playSound', sound: 'end' }]);
  assert.equal(logged.length, 1);
});

test('getContexts fails: no message, resolves, one error logged', async () => {
  stubChrome({ getContexts: async () => { throw new Error('denied'); } });
  await assert.doesNotReject(playSound('end'));
  assert.deepEqual(calls.send, []);
  assert.equal(logged.length, 1);
});

test('send rejects: resolves, error logged', async () => {
  stubChrome({ sendMessage: async () => { throw new Error('port closed'); } });
  await assert.doesNotReject(playSound('end'));
  assert.equal(logged.length, 1);
});

test('reply not { ok: true }: resolves, error logged', async () => {
  for (const reply of [{ ok: false }, undefined, null, 'ok']) {
    logged = [];
    stubChrome({ contexts: [{}], sendMessage: async () => reply });
    await assert.doesNotReject(playSound('end'));
    assert.equal(logged.length, 1, JSON.stringify(reply));
  }
});

test('sound.js uses the message constants, not string literals', () => {
  const source = readFileSync(join(EXT, 'shell', 'sound.js'), 'utf8');
  assert.match(source, /\bOFFSCREEN_TARGET\b/);
  assert.match(source, /\bOFFSCREEN_PLAY_SOUND\b/);
  assert.doesNotMatch(source, /['"`]offscreen['"`]/);
  assert.doesNotMatch(source, /['"`]playSound['"`]/);
});
