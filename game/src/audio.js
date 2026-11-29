// All sound is synthesized with WebAudio: a soft two-note pad, a low night-air hush,
// and a quiet chime when a ring settles. Nothing is loaded from a file, and the master
// volume only ever fades downward as the session winds down.

export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let hushGain = null;
  let muted = false;
  let level = 1;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      // The pad: two detuned triangle waves a soft fifth apart, through a lowpass that
      // breathes almost imperceptibly, so the tone never sits still yet never moves.
      padGain = ctx.createGain();
      padGain.gain.value = 0.05;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.4;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.value = 220;
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.value = 329.63;
      const o3 = ctx.createOscillator();
      o3.type = 'sine';
      o3.frequency.value = 110;
      const o3Gain = ctx.createGain();
      o3Gain.gain.value = 0.5;
      o1.connect(filter);
      o2.connect(filter);
      o3.connect(o3Gain);
      o3Gain.connect(filter);
      filter.connect(padGain);
      padGain.connect(master);
      o1.start();
      o2.start();
      o3.start();
      lfo.start();

      // The hush: looped noise, very quiet, through a low lowpass — night air.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 240;
      hushGain = ctx.createGain();
      hushGain.gain.value = 0.012;
      noise.connect(noiseFilter);
      noiseFilter.connect(hushGain);
      hushGain.connect(master);
      noise.start();

      applyLevel();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function applyLevel() {
    if (!ctx || !master) return;
    const target = muted ? 0 : 0.9 * level;
    master.gain.setTargetAtTime(target, ctx.currentTime, 1.2);
  }

  return {
    /** Start (or resume) the audio. Call from a user gesture; browsers block sound before one. */
    ensure,
    /** The wind-down level, 0..1: the pad and the hush fade together, never jump. */
    setLevel(value) {
      level = Math.max(0, Math.min(1, value));
      applyLevel();
    },
    /** A soft chime when a ring settles: a high sine with a slow, warm decay. */
    chime() {
      if (!ctx || !master || muted) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 1318.5;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16 * level, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 3);
      osc2.stop(t + 3);
    },
    setMuted(value) {
      muted = value;
      applyLevel();
    },
    get muted() {
      return muted;
    },
    get ready() {
      return ctx !== null;
    },
  };
}
