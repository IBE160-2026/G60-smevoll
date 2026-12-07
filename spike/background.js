// Focus App spike – service worker.
// Answers PRD §8 Q2 (overlay within 1 s), Q5 (timer accuracy in MV3) and Q1 (sound).
// Timing rule under test: a session is a wall-clock end time in storage, never a running counter,
// so a sleeping service worker cannot lose time. Every event calls tick() first.
// All state changes run one at a time through locked(), so two events cannot overwrite each other.

const HEARTBEAT_MIN = 0.5;          // Chrome's minimum alarm period
const GAP_MS = 45_000;              // a heartbeat gap longer than this means Chrome was closed or the PC slept
const WARNING_MS = 10_000;          // always real time, also in demo mode (FR-20)
const DEFAULT_BLOCKLIST = ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com'];

// ---------- state ----------
// phase: 'idle' | 'running' | 'choice' | 'break'
async function load() {
  const s = await chrome.storage.local.get(null);
  return {
    phase: 'idle', session: null, breakEndsAt: null, warning: null,
    lengthMin: 25, breakMin: 5, demo: false, sound: true, warningSound: true,
    blocklist: DEFAULT_BLOCKLIST, lastSeen: Date.now(), log: [],
    ...s,
  };
}
const save = (state) => chrome.storage.local.set(state);
const unit = (demo) => (demo ? 1000 : 60_000);

let chain = Promise.resolve();
function locked(fn) {
  const p = chain.then(fn);
  chain = p.catch((e) => console.error(e));
  return p;
}

function log(state, kind, data = {}) {
  state.log = [{ t: Date.now(), kind, ...data }, ...state.log].slice(0, 300);
}
// For results that arrive outside a locked step (sound, failures).
const logLater = (kind, data) => locked(async () => { const s = await load(); log(s, kind, data); await save(s); });

// ---------- tick: gap detection, then completion (call only inside locked) ----------
function tick(state, source) {
  const now = Date.now();
  const gap = now - state.lastSeen;
  if (state.phase === 'running' && gap > GAP_MS) {
    // FR-7: the session paused while Chrome was closed or the PC slept. lastSeen is at most one
    // heartbeat old, so pushing the end by the whole gap errs by at most ~30 s in the user's favour.
    state.session.endsAt += gap;
    log(state, 'gap', { source, gapS: Math.round(gap / 1000), note: 'session pushed by gap (FR-7)' });
    chrome.alarms.create('end', { when: state.session.endsAt });
  }
  state.lastSeen = now;
  if (state.phase === 'running' && now >= state.session.endsAt) {
    log(state, 'complete', { source, lateMs: now - state.session.endsAt, demo: state.session.demo });
    state.phase = 'choice';
    state.session = null;
    chrome.alarms.clear('end');
    if (state.sound) beep('end');
    if (state.warning) {                       // FR-11: the countdown becomes the reminder window in place
      send(state.warning.tabId, { type: 'reminder' });
      state.warning = null;
    }
  }
  if (state.phase === 'break' && now >= state.breakEndsAt) {
    log(state, 'break-end', { source, lateMs: now - state.breakEndsAt });
    state.phase = 'idle'; state.breakEndsAt = null;
    if (state.sound) beep('end');
  }
}

// ---------- session control (inside locked) ----------
function startSession(state) {
  const now = Date.now();
  state.phase = 'running';
  state.breakEndsAt = null;
  state.warning = null;
  state.session = { startedAt: now, endsAt: now + state.lengthMin * unit(state.demo), demo: state.demo };
  log(state, 'start', { lengthMin: state.lengthMin, demo: state.demo });
  chrome.alarms.create('end', { when: state.session.endsAt });
}

function abortSession(state, reason) {
  if (state.phase !== 'running') return;
  log(state, 'abort', { reason });
  state.phase = 'idle'; state.session = null; state.warning = null;
  chrome.alarms.clear('end');
}

function startBreak(state) {
  state.phase = 'break';
  state.breakEndsAt = Date.now() + state.breakMin * unit(state.demo);
  chrome.alarms.create('break', { when: state.breakEndsAt });
  log(state, 'break', { breakMin: state.breakMin });
}

// ---------- blocking (inside locked) ----------
function hostOf(url) { try { return new URL(url).hostname; } catch { return null; } }
function isBlocked(url, blocklist) {
  const host = hostOf(url);
  return !!host && blocklist.some((d) => host === d || host.endsWith('.' + d));
}

async function checkTab(state, tabId, url, source, eventAt) {
  // NFR-1: nothing is checked outside a session or a waiting choice.
  if (state.phase !== 'running' && state.phase !== 'choice') return;
  if (!isBlocked(url, state.blocklist)) {
    if (state.warning && state.warning.tabId === tabId) {
      log(state, 'kept', { how: 'navigated away' });       // FR-10
      state.warning = null;
    }
    return;
  }
  const mode = state.phase === 'running' ? 'warning' : 'reminder';
  if (mode === 'warning' && state.warning) {
    if (state.warning.tabId !== tabId) return;              // one countdown at a time
    if (source === 'spa-route') return;                     // same document, countdown already running
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['overlay.js'], injectImmediately: true });
  } catch (e) {
    log(state, 'inject-failed', { source, error: String(e.message || e) });
    return;
  }
  if (mode === 'warning') {
    state.warning = { tabId, shownAt: Date.now() };
    if (state.warningSound) beep('warning');
  }
  send(tabId, {
    type: mode, source, eventAt, warningMs: WARNING_MS, host: hostOf(url),
    remainingMs: state.session ? state.session.endsAt - Date.now() : 0,
  });
}

