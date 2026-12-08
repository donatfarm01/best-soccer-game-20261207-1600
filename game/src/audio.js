// Ember Coast Cup — tiny synthesized sounds (Web Audio, no assets).
// Every call is guarded: before the first user gesture there is no
// AudioContext yet, and everything is a silent no-op.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') void ctx.resume();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  function noise(dur, gain, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq;
      f.Q.value = 0.7;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick() {
      tone(150, 0.09, 'sine', 0.25, 55);
    },
    click() {
      tone(620, 0.05, 'square', 0.08);
    },
    whistle(long) {
      tone(2350, 0.16, 'square', 0.06);
      setTimeout(() => tone(2350, long ? 0.5 : 0.16, 'square', 0.06), 200);
    },
    cheer() {
      noise(1.4, 0.22, 900);
    },
  };
}
