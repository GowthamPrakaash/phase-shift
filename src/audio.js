// Tiny WebAudio synth: every sound is generated, no asset files.
PS.audio = (() => {
  let ctx = null, master = null, sfxBus = null, musicBus = null, droneNodes = null;
  let muted = false, sfxVol = 0.8, musicVol = 0.7;

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      // Sound effects and music have their own volume (Settings).
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.35 * sfxVol; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.35 * musicVol; musicBus.connect(master);
    } catch (e) { ctx = null; }
  }

  function tone({ type = 'square', f0 = 440, f1 = f0, dur = 0.1, vol = 0.3, delay = 0 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur = 0.2, vol = 0.2) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = vol;
    src.buffer = buf; src.connect(g); g.connect(sfxBus);
    src.start();
  }

  const sfx = {
    jump: () => tone({ type: 'square', f0: 260, f1: 520, dur: 0.09, vol: 0.12 }),
    land: () => tone({ type: 'triangle', f0: 140, f1: 70, dur: 0.06, vol: 0.15 }),
    shiftPrime: () => { tone({ type: 'sawtooth', f0: 880, f1: 220, dur: 0.18, vol: 0.12 }); tone({ type: 'sine', f0: 110, f1: 90, dur: 0.25, vol: 0.2 }); },
    shiftEcho: () => { tone({ type: 'sawtooth', f0: 220, f1: 880, dur: 0.18, vol: 0.12 }); tone({ type: 'sine', f0: 330, f1: 440, dur: 0.25, vol: 0.15 }); },
    blocked: () => { tone({ type: 'square', f0: 120, f1: 100, dur: 0.12, vol: 0.18 }); tone({ type: 'square', f0: 90, f1: 80, dur: 0.12, vol: 0.18, delay: 0.08 }); },
    grab: () => tone({ type: 'triangle', f0: 300, f1: 400, dur: 0.06, vol: 0.15 }),
    throw: () => tone({ type: 'triangle', f0: 400, f1: 200, dur: 0.1, vol: 0.15 }),
    plate: () => tone({ type: 'square', f0: 600, f1: 600, dur: 0.05, vol: 0.08 }),
    door: () => tone({ type: 'sawtooth', f0: 90, f1: 160, dur: 0.25, vol: 0.12 }),
    membrane: () => tone({ type: 'sine', f0: 1200, f1: 400, dur: 0.2, vol: 0.12 }),
    death: () => { noise(0.4, 0.3); tone({ type: 'sawtooth', f0: 300, f1: 40, dur: 0.5, vol: 0.2 }); },
    exit: () => [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.12, vol: 0.1, delay: i * 0.07 })),
    tick: () => tone({ type: 'square', f0: 1500, dur: 0.03, vol: 0.06 }),
    pulled: () => { tone({ type: 'sawtooth', f0: 160, f1: 900, dur: 0.3, vol: 0.14 }); noise(0.2, 0.1); },
    saved: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.16, vol: 0.12, delay: i * 0.09 })),
    splash: () => noise(0.15, 0.12),
    text: () => tone({ type: 'square', f0: 900 + Math.random() * 200, dur: 0.02, vol: 0.03 }),
    // Each speaker has their own voice blip so you can tell them apart by ear.
    voiceVESTA: () => tone({ type: 'square', f0: 180 + Math.random() * 30, dur: 0.04, vol: 0.05 }),
    voiceECHO: () => tone({ type: 'sine', f0: 1100 + Math.random() * 300, f1: 1400, dur: 0.035, vol: 0.07 }),
    voiceREN: () => tone({ type: 'triangle', f0: 420 + Math.random() * 60, dur: 0.035, vol: 0.08 }),
    receptor: () => tone({ type: 'sine', f0: 700, f1: 1400, dur: 0.2, vol: 0.12 }),
  };

  // A low two-oscillator drone whose pitch follows the active layer.
  function drone(layer) {
    if (!ctx || muted) return;
    if (!droneNodes) {
      const g = ctx.createGain(); g.gain.value = 0.05; g.connect(sfxBus);
      const a = ctx.createOscillator(); a.type = 'sine';
      const b = ctx.createOscillator(); b.type = 'triangle';
      a.connect(g); b.connect(g); a.start(); b.start();
      droneNodes = { a, b, g };
    }
    const t = ctx.currentTime;
    const base = layer === PS.PRIME ? 55 : 82.4;
    droneNodes.a.frequency.setTargetAtTime(base, t, 0.2);
    droneNodes.b.frequency.setTargetAtTime(base * (layer === PS.PRIME ? 1.5 : 1.26), t, 0.2);
  }

  return {
    unlock, drone,
    play(name) { if (sfx[name]) sfx[name](); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 1; return muted; },
    // Volumes 0..1 for sound effects and music.
    setVolume(sfx, music) {
      sfxVol = sfx; musicVol = music;
      if (sfxBus) sfxBus.gain.value = 0.35 * sfx;
      if (musicBus) musicBus.gain.value = 0.35 * music;
    },
    get ctx() { return ctx; }, get musicBus() { return musicBus; },
  };
})();
