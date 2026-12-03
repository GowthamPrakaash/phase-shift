// Generated chiptune music: a small step sequencer on the game's WebAudio context.
//
// Every track has two arrangements of the same song, one for each side. Both play at
// once and switching sides crossfades between them, so the music changes with Ren
// without ever losing its place. The bass is shared by both sides.
//   amber side: warm pulse-wave lead, plucky arpeggio, full drums
//   blue side:  glassy sine/triangle lead through an echo, softer drums
// In Act 3 the blue lead repeats the amber melody a beat late: the copy following Ren.
//
// Notation: tokens separated by spaces. A note ('a4', 'c#5', 'bb3'), '.' rest, '-' hold.
// `res` is how many 16th-note steps each token lasts. Chords drive the bass and arpeggios.
PS.music = (() => {
  // ---------- songs ----------
  const SONGS = {
    title: {
      bpm: 76, chords: 'Am F Dm E',
      bass: 'R - - - - - - - R - - - F - - -',
      amber: {
        lead: { wave: 'pulse25', res: 4, vol: 0.11, notes: 'e5 - - - c5 - - - d5 - f5 - e5 - - -' },
        arp: { wave: 'pulse12', oct: 4, res: 2, pat: [0, 1, 2, 1], vol: 0.05 },
      },
      blue: {
        lead: { wave: 'sine', res: 4, vol: 0.12, oct: 1, notes: 'a4 - - - a4 - - - f4 - a4 - g#4 - - -' },
        arp: { wave: 'triangle', oct: 5, res: 2, pat: [2, 1, 0, 1], vol: 0.05 },
      },
    },

    act1: {
      bpm: 100, chords: 'Am F C G Am F Dm E',
      bass: 'R . . R . . R . R . . R . F O .',
      amber: {
        lead: {
          wave: 'pulse25', res: 2, vol: 0.12,
          notes: 'a4 - c5 e5 - d5 c5 b4  a4 - - . f4 a4 c5 -  g4 - e4 g4 c5 - b4 c5  d5 - - . b4 - g4 . ' +
                 'a4 - c5 e5 - a5 g5 e5  f5 - e5 d5 c5 - a4 c5  d5 - c5 d5 f5 - e5 d5  e5 - - - g#4 - b4 -',
        },
        arp: { wave: 'pulse12', oct: 4, res: 1, pat: [0, 1, 2, 1], vol: 0.04 },
        drums: { k: 'x.......x.x.....', s: '....x.......x...', h: '..x...x...x...x.' },
      },
      blue: {
        lead: {
          wave: 'sine', res: 4, vol: 0.13,
          notes: 'e5 - - c5  c5 - a4 -  g4 - - e5  d5 - b4 -  c5 - e5 -  a5 - - f5  f5 - a5 -  g#5 - - -',
        },
        arp: { wave: 'triangle', oct: 5, res: 2, pat: [0, 2, 1, 2], vol: 0.045 },
        drums: { k: 'x.......x.......', h: '......x.......x.' },
      },
    },

    // Act 2: VESTA is fading, so the amber side keeps dropping out; the blue side grows.
    act2: {
      bpm: 84, chords: 'Dm Am Bb F Dm Am Gm A',
      bass: 'R - - . . . R . R - - . F . . .',
      amber: {
        lead: {
          wave: 'pulse25', res: 2, vol: 0.12,
          notes: 'd5 - - . a4 - . .  c5 - - . e5 - . .  d5 - c5 bb4 - - . .  a4 - - - . . . .  ' +
                 'f5 - - . e5 - d5 .  e5 - - . c5 - . .  d5 - bb4 - g4 - a4 bb4  a4 - - - c#5 - - -',
        },
        arp: { wave: 'pulse12', oct: 4, res: 2, pat: [0, 1, 2, 1], vol: 0.04 },
        drums: { k: 'x.........x.....', h: '....x.......x...' },
      },
      blue: {
        lead: {
          wave: 'triangle', res: 4, vol: 0.12,
          notes: 'a5 - - -  e5 - - -  f5 - d5 -  c6 - - -  d6 - a5 -  c6 - - -  bb5 - g5 -  c#6 - e6 -',
        },
        arp: { wave: 'sine', oct: 5, res: 1, pat: [0, 2, 1, 2], vol: 0.04 },
        drums: { k: 'x..x............' },
      },
    },

    // Act 3: the copy. The blue lead is the amber lead, one 8th late and an octave down.
    act3: {
      bpm: 116, chords: 'Em C D B Em C Am B',
      bass: 'R . R . R . R O R . R . R . F O',
      amber: {
        lead: {
          wave: 'pulse25', res: 2, vol: 0.12,
          notes: 'e5 - g5 - b5 - a5 g5  e5 - - . c5 d5 e5 -  f#5 - d5 - a4 - d5 f#5  d#5 - - - b4 - - .  ' +
                 'e5 g5 b5 e6 - d6 b5 g5  c6 - b5 a5 g5 - e5 -  a5 - g5 e5 c5 - e5 g5  f#5 - - - d#5 - b4 -',
        },
        arp: { wave: 'pulse12', oct: 4, res: 1, pat: [0, 1, 2, 0, 1, 2, 0, 1], vol: 0.04 },
        drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...xx' },
      },
      blue: {
        lead: { wave: 'triangle', res: 2, vol: 0.12, oct: -1, follow: 1 },
        arp: { wave: 'sine', oct: 5, res: 1, pat: [2, 1, 0, 1], vol: 0.035 },
        drums: { k: 'x.......x.......', h: 'x.x.x.x.x.x.x.x.' },
      },
    },

    ending: {
      bpm: 80, chords: 'C G Am F C G F C',
      bass: 'R - - - - - - - F - - - R - - -',
      amber: {
        lead: {
          wave: 'pulse25', res: 2, vol: 0.12,
          notes: 'c5 - e5 - g5 - - -  b4 - d5 - g5 - - -  a4 - c5 - e5 - - -  a4 - - - c5 - f5 -  ' +
                 'e5 - - - g5 - c6 -  b5 - - - a5 - g5 -  a5 - - - g5 - f5 e5  c5 - - - - - - -',
        },
        arp: { wave: 'pulse12', oct: 4, res: 2, pat: [0, 1, 2, 1], vol: 0.04 },
      },
      blue: {
        lead: { wave: 'sine', res: 4, vol: 0.13, notes: 'g5 - - -  d5 - - -  e5 - - -  f5 - - -  g5 - - -  d6 - - -  c6 - a5 -  g5 - - -' },
        arp: { wave: 'triangle', oct: 5, res: 2, pat: [2, 1, 0, 1], vol: 0.045 },
      },
    },
  };

  // ---------- notes and chords ----------
  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function midi(name) {
    const m = /^([a-g])(#|b)?(-?\d)$/.exec(name);
    if (!m) return null;
    return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // 'Am' -> semitone of the root and the chord's three notes above it.
  function chord(name) {
    const m = /^([A-G])(#|b)?(m|dim)?$/.exec(name);
    const root = SEMI[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const third = m[3] ? 3 : 4, fifth = m[3] === 'dim' ? 6 : 7;
    return { root, tones: [0, third, fifth] };
  }

  // Turn a song into per-step events once: { [step]: [{ part, side, m, len, ... }] }.
  function compile(song) {
    const chords = song.chords.split(/\s+/).map(chord);
    const bars = chords.length, steps = bars * 16;
    const ev = Array.from({ length: steps }, () => []);
    const add = (s, e) => ev[((s % steps) + steps) % steps].push(e);

    function melody(side, part) {
      let src = part, shift = 0;
      if (part.follow) { src = song.amber.lead; shift = part.follow * src.res; }
      const toks = src.notes.trim().split(/\s+/);
      toks.forEach((tok, i) => {
        const m = midi(tok);
        if (m === null) return;
        let len = 1;
        while (toks[i + len] === '-') len++;
        add(i * src.res + shift, { kind: 'lead', side, m: m + 12 * (part.oct || 0), len: len * src.res, wave: part.wave, vol: part.vol });
      });
    }
    for (const side of ['amber', 'blue']) {
      const a = song[side];
      if (!a) continue;
      if (a.lead) melody(side, a.lead);
      if (a.arp) {
        const p = a.arp;
        for (let s = 0, n = 0; s < steps; s += p.res, n++) {
          const c = chords[Math.floor(s / 16)];
          const tone = c.tones[p.pat[n % p.pat.length]];
          add(s, { kind: 'arp', side, m: 12 * (p.oct + 1) + c.root + tone, len: p.res, wave: p.wave, vol: p.vol });
        }
      }
      if (a.drums) for (const [d, pat] of Object.entries(a.drums))
        for (let s = 0; s < steps; s++) if (pat[s % 16] === 'x') add(s, { kind: 'drum', side, drum: d });
    }
    // Shared bass from the chord roots: R root, F fifth, O octave.
    const bt = song.bass.split(/\s+/);
    for (let s = 0; s < steps; s++) {
      const tok = bt[s % 16];
      if (!'RFO'.includes(tok)) continue;
      let len = 1;
      while (bt[(s + len) % 16] === '-' && len < 16 - (s % 16)) len++;
      const c = chords[Math.floor(s / 16)];
      const m = 36 + c.root + (tok === 'F' ? 7 : tok === 'O' ? 12 : 0);
      add(s, { kind: 'bass', side: 'both', m, len });
    }
    return { ev, steps, step: 60 / song.bpm / 4 };
  }
  const compiled = {};
  for (const k in SONGS) compiled[k] = compile(SONGS[k]);

  // ---------- synth ----------
  let ctx = null, waves = {}, noiseBuf = null;
  function setupCtx(c) {
    ctx = c;
    // Pulse waves with a narrow duty cycle: the classic chiptune lead sound.
    const pulse = (duty) => {
      const n = 32, re = new Float32Array(n), im = new Float32Array(n);
      for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
      return ctx.createPeriodicWave(re, im);
    };
    waves = { pulse25: pulse(0.25), pulse12: pulse(0.125) };
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function note(dest, wave, f, t, dur, vol, release = 0.06) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (waves[wave]) o.setPeriodicWave(waves[wave]); else o.type = wave;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.setTargetAtTime(vol * 0.55, t + 0.02, dur * 0.4);
    g.gain.setTargetAtTime(0.0001, t + dur, release / 3);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + release * 2 + 0.05);
  }
  function drum(dest, kind, t) {
    if (kind === 'k') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.38, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.2);
      return;
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = kind === 's' ? 'bandpass' : 'highpass';
    f.frequency.value = kind === 's' ? 1800 : 7000;
    const dur = kind === 's' ? 0.12 : 0.035, vol = kind === 's' ? 0.16 : 0.06;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 0.1); src.stop(t + dur + 0.02);
  }

  // ---------- playback ----------
  // A playing track: its own gain (for fading between tracks) and one gain per side.
  let cur = null;        // { name, song, out, amber, blue, step, next }
  let want = null;       // track the game wants
  let side = 0;          // 0 amber, 1 blue
  const LOOK = 0.25;     // seconds scheduled ahead

  function startTrack(name) {
    const bus = PS.audio.musicBus, t = ctx.currentTime;
    if (cur) {
      // Fade the old track out and let it go.
      const old = cur;
      old.out.gain.setTargetAtTime(0.0001, t, 0.25);
      setTimeout(() => { try { old.out.disconnect(); } catch (e) {} }, 1500);
      cur = null;
    }
    if (!name) return;
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.setTargetAtTime(1, t, 0.3); out.connect(bus);
    const amber = ctx.createGain(), blue = ctx.createGain(), both = ctx.createGain();
    amber.gain.value = side ? 0 : 1; blue.gain.value = side ? 1 : 0;
    amber.connect(out); both.connect(out);
    // The blue side plays through an echo.
    const song = compiled[name];
    const delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    delay.delayTime.value = song.step * 3; fb.gain.value = 0.32; wet.gain.value = 0.45;
    blue.connect(out); blue.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(out);
    cur = { name, song, out, amber, blue, both, step: 0, next: t + 0.08 };
  }

  function schedule(e, t) {
    const dest = e.side === 'amber' ? cur.amber : e.side === 'blue' ? cur.blue : cur.both;
    const dur = e.len * cur.song.step;
    if (e.kind === 'drum') drum(dest, e.drum, t);
    else if (e.kind === 'bass') note(dest, 'triangle', hz(e.m), t, dur * 0.9, 0.22, 0.05);
    else note(dest, e.wave, hz(e.m), t, dur * (e.kind === 'arp' ? 0.6 : 0.92), e.vol, e.side === 'blue' ? 0.25 : 0.06);
  }

  // Called every game frame. Schedules notes a little ahead of time.
  function update() {
    const c = PS.audio.ctx;
    if (!c || !PS.audio.musicBus || c.state !== 'running') return;
    if (c !== ctx) setupCtx(c);
    if ((cur ? cur.name : null) !== want) startTrack(want);
    if (!cur) return;
    const now = ctx.currentTime;
    if (cur.next < now - 0.3) cur.next = now + 0.05; // fell behind (tab was asleep): skip ahead
    while (cur.next < now + LOOK) {
      for (const e of cur.song.ev[cur.step % cur.song.steps]) schedule(e, cur.next);
      cur.next += cur.song.step;
      cur.step++;
    }
  }

  // Crossfade to a side.
  function setSide(s) {
    if (s === side) return;
    side = s;
    if (!cur || !ctx) return;
    const t = ctx.currentTime;
    cur.amber.gain.setTargetAtTime(s ? 0 : 1, t, 0.08);
    cur.blue.gain.setTargetAtTime(s ? 1 : 0, t, 0.08);
  }

  // Pause the sound while the game's tab is hidden.
  if (typeof document !== 'undefined' && document.addEventListener)
    document.addEventListener('visibilitychange', () => {
      const c = PS.audio.ctx;
      if (!c) return;
      if (document.hidden) c.suspend(); else c.resume();
    });

  return {
    update,
    play(name) { want = name || null; },
    setSide,
    get track() { return cur ? cur.name : null; },
    SONGS,
  };
})();
