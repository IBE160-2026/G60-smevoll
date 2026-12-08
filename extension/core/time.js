// Time helpers (AD-4, AD-16). Pure: the current time always arrives as `now`.

// Milliseconds per "minute": 1 000 in demo mode, 60 000 otherwise.
export function unitMs(demo) {
  return demo ? 1000 : 60000;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

// Local calendar day of `now` as YYYY-MM-DD.
export function localDate(now) {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
