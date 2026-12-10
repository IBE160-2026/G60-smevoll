// Plays the spike's sounds (Q1). An offscreen document with reason AUDIO_PLAYBACK needs no user gesture.
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== 'beep') return;
  const ctx = new AudioContext();
  const notes = msg.kind === 'warning' ? [660] : [523, 659, 784];   // warning: one tone; end: a short chord run
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.start(t); o.stop(t + 0.32);
  });
  reply({ state: ctx.state });
});
