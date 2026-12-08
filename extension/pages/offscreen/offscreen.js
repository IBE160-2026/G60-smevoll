// The offscreen document (AUDIO_PLAYBACK): the only place audio plays.
// It answers only messages with target OFFSCREEN_TARGET and never touches storage.

import { OFFSCREEN_TARGET, OFFSCREEN_PLAY_SOUND } from '../../shared/messages.js';

const FREQUENCY_HZ = 587;
const PEAK_GAIN = 0.2;
const FLOOR_GAIN = 0.0001;
const ATTACK_S = 0.02;
const DECAY_S = 0.6;
const STOP_S = 0.65;

// One short, calm sine tone: soft attack, exponential decay, stopped well under 0.8 s.
export function playEndTone(ctx) {
  const t = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = FREQUENCY_HZ;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(FLOOR_GAIN, t);
  gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, t + ATTACK_S);
  gain.gain.exponentialRampToValueAtTime(FLOOR_GAIN, t + DECAY_S);
  oscillator.start(t);
  oscillator.stop(t + STOP_S);
}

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
  if (message.type !== OFFSCREEN_PLAY_SOUND || message.sound !== 'end') {
    sendResponse({ ok: false });
    return false;
  }
  try {
    playEndTone(audioContext());
    sendResponse({ ok: true });
  } catch (error) {
    console.error('offscreen: end tone failed', error);
    sendResponse({ ok: false });
  }
  return false;
});
