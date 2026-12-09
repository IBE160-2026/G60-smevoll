// The offscreen document (AUDIO_PLAYBACK): the only place audio plays.
// It answers only messages with target OFFSCREEN_TARGET and never touches storage.

import { OFFSCREEN_TARGET, OFFSCREEN_PLAY_SOUND } from '../../shared/messages.js';

const FLOOR_GAIN = 0.0001;

// The end tone (Story 1.7): one short, calm sine tone, soft attack, exponential decay, stopped well under 0.8 s.
export const END_TONE = Object.freeze({ frequencyHz: 587, peakGain: 0.2, attackS: 0.02, decayS: 0.6, stopS: 0.65 });

// The warning tone (Story 4.2, FR-6, SM-C1): lower, quieter and shorter than the end tone; one plain pitch with
// no rise or second note, so it reads as a neutral notice and never as a reward.
export const WARNING_TONE = Object.freeze({ frequencyHz: 392, peakGain: 0.12, attackS: 0.02, decayS: 0.3, stopS: 0.35 });

function playTone(ctx, tone) {
  const t = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = tone.frequencyHz;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(FLOOR_GAIN, t);
  gain.gain.exponentialRampToValueAtTime(tone.peakGain, t + tone.attackS);
  gain.gain.exponentialRampToValueAtTime(FLOOR_GAIN, t + tone.decayS);
  oscillator.start(t);
  oscillator.stop(t + tone.stopS);
}

export function playEndTone(ctx) {
  playTone(ctx, END_TONE);
}

export function playWarningTone(ctx) {
  playTone(ctx, WARNING_TONE);
}

// The sounds the reducer can ask for (AD-12).
const TONES = Object.freeze({ end: playEndTone, warning: playWarningTone });

// Created on first use and reused; resumed if the browser suspended it.
let context = null;

function audioContext() {
  if (!context) context = new AudioContext();
  if (context.state === 'suspended') {
    context.resume().catch((error) => console.error('offscreen: resume failed', error));
  }
  return context;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message === null || typeof message !== 'object' || message.target !== OFFSCREEN_TARGET) {
    return false;
  }
  const play = typeof message.sound === 'string' && Object.hasOwn(TONES, message.sound) ? TONES[message.sound] : null;
  if (message.type !== OFFSCREEN_PLAY_SOUND || play === null) {
    sendResponse({ ok: false });
    return false;
  }
  try {
    play(audioContext());
    sendResponse({ ok: true });
  } catch (error) {
    console.error('offscreen: tone failed', message.sound, error);
    sendResponse({ ok: false });
  }
  return false;
});
