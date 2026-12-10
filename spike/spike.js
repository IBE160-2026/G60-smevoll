// Focus App spike – the extension tab. Shows state and measurements. It never drives the timer:
// the clock here is computed from the stored end time, so completion is left to the background (Q5).
const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);
let state = {};

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const time = (t) => new Date(t).toLocaleTimeString('nb-NO', { hour12: false }) + '.' + String(t % 1000).padStart(3, '0');

function renderClock() {
  const now = Date.now();
  const phases = { idle: 'Ingen økt', running: 'Økt pågår', choice: 'Økta er ferdig – valget venter', break: 'Pause' };
  $('phase').textContent = phases[state.phase] || '–';
  if (state.phase === 'running' && state.session) {
    const left = state.session.endsAt - now;
    $('clock').textContent = fmt(left);
    $('ends').textContent = left < 0
      ? `Over tida med ${Math.round(-left / 1000)} s – venter på at bakgrunnen fullfører`
      : `Slutter ${time(state.session.endsAt)}${state.session.demo ? ' (demo)' : ''}`;
    document.title = `${fmt(left)} igjen · Focus App`;
  } else if (state.phase === 'break') {
    $('clock').textContent = fmt(state.breakEndsAt - now); $('ends').textContent = '';
    document.title = 'Pause · Focus App';
  } else {
    $('clock').textContent = '–'; $('ends').textContent = '';
    document.title = state.phase === 'choice' ? 'Økta er ferdig · Focus App' : 'Focus App · prototype';
  }
}

function stats(xs) {
  if (!xs.length) return '–';
  const s = [...xs].sort((a, b) => a - b);
  const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  return `n=${s.length}, median ${p(0.5)} ms, p90 ${p(0.9)} ms, maks ${s[s.length - 1]} ms`;
}

function render() {
  for (const k of ['lengthMin', 'breakMin']) if (document.activeElement !== $(k)) $(k).value = state[k];
  for (const k of ['demo', 'sound', 'warningSound']) $(k).checked = !!state[k];
  if (document.activeElement !== $('blocklist')) $('blocklist').value = (state.blocklist || []).join('\n');
  renderClock();

  const log = state.log || [];
  const ov = log.filter((e) => e.kind === 'overlay');
  const nav = ov.filter((e) => e.sinceNavStartMs != null).map((e) => e.sinceNavStartMs);
  const ev = ov.map((e) => e.sinceEventMs);
  const done = log.filter((e) => e.kind === 'complete');
  const fmtLate = (e) => `${e.lateMs} ms (${e.source}${e.demo ? ', demo' : ''})`;
  const rows = [
    ['Q2 · Fra navigering til varsel', stats(nav)],
    ['Q2 · Fra hendelse til varsel', stats(ev)],
    ['Q2 · Feil ved innsetting', String(log.filter((e) => e.kind === 'inject-failed').length)],
    ['Q5 · Fullført, forsinkelse', done.slice(0, 6).map(fmtLate).join(' · ') || '–'],
    ['Q5 · Alarmer, forsinkelse', log.filter((e) => e.kind === 'alarm').slice(0, 6).map((e) => `${e.lateMs} ms`).join(' · ') || '–'],
    ['Q5 · Pauser (Chrome lukket / dvale)', log.filter((e) => e.kind === 'gap').map((e) => `${e.gapS} s`).join(' · ') || '–'],
    ['Q1 · Lyd', log.filter((e) => e.kind === 'sound' || e.kind === 'sound-failed').slice(0, 4)
      .map((e) => (e.kind === 'sound' ? `${e.sound}: ${e.audioContext}` : `${e.sound}: feilet – ${e.error}`)).join(' · ') || '–'],
    ['Q1 · AudioContext i innholdsskript', [...new Set(ov.map((e) => e.contentScriptAudio))].join(', ') || '–'],
  ];
  $('summary').replaceChildren(...rows.flatMap(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v; dd.style.margin = 0;
    return [dt, dd];
  }));

  $('log').replaceChildren(...log.slice(0, 120).map((e) => {
    const tr = document.createElement('tr');
    const { t, kind, ...data } = e;
    for (const v of [time(t), kind, JSON.stringify(data)]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); }
    return tr;
  }));
}

chrome.storage.local.get(null).then((s) => { state = s; render(); });
chrome.storage.onChanged.addListener(() => chrome.storage.local.get(null).then((s) => { state = s; render(); }));
setInterval(renderClock, 250);

$('start').onclick = () => send({ type: 'start' });
$('stop').onclick = () => send({ type: 'stop' });
$('pause').onclick = () => send({ type: 'break' });
$('testSound').onclick = () => send({ type: 'test-sound' });
$('clear').onclick = () => send({ type: 'clear-log' });
$('copy').onclick = async () => {
  await navigator.clipboard.writeText(JSON.stringify({ userAgent: navigator.userAgent, log: state.log }, null, 2));
  $('copied').textContent = 'Kopiert';
};
const setting = (data) => send({ type: 'settings', data });
$('lengthMin').onchange = () => setting({ lengthMin: Math.max(1, Math.min(240, +$('lengthMin').value || 25)) });
$('breakMin').onchange = () => setting({ breakMin: Math.max(1, Math.min(60, +$('breakMin').value || 5)) });
for (const k of ['demo', 'sound', 'warningSound']) $(k).onchange = () => setting({ [k]: $(k).checked });
$('blocklist').onchange = () => setting({
  blocklist: $('blocklist').value.split('\n').map((l) => l.trim().toLowerCase()).filter(Boolean),
});
