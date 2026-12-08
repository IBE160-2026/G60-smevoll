// Makes the Chrome timers match the saved state (AD-5). Every firing is a tick.
// Failed Chrome calls are caught and logged; arming never rejects.

export const ALARMS = Object.freeze({
  end: 'end',
  break: 'break',
  warning: 'warning',
  heartbeat: 'heartbeat',
});

const HEARTBEAT_PERIOD_MIN = 0.5;

// The warning setTimeout; module-level so the next arm can clear it.
let warningTimeout = null;

// Pure: when each end-type alarm should fire (ms since epoch), or null for none.
export function alarmPlan(state) {
  return {
    end: state.phase === 'running' && state.session ? state.session.endsAt : null,
    break: state.phase === 'break' && state.breakEndsAt !== null && state.breakEndsAt !== undefined
      ? state.breakEndsAt
      : null,
    warning: state.warning ? state.warning.deadline : null,
  };
}

async function attempt(label, call) {
  try {
    return await call();
  } catch (error) {
    console.error(`timers: ${label} failed`, error);
    return undefined;
  }
}

export async function armTimers(state, onWarningTimeout) {
  const plan = alarmPlan(state);

  if (warningTimeout !== null) {
    clearTimeout(warningTimeout);
    warningTimeout = null;
  }
  if (plan.warning !== null) {
    warningTimeout = setTimeout(() => {
      warningTimeout = null;
      onWarningTimeout();
    }, Math.max(0, plan.warning - Date.now()));
  }

  for (const name of [ALARMS.end, ALARMS.break, ALARMS.warning]) {
    const when = plan[name];
    if (when !== null) await attempt(`create ${name}`, () => chrome.alarms.create(name, { when }));
    else await attempt(`clear ${name}`, () => chrome.alarms.clear(name));
  }

  // Created only when absent, so frequent events cannot keep postponing it.
  const heartbeat = await attempt('get heartbeat', () => chrome.alarms.get(ALARMS.heartbeat));
  if (!heartbeat) {
    await attempt('create heartbeat', () =>
      chrome.alarms.create(ALARMS.heartbeat, { periodInMinutes: HEARTBEAT_PERIOD_MIN }));
  }
}
