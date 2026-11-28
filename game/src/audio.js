// Baste & Bolt — audio.js
// Synthesised WebAudio sound effects only. No audio files, no network.
// Music is off by design (SFX only) to keep the build tight.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }

  const sfx = {
    jump()   { tone(280, 0.16, 'square', 0.07, 520); },
    roll()   { tone(180, 0.12, 'triangle', 0.08, 90); },
    corn()   { tone(880, 0.09, 'sine', 0.12); setTimeout(() => tone(1320, 0.12, 'sine', 0.10), 70); },
    pepper() { tone(1400, 0.10, 'sawtooth', 0.07, 500); },
    stun()   { tone(220, 0.35, 'sawtooth', 0.09, 90); },
    hurt()   { tone(160, 0.30, 'sawtooth', 0.12, 60); },
    pot()    { tone(520, 0.18, 'triangle', 0.10, 180); },
    checkpoint() { tone(660, 0.12, 'sine', 0.11); setTimeout(() => tone(990, 0.18, 'sine', 0.11), 110); },
    escape() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 130)); },
    caught() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sawtooth', 0.09), i * 150)); },
    click()  { tone(700, 0.06, 'sine', 0.08); },
  };

  return {
    play(name) { if (sfx[name]) sfx[name](); },
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    unlock() { ac(); },
  };
}
