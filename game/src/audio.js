// TUMBLEYARD — synthesized sounds (WebAudio oscillators + noise, no audio files).
export function createSounds() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, vol, low) {
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 800;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }
  return {
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'square', 0.08); },
    thud(s) { const v = Math.min(0.3, (s || 200) / 1200); noise(0.12, v, 300); tone(90, 0.12, 'sine', v, 45); },
    crack() { noise(0.15, 0.25, 2400); tone(300, 0.08, 'square', 0.1, 120); },
    pop() { tone(500, 0.12, 'sine', 0.25, 1200); noise(0.06, 0.15, 3000); },
    boom() { noise(0.7, 0.5, 400); tone(70, 0.6, 'sine', 0.4, 28); },
    fanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.18), i * 110));
    },
  };
}
