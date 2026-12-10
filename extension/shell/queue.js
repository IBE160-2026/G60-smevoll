// One event at a time (AD-3): load → tick → event → save → arm → effects → reply.

import { reduce } from '../core/reduce.js';
import { tick } from '../core/events.js';

// Returns enqueue(event) → Promise<result>. A failing step is logged, rejects
// that event's promise, runs none of its effects, and the next event still runs.
export function createQueue({ load, save, arm, runEffects, now = Date.now }) {
  let tail = Promise.resolve();

  async function step(event) {
    try {
      const state = await load();
      const at = now();
      const ticked = reduce(state, tick(), at);
      const handled = reduce(ticked.state, event, at);
      await save(handled.state);
      await arm(handled.state);
      await runEffects([...ticked.effects, ...handled.effects]);
      return handled.result;
    } catch (error) {
      console.error('queue: event failed', event && event.type, error);
      throw error;
    }
  }

  return function enqueue(event) {
    const run = tail.then(() => step(event));
    tail = run.catch(() => {});
    return run;
  };
}
