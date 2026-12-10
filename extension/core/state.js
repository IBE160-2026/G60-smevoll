// Stored state shape (AD-6) and version (AD-17). Pure: no chrome, no Date.now().

// Raise in the same change that alters the AD-6 shape. From the v1 tag on, that
// change also adds a step to core/migrate.js with its own test (Story 5.3).
export const SCHEMA_VERSION = 1;

function initialProgress() {
  return {
    minutes: 0,
    finished: [],
    pick: 1,
    pickLocked: false,
    streakDates: [],
    seen: { finishedCount: 0, minutes: 0 },
  };
}

// Returns a fresh object on every call; callers may mutate it freely.
export function initialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      lengthMin: 25,
      breakMin: 5,
      timerDisplay: 'corner',
      sound: true,
      warningSound: false,
    },
    blocklist: ['youtube.com', 'tiktok.com', 'instagram.com', 'reddit.com'],
    activeMode: 'real',
    phase: 'idle',
    session: null,
    breakEndsAt: null,
    lastChoice: null,
    progress: {
      real: initialProgress(),
      demo: initialProgress(),
    },
    lastSeen: 0,
    warning: null,
  };
}
