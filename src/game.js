// Game states, story flow, HUD and the main loop.
PS.game = (() => {
  const T = PS.T;
  const SAVE_KEY = 'phaseshift.save';
  let state = 'title';        // title | rooms | intro | play | paused | ending
  let levelIndex = 0;
  let world = null, player = null;
  let cam = { x: 0, y: 0 };
  let t = 0, levelT = 0, deadT = 0, shiftFx = 0, deaths = 0, shifts = 0;
  let intro = null;           // { lines, i, chars }
  let ending = null;          // 'prime' | 'echo'
  let endT = 0;
  let toast = null;
  let activeLog = null;       // the sign or log Ren is touching
  let menu = { sel: 0 };      // selection for title / pause / rooms
  let roomsReturn = 'title';  // where the rooms list goes back to
  let pauseFrom = 'play';     // what Resume returns to: play, or the room-start dialogue
  // Tappable areas from the last drawn frame (UI coords), and a tap waiting to be handled.
  let hot = [], tapAt = null;
  const touch = () => PS.touch.enabled;


  // Progress: `reached` is the furthest room unlocked; rooms before it are completed.
  function loadSave() {
    try {
      const v = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return { reached: PS.clamp(v.reached | 0, 0, PS.LEVELS.length - 1), finished: !!v.finished, crew: v.crew && typeof v.crew === 'object' ? v.crew : {} };
    } catch (e) { return { reached: 0, finished: false, crew: {} }; }
  }
  function writeSave(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch (e) {} }
  function completeRoom(i, finished = false) {
    const v = loadSave();
    // Best number of sleepers saved in each room counts toward the ending.
    if (world && world.saved) v.crew[i] = Math.max(v.crew[i] | 0, world.saved);
    v.reached = Math.max(v.reached, Math.min(i + 1, PS.LEVELS.length - 1));
    if (finished) v.finished = true;
    writeSave(v);
  }
  // Sleepers saved across the whole game, and how many there are to save.
  function crewSaved() { const c = loadSave().crew; return Object.keys(c).reduce((n, k) => n + (c[k] | 0), 0); }
  function podsIn(def) {
    let n = 0;
    for (const row of def.map) for (const ch of row) { const L = def.legend && def.legend[ch]; if (L && L.pod) n += L.crew || 1; }
    return n;
  }
  const crewTotal = () => PS.LEVELS.reduce((n, d) => n + podsIn(d), 0);

  function roomStatus(i) {
    const v = loadSave();
    if (i < v.reached || v.finished) return 'completed';
    if (i === v.reached) return 'in progress';
    return null;
  }

  function loadLevel(i, showIntro = true) {
    levelIndex = PS.clamp(i, 0, PS.LEVELS.length - 1);
    const def = PS.LEVELS[levelIndex];
    world = new PS.World(def);
    player = new PS.Player(world.start.x, world.start.y, def.startLayer || PS.PRIME);
    PS.fx.length = 0;
    levelT = 0; deadT = 0; shiftFx = 0;
    snapCam();
    PS.traceBeams(world);
    if (showIntro && def.intro && def.intro.length) {
      intro = { lines: def.intro, i: 0, chars: 0 };
      state = 'intro';
    } else state = 'play';
    activeLog = null;
    PS.audio.drone(player.layer);
  }

  function restart() {
    const keepRead = world ? world.terminals.map((x) => x.read) : [];
    const keepGone = world ? world.exits.map((x) => x.missing) : [];
    loadLevel(levelIndex, false);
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

    // Plates: pressed by the player or a crate in the plate's layer.
    const sig = {};
    for (const p of w.plates) {
      const zone = { x: p.x + 1, y: p.y - 3, w: p.w - 2, h: 7 };
      const was = p.down;
      p.down = (!player.dead && player.layer === p.layer && PS.overlap(player, zone)) ||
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
        w.rising.push({ x: c.x, y: c.y, t: 0 });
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
        const zone = { x: ex.x + 2, y: ex.y - 8, w: ex.w - 4, h: ex.h + 8 };
        if (!PS.overlap(player, zone) || (ex.layer !== undefined && ex.layer !== player.layer)) continue;
        if (ex.missing) { player.say('missing'); continue; }
        return finishLevel(ex);
      }
      activeLog = null;
      // If two signs are in reach, show the one Ren is closest to.
      let best = 1e9;
      for (const term of w.terminals) {
        if (!PS.overlap(term.zone, player)) continue;
        term.read = true;
        const d = Math.abs(term.x + T / 2 - (player.x + player.w / 2));
        if (d < best) { best = d; activeLog = term; }
      }
    } else if (++deadT > 45) {
      restart();
    }

    const tc = targetCam();
    cam.x += (tc.x - cam.x) * 0.15; cam.y += (tc.y - cam.y) * 0.15;
    levelT++;
    if (shiftFx > 0) shiftFx--;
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

  let finishedSaved = 0; // sleepers saved in the room just finished (for tests)
  function finishLevel(ex) {
    PS.audio.play('exit');
    finishedSaved = world.saved;
    if (ex.ending) { completeRoom(levelIndex, true); ending = ex.ending; endT = 0; state = 'ending'; return; }
    completeRoom(levelIndex);
    if (levelIndex + 1 < PS.LEVELS.length) loadLevel(levelIndex + 1);
    else { state = 'title'; menu.sel = 0; }
  }

  // ---------- menus ----------
  function titleItems() {
    const v = loadSave();
    const items = [];
    if (v.reached > 0 || v.finished) items.push({ label: `CONTINUE (ROOM ${String(v.reached + 1).padStart(2, '0')})`, act: () => startRoom(v.reached) });
    items.push({ label: 'NEW GAME', act: () => startRoom(0) });
    items.push({ label: 'ROOMS', act: () => openRooms('title') });
    return items;
  }
  function pauseItems() {
    return [
      { label: 'RESUME', act: () => { state = pauseFrom; } },
      { label: 'RESTART ROOM', act: () => restart() },
      { label: 'ROOMS', act: () => openRooms('paused') },
      { label: 'MAIN MENU', act: () => { state = 'title'; menu.sel = 0; } },
    ];
  }
  function roomItems() {
    const items = [];
    PS.LEVELS.forEach((l, i) => { const st = roomStatus(i); if (st) items.push({ i, l, st, act: () => startRoom(i) }); });
    return items;
  }
  function startRoom(i) { deaths = 0; shifts = 0; loadLevel(i); }
  function openRooms(from) {
    roomsReturn = from; state = 'rooms';
    const items = roomItems();
    menu.sel = Math.max(0, items.findIndex((it) => it.i === (from === 'paused' ? levelIndex : loadSave().reached)));
  }
  function navigate(items, input, onBack) {
    if (input.pressed.up) { menu.sel = (menu.sel + items.length - 1) % items.length; PS.audio.play('text'); }
    if (input.pressed.down) { menu.sel = (menu.sel + 1) % items.length; PS.audio.play('text'); }
    menu.sel = PS.clamp(menu.sel, 0, items.length - 1);
    if (input.pressed.confirm) { PS.audio.play('grab'); items[menu.sel].act(); return; }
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
    if (toast && --toast.life <= 0) toast = null;
    if (input.pressed.mute) toast = { text: PS.audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', life: 90 };

    if (state === 'steal') return stepSteal();
    if (state === 'title') return navigate(titleItems(), input, null);
    if (state === 'rooms') return navigate(roomItems(), input, () => { state = roomsReturn; menu.sel = roomsReturn === 'paused' ? 2 : 0; });
    if (state === 'intro') {
      if (input.pressed.pause) { pauseFrom = 'intro'; state = 'paused'; menu.sel = 0; return; }
      const line = intro.lines[intro.i];
      if (intro.chars < line.text.length) {
        intro.chars += 1.2;
        if (t % 4 === 0 && line.text[Math.floor(intro.chars)] !== ' ') PS.audio.play('voice' + line.who);
      }
      if (input.pressed.confirm || input.pressed.grab) {
        if (intro.chars < line.text.length) intro.chars = line.text.length;
        else if (++intro.i >= intro.lines.length) state = 'play';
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
      if (endT > 120 && input.pressed.confirm) { state = 'title'; menu.sel = 0; }
      return;
    }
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
  };

  // A dialogue box with a face and a name tab. `shown` = how many characters are typed so far.
  function talkLayout(sp, str, faceless = false) {
    const x = 10, w = PS.W - 20, right = sp.side === 'right';
    const face = !faceless && sp.face;
    const tx = face && !right ? x + 46 : x + 10;
    const lines = PS.font.wrap(str, w - 20 - (face ? 36 : 0));
    const h = Math.max(face ? 46 : 0, 18 + lines.length * PS.font.LINE);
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
      text(sp.tag, tagX, y - 8, { small: true, color: sp.col, align: right ? 'right' : 'left' });
    }
    let left = shown;
    lines.forEach((l, i) => {
      if (left <= 0) return;
      text(l.slice(0, left), tx, y + 10 + i * PS.font.LINE, { color: textCol });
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
    text(`${touch() ? 'SWITCH' : 'SHIFT'}: GO TO ${o.short} SIDE`, 6, 24, { small: true, color: C.steelLt });
  }

  // The blue pull: a bar that fills while Ren is on the amber side.
  function pullMeter(lim) {
    const g = ctx(), x = 6, y = 33, w = 70, k = player.amberT / lim;
    const hot = k > 0.7, flash = hot && t % 16 < 8;
    text('BLUE PULL', x, y, { small: true, color: hot ? C.blueTop : C.blueLt });
    const bx = x + 38;
    g.fillStyle = C.ink; g.fillRect(bx - 1, y - 1, w + 2, 7);
    g.fillStyle = C.ink3; g.fillRect(bx, y, w, 5);
    g.fillStyle = flash ? C.white : C.blueLt; g.fillRect(bx, y, Math.round(w * PS.clamp(k, 0, 1)), 5);
    g.fillStyle = C.blueTop; g.fillRect(bx, y, Math.round(w * PS.clamp(k, 0, 1)), 1);
  }

  function drawHUD() {
    const def = PS.LEVELS[levelIndex];
    sideBadge();
    text(`ROOM ${pad2(levelIndex + 1)} · ${def.title}`, PS.W - 6, 9, { align: 'right', color: C.steelTop });
    if (world.inDamper(player.body())) text('NO-SWITCH ZONE', PS.W / 2, 9, { align: 'center', color: C.violetLt });

    if (def.amberLimit) pullMeter(def.amberLimit);
    const pods = podsIn(def);
    if (pods) text(`SLEEPERS SAVED ${world.saved}/${pods}`, PS.W - 6, 20, { align: 'right', color: world.saved >= pods ? C.greenLt : C.cream });

    if (activeLog && state !== 'steal') drawLog(activeLog);

    if (player.dead) {
      if (deadT > 4) dim(deadT > 14 ? 'c50' : 'c25');
      if (deadT > 8) text('OUCH! TRY AGAIN...', PS.W / 2, PS.H / 2 - 8, { align: 'center', scale: 2, color: C.red });
    }
  }

  // Signs and logs show at the top of the screen; they drop to the bottom if Ren is up there.
  function drawLog(term) {
    const py = player.y - cam.y;
    const sign = term.kind === 'sign';
    const sp = sign ? { name: 'SIGN', col: C.woodLt, dk: C.woodDk } : LOG[term.who] || LOG.CREW;
    const words = (touch() && term.touchText) || term.text;
    const est = 18 + PS.font.wrap(words, PS.W - 70).length * PS.font.LINE;
    const top = PS.LEVELS[levelIndex].amberLimit ? 50 : 40; // stay clear of the blue pull meter
    const y = py < top + Math.max(46, est) + 16 ? PS.H - Math.max(46, est) - 8 : top;
    talkBox(sp, words, y, Infinity, sign ? { fill: '#3a2614', textCol: C.cream, faceless: true } : {});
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
    text('PHASE', PS.W / 2 - 4, 46 + bob, { align: 'center', scale: 5, color: C.amberLt, shadow: C.amberDk });
    text('SHIFT', PS.W / 2 + 4, 90 - bob, { align: 'center', scale: 5, color: C.blueLt, shadow: C.blueDk });
    text('ONE STATION. TWO SIDES. ONE CHOICE.', PS.W / 2, 136, { align: 'center', color: C.cream });
    const items = titleItems();
    box(PS.W / 2 - 92, 152, 184, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, PS.W / 2 - 78, 160, { width: 156 });
    if (touch()) text('TAP TO CHOOSE', PS.W / 2, 240, { align: 'center', color: C.steelLt });
    else {
      text('ARROWS/WASD: MOVE   SPACE: JUMP   SHIFT: SWITCH SIDES', PS.W / 2, 234, { align: 'center', color: C.steelLt });
      text('E: PICK UP / PUT DOWN   F: THROW   ESC: PAUSE   M: SOUND', PS.W / 2, 246, { align: 'center', color: C.steelLt });
    }
  }

  function drawRooms() {
    if (roomsReturn === 'paused') { PS.render.world(world, player, cam, t, 0); dim(); }
    else { titleBackdrop(0); dim(); }
    text('ROOMS', PS.W / 2, 20, { align: 'center', scale: 2, color: C.amberTop });
    const items = roomItems();
    box(90, 42, 300, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, 102, 50, {
      width: 276,
      label: (it) => `${pad2(it.i + 1)}  ${it.l.title}`,
      right: (it) => (it.st === 'completed' ? { text: '✓ DONE', col: C.greenLt } : { text: '● NOW', col: C.amberTop }),
    });
    const back = () => { state = roomsReturn; menu.sel = roomsReturn === 'paused' ? 2 : 0; };
    if (touch()) {
      box(PS.W / 2 - 34, PS.H - 22, 68, 15, C.steelLt, C.steelDk);
      text('← BACK', PS.W / 2, PS.H - 18, { align: 'center' });
      hot.push({ x: PS.W / 2 - 34, y: PS.H - 22, w: 68, h: 15, fn: back });
    } else text('SPACE: PLAY   ESC: BACK', PS.W / 2, PS.H - 16, { align: 'center', color: C.steelLt });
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
    text(`ROOM ${pad2(levelIndex + 1)} · ${def.title}`, 12, PS.H - 10, { color: C.steelLt });
    hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
    const cue = intro.chars >= line.text.length && t % 40 < 26 ? (touch() ? 'TAP ▸' : 'SPACE ▸') : '';
    text(`${intro.i + 1}/${intro.lines.length}   ${cue.padEnd(7)}`, PS.W - 12, PS.H - 10, { align: 'right', color: C.steelLt });
  }

  function drawPaused() {
    dim();
    text('PAUSED', PS.W / 2, 30, { align: 'center', scale: 2, color: C.amberTop });
    const items = pauseItems();
    box(40, 66, 160, items.length * 14 + 12, C.steelLt, C.steelDk);
    drawMenu(items, 52, 74, { width: 136 });
    const rows = touch()
      ? [['← →', 'MOVE'], ['JUMP', 'JUMP'], ['SWITCH', 'SWITCH SIDES'], ['GRAB', 'PICK UP / PUT DOWN'], ['THROW', 'THROW'], ['SOUND', 'SOUND ON/OFF']]
      : [['ARROWS / AD', 'MOVE'], ['W / SPACE', 'JUMP'], ['SHIFT / K', 'SWITCH SIDES'], ['E / J', 'PICK UP / PUT DOWN'], ['F / L', 'THROW'], ['M', 'SOUND ON/OFF']];
    box(220, 66, 222, rows.length * 13 + 12, C.steelLt, C.steelDk);
    rows.forEach(([k, v], i) => { text(k, 230, 74 + i * 13, { color: C.amberLt }); text(v, 312, 74 + i * 13); });
    text(`FALLS ${deaths}   SWITCHES ${shifts}`, PS.W / 2, 236, { align: 'center', color: C.steelLt });
  }

  function drawEnding() {
    const real = ending === 'prime';
    titleBackdrop(real ? 0 : 1);
    if (endT < 30) dim('c50'); else if (endT < 60) dim('c25');
    const s = PS.SIDE[real ? 0 : 1];
    text(real ? 'YOU KEPT THE REAL STATION' : 'YOU KEPT THE PERFECT COPY', PS.W / 2, 34, { align: 'center', scale: 2, color: s.color, shadow: s.dark });
    let y = 70;
    const shownParas = Math.floor(endT / 50);
    const paras = real ? PS.primeEnding(crewSaved(), crewTotal()) : PS.ENDINGS[ending];
    paras.forEach((para, i) => {
      if (i > shownParas) return;
      for (const l of PS.font.wrap(para, PS.W - 90)) { text(l, PS.W / 2, y, { align: 'center' }); y += PS.font.LINE; }
      y += 6;
    });
    text(`FALLS ${deaths}   SWITCHES ${shifts}`, PS.W / 2, PS.H - 36, { align: 'center', color: C.steelLt });
    if (endT > 120) hot.push({ x: 0, y: 0, w: PS.W, h: PS.H, confirm: true });
    if (endT > 120 && t % 60 < 40) text(touch() ? 'TAP TO CONTINUE' : 'PRESS SPACE', PS.W / 2, PS.H - 22, { align: 'center' });
  }

  function draw() {
    PS.render.beginFrame();
    hot = [];
    const inIntro = state === 'intro' || (state === 'paused' && pauseFrom === 'intro');
    const want = inIntro ? introReserve() : 0;
    reserve += (want - reserve) * 0.2;
    if (Math.abs(want - reserve) < 0.5) reserve = want;
    PS.render.setView((PS.H - reserve) / PS.H);
    if (state === 'title') drawTitle();
    else if (state === 'rooms') drawRooms();
    else if (state === 'ending') drawEnding();
    else if (state === 'intro') drawIntro();
    else if (state === 'paused' && pauseFrom === 'intro') { drawIntro(); drawPaused(); }
    else {
      PS.render.world(world, player, cam, t, shiftFx);
      drawHUD();
      if (state === 'paused') drawPaused();
    }
    if (toast) { const w = PS.font.width(toast.text) + 12; box(PS.W / 2 - w / 2, 30, w, 15, C.steelLt, C.steelDk); text(toast.text, PS.W / 2, 34, { align: 'center' }); }
    PS.render.present();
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
    PS.render.init();
    requestAnimationFrame(frame);
  }

  return {
    boot,
    onShift() { shiftFx = 12; shifts++; },
    // A tap or click on the level area (UI coords). Handled on the next update.
    tap(x, y) { tapAt = { x, y }; },
    onDeath() { deaths++; },
    // Debug / test hooks
    get world() { return world; }, get player() { return player; }, get state() { return state; },
    load(i) { loadLevel(i, false); },
    start(i) { startRoom(i); },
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
    setState(s) { state = s; },
    // Scripted playthrough: seq = [[frames, heldKeys, pressedOnFirstFrame[]], ...]
    run(lvl, seq) {
      loadLevel(lvl, false);
      finishedSaved = 0;
      ending = null;
      const log = [];
      const where = () => [Math.round(player.x), Math.round(player.y), player.layer].join(',');
      for (const [n, keys, press, until] of seq) {
        for (let i = 0; i < n; i++) {
          if (until && until(player, world)) break;
          const k = { ...keys };
          if (i === 0 && press) k.pressed = Object.fromEntries(press.map((x) => [x, true]));
          this.step(1, k);
          if (state !== 'play' || player.dead) {
            log.push(`END ${state}${ending ? ':' + ending : ''} dead=${player.dead} at ${where()}`);
            return { log, solved: state !== 'play' && !player.dead, ending, saved: finishedSaved };
          }
        }
        log.push(where());
      }
      return { log, solved: false };
    },
  };
})();

PS.game.boot();
