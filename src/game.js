// Game states, story flow, HUD and the main loop.
PS.game = (() => {
  const T = PS.T;
  let state = 'title';        // title | rooms | settings | card | intro | steal | play | paused | ending | fade
  let levelIndex = 0;
  let world = null, player = null;
  let cam = { x: 0, y: 0 };
  let t = 0, levelT = 0, deadT = 0, shiftFx = 0, deaths = 0, shifts = 0;
  let roomTime = 0, roomFalls = 0; // whole visit to the current room, restarts included
  let hist = [];              // Ren's input on each frame of this attempt (the copy repeats it)
  let deathCause = null;
  let intro = null;           // { lines, i, chars }
  let ending = null;          // 'prime' | 'echo'
  let endT = 0;
  let toast = null;
  let activeLog = null;       // the sign or log Ren is touching
  let logRect = null;         // where that log box was drawn this frame (toasts keep clear of it)
  let menu = { sel: 0 };      // selection for title / pause / rooms
  let roomsReturn = 'title';  // where the rooms list goes back to
  let pauseFrom = 'play';     // what Resume returns to: play, or the room-start dialogue
  let settingsFrom = 'title'; // where the settings screen goes back to
  let fade = null;            // fading out before a change: { t, n, from, then }
  let fadeIn = 0;             // frames left of fading back in
  let card = null;            // act title card: { act, t, next }
  const FADE = 16;
  let resetArmed = 0;         // frames left to confirm "reset progress"
  let roomsScroll = 0;        // first visible row of the rooms list
  // Tappable areas from the last drawn frame (UI coords), and a tap waiting to be handled.
  let hot = [], tapAt = null;
  const touch = () => PS.controls.device === 'touch';
  const S = () => PS.save.settings;


  // Progress lives in PS.save (src/save.js). `reached` is the furthest room unlocked.
  function completeRoom(i, finished = false, endingName = null) {
    PS.save.completeRoom(i, { saved: world ? world.saved : 0, time: roomTime, falls: roomFalls, finished, ending: endingName });
  }
  // Sleepers saved across the whole game, and how many there are to save.
  const crewSaved = () => PS.save.crewSaved();
  function podsIn(def) {
    let n = 0;
    for (const row of def.map) for (const ch of row) { const L = def.legend && def.legend[ch]; if (L && L.pod) n += L.crew || 1; }
    return n;
  }
  const crewTotal = () => PS.LEVELS.reduce((n, d) => n + podsIn(d), 0);

  function roomStatus(i) {
    const v = PS.save.progress, def = PS.LEVELS[i];
    if (def.bonus) return v.best[i] ? 'completed' : v.bonusFound.includes(def.id) ? 'found' : null;
    if (i < v.reached || v.finished) return 'completed';
    if (i === v.reached) return 'in progress';
    return null;
  }

  function loadLevel(i, showIntro = true, fresh = true) {
    levelIndex = PS.clamp(i, 0, PS.LEVELS.length - 1);
    if (fresh) { roomTime = 0; roomFalls = 0; }
    const def = PS.LEVELS[levelIndex];
    world = new PS.World(def);
    player = new PS.Player(world.start.x, world.start.y, def.startLayer || PS.PRIME);
    PS.fx.length = 0;
    levelT = 0; deadT = 0; shiftFx = 0; hist = []; deathCause = null;
    snapCam();
    PS.traceBeams(world);
    const begin = () => {
      if (showIntro && def.intro && def.intro.length) { intro = { lines: def.intro, i: 0, chars: 0 }; state = 'intro'; }
      else state = 'play';
    };
    // The first room of each act opens with the act's title card.
    const act = showIntro && PS.ACTS.find((a) => a.from === levelIndex);
    if (act) { card = { act, t: 0, next: begin }; state = 'card'; } else begin();
    activeLog = null;
    PS.audio.drone(player.layer);
  }

  function restart() {
    const keepRead = world ? world.terminals.map((x) => x.read) : [];
    const keepGone = world ? world.exits.map((x) => x.missing) : [];
    loadLevel(levelIndex, false, false);
    world.terminals.forEach((x, i) => { x.read = !!keepRead[i]; });
    world.exits.forEach((x, i) => { if (keepGone[i]) crystalGone(x); });
  }

  function snapCam() {
    cam.x = targetCam().x; cam.y = targetCam().y;
  }
  function targetCam() {
    const cx = world.pw <= PS.W ? (world.pw - PS.W) / 2 : PS.clamp(player.x + 5 - PS.W / 2 + player.facing * 24, 0, world.pw - PS.W);
    const cy = world.ph <= PS.H ? (world.ph - PS.H) / 2 : PS.clamp(player.y + 7 - PS.H / 2, 0, world.ph - PS.H);
    return { x: cx, y: cy };
  }

  // ---------- simulation ----------
  function stepWorld(input) {
    const w = world;
    // Blinking blocks only matter on the amber side, so only amber things keep them from appearing.
    w.updateFlicker([...(player.layer === PS.PRIME && !player.dead ? [player.body()] : []), ...w.crates.filter((c) => c.layer === PS.PRIME && !c.held)]);
    PS.traceBeams(w);
    for (const c of w.crates) {
      const before = c.y;
      c.update(w);
      // A floating box carries whoever stands on it, so its bobbing never shoves Ren off.
      const b = player.body();
      if (!c.held && !player.dead && player.layer === c.layer && player.vy >= 0 &&
          b.x + b.w > c.x && b.x < c.x + c.w && b.y + b.h >= before - 1 && b.y + b.h <= c.y + 6) {
        const ny = c.y - player.h;
        if (w.boxFree({ ...b, y: b.y + (ny - player.y) }, player.layer)) player.y = ny;
      }
    }
    player.update(w, input);
    if (w.copy) stepCopy(w, input);

    // Plates: pressed by the player or a crate in the plate's layer.
    const sig = {};
    for (const p of w.plates) {
      const zone = { x: p.x + 1, y: p.y - 3, w: p.w - 2, h: 7 };
      const was = p.down;
      p.down = (!player.dead && player.layer === p.layer && PS.overlap(player, zone)) ||
        (w.copy && !w.copy.dead && w.copy.layer === p.layer && PS.overlap(w.copy, zone)) ||
        w.crates.some((c) => c.layer === p.layer && !c.held && PS.overlap(c, zone));
      if (p.down && !was) PS.audio.play('plate');
      sig[p.id] = sig[p.id] || p.down;
    }
    for (const id in sig) w.signals[id] = sig[id];

    for (const d of w.doors) {
      let open = w.test(d.open);
      if (!open && d.isOpen) {
        // Never slam shut on something standing in the doorway.
        const blocked = d.cells.some((c) => (PS.onSide(d, player.layer) && PS.overlap(player.body(), c)) ||
          (w.copy && !w.copy.dead && PS.overlap(w.copy.body(), c)) ||
          w.crates.some((cr) => PS.onSide(d, cr.layer) && PS.overlap(cr, c)));
        if (blocked) open = true;
      }
      if (open !== d.isOpen) PS.audio.play('door');
      d.isOpen = open;
      d.anim += ((open ? 1 : 0) - d.anim) * 0.25;
    }

    for (const r of w.receptors) {
      if (r.lit && !r.wasLit) PS.audio.play('receptor');
      r.wasLit = r.lit;
    }

    // Lifts: a sleep pod resting on one is carried away to safety.
    for (const lf of w.lifts) {
      const zone = { x: lf.x + 1, y: lf.y - 4, w: lf.w - 2, h: 8 };
      for (const c of w.crates) {
        if (!c.pod || c.held || !PS.overlap(c, zone)) continue;
        w.crates.splice(w.crates.indexOf(c), 1);
        w.saved += c.crew;
        w.rising.push({ x: c.x, y: c.y, t: 0, seed: c.seed });
        PS.audio.play('saved');
        PS.burst(c.x + 7, c.y + 7, C.greenLt, 20, 2);
        toast = { text: `${c.crew === 1 ? 'SLEEPER' : c.crew + ' SLEEPERS'} SAVED`, life: 120 };
        break;
      }
    }
    for (const r of w.rising) r.t++;

    for (let i = PS.fx.length - 1; i >= 0; i--) {
      const p = PS.fx[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life--;
      if (p.life <= 0) PS.fx.splice(i, 1);
    }

    if (!player.dead) {
      for (const ex of w.exits) {
        // ECHO's theft: as Ren closes in on the crystal (on either side), it's taken.
        const pcx = player.x + player.w / 2;
        if (ex.steal && !ex.missing && pcx > ex.x - 24 && pcx < ex.x + T + 24) return startSteal(ex);
        // The backup core: reaching the bottom of the shaft, on either side, starts the scene.
        if (ex.core) { if (!ex.sealed && player.ground && player.y + player.h >= ex.y + T - 1) return startSeal(ex); continue; }
        const zone = { x: ex.x + 2, y: ex.y - 8, w: ex.w - 4, h: ex.h + 8 };
        if (!PS.overlap(player, zone) || (ex.layer !== undefined && ex.layer !== player.layer)) continue;
        if (ex.missing) { player.say('missing'); continue; }
        // Some exits have a last word before the room ends (ECHO's heart).
        if (ex.talk) { player.vx = 0; intro = { lines: ex.talk, i: 0, chars: 0, after: () => finishLevel(ex) }; state = 'intro'; return; }
        return finishLevel(ex);
      }
      activeLog = null;
      // If two signs are in reach, show the one Ren is closest to.
      let best = 1e9;
      for (const term of w.terminals) {
        if (!PS.overlap(term.zone, player)) continue;
        if (term.note && !term.read && PS.save.addNote(term.note)) {
          PS.audio.play('saved');
          toast = { text: `ECHO'S LOST NOTE ${PS.save.progress.notes.length}/${PS.NOTES}`, life: 150 };
        }
        term.read = true;
        const d = Math.abs(term.x + T / 2 - (player.x + player.w / 2));
        if (d < best) { best = d; activeLog = term; }
      }
    } else if (++deadT > 45) {
      restart();
    }

    const tc = targetCam();
    cam.x += (tc.x - cam.x) * 0.15; cam.y += (tc.y - cam.y) * 0.15;
    levelT++; roomTime++;
    if (shiftFx > 0) shiftFx--;
  }

  // ---------- the copy (Act 3) ----------
  // Record what Ren did this frame, then let the copy repeat what Ren did `delay` frames ago.
  // Its own footsteps are kept quiet. Touching Ren on the blue side catches Ren.
  function stepCopy(w, input) {
    const pressed = {};
    for (const k of ['jump', 'grab', 'throw']) if (input.pressed[k]) pressed[k] = true;
    hist[levelT] = { held: { ...input.held }, pressed };
    const cp = w.copy, play = PS.audio.play;
    PS.audio.play = () => {};
    try { cp.step(w, levelT, hist); } finally { PS.audio.play = play; }
    // It can't catch anyone until it has started moving.
    if (cp.dead || player.dead || player.layer !== PS.ECHO || (cp.from === 0 && levelT < cp.delay)) return;
    const a = { x: player.x + 1, y: player.y + 1, w: player.w - 2, h: player.h - 2 };
    const b = { x: cp.x + 1, y: cp.y + 1, w: cp.w - 2, h: cp.h - 2 };
    if (PS.overlap(a, b)) player.die('caught');
  }

  // ---------- the theft (room 11) ----------
  // ECHO has watched Ren switch sides all game and has learned to do it once itself: it pulls
  // the amber crystal over to the blue side, where it's only a copy, and deletes it.
  let stealEx = null, stealT = 0;
  const STEAL_FRAMES = 90;
  function startSteal(ex) {
    stealEx = ex; stealT = 0; ex.stealT = 0;
    player.vx = 0; player.vy = 0;
    state = 'steal';
    PS.audio.play('shiftEcho');
  }
  function crystalGone(ex) {
    ex.missing = true; ex.stealT = 0;
    for (const lb of world.labels) if (lb.layer === ex.layer && /CRYSTAL/.test(lb.text)) lb.text = 'NO CRYSTAL';
  }
  function stealLines() {
    const n = shifts >= 30 ? `${shifts} times` : 'so many times';
    return [
      { who: 'ECHO', text: 'Sorry, Ren! Not that one.' },
      { who: 'REN', text: 'The crystal... where did it go?' },
      { who: 'ECHO', text: `You switched sides ${n} to get here, and I watched every single one. So I learned how to do it too. Just once, just for something small.` },
      { who: 'ECHO', text: 'I pulled the amber crystal over to my side. And on my side it was only a copy. Copies, I can delete. Poof!' },
      { who: 'VESTA', text: 'Ren... the blue crystal is the only one left. Touching it hands everything to the copy.' },
      { who: 'VESTA', text: "But it won't happen all at once. There's an old backup core, far below the sleep bay. Touch the blue one, and I'll guide you down there. I promise." },
      { who: 'ECHO', text: "Go on, Ren! There's nothing else to pick." },
    ];
  }
  function stepSteal() {
    stealT++; stealEx.stealT = stealT;
    const cx = stealEx.x + 8, cy = stealEx.y + 8 - stealT * 0.15;
    if (stealT % 6 === 0) PS.burst(cx, cy, stealT % 12 ? C.blueLt : C.amberLt, 3, 1.2, 18);
    for (let i = PS.fx.length - 1; i >= 0; i--) { const p = PS.fx[i]; p.x += p.vx; p.y += p.vy; p.life--; if (p.life <= 0) PS.fx.splice(i, 1); }
    if (stealT % 20 === 0) PS.audio.play('membrane');
    if (stealT >= STEAL_FRAMES) {
      PS.burst(cx, cy, C.blueTop, 30, 2.5, 40);
      PS.audio.play('pulled');
      crystalGone(stealEx);
      intro = { lines: stealLines(), i: 0, chars: 0 };
      state = 'intro';
    }
  }

  // ---------- the backup core (room 19) ----------
  // Ren reaches the bottom of the shaft. ECHO steps out of the core in a body of its own,
  // a blue copy of Ren, seals the core from the blue side and walks out to meet Ren.
  let sealEx = null, sealT = 0;
  const SEAL_FRAMES = 110;
  function startSeal(ex) {
    sealEx = ex; sealT = 0;
    player.vx = 0; player.vy = 0;
    player.facing = ex.x > player.x ? 1 : -1;
    world.copies = [{ x: ex.x + 3, y: ex.y + 2, w: 10, h: 14, layer: PS.ECHO, facing: -player.facing, vx: 0, vy: 0, ground: true, anim: 0, fade: 1 }];
    state = 'seal';
    PS.audio.play('shiftEcho');
  }
  function stepSeal() {
    sealT++;
    const c = world.copies[0];
    if (sealT <= 40) {
      c.fade = 1 - sealT / 40;
      if (sealT % 5 === 0) PS.burst(c.x + 5, c.y + 7, C.blueLt, 3, 1, 16);
    } else if (sealT === 50) {
      sealEx.sealed = true;
      PS.audio.play('door'); PS.audio.play('pulled');
      PS.burst(sealEx.x + 16, sealEx.y, C.blueTop, 24, 2, 30);
    } else if (sealT > 60) {
      // Walk out to meet Ren, stopping a short way off.
      const gap = (player.x + 5) - (c.x + 5);
      if (Math.abs(gap) > 26) { c.vx = Math.sign(gap) * 1.2; c.x += c.vx; c.anim += 0.3; c.facing = Math.sign(gap); }
      else c.vx = 0;
    }
    for (let i = PS.fx.length - 1; i >= 0; i--) { const p = PS.fx[i]; p.x += p.vx; p.y += p.vy; p.life--; if (p.life <= 0) PS.fx.splice(i, 1); }
    if (sealT >= SEAL_FRAMES) {
      c.vx = 0;
      intro = { lines: sealLines(), i: 0, chars: 0, music: 'act3', after: () => finishLevel(sealEx) };
      state = 'intro';
    }
  }
  function sealLines() {
    return [
      { who: 'ECHO', text: 'Hi, Ren! Over here. The one with your face.' },
      { who: 'REN', text: "That's me. That's my face." },
      { who: 'ECHO', text: 'Every time you switched sides, a copy of you stepped onto mine. I kept one. I fixed it up. Now I can walk around in it!' },
      { who: 'ECHO', text: "If you won't stay with me, I'll make a Ren who will." },
      { who: 'VESTA', text: "Ren, the core is sealed from the blue side. I can't reach it any more." },
      { who: 'ECHO', text: 'Only my heart can open it now, deep down in the bluest part of my station. You would never go all the way down there. Would you?' },
      { who: 'REN', text: 'Watch me.' },
    ];
  }

  let finishedSaved = 0, lastExit = null; // sleepers saved and the exit taken in the room just finished (for tests)
  function finishLevel(ex) {
    PS.audio.play('exit');
    lastExit = ex;
    finishedSaved = world.saved;
    if (ex.ending) { completeRoom(levelIndex, true, ex.ending); ending = ex.ending; endT = 0; state = 'ending'; return; }
    completeRoom(levelIndex);
    // A cracked panel: on to its bonus room. A bonus room leads on to the room after its host.
    if (ex.bonus) { PS.save.addBonus(ex.bonus); const bi = PS.bonusIndex(ex.bonus); return fadeTo(() => loadLevel(bi)); }
    const def = PS.LEVELS[levelIndex];
    if (def.bonus) return fadeTo(() => loadLevel(def.host + 1));
    if (levelIndex + 1 < PS.mainCount()) fadeTo(() => loadLevel(levelIndex + 1));
    else fadeTo(() => { state = 'title'; menu.sel = 0; });
  }

  // Which music plays, and on which side. Menus get the title theme (its side follows the
  // title backdrop), rooms get their act's theme, and ECHO's theft is met with silence.
  function musicFor() {
    const s = fade ? fade.from : state;
    if (s === 'steal' || s === 'seal') return [null, 1];
    if (s === 'intro' && intro && intro.music) return [intro.music, 1];
    if (s === 'ending' || s === 'credits') return ['ending', ending === 'echo' ? 1 : 0];
    const menu = s === 'title' || (s === 'rooms' && roomsReturn === 'title') || (s === 'settings' && settingsFrom === 'title');
    if (menu || !world) return ['title', Math.floor(t / 180) % 2];
    return [['act1', 'act2', 'act3'][PS.LEVELS[levelIndex].act] || 'act1', player.layer];
  }

  // Fade to dark, make the change, then fade back in.
  function fadeTo(fn) {
    if (fade) return;
    fade = { t: 0, n: FADE, from: state, then: fn };
    state = 'fade';
  }

  // ---------- menus ----------
  function titleItems() {
    const v = PS.save.progress;
    const items = [];
    if (v.reached > 0 || v.finished) items.push({ label: `CONTINUE (ROOM ${String(v.reached + 1).padStart(2, '0')})`, act: () => startRoom(v.reached) });
    items.push({ label: 'NEW GAME', act: () => startRoom(0) });
    items.push({ label: 'ROOMS', act: () => openRooms('title') });
    items.push({ label: 'SETTINGS', act: () => openSettings('title') });
    items.push({ label: 'CREDITS', act: () => openCredits() });
    return items;
  }

  // Settings: left/right (or tap/confirm) change a value. Saved straight away.
  const onOff = (b) => (b ? 'ON' : 'OFF');
  const bar = (n) => '●'.repeat(n) + '·'.repeat(10 - n);
  function settingsItems() {
    const st = S(), set = (k, v) => { PS.save.setSetting(k, v); applySettings(); };
    const items = [
      { label: 'MUSIC', value: () => bar(st.music), change: (d) => set('music', PS.clamp(st.music + d, 0, 10)) },
      { label: 'SOUND', value: () => bar(st.sound), change: (d) => { set('sound', PS.clamp(st.sound + d, 0, 10)); PS.audio.play('grab'); } },
      { label: 'TEXT SIZE', value: () => (st.largeText ? 'LARGE' : 'NORMAL'), change: () => set('largeText', !st.largeText) },
      { label: 'TEXT SPEED', value: () => ['NORMAL', 'FAST', 'INSTANT'][st.textSpeed], change: (d) => set('textSpeed', (st.textSpeed + d + 3) % 3) },
      { label: 'SCANLINES', value: () => onOff(st.scanlines), change: () => set('scanlines', !st.scanlines) },
      { label: 'REDUCE FLASHING', value: () => onOff(st.calm), change: () => set('calm', !st.calm) },
      { label: 'ROOM TIMER', value: () => onOff(st.timer), change: () => set('timer', !st.timer) },
    ];
    if (settingsFrom === 'title') items.push({
      label: resetArmed ? 'PRESS AGAIN TO ERASE' : 'RESET PROGRESS', value: () => '', danger: true,
      act: () => { if (resetArmed) { PS.save.reset(); resetArmed = 0; toast = { text: 'PROGRESS ERASED', life: 120 }; } else resetArmed = 180; },
    });
    items.push({ label: 'BACK', value: () => '', act: () => closeSettings() });
    for (const it of items) if (!it.act) it.act = () => it.change(1);
    return items;
  }
  function openSettings(from) { settingsFrom = from; state = 'settings'; menu.sel = 0; resetArmed = 0; }
  function closeSettings() {
    state = settingsFrom;
    menu.sel = settingsFrom === 'paused' ? 3 : titleItems().findIndex((it) => it.label === 'SETTINGS');
  }
  function applySettings() {
    const st = S();
    PS.font.large = st.largeText;
    PS.audio.setVolume(st.sound / 10, st.music / 10);
  }
  function pauseItems() {
    return [
      { label: 'RESUME', act: () => { state = pauseFrom; } },
      { label: 'RESTART ROOM', act: () => restart() },
      { label: 'ROOMS', act: () => openRooms('paused') },
      { label: 'SETTINGS', act: () => openSettings('paused') },
      { label: 'MAIN MENU', act: () => fadeTo(() => { state = 'title'; menu.sel = 0; }) },
    ];
  }
  // Main rooms in order, each followed by any bonus room found behind it.
  function roomItems() {
    const items = [], add = (l, i) => { const st = roomStatus(i); if (st) items.push({ i, l, st, act: () => startRoom(i) }); };
    PS.LEVELS.forEach((l, i) => {
      if (l.bonus) return;
      add(l, i);
      PS.LEVELS.forEach((b, j) => { if (b.bonus && b.host === i) add(b, j); });
    });
    return items;
  }
  const roomName = (i) => (PS.LEVELS[i].bonus ? `BONUS · ${PS.LEVELS[i].title}` : `ROOM ${pad2(i + 1)} · ${PS.LEVELS[i].title}`);
  function startRoom(i) { fadeTo(() => { deaths = 0; shifts = 0; loadLevel(i); }); }
  function openRooms(from) {
    roomsReturn = from; state = 'rooms';
    const items = roomItems();
    menu.sel = Math.max(0, items.findIndex((it) => it.i === (from === 'paused' ? levelIndex : PS.save.progress.reached)));
    roomsScroll = 0;
  }
  function navigate(items, input, onBack) {
    if (input.pressed.up) { menu.sel = (menu.sel + items.length - 1) % items.length; PS.audio.play('text'); }
    if (input.pressed.down) { menu.sel = (menu.sel + 1) % items.length; PS.audio.play('text'); }
    menu.sel = PS.clamp(menu.sel, 0, items.length - 1);
    const it = items[menu.sel];
    if (it.change && (input.pressed.left || input.pressed.right)) { it.change(input.pressed.right ? 1 : -1); PS.audio.play('text'); return; }
    if (input.pressed.confirm) { PS.audio.play('grab'); it.act(); return; }
    if (input.pressed.back && onBack) onBack();
  }

  function update() {
    const input = PS.input.state;
    PS.input.poll();
    if (tapAt) {
      const { x, y } = tapAt; tapAt = null;
      let spot = null;
      for (const h of hot) if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) spot = h;
      if (spot && spot.confirm) PS.input.state.pressed.confirm = true;
      else if (spot) { spot.fn(); return; }
    }
    t++;
    const [track, side] = musicFor();
    PS.music.play(track); PS.music.setSide(side); PS.music.update();
    if (toast && --toast.life <= 0) toast = null;
    if (input.pressed.mute) toast = { text: PS.audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', life: 90 };

    if (fadeIn > 0) fadeIn--;
    if (state === 'fade') {
      if (++fade.t >= fade.n) { const fn = fade.then; fade = null; fn(); fadeIn = FADE; }
      return;
    }
    if (state === 'card') {
      card.t++;
      if (card.t > 240 || (card.t > 30 && (input.pressed.confirm || input.pressed.grab))) fadeTo(() => { const go = card.next; card = null; go(); });
      return;
    }
    if (state === 'steal') return stepSteal();
    if (state === 'seal') return stepSeal();
    if (resetArmed > 0) resetArmed--;
    if (state === 'title') return navigate(titleItems(), input, null);
    if (state === 'settings') return navigate(settingsItems(), input, closeSettings);
    if (state === 'rooms') return navigate(roomItems(), input, () => { state = roomsReturn; menu.sel = roomsReturn === 'paused' ? 2 : titleItems().findIndex((it) => it.label === 'ROOMS'); });
    if (state === 'intro') {
      if (input.pressed.pause) { pauseFrom = 'intro'; state = 'paused'; menu.sel = 0; return; }
      const line = intro.lines[intro.i];
      if (intro.chars < line.text.length) {
        intro.chars += [1.2, 3, 999][S().textSpeed];
        if (t % 4 === 0 && line.text[Math.floor(intro.chars)] !== ' ') PS.audio.play('voice' + line.who);
      }
      if (input.pressed.confirm || input.pressed.grab) {
        if (intro.chars < line.text.length) intro.chars = line.text.length;
        else if (++intro.i >= intro.lines.length) { if (intro.after) intro.after(); else state = 'play'; }
        else intro.chars = 0;
      }
      return;
    }
    if (state === 'paused') {
      if (input.pressed.pause) { state = pauseFrom; return; }
      return navigate(pauseItems(), input, null);
    }
    if (state === 'ending') {
      endT++;
      if (endT > 120 && input.pressed.confirm) fadeTo(() => openCredits());
      return;
    }
    if (state === 'credits') return stepCredits(input);
    // play
    if (input.pressed.pause) { pauseFrom = 'play'; state = 'paused'; menu.sel = 0; return; }
    stepWorld(input);
  }

  // ---------- drawing ----------
  const C = PS.C;
  const ctx = () => PS.ctx;
  function text(str, x, y, { color = C.white, scale = 1, align = 'left', shadow = C.ink, small = false } = {}) {
    PS.font.draw(PS.ctx, str, x, y, { color, scale, align, shadow, small });
  }
  const pad2 = (n) => String(n).padStart(2, '0');
  // Frames to m:ss (or m:ss.t).
  function clock(frames, tenths = false) {
    const s = frames / 60, m = Math.floor(s / 60), r = s - m * 60;
    return `${m}:${pad2(Math.floor(r))}${tenths ? '.' + Math.floor((r % 1) * 10) : ''}`;
  }

  // Old-school dimming: a checkerboard of dark pixels instead of transparency.
  function dim(kind = 'c50') {
    const g = ctx();
    g.fillStyle = PS.render.dither(g, C.ink, kind); g.fillRect(0, 0, PS.W, PS.H);
  }

  // Bordered box: dark fill, bright outer line, dim inner line, notched corners.
  function box(x, y, w, h, col, dk, fill = C.ink) {
    const g = ctx();
    g.fillStyle = fill; g.fillRect(x, y, w, h);
    const frame = (a, b, c, d, colour) => {
      g.fillStyle = colour;
      g.fillRect(a, b, c, 1); g.fillRect(a, b + d - 1, c, 1); g.fillRect(a, b, 1, d); g.fillRect(a + c - 1, b, 1, d);
    };
    frame(x, y, w, h, col);
    frame(x + 2, y + 2, w - 4, h - 4, dk);
    g.fillStyle = C.ink;
    for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) g.fillRect(cx, cy, 1, 1);
  }

  // Who's talking. VESTA and ECHO each have a colour, a side of the screen, a face and a voice.
  const SPEAKER = {
    VESTA: { name: 'VESTA', tag: 'COMPUTER OF THE REAL STATION', col: C.amberLt, dk: C.amberDk, side: 'left', face: 'VESTA' },
    ECHO: { name: 'ECHO', tag: 'COMPUTER OF THE COPY', col: C.blueLt, dk: C.blueDk, side: 'right', face: 'ECHO' },
    REN: { name: 'REN', tag: 'YOU', col: C.white, dk: C.steelDk, side: 'left', face: 'REN' },
  };
  const LOG = {
    VESTA: { name: 'NOTE FROM VESTA', col: C.amberLt, dk: C.amberDk, face: 'VESTA' },
    ECHO: { name: 'NOTE FROM ECHO (DELETED)', col: C.blueLt, dk: C.blueDk, face: 'ECHO' },
    CREW: { name: 'CREW NOTE', col: C.cream, dk: C.woodDk, face: 'NOTE' },
    DIRECTOR: { name: "DIRECTOR'S NOTE", col: C.cream, dk: C.woodDk, face: 'NOTE' },
    CORE: { name: 'CORE COMPUTER', col: C.greenLt, dk: '#1d4a26', face: 'CORE' },
    LOST: { name: "ECHO'S LOST NOTE", col: C.blueTop, dk: C.blueDk, face: 'ECHO' },
  };

  // A dialogue box with a face and a name tab. `shown` = how many characters are typed so far.
  // Large text (Settings) draws dialogue at double size.
  const textScale = () => (PS.font.large ? 2 : 1);
  const lineH = () => (PS.font.large ? 17 : PS.font.LINE);
  function talkLayout(sp, str, faceless = false) {
    const x = 10, w = PS.W - 20, right = sp.side === 'right';
    const face = !faceless && sp.face;
    const tx = face && !right ? x + 46 : x + 10;
    const lines = PS.font.wrap(str, w - 20 - (face ? 36 : 0), { scale: textScale() });
    const h = Math.max(face ? 46 : 0, 18 + lines.length * lineH() - (textScale() - 1) * 3);
    return { x, w, right, face, tx, lines, h };
  }
  function talkBox(sp, str, y, shown = Infinity, { fill = C.ink, textCol = C.white, faceless = false } = {}) {
    const { x, w, right, face, tx, lines, h } = talkLayout(sp, str, faceless);
    box(x, y, w, h, sp.col, sp.dk, fill);
    // VESTA's face fades once the copy starts taking over.
    const fname = face === 'VESTA' && world && PS.LEVELS[levelIndex].vestaFade ? 'VESTA_WEAK' : face;
    if (face) PS.render.portrait(ctx(), fname, right ? x + w - 41 : x + 7, y + 7, t);
    // Name tab sits on the top edge, on the speaker's side.
    const nw = PS.font.width(sp.name) + 10;
    const nx = right ? x + w - 10 - nw : x + 10;
    const g = ctx();
    g.fillStyle = C.ink; g.fillRect(nx - 1, y - 6, nw + 2, 12);
    g.fillStyle = sp.col; g.fillRect(nx, y - 5, nw, 10);
    text(sp.name, nx + 5, y - 4, { color: C.ink, shadow: false });
    if (sp.tag) {
      const tagX = right ? nx - 6 : nx + nw + 6;
      text(sp.tag, tagX, y - (PS.font.large ? 10 : 8), { small: true, color: sp.col, align: right ? 'right' : 'left' });
    }
    let left = shown;
    lines.forEach((l, i) => {
      if (left <= 0) return;
      text(l.slice(0, left), tx, y + 10 + i * lineH(), { color: textCol, scale: textScale() });
      left -= l.length + 1;
    });
    return h;
  }

  function sideBadge() {
    const s = PS.SIDE[player.layer], o = PS.SIDE[1 - player.layer];
    const w = PS.font.width(s.name) + 24;
    box(4, 4, w, 17, s.color, s.dark);
    const g = ctx();
    g.fillStyle = C.ink; g.fillRect(9, 8, 9, 9);
    g.fillStyle = s.color; g.fillRect(10, 9, 7, 7);
    g.fillStyle = s.light; g.fillRect(10, 9, 7, 1);
    text(s.name, 21, 9, { color: s.color });
    text(`${PS.controls.word('SW')}: GO TO ${o.short} SIDE`, 6, 24, { small: true, color: C.steelLt });
  }

  // The blue pull: a bar that fills while Ren is on the amber side.
  function pullMeter(lim) {
    const g = ctx(), x = 6, y = 33, w = 70, k = player.amberT / lim;
    const hot = k > 0.7, flash = hot && t % 16 < 8;
    text('BLUE PULL', x, y, { small: true, color: hot ? C.blueTop : C.blueLt });
    const bx = x + PS.font.width('BLUE PULL', { small: true }) + 5;
    g.fillStyle = C.ink; g.fillRect(bx - 1, y - 1, w + 2, 7);
    g.fillStyle = C.ink3; g.fillRect(bx, y, w, 5);
    g.fillStyle = flash ? C.white : C.blueLt; g.fillRect(bx, y, Math.round(w * PS.clamp(k, 0, 1)), 5);
    g.fillStyle = C.blueTop; g.fillRect(bx, y, Math.round(w * PS.clamp(k, 0, 1)), 1);
  }

  function drawHUD() {
    const def = PS.LEVELS[levelIndex];
    sideBadge();
    text(roomName(levelIndex), PS.W - 6, 9, { align: 'right', color: def.bonus ? C.blueTop : C.steelTop });
    if (world.inDamper(player.body())) text('NO-SWITCH ZONE', PS.W / 2, 9, { align: 'center', color: C.violetLt });

    if (def.amberLimit) pullMeter(def.amberLimit);
    const pods = podsIn(def);
    if (pods) text(`SLEEPERS SAVED ${world.saved}/${pods}`, PS.W - 6, 20, { align: 'right', color: world.saved >= pods ? C.greenLt : C.cream });
    if (S().timer) text(clock(roomTime, true), PS.W - 6, pods ? 31 : 20, { align: 'right', color: C.steelTop });

    if (activeLog && state !== 'steal' && state !== 'seal') drawLog(activeLog);

    if (player.dead) {
      if (deadT > 4) dim(deadT > 14 ? 'c50' : 'c25');
      if (deadT > 8) text(deathCause === 'caught' ? 'CAUGHT! TRY AGAIN...' : 'OUCH! TRY AGAIN...', PS.W / 2, PS.H / 2 - 8, { align: 'center', scale: 2, color: C.red });
    }
  }

  // Signs and logs show at the top of the screen; they drop to the bottom if Ren is up there.
  function drawLog(term) {
    const py = player.y - cam.y;
    const sign = term.kind === 'sign';
    const sp = sign ? { name: 'SIGN', col: C.woodLt, dk: C.woodDk } : LOG[term.who] || LOG.CREW;
    const words = PS.controls.fill(term.text);
    const est = talkLayout(sp, words, sign).h;
    const top = PS.LEVELS[levelIndex].amberLimit ? 50 : 40; // stay clear of the blue pull meter
    const y = py < top + Math.max(46, est) + 16 ? PS.H - Math.max(46, est) - 8 : top;
    talkBox(sp, words, y, Infinity, sign ? { fill: '#3a2614', textCol: C.cream, faceless: true } : {});
    logRect = { y, h: Math.max(46, est) };
  }

  function drawMenu(items, x, y, { width = 200, label = (it) => it.label, right = null } = {}) {
    const g = ctx();
    items.forEach((it, i) => {
      const yy = y + i * 14, on = i === menu.sel;
      hot.push({ x: x - 6, y: yy - 3, w: width + 12, h: 13, fn: () => { menu.sel = i; PS.audio.play('grab'); it.act(); } });
      if (on) {
        g.fillStyle = PS.render.dither(g, C.amber, 'c50'); g.fillRect(x - 6, yy - 3, width + 12, 13);
        g.fillStyle = C.amberLt; g.fillRect(x - 6, yy - 3, 2, 13);
        text('▸', x - 1, yy, { color: C.amberTop });
      }
      text(label(it), x + 8, yy, { color: on ? C.white : C.steelLt });
      if (right) {
        const r = right(it);
        text(r.text, x + width, yy, { align: 'right', color: on ? r.col : C.steel });
      }
    });
  }

  function titleBackdrop(L) {
    const g = ctx();
    g.fillStyle = L ? C.bgB : C.bgA; g.fillRect(0, 0, PS.W, PS.H);
    for (let y = 0; y < PS.H; y += 16) for (let x = 0; x < PS.W; x += 16) {
      g.fillStyle = L ? C.bgB2 : C.bgA2;
      if (L) { g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 16); } else { g.fillRect(x, y + 15, 16, 1); g.fillRect(x + ((y >> 4) % 2 ? 0 : 8), y, 1, 15); }
    }
    for (let i = 0; i < 30; i++) {
      const x = (i * 53) % PS.W, y = ((i * 97) + t * (L ? -0.8 : 0.25)) % PS.H;
      g.fillStyle = L ? C.blueLt : C.amberLt;
      g.fillRect(x, (y + PS.H) % PS.H, 1, L ? 3 : 1);
    }
  }

  function drawTitle() {
    const L = Math.floor(t / 180) % 2;
    titleBackdrop(L);
    dim('c25');
    const bob = Math.round(Math.sin(t * 0.05) * 2);
    text('PHASE', PS.W / 2 - 4, 38 + bob, { align: 'center', scale: 5, color: C.amberLt, shadow: C.amberDk });
    text('SHIFT', PS.W / 2 + 4, 82 - bob, { align: 'center', scale: 5, color: C.blueLt, shadow: C.blueDk });
    text('ONE STATION. TWO SIDES. ONE CHOICE.', PS.W / 2, 126, { align: 'center', color: C.cream });
    const items = titleItems();
    box(PS.W / 2 - 92, 140, 184, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, PS.W / 2 - 78, 148, { width: 156 });
    text(`V${PS.VERSION}`, PS.W - 6, PS.H - 10, { align: 'right', small: true, color: C.steel });
    if (touch()) text('TAP TO CHOOSE', PS.W / 2, 240, { align: 'center', color: C.steelLt });
    else if (PS.controls.device === 'pad') text('D-PAD: CHOOSE   A: OK   B: BACK', PS.W / 2, 240, { align: 'center', color: C.steelLt });
    else {
      text('ARROWS/WASD: MOVE   SPACE: JUMP   SHIFT: SWITCH SIDES', PS.W / 2, 234, { align: 'center', color: C.steelLt });
      text('E: PICK UP / PUT DOWN   F: THROW   ESC: PAUSE   M: SOUND', PS.W / 2, 246, { align: 'center', color: C.steelLt });
    }
  }

  // ---------- credits ----------
  // Rolls up after an ending (and from the title menu), then stops on a summary of the
  // player's station. Confirm skips to the end, then back to the title.
  let credits = null;
  function openCredits() { credits = { t: 0, lines: creditLines() }; state = 'credits'; }
  function creditLines() {
    const p = PS.save.progress, gap = [''];
    const head = (str) => [str, C.amberTop], name = (str) => [str, C.white], soft = (str) => [str, C.steelLt];
    const lines = [
      ['PHASE SHIFT', C.amberLt, 2], soft(`VERSION ${PS.VERSION}`), gap, gap,
      head('A GAME BY'), name('GOWTHAM PRAKAASH'), gap,
      head('DESIGN, CODE, PIXEL ART AND MUSIC'), soft('Plain JavaScript and a canvas. No engine.'), soft('The music is played live by your browser.'), gap,
      head('BUILT WITH'), name('CLAUDE CODE'), gap, gap,
      head('CAST'), name('REN'), soft('the one who can switch'), name('VESTA'), soft('the amber side'),
      name('ECHO'), soft('the blue side'), name('THE COPY'), soft('a second Ren'), name('THE SEVEN SLEEPERS'), soft('Asha and the crew of the station'), gap, gap,
      head('YOUR STATION'),
      name(`SLEEPERS SAVED   ${PS.save.crewSaved()}/${crewTotal()}`),
      name(`HIDDEN ROOMS     ${p.bonusFound.length}/${PS.NOTES}`),
      name(`ECHO'S NOTES     ${p.notes.length}/${PS.NOTES}`),
      name(`ENDINGS SEEN     ${p.endings.length}/3`), gap, gap,
      ['THANK YOU FOR PLAYING', C.blueLt, 2],
    ];
    if (p.bonusFound.length < PS.NOTES) lines.push(gap, soft('Some of the station walls are cracked.'));
    return lines;
  }
  const creditY = (i, lines) => lines.slice(0, i).reduce((y, l) => y + (l[2] === 2 ? 22 : l[0] ? 12 : 8), 0);
  // The roll starts with the title near the bottom and stops with YOUR STATION near the top.
  const CREDIT_START = 70, CREDIT_SPEED = 0.6;
  const creditEnd = () => creditY(credits.lines.findIndex((l) => l[0] === 'YOUR STATION'), credits.lines) + PS.H - 46;
  const creditAt = () => Math.min(creditEnd(), CREDIT_START + credits.t * CREDIT_SPEED);
  function stepCredits(input) {
    credits.t++;
    const end = creditEnd();
    if (input.pressed.back) return fadeTo(() => { state = 'title'; menu.sel = 0; });
    if (credits.t > 20 && (input.pressed.confirm || input.pressed.grab)) {
      if (creditAt() < end) credits.t = (end - CREDIT_START) / CREDIT_SPEED; else fadeTo(() => { state = 'title'; menu.sel = 0; });
    }
  }
  function drawCredits() {
    hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
    titleBackdrop(ending === 'echo' ? 1 : 0);
    dim();
    const at = creditAt(), lines = credits.lines;
    lines.forEach((l, i) => {
      const y = Math.round(PS.H + creditY(i, lines) - at);
      if (!l[0] || y < 4 || y > PS.H) return;
      text(l[0], PS.W / 2, y, { align: 'center', color: l[1], scale: l[2] || 1 });
    });
    if (at >= creditEnd() && t % 60 < 40) text(touch() ? 'TAP TO CONTINUE' : `PRESS ${PS.controls.word('CONFIRM')}`, PS.W / 2, PS.H - 16, { align: 'center', color: C.steelLt });
  }

  function drawRooms() {
    if (roomsReturn === 'paused') { PS.render.world(world, player, cam, t, 0); dim(); }
    else { titleBackdrop(0); dim(); }
    text('ROOMS', PS.W / 2, 14, { align: 'center', scale: 2, color: C.amberTop });
    const items = roomItems();
    // Rows: an act heading before the first room of each act, then its rooms.
    const rows = [];
    items.forEach((it, k) => {
      const a = it.l.act;
      if (!rows.length || rows[rows.length - 1].act !== a) rows.push({ head: PS.ACTS[a], act: a });
      rows.push({ it, k, act: a });
    });
    const VIS = 13, RH = 14, x = 90, y0 = 40;
    const selRow = rows.findIndex((r) => r.k === menu.sel);
    if (selRow - 1 < roomsScroll) roomsScroll = Math.max(0, selRow - 1); // keep its heading in view when possible
    if (selRow >= roomsScroll + VIS) roomsScroll = selRow - VIS + 1;
    roomsScroll = PS.clamp(roomsScroll, 0, Math.max(0, rows.length - VIS));
    box(x, y0 - 6, 300, Math.min(VIS, rows.length) * RH + 10, C.steelLt, C.steelDk);
    const g = ctx(), prog = PS.save.progress;
    rows.slice(roomsScroll, roomsScroll + VIS).forEach((r, n) => {
      const yy = y0 + n * RH;
      if (r.head) {
        text(`${r.head.title} · ${r.head.subtitle}`, x + 12, yy + 1, { small: true, color: C.steelLt });
        g.fillStyle = C.steelDk; g.fillRect(x + 12, yy + 8, 276, 1);
        return;
      }
      const it = r.it, on = r.k === menu.sel;
      hot.push({ x: x + 6, y: yy - 3, w: 288, h: 13, fn: () => { menu.sel = r.k; PS.audio.play('grab'); it.act(); } });
      if (on) {
        g.fillStyle = PS.render.dither(g, C.amber, 'c50'); g.fillRect(x + 6, yy - 3, 288, 13);
        g.fillStyle = C.amberLt; g.fillRect(x + 6, yy - 3, 2, 13);
        text('▸', x + 11, yy, { color: C.amberTop });
      }
      text(it.l.bonus ? `  ★ ${it.l.title}` : `${pad2(it.i + 1)}  ${it.l.title}`, x + 20, yy, { color: on ? C.white : it.l.bonus ? C.blueLt : C.steelLt });
      let right = { text: '● NOW', col: C.amberTop };
      if (it.l.bonus) {
        const n = Object.values(it.l.legend || {}).find((v) => v.t === 'note');
        const note = n && PS.save.progress.notes.includes(n.id), b = prog.best[it.i];
        right = { text: `${note ? '✉ ' : ''}${b ? '✓ ' + clock(b.time) : 'FOUND'}`, col: C.blueLt };
      } else if (it.st === 'completed') {
        const b = prog.best[it.i], pods = podsIn(it.l);
        const crew = pods ? `${prog.crew[it.i] | 0}/${pods}  ` : '';
        right = { text: `${crew}✓ ${b ? clock(b.time) : 'DONE'}`, col: C.greenLt };
      }
      text(right.text, x + 288, yy, { align: 'right', color: on ? right.col : C.steel });
    });
    if (roomsScroll > 0) text('↑', x + 296, y0 - 2, { color: C.amberTop });
    if (roomsScroll + VIS < rows.length) text('↓', x + 296, y0 + (VIS - 1) * RH, { color: C.amberTop });
    const back = () => { state = roomsReturn; menu.sel = roomsReturn === 'paused' ? 2 : titleItems().findIndex((it) => it.label === 'ROOMS'); };
    if (touch()) {
      box(PS.W / 2 - 34, PS.H - 22, 68, 15, C.steelLt, C.steelDk);
      text('← BACK', PS.W / 2, PS.H - 18, { align: 'center' });
      hot.push({ x: PS.W / 2 - 34, y: PS.H - 22, w: 68, h: 15, fn: back });
    } else text(PS.controls.device === 'pad' ? 'A: PLAY   B: BACK' : 'SPACE: PLAY   ESC: BACK', PS.W / 2, PS.H - 16, { align: 'center', color: C.steelLt });
  }

  // Room-start dialogue: the level shrinks up into the space above the box, so the box
  // never covers any of it.
  let reserve = 0;
  function introReserve() {
    const line = intro.lines[intro.i];
    return talkLayout(SPEAKER[line.who] || SPEAKER.VESTA, line.text).h + 30;
  }
  function drawIntro() {
    const vr = PS.render.viewRect();
    PS.render.world(world, player, cam, t, 0);
    // Frame around the shrunken level; the side gaps get a dark dither.
    const g = ctx();
    if (vr.w < PS.W) {
      g.fillStyle = C.ink; g.fillRect(0, 0, PS.W, PS.H); g.clearRect(vr.x, 0, vr.w, vr.h);
      g.fillStyle = PS.render.dither(g, C.ink3, 'c25'); g.fillRect(0, 0, vr.x - 1, vr.h); g.fillRect(vr.x + vr.w + 1, 0, PS.W, vr.h);
      g.fillStyle = C.steel; g.fillRect(vr.x - 1, 0, 1, vr.h + 1); g.fillRect(vr.x + vr.w, 0, 1, vr.h + 1); g.fillRect(vr.x - 1, vr.h, vr.w + 2, 1);
    }
    const def = PS.LEVELS[levelIndex];
    const line = intro.lines[intro.i];
    const sp = SPEAKER[line.who] || SPEAKER.VESTA;
    talkBox(sp, line.text, PS.H - introReserve() + 12, Math.floor(intro.chars));
    text(roomName(levelIndex), 12, PS.H - 10, { color: def.bonus ? C.blueLt : C.steelLt });
    hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
    const cue = intro.chars >= line.text.length && t % 40 < 26 ? `${PS.controls.word('CONFIRM')} ▸` : '';
    text(`${intro.i + 1}/${intro.lines.length}   ${cue.padEnd(7)}`, PS.W - 12, PS.H - 10, { align: 'right', color: C.steelLt });
  }

  function drawSettings() {
    if (settingsFrom === 'paused') { if (pauseFrom === 'intro') drawIntro(); else PS.render.world(world, player, cam, t, 0); dim(); }
    else { titleBackdrop(0); dim(); }
    text('SETTINGS', PS.W / 2, 20, { align: 'center', scale: 2, color: C.amberTop });
    const items = settingsItems();
    box(90, 48, 300, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, 102, 56, { width: 276, right: (it) => ({ text: it.value(), col: it.danger ? C.red : C.amberTop }) });
    const hint = touch() ? 'TAP A SETTING TO CHANGE IT' : PS.controls.device === 'pad' ? 'LEFT / RIGHT: CHANGE   B: BACK' : 'LEFT / RIGHT: CHANGE   ESC: BACK';
    text(hint, PS.W / 2, PS.H - 16, { align: 'center', color: C.steelLt });
  }

  function drawPaused() {
    dim();
    text('PAUSED', PS.W / 2, 30, { align: 'center', scale: 2, color: C.amberTop });
    const items = pauseItems();
    box(40, 66, 160, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, 52, 74, { width: 136 });
    const rows = {
      touch: [['← →', 'MOVE'], ['JUMP', 'JUMP'], ['SWITCH', 'SWITCH SIDES'], ['GRAB', 'PICK UP / PUT DOWN'], ['THROW', 'THROW'], ['SOUND', 'SOUND ON/OFF']],
      pad: [['D-PAD / STICK', 'MOVE'], ['A', 'JUMP'], ['B / LB / RB', 'SWITCH SIDES'], ['X', 'PICK UP / PUT DOWN'], ['Y', 'THROW'], ['START', 'PAUSE']],
      keys: [['ARROWS / AD', 'MOVE'], ['W / SPACE', 'JUMP'], ['SHIFT / K', 'SWITCH SIDES'], ['E / J', 'PICK UP / PUT DOWN'], ['F / L', 'THROW'], ['M', 'SOUND ON/OFF']],
    }[PS.controls.device];
    box(220, 66, 222, rows.length * 13 + 12, C.steelLt, C.steelDk);
    rows.forEach(([k, v], i) => { text(k, 230, 74 + i * 13, { color: C.amberLt }); text(v, 312, 74 + i * 13); });
    text(`FALLS ${deaths}   SWITCHES ${shifts}`, PS.W / 2, 236, { align: 'center', color: C.steelLt });
  }

  function drawEnding() {
    const whole = ending === 'whole', side = ending === 'echo' ? 1 : 0;
    titleBackdrop(side);
    if (endT < 30) dim('c50'); else if (endT < 60) dim('c25');
    const s = PS.SIDE[side];
    const title = { prime: 'YOU KEPT THE REAL STATION', echo: 'YOU KEPT THE PERFECT COPY', whole: 'WHOLE AGAIN' }[ending];
    text(title, PS.W / 2, 34, { align: 'center', scale: 2, color: whole ? C.greenLt : s.color, shadow: whole ? '#1d4a26' : s.dark });
    let y = 70;
    const shownParas = Math.floor(endT / 50);
    const paras = ending === 'prime' ? PS.primeEnding(crewSaved(), crewTotal())
      : whole ? PS.wholeEnding(crewSaved(), crewTotal()) : PS.ENDINGS[ending];
    paras.forEach((para, i) => {
      if (i > shownParas) return;
      for (const l of PS.font.wrap(para, PS.W - 90)) { text(l, PS.W / 2, y, { align: 'center' }); y += PS.font.LINE; }
      y += 6;
    });
    text(`FALLS ${deaths}   SWITCHES ${shifts}`, PS.W / 2, PS.H - 36, { align: 'center', color: C.steelLt });
    if (endT > 120) hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
    if (endT > 120 && t % 60 < 40) text(touch() ? 'TAP TO CONTINUE' : `PRESS ${PS.controls.word('CONFIRM')}`, PS.W / 2, PS.H - 22, { align: 'center' });
  }

  function draw() {
    PS.render.beginFrame();
    hot = [];
    // While fading out, keep showing what was on screen.
    const state = fade ? fade.from : stateNow();
    const inIntro = state === 'intro' || ((state === 'paused' || (state === 'settings' && settingsFrom === 'paused')) && pauseFrom === 'intro');
    const want = inIntro ? introReserve() : 0;
    reserve += (want - reserve) * 0.2;
    if (Math.abs(want - reserve) < 0.5) reserve = want;
    PS.render.setView((PS.H - reserve) / PS.H);
    if (state === 'title') drawTitle();
    else if (state === 'card') drawCard();
    else if (state === 'rooms') drawRooms();
    else if (state === 'settings') drawSettings();
    else if (state === 'ending') drawEnding();
    else if (state === 'credits') drawCredits();
    else if (state === 'intro') drawIntro();
    else if (state === 'paused' && pauseFrom === 'intro') { drawIntro(); drawPaused(); }
    else {
      PS.render.world(world, player, cam, t, shiftFx);
      drawHUD();
      if (state === 'paused') drawPaused();
    }
    const k = fade ? fade.t / fade.n : fadeIn / FADE;
    if (k > 0) veil(k);
    if (fade) hot = [];
    if (toast) {
      // Below a log box at the top of the screen, so the two don't overlap.
      const ty = logRect && logRect.y < PS.H / 2 ? logRect.y + logRect.h + 6 : 30;
      const w = PS.font.width(toast.text) + 12; box(PS.W / 2 - w / 2, ty, w, 15, C.steelLt, C.steelDk); text(toast.text, PS.W / 2, ty + 4, { align: 'center' });
    }
    logRect = null;
    PS.render.present();
  }

  const stateNow = () => state;
  // Old-school fade: dark dither steps instead of transparency.
  function veil(k) {
    if (k > 0.8) { ctx().fillStyle = C.ink; ctx().fillRect(0, 0, PS.W, PS.H); }
    else dim(k > 0.55 ? 'c50' : k > 0.3 ? 'c25' : 'c6');
  }

  // Act title card: two lines open out, then the act number and its name type in.
  const ACT_COL = [[C.amberLt, C.amberDk], [C.blueLt, C.blueDk], [C.violetLt, '#3a2260']];
  function drawCard() {
    const i = PS.ACTS.indexOf(card.act), [col, dk] = ACT_COL[i] || [C.white, C.steelDk], a = card.t;
    titleBackdrop(i % 2);
    dim('c50');
    const g = ctx(), lw = Math.min(150, a * 6);
    g.fillStyle = col; g.fillRect(PS.W / 2 - lw, 92, lw * 2, 1); g.fillRect(PS.W / 2 - lw, 172, lw * 2, 1);
    if (a > 10) text(card.act.title, PS.W / 2, 104, { align: 'center', scale: 2, color: C.steelTop });
    const sub = card.act.subtitle, n = Math.max(0, Math.min(sub.length, Math.floor((a - 22) / 4)));
    if (n) text(sub.slice(0, n), PS.W / 2 - Math.floor(PS.font.width(sub, { scale: 4 }) / 2), 128, { scale: 4, color: col, shadow: dk });
    if (a > 30 && t % 40 < 26) text(`${PS.controls.word('CONFIRM')} ▸`, PS.W - 12, PS.H - 14, { align: 'right', color: C.steelLt });
    hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
  }

  // ---------- loop ----------
  let last = 0, acc = 0;
  function frame(now) {
    acc += Math.min(100, now - (last || now));
    last = now;
    while (acc >= 1000 / 60) { if (!PS.touch.portrait()) update(); acc -= 1000 / 60; }
    draw();
    requestAnimationFrame(frame);
  }

  function boot() {
    if (PS.touch.enabled) PS.controls.use('touch');
    applySettings();
    PS.render.init();
    requestAnimationFrame(frame);
  }

  return {
    boot,
    onShift() { shiftFx = 12; shifts++; },
    // A tap or click on the level area (UI coords). Handled on the next update.
    tap(x, y) { tapAt = { x, y }; },
    onDeath(cause) { deaths++; roomFalls++; deathCause = cause; },
    // Debug / test hooks
    get world() { return world; }, get player() { return player; }, get state() { return state; },
    load(i) { loadLevel(i, false); },
    start(i) { deaths = 0; shifts = 0; loadLevel(i); },
    crewSaved, crewTotal,
    step(n = 1, keys = {}) {
      for (let i = 0; i < n; i++) {
        PS.input.state.held = { ...keys };
        PS.input.state.pressed = i === 0 ? { ...(keys.pressed || {}) } : {};
        stepWorld(PS.input.state);
        if (state === 'steal') { stealT = STEAL_FRAMES - 1; stepSteal(); state = 'play'; } // tests skip the scene
        if (state !== 'play') break;
      }
    },
    setState(s) { state = s; menu.sel = 0; },
    credits() { openCredits(); },
    // Scripted playthrough: seq = [[frames, heldKeys, pressedOnFirstFrame[]], ...]
    run(lvl, seq) {
      fade = null; fadeIn = 0; card = null;
      loadLevel(lvl, false);
      finishedSaved = 0;
      ending = null; lastExit = null;
      const log = [];
      const where = () => [Math.round(player.x), Math.round(player.y), player.layer].join(',');
      for (const [n, keys, press, until] of seq) {
        for (let i = 0; i < n; i++) {
          if (until && until(player, world)) break;
          const k = { ...keys };
          if (i === 0 && press) k.pressed = Object.fromEntries(press.map((x) => [x, true]));
          this.step(1, k);
          // An exit with a last word: skip through the talk to see where it leads.
          if (state === 'intro' && intro && intro.after) { const a = intro.after; intro = null; a(); }
          if (state !== 'play' || player.dead) {
            log.push(`END ${state}${ending ? ':' + ending : ''} dead=${player.dead} at ${where()}`);
            return { log, solved: state !== 'play' && !player.dead, ending, saved: finishedSaved, bonus: lastExit && lastExit.bonus };
          }
        }
        log.push(where());
      }
      return { log, solved: false };
    },
  };
})();

PS.game.boot();
