// The one blocklist rule (AD-14): how an entry is normalized and how a hostname matches it.
// Pure and importable by pages: imports nothing, no chrome, DOM or timers.

const INVALID = Object.freeze({ error: 'invalid' });
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//;
const MAX_LENGTH = 253;

// Non-ASCII hosts (blåbær.no) are converted to punycode through the URL parser; ASCII hosts never are,
// so numeric hosts are not reinterpreted as IPv4 addresses.
function toAscii(host) {
  if (/^[!-~]*$/.test(host)) return host;
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return null;
  }
}

// Returns the bare lower-case domain for a typed or pasted entry, or { error: 'invalid' }.
// 'https://www.YouTube.com/shorts/abc?x=1' → 'youtube.com'; 'reddit.com:443' → 'reddit.com'.
export function normalize(input) {
  if (typeof input !== 'string') return INVALID;
  let host = input.trim().toLowerCase();
  if (host === '' || /\s/.test(host)) return INVALID;
  host = host.replace(SCHEME, '');
  host = host.split(/[/?#]/, 1)[0];
  host = host.slice(host.lastIndexOf('@') + 1);
  host = host.replace(/:\d*$/, '');
  host = toAscii(host);
  if (host === null) return INVALID;
  if (host.endsWith('.')) host = host.slice(0, -1);
  if (host.startsWith('www.')) host = host.slice(4);
  if (host.length > MAX_LENGTH) return INVALID;
  const labels = host.split('.');
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return INVALID;
  return host;
}

// The first blocklist entry that hostname equals or is a subdomain of, or null: youtube.com matches
// www.youtube.com and m.youtube.com, but not notyoutube.com, youtube.com.evil.net or youtu.be. The hostname
// is lower-cased and loses one trailing dot first (Chrome may report www.youtube.com.).
export function matchingEntry(hostname, blocklist) {
  if (typeof hostname !== 'string' || !Array.isArray(blocklist)) return null;
  let host = hostname.toLowerCase();
  if (host.endsWith('.')) host = host.slice(0, -1);
  if (host === '') return null;
  const entry = blocklist.find(
    (item) => typeof item === 'string' && item !== '' && (host === item || host.endsWith(`.${item}`)),
  );
  return entry === undefined ? null : entry;
}

// True when hostname is an entry or a subdomain of one (see matchingEntry).
export function matches(hostname, blocklist) {
  return matchingEntry(hostname, blocklist) !== null;
}
