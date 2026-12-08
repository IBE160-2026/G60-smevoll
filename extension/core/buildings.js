// Building types and their required focus minutes (AD-13). Pure.
// Types are numbers 1–6; Norwegian names live only in shared/text.js.

export const REQUIRED_MINUTES = Object.freeze({ 1: 60, 2: 120, 3: 180, 4: 240, 5: 300, 6: 360 });

export function requiredMinutes(type) {
  return REQUIRED_MINUTES[type];
}

// The only place that decides which types can be picked. Today: all six.
export function availableTypes(progress) {
  return [1, 2, 3, 4, 5, 6];
}

// Sum of the requirements of every finished building plus the minutes under construction.
export function totalMinutes(finished, minutes) {
  let total = minutes;
  for (const type of finished) total += requiredMinutes(type);
  return total;
}
