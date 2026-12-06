// Sound, all synthesised with Web Audio (no files): an engine rumble that follows the throttle,
// the scanner's ping, a three-note chime for a discovery, a dock tone, a thud and a warning.

export function createAudio() {
  let ctx = null, master = null, engineGain = null, engineFilter = null;

  function unlock() {
    if (ctx) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
      data[i] = last * 6;
    }
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 180;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    source.connect(engineFilter).connect(engineGain).connect(master);
    source.start();
  }

  function tone(freq, start, length, type = 'sine', volume = 0.25, slideTo = null) {
    if (!ctx) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  const sounds = {
    scan: () => tone(880, 0, 0.5, 'sine', 0.18, 440),
    discovery: () => {
      tone(523, 0, 0.6, 'triangle', 0.2);
      tone(659, 0.12, 0.6, 'triangle', 0.2);
      tone(988, 0.24, 0.9, 'triangle', 0.18);
    },
    dock: () => {
      tone(330, 0, 0.4, 'sine', 0.2);
      tone(440, 0.15, 0.5, 'sine', 0.2);
    },
    thud: () => tone(90, 0, 0.35, 'sawtooth', 0.3, 40),
    warn: () => {
      tone(220, 0, 0.18, 'square', 0.12);
      tone(220, 0.25, 0.18, 'square', 0.12);
    },
    click: () => tone(1200, 0, 0.06, 'square', 0.05),
  };

  return {
    unlock,
    play(name) {
      if (sounds[name]) sounds[name]();
    },
    /** 0 silent, 1 thrust, above 1 boosting. */
    setEngine(level) {
      if (!ctx) return;
      engineGain.gain.setTargetAtTime(Math.min(0.9, level * 0.45), ctx.currentTime, 0.08);
      engineFilter.frequency.setTargetAtTime(160 + level * 260, ctx.currentTime, 0.1);
    },
  };
}
