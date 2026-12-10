// Sound via one on-demand offscreen document (AUDIO_PLAYBACK). All audio plays there;
// this module only makes sure the document exists and sends it the play message.
// Every failure is caught and logged: playSound never throws or rejects.

import { OFFSCREEN_TARGET, OFFSCREEN_PLAY_SOUND } from '../shared/messages.js';

export const OFFSCREEN_PATH = 'pages/offscreen/offscreen.html';

const JUSTIFICATION = 'Plays the short end-of-session tone and the optional warning tone';

// Shared by overlapping calls, so at most one document is created.
let ensureInFlight = null;

// Chrome closes an idle AUDIO_PLAYBACK document after ~30 s of silence, so the
// check runs on every call instead of caching a flag. Rejects on failure.
export function ensureOffscreen() {
  if (!ensureInFlight) {
    ensureInFlight = runEnsure().finally(() => {
      ensureInFlight = null;
    });
  }
  return ensureInFlight;
}

async function runEnsure() {
  const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (Array.isArray(contexts) && contexts.length > 0) return;
  await chrome.offscreen.createDocument({
    url: OFFSCREEN_PATH,
    reasons: ['AUDIO_PLAYBACK'],
    justification: JUSTIFICATION,
  });
}

export async function playSound(sound) {
  try {
    await ensureOffscreen();
  } catch (error) {
    console.error('playSound: offscreen document failed', error);
    return;
  }
  try {
    const reply = await chrome.runtime.sendMessage({
      target: OFFSCREEN_TARGET,
      type: OFFSCREEN_PLAY_SOUND,
      sound,
    });
    if (reply === null || typeof reply !== 'object' || reply.ok !== true) {
      console.error('playSound: offscreen did not play', sound, reply);
    }
  } catch (error) {
    console.error('playSound: send failed', sound, error);
  }
}