async function checkActiveTab(state, source) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tab && tab.url) await checkTab(state, tab.id, tab.url, source, Date.now());
}

// One entry point for every event: lock, load, tick, act, save.
function handle(source, act) {
  const eventAt = Date.now();
  return locked(async () => {
    const state = await load();
    tick(state, source);
    const out = act ? await act(state, eventAt) : undefined;
    await save(state);
    return out;
  });
}

// Navigation in the active tab: new documents, and SPA route changes such as on YouTube.
async function onNav(d, source) {
  if (d.frameId !== 0) return;
  const tab = await chrome.tabs.get(d.tabId).catch(() => null);
  if (tab && tab.active) handle(source, (s, at) => checkTab(s, d.tabId, d.url, source, at));
}
chrome.webNavigation.onCommitted.addListener((d) => onNav(d, 'navigation'));
chrome.webNavigation.onHistoryStateUpdated.addListener((d) => onNav(d, 'spa-route'));

// Switching tabs: leaving keeps the session (FR-10); arriving on a blocked tab warns (FR-9).
chrome.tabs.onActivated.addListener(({ tabId }) => handle('tab-switch', async (s, at) => {
  if (s.warning && s.warning.tabId !== tabId) {
    send(s.warning.tabId, { type: 'hide' });
    log(s, 'kept', { how: 'switched tab' });
    s.warning = null;
  }
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab && tab.url) await checkTab(s, tabId, tab.url, 'tab-switch', at);
}));
chrome.tabs.onRemoved.addListener((tabId) => handle('tab-closed', (s) => {
  if (s.warning && s.warning.tabId === tabId) { log(s, 'kept', { how: 'closed tab' }); s.warning = null; }
}));

// ---------- messages from the overlay and the spike page ----------
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tabId = sender.tab?.id;
  const acts = {
    start: async (s) => { startSession(s); await checkActiveTab(s, 'start'); },
    restart: async (s) => { startSession(s); await checkActiveTab(s, 'restart'); },   // «Start ny økt» / «Ny økt»
    stop: (s) => abortSession(s, 'stopped from the tab (FR-22)'),
    abort: (s) => abortSession(s, msg.reason),
    expired: (s) => {
      const ok = s.warning && s.warning.tabId === tabId && Date.now() - s.warning.shownAt >= WARNING_MS - 500;
      if (ok) abortSession(s, 'countdown reached zero');
    },
    break: (s) => startBreak(s),
    measure: (s) => log(s, 'overlay', msg.data),
    settings: (s) => { Object.assign(s, msg.data); },
    'clear-log': (s) => { s.log = []; },
    'test-sound': () => { beep('test'); },
  };
  if (!acts[msg.type]) return;              // e.g. 'beep', meant for the offscreen document
  handle('message:' + msg.type, acts[msg.type]).then(() => reply({ ok: true }));
  return true;
});

// ---------- alarms ----------
chrome.alarms.onAlarm.addListener((a) => handle(a.name === 'hb' ? 'heartbeat' : 'alarm-' + a.name, (s) => {
  if (a.name !== 'hb') log(s, 'alarm', { name: a.name, firedAt: Date.now(), scheduledFor: a.scheduledTime,
    lateMs: Date.now() - a.scheduledTime });
}));

chrome.runtime.onStartup.addListener(() => handle('chrome-startup', (s) => checkActiveTab(s, 'chrome-startup')));
chrome.runtime.onInstalled.addListener(() => handle('installed', (s) => {
  chrome.alarms.create('hb', { periodInMinutes: HEARTBEAT_MIN });
  log(s, 'installed');
}));
chrome.alarms.get('hb').then((a) => { if (!a) chrome.alarms.create('hb', { periodInMinutes: HEARTBEAT_MIN }); });

// ---------- the spike page ----------
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('spike.html');
  const [tab] = await chrome.tabs.query({ url });
  if (tab) { await chrome.tabs.update(tab.id, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); }
  else await chrome.tabs.create({ url });
});

// ---------- sound via an offscreen document (Q1); never awaited inside a locked step ----------
async function beep(kind) {
  try {
    const has = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    if (!has.length) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'End-of-session and warning sound',
      });
    }
    const r = await chrome.runtime.sendMessage({ type: 'beep', kind });
    logLater('sound', { sound: kind, audioContext: r?.state ?? 'no reply' });
  } catch (e) {
    logLater('sound-failed', { sound: kind, error: String(e.message || e) });
  }
}

function send(tabId, msg) { chrome.tabs.sendMessage(tabId, msg).catch(() => {}); }
