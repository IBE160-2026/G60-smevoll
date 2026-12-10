// Story 2.1 / AD-14: the one blocklist rule in core/blocklist.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, matches, matchingEntry } from '../extension/core/blocklist.js';
import { initialState } from '../extension/core/state.js';

const INVALID = { error: 'invalid' };

test('normalize: valid entries become the bare lower-case domain', () => {
  const cases = [
    ['YouTube.com ', 'youtube.com'],
    ['https://www.youtube.com/shorts/abc?x=1', 'youtube.com'],
    ['www.reddit.com/r/x', 'reddit.com'],
    ['reddit.com:443', 'reddit.com'],
    ['reddit.com.', 'reddit.com'],
    ['m.youtube.com', 'm.youtube.com'],
    ['youtu.be', 'youtu.be'],
    ['https://Wikipedia.org/wiki/X', 'wikipedia.org'],
    ['  HTTP://WWW.TikTok.com#frag', 'tiktok.com'],
    ['https://user:pw@www.instagram.com:8443/p/1', 'instagram.com'],
    ['example.com?q=1', 'example.com'],
    ['chrome-extension://abc.def/x', 'abc.def'],
    ['www.www.example.com', 'www.example.com'],
    ['a-b.example.co.uk', 'a-b.example.co.uk'],
    ['blåbær.no', 'xn--blbr-roah.no'],
  ];
  for (const [input, expected] of cases) assert.equal(normalize(input), expected, JSON.stringify(input));
});

test('normalize: invalid entries give { error: "invalid" }', () => {
  const cases = [
    '', '   ', 'youtube', 'you tube.com', 'http://', 'localhost', 42, null, undefined, {}, ['youtube.com'],
    'www.com', '.com', 'example..com', '-a.com', 'a-.com', 'a_b.com', 'reddit.com:abc', '[::1]',
    'https://', 'www.', '.', `${'a'.repeat(64)}.com`, 'youtube.com\tx',
  ];
  for (const input of cases) assert.deepEqual(normalize(input), INVALID, JSON.stringify(input));
});

test('normalize: a 63-character label is allowed', () => {
  const label = 'a'.repeat(63);
  assert.equal(normalize(`${label}.com`), `${label}.com`);
});

test('normalize: every default entry is already normalized', () => {
  for (const entry of initialState().blocklist) assert.equal(normalize(entry), entry);
});

test('matches: an entry matches itself and its subdomains only', () => {
  const list = ['youtube.com'];
  for (const host of ['youtube.com', 'www.youtube.com', 'm.youtube.com']) assert.equal(matches(host, list), true, host);
  for (const host of ['notyoutube.com', 'youtube.com.evil.net', 'youtu.be', '']) assert.equal(matches(host, list), false, host);
});

test('matches: non-string hostname, non-array list and odd entries never match', () => {
  assert.equal(matches(undefined, ['youtube.com']), false);
  assert.equal(matches(42, ['youtube.com']), false);
  assert.equal(matches('youtube.com', 'youtube.com'), false);
  assert.equal(matches('youtube.com', null), false);
  assert.equal(matches('youtube.com', []), false);
  assert.equal(matches('youtube.com', ['', 5, null]), false);
  assert.equal(matches('a.reddit.com', ['youtube.com', 'reddit.com']), true);
});

test('matches: the hostname is lower-cased and loses one trailing dot first', () => {
  const list = ['youtube.com'];
  for (const host of ['YouTube.com', 'www.youtube.com.', 'WWW.YOUTUBE.COM.', 'youtube.com.']) {
    assert.equal(matches(host, list), true, host);
  }
  for (const host of ['.', 'youtube.com..', 'notyoutube.com.']) assert.equal(matches(host, list), false, host);
});

test('matchingEntry: the first matching entry, or null', () => {
  const list = ['youtube.com', 'm.youtube.com', 'reddit.com'];
  assert.equal(matchingEntry('www.youtube.com', list), 'youtube.com');
  assert.equal(matchingEntry('m.youtube.com', list), 'youtube.com');
  assert.equal(matchingEntry('m.youtube.com', ['m.youtube.com', 'youtube.com']), 'm.youtube.com');
  assert.equal(matchingEntry('OLD.Reddit.com.', list), 'reddit.com');
  assert.equal(matchingEntry('youtu.be', list), null);
  assert.equal(matchingEntry('notyoutube.com', list), null);
  assert.equal(matchingEntry('', list), null);
  assert.equal(matchingEntry('.', list), null);
  assert.equal(matchingEntry(42, list), null);
  assert.equal(matchingEntry('youtube.com', 'youtube.com'), null);
  assert.equal(matchingEntry('youtube.com', [null, '', 7, 'youtube.com']), 'youtube.com');
});

test('matches agrees with matchingEntry', () => {
  const list = initialState().blocklist;
  for (const host of ['youtube.com', 'www.tiktok.com', 'wikipedia.org', 'youtu.be', '', 'reddit.com.']) {
    assert.equal(matches(host, list), matchingEntry(host, list) !== null, host);
  }
});
