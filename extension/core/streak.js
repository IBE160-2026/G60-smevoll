// Streak of consecutive local calendar days with a completed session (FR-17, FR-18, AD-16).
// Pure: dates and today are local YYYY-MM-DD strings; day steps use calendar arithmetic (never ±24 h),
// so DST days count as one day each. Never throws.

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Calendar arithmetic on plain numbers (core/ uses no Date outside time.js).
function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y, m) {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

// The YYYY-MM-DD string itself when it names a real calendar day, else null.
function validDate(value) {
  if (typeof value !== 'string') return null;
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return value;
}

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

// The calendar day before a valid YYYY-MM-DD string.
function dayBefore(date) {
  let [y, m, d] = date.split('-').map(Number);
  d -= 1;
  if (d === 0) {
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
    d = daysInMonth(y, m);
  }
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

// Consecutive days ending today if today is in dates; else ending yesterday (today counts as unbroken
// until local midnight); else 0. Unsorted and duplicate dates are fine; invalid entries are ignored;
// a non-array dates or an invalid today gives 0.
export function streak(dates, today) {
  if (!Array.isArray(dates) || validDate(today) === null) return 0;
  const days = new Set();
  for (const value of dates) {
    const date = validDate(value);
    if (date !== null) days.add(date);
  }
  let day = days.has(today) ? today : dayBefore(today);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = dayBefore(day);
  }
  return count;
}
