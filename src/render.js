// Renderer. The world is retro pixel art drawn at 480x270 into a small canvas, then
// scaled up crisply. On top of that, an HD layer adds soft light at the screen's real
// resolution, and the UI canvas (also 480x270) is composited last.
PS.render = (() => {
  const T = PS.T, W = PS.W, H = PS.H, C = PS.C;
  let display, dctx;           // the visible canvas, at device resolution
  let worldC, wctx;            // world pixels (1px margin for sub-pixel scrolling)
  let uiC, uctx;               // UI pixels
  let S = 1, ox = 0, oy = 0;   // scale and letterbox offset in device pixels
  let camX = 0;
  // The world can be shown smaller (viewK < 1), pinned to the top of the screen, so a
  // dialogue strip underneath never covers any of the level.
  let viewK = 1, vx = 0, vy = 0, vs = 1;
  let tNow = 0; // frame count, for animated art
  let worldDrawn = false, camNow = { x: 0, y: 0 }, shiftNow = 0, shiftLayer = 0;
  const lights = [];
  const cache = new Map();     // world -> [amberCanvas, blueCanvas]

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function init() {
    display = document.getElementById('screen');
    dctx = display.getContext('2d');
    worldC = mk(W + 2, H + 2); wctx = worldC.getContext('2d');
    uiC = mk(W, H); uctx = uiC.getContext('2d');
    PS.ctx = uctx;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const cw = window.innerWidth, ch = window.innerHeight;
      display.style.width = cw + 'px'; display.style.height = ch + 'px';
      display.width = Math.round(cw * dpr); display.height = Math.round(ch * dpr);
      // On touch screens, side panels hold the buttons and the level fits between them.
      const P = Math.round(PS.touch.panelWidth(cw) * dpr);
      const areaW = display.width - 2 * P;
      const fit = Math.min(areaW / W, display.height / H);
      S = fit >= 3 ? Math.floor(fit) : fit; // crisp whole-number scaling when there's room
      ox = P + Math.round((areaW - W * S) / 2); oy = Math.round((display.height - H * S) / 2);
      PS.touch.layout(display.width, display.height, P, dpr, { x: ox, y: oy, w: W * S, h: H * S, s: S });
      scan = null;
    };
    addEventListener('resize', resize); resize();
    PS.touch.attach(display);
  }

  // ---------- dithering ----------
  // Checkerboard patterns stand in for transparency, like old hardware.
  const patCache = new Map();
  function dither(ctx, color, kind = 'c50') {
    const key = color + kind;
    let per = patCache.get(ctx);
    if (!per) patCache.set(ctx, (per = new Map()));
    if (per.has(key)) return per.get(key);
    const c = mk(4, 4), g = c.getContext('2d');
    g.fillStyle = color;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const on = kind === 'c50' ? (x + y) % 2 === 0 : kind === 'c25' ? x % 2 === 0 && y % 2 === 0 : x === 0 && y === 0;
      if (on) g.fillRect(x, y, 1, 1);
    }
    const p = ctx.createPattern(c, 'repeat');
    per.set(key, p);
    return p;
  }

  // Draw a sprite from rows of characters; colours maps char -> colour.
  function sprite(g, rows, x, y, colors, flip = false) {
    const w = rows[0].length;
    for (let r = 0; r < rows.length; r++)
      for (let c = 0; c < w; c++) {
        const col = colors[rows[r][c]];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + (flip ? w - 1 - c : c), y + r, 1, 1);
      }
  }

  // ---------- static layer bake ----------
  const KIND = [
    { base: C.amber, lt: C.amberLt, top: C.amberTop, dk: C.amberDk },
    { base: C.blue, lt: C.blueLt, top: C.blueTop, dk: C.blueDk },
  ];
  const STEEL = { base: C.steel, lt: C.steelLt, top: C.steelTop, dk: C.steelDk };

  function solidTile(g, tx, ty, layer, world) {
    const x = tx * T, y = ty * T, r = hash(tx, ty);
    const both = world.tileSolid(tx, ty, 1 - layer);
    const k = both ? STEEL : KIND[layer];
    const solid = (dx, dy) => world.tileSolid(tx + dx, ty + dy, layer);
    const same = (dx, dy) => solid(dx, dy) && world.tileSolid(tx + dx, ty + dy, 1 - layer) === both;
    g.fillStyle = k.base; g.fillRect(x, y, T, T);
    if (both) {
      // Riveted steel plates.
      g.fillStyle = k.dk; g.fillRect(x, y + 15, T, 1); g.fillRect(x + 15, y, 1, T);
      g.fillStyle = k.lt; g.fillRect(x, y, T, 1); g.fillRect(x, y, 1, T);
      if (r < 0.6) {
        for (const [px, py] of [[3, 3], [12, 3], [3, 12], [12, 12]]) {
          g.fillStyle = k.top; g.fillRect(x + px, y + py, 1, 1);
          g.fillStyle = k.dk; g.fillRect(x + px + 1, y + py + 1, 1, 1);
        }
      } else { g.fillStyle = k.dk; g.fillRect(x + 4, y + 7, 8, 1); g.fillStyle = k.lt; g.fillRect(x + 4, y + 8, 8, 1); }
    } else if (layer === PS.PRIME) {
      // Amber bricks with a light speckle.
      g.fillStyle = k.dk;
      g.fillRect(x, y + 7, T, 1); g.fillRect(x, y + 15, T, 1);
      g.fillRect(x + ((ty % 2) ? 3 : 11), y, 1, 7); g.fillRect(x + ((ty % 2) ? 11 : 3), y + 8, 1, 7);
      g.fillStyle = dither(g, k.lt, 'c12'); g.fillRect(x, y, T, T);
      g.fillStyle = k.lt; g.fillRect(x, y, T, 1); g.fillRect(x, y + 8, T, 1);
    } else {
      // Blue tech panels with a diamond.
      g.fillStyle = k.dk; g.fillRect(x + 1, y + 1, T - 2, 1); g.fillRect(x + 1, y + 14, T - 2, 1);
      g.fillRect(x + 1, y + 1, 1, T - 2); g.fillRect(x + 14, y + 1, 1, T - 2);
      g.fillStyle = k.lt; g.fillRect(x + 2, y + 2, T - 4, 1);
      if ((tx + ty) % 2 === 0) {
        g.fillStyle = k.top;
        g.fillRect(x + 7, y + 5, 2, 1); g.fillRect(x + 6, y + 6, 4, 1); g.fillRect(x + 5, y + 7, 6, 2);
        g.fillRect(x + 6, y + 9, 4, 1); g.fillRect(x + 7, y + 10, 2, 1);
      } else { g.fillStyle = dither(g, k.lt, 'c25'); g.fillRect(x + 3, y + 4, 10, 8); }
    }
    // Dark outline where the block meets open space; a bright lip on exposed tops.
    g.fillStyle = C.ink;
    if (!solid(0, -1)) { g.fillRect(x, y, T, 1); g.fillStyle = k.top; g.fillRect(x, y + 1, T, 1); g.fillStyle = C.ink; }
    if (!solid(0, 1)) g.fillRect(x, y + T - 1, T, 1);
    if (!solid(-1, 0)) g.fillRect(x, y, 1, T);
    if (!solid(1, 0)) g.fillRect(x + T - 1, y, 1, T);
    // Seam between different kinds of block.
    g.fillStyle = C.ink2;
    if (solid(0, -1) && !same(0, -1)) g.fillRect(x, y, T, 1);
    if (solid(-1, 0) && !same(-1, 0)) g.fillRect(x, y, 1, T);
  }

  function ghostTile(g, tx, ty, layer, world) {
    // The other side's blocks: a dashed outline and a light dither, in that side's colour.
    const x = tx * T, y = ty * T, k = KIND[layer];
    const s = (dx, dy) => world.tileSolid(tx + dx, ty + dy, layer) && !world.tileSolid(tx + dx, ty + dy, 1 - layer);
    g.fillStyle = dither(g, k.dk, 'c50'); g.fillRect(x, y, T, T);
    g.fillStyle = k.lt;
    for (let i = 0; i < T; i += 4) {
      if (!s(0, -1)) g.fillRect(x + i, y, 2, 1);
      if (!s(0, 1)) g.fillRect(x + i, y + T - 1, 2, 1);
      if (!s(-1, 0)) g.fillRect(x, y + i, 1, 2);
      if (!s(1, 0)) g.fillRect(x + T - 1, y + i, 1, 2);
    }
  }

  function spikes(g, x, y, k, ghost) {
    for (let i = 0; i < 4; i++) {
      const sx = x + i * 4;
      if (ghost) { g.fillStyle = k.lt; g.fillRect(sx + 1, y + 10, 1, 1); g.fillRect(sx + 2, y + 12, 1, 1); g.fillRect(sx + 1, y + 14, 1, 1); continue; }
      // Outlined triangle, 4 wide and 7 tall.
      g.fillStyle = C.ink;
      g.fillRect(sx + 1, y + 9, 2, 1); g.fillRect(sx, y + 10, 1, 6); g.fillRect(sx + 3, y + 10, 1, 6);
      g.fillStyle = k.lt; g.fillRect(sx + 1, y + 10, 1, 6);
      g.fillStyle = k.base; g.fillRect(sx + 2, y + 10, 1, 6);
      g.fillStyle = k.top; g.fillRect(sx + 1, y + 10, 1, 1);
    }
  }

  function bake(world, layer) {
    const c = mk(world.pw, world.ph), g = c.getContext('2d');
    const other = 1 - layer;

    // Background wall
    g.fillStyle = layer === PS.PRIME ? C.bgA : C.bgB; g.fillRect(0, 0, c.width, c.height);
    for (let ty = 0; ty < world.h; ty++)
      for (let tx = 0; tx < world.w; tx++) {
        const r = hash(tx + 99, ty + 7), x = tx * T, y = ty * T;
        if (layer === PS.PRIME) {
          // Big dim bricks, the odd pipe and rust streak.
          g.fillStyle = C.bgA2;
          g.fillRect(x, y + 15, T, 1);
          g.fillRect(x + ((ty % 2) ? 0 : 8), y, 1, 15);
          if (r < 0.1) { g.fillStyle = C.bgA3; g.fillRect(x, y + 5, T, 4); g.fillStyle = C.bgA2; g.fillRect(x, y + 9, T, 1); }
          if (r > 0.94) { g.fillStyle = dither(g, C.amberDk, 'c50'); g.fillRect(x + 5, y + 1, 2, 14); }
        } else {
          // Clean grid with lit windows.
          g.fillStyle = C.bgB2; g.fillRect(x, y, T, 1); g.fillRect(x, y, 1, T);
          g.fillStyle = C.bgB3; g.fillRect(x, y, 1, 1);
          if (r > 0.93) { g.fillStyle = dither(g, C.blueDk, 'c50'); g.fillRect(x + 3, y + 3, 10, 10); }
        }
      }

    for (let ty = 0; ty < world.h; ty++)
      for (let tx = 0; tx < world.w; tx++) {
        const ch = world.tile(tx, ty), x = tx * T, y = ty * T;
        if (world.tileSolid(tx, ty, layer) && ch !== 'L' && ch !== 'R') solidTile(g, tx, ty, layer, world);
        else if (world.tileSolid(tx, ty, other) && ch !== 'L' && ch !== 'R') ghostTile(g, tx, ty, other, world);

        if (ch === '=') {
          g.fillStyle = C.ink; g.fillRect(x, y, T, 5);
          g.fillStyle = C.steelLt; g.fillRect(x, y + 1, T, 1);
          g.fillStyle = C.steel; g.fillRect(x, y + 2, T, 2);
          g.fillStyle = C.ink; for (let i = 2; i < T; i += 4) g.fillRect(x + i, y + 2, 1, 2);
        }
        // Spikes follow the same colour key as blocks.
        if (ch === 'z') spikes(g, x, y, STEEL, false);
        if (ch === 'x') spikes(g, x, y, KIND[0], layer !== PS.PRIME);
        if (ch === 'y') spikes(g, x, y, KIND[1], layer !== PS.ECHO);
        if (ch === '%') {
          g.fillStyle = dither(g, C.violet, 'c25'); g.fillRect(x, y, T, T);
          g.fillStyle = C.violet;
          for (let i = 0; i < T; i++) if ((i + tx * T + ty * T) % 8 === 0) g.fillRect(x + i, y + (i % T), 1, 1);
          for (let i = 0; i < T; i += 2) g.fillRect(x + ((i + ty * 5) % T), y + i, 1, 1);
        }
      }
    return c;
  }

  function layerCanvas(world, layer) {
    if (!cache.has(world)) {
      // Blinking blocks are drawn live, so bake as if they were all off.
      const keep = world.flick; world.flick = [false, false];
      cache.set(world, [bake(world, 0), bake(world, 1)]);
      world.flick = keep;
    }
    return cache.get(world)[layer];
  }

  // ---------- dynamic pieces (drawn in world coordinates) ----------
  const g = () => wctx;

  function drawFluid(world, layer, t) {
    const ctx = g(), base = layer === PS.PRIME ? C.water : C.lift, top = layer === PS.PRIME ? C.waterTop : C.liftTop;
    for (let ty = 0; ty < world.h; ty++)
      for (let tx = 0; tx < world.w; tx++) {
        if (world.tile(tx, ty) !== '~') continue;
        const x = tx * T, y = ty * T;
        ctx.fillStyle = dither(ctx, base, 'c50'); ctx.fillRect(x, y, T, T);
        if (world.tile(tx, ty - 1) !== '~') {
          ctx.fillStyle = top;
          for (let i = 0; i < T; i += 2) ctx.fillRect(x + i, y + Math.round(Math.sin((x + i) * 0.3 + t * 0.08)), 2, 1);
        }
        // Bubbles drift down in amber water and race up in the blue updraft.
        const speed = layer === PS.PRIME ? 0.15 : -0.9;
        ctx.fillStyle = top;
        for (let k = 0; k < 2; k++) {
          const ph = hash(tx * 7 + k, ty * 3);
          const by = ((ph * T + t * speed) % T + T) % T;
          ctx.fillRect(x + ((ph * 97) % 12 | 0) + 2, y + (by | 0), 1, layer === PS.ECHO ? 3 : 1);
        }
      }
  }

  function drawMembranes(world, t) {
    const ctx = g();
    for (let ty = 0; ty < world.h; ty++)
      for (let tx = 0; tx < world.w; tx++) {
        if (world.tile(tx, ty) !== '|') continue;
        const x = tx * T, y = ty * T;
        for (let i = 0; i < T; i += 2) {
          const off = Math.round(Math.sin((y + i) * 0.4 + t * 0.15) * 2);
          ctx.fillStyle = ((i >> 1) + (t >> 3)) % 2 ? C.amberLt : C.blueLt;
          ctx.fillRect(x + 7 + off, y + i, 2, 2);
        }
      }
  }

  // ---------- wires ----------
  // A grey cable from each button (or laser target) to the door it controls. It runs down
  // into the floor, along under it, and up into the door, so it never covers anything you
  // need to see. While the door is open, light pulses flow along it toward the door.
  function wiresFor(w) {
    if (w._wires) return w._wires;
    const out = [];
    for (const d of w.doors) {
      const base = d.cells.reduce((a, c) => (c.y > a.y ? c : a));
      const dx = Math.round(base.x + T / 2), dy = base.y + T;
      for (const sig of d.open) {
        const id = String(sig).replace('!', '');
        const srcs = [];
        for (const p of w.plates) if (p.id === id) srcs.push([Math.round(p.x + p.w / 2), p.y + p.h]);
        for (const r of w.receptors) if (r.id === id) srcs.push([r.tx * T + T / 2, (r.ty + 1) * T]);
        for (const [sx, sy] of srcs) {
          const depth = Math.max(sy, dy) + T / 2;
          out.push({ door: d, pts: [[sx, sy], [sx, depth], [dx, depth], [dx, dy]] });
        }
      }
    }
    // Lasers that a button switches on get a wire too, lit while the laser is on.
    for (const e of w.emitters) {
      if (!e.on) continue;
      const ex = e.tx * T + T / 2, ey = (e.ty + 1) * T;
      for (const sig of [].concat(e.on)) {
        const id = String(sig).replace('!', '');
        for (const p of w.plates) if (p.id === id) {
          const sx = Math.round(p.x + p.w / 2), sy = p.y + p.h, depth = Math.max(sy, ey) + T / 2;
          out.push({ emitter: e, pts: [[sx, sy], [sx, depth], [ex, depth], [ex, ey]] });
        }
      }
    }
    return (w._wires = out);
  }

  function wirePixels(pts, fn) {
    let dist = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0), len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
      for (let k = i ? 1 : 0; k <= len; k++) fn(x0 + sx * k, y0 + sy * k, dist++);
    }
  }

  function drawWires(w, t) {
    const ctx = g();
    for (const wire of wiresFor(w)) {
      ctx.fillStyle = C.ink;
      wirePixels(wire.pts, (x, y) => ctx.fillRect(x - 1, y - 1, 3, 3)); // groove
      const on = wire.door ? wire.door.isOpen : wire.emitter.active;
      wirePixels(wire.pts, (x, y, d) => {
        if (on) ctx.fillStyle = ((d - t * 0.8) % 10 + 10) % 10 < 3 ? C.white : C.cream;
        else ctx.fillStyle = d % 4 < 2 ? C.steelLt : C.steel;
        ctx.fillRect(x, y, 1, 1);
      });
      // Little sockets where the cable meets the button and the door.
      const [a, b] = [wire.pts[0], wire.pts[wire.pts.length - 1]];
      for (const [x, y] of [a, b]) { ctx.fillStyle = C.ink; ctx.fillRect(x - 2, y, 5, 3); ctx.fillStyle = on ? C.cream : C.steelLt; ctx.fillRect(x - 1, y, 3, 2); }
    }
  }

  // Blinking blocks: amber bricks with a lamp strip. They flash just before switching off;
  // while off, only a dashed outline shows where they'll come back.
  function drawFlicker(w, layer, t) {
    const ctx = g(), k = KIND[0];
    for (let i = 0; i < 2; i++) {
      // Warning before switching off: a flashing lamp, or a steady dim one with reduced flashing.
      const calm = PS.save.settings.calm;
      const on = w.flick[i], left = w.flickerLeft(i), warn = on && left < 40 && (calm || (left >> 2) % 2 === 0);
      for (const c of w.flickCells[i]) {
        const x = c.x, y = c.y;
        if (on && layer === PS.PRIME) {
          ctx.fillStyle = C.ink; ctx.fillRect(x, y, T, T);
          ctx.fillStyle = warn ? k.dk : k.base; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
          ctx.fillStyle = warn ? k.base : k.top; ctx.fillRect(x + 1, y + 1, T - 2, 2);
          ctx.fillStyle = k.dk; ctx.fillRect(x + 1, y + 8, T - 2, 1); ctx.fillRect(x + (i ? 4 : 11), y + 3, 1, 5);
          // Lamp dots show which group a block belongs to: one dot or two.
          ctx.fillStyle = warn ? C.white : C.amberTop;
          if (i) { ctx.fillRect(x + 5, y + 11, 2, 2); ctx.fillRect(x + 9, y + 11, 2, 2); } else ctx.fillRect(x + 7, y + 11, 2, 2);
        } else {
          ctx.fillStyle = on ? k.lt : k.dk;
          for (let j = 0; j < T; j += 4) { ctx.fillRect(x + j, y, 2, 1); ctx.fillRect(x + j, y + T - 1, 2, 1); ctx.fillRect(x, y + j, 1, 2); ctx.fillRect(x + T - 1, y + j, 1, 2); }
          if (i) { ctx.fillRect(x + 5, y + 11, 2, 1); ctx.fillRect(x + 9, y + 11, 2, 1); } else ctx.fillRect(x + 7, y + 11, 2, 1);
        }
      }
    }
  }

  // Lift pad: a green ring that hums; a beam shows it's ready for a sleep pod.
  function drawLift(lf, t) {
    const ctx = g(), x = lf.x, y = lf.y, w = lf.w;
    ctx.fillStyle = dither(ctx, C.green, 'c25'); ctx.fillRect(x + 2, y - 18, w - 4, 18);
    ctx.fillStyle = C.greenLt;
    for (let i = 0; i < 3; i++) { const yy = y - ((t * 0.5 + i * 6) % 18 | 0); ctx.fillRect(x + 3 + ((i * 5) % (w - 6)), yy, 1, 2); }
    ctx.fillStyle = C.ink; ctx.fillRect(x, y - 1, w, 4);
    ctx.fillStyle = C.green; ctx.fillRect(x + 1, y, w - 2, 2);
    ctx.fillStyle = C.greenLt; ctx.fillRect(x + 1, y, w - 2, 1);
    light(x + w / 2, y - 8, 24, '120,255,150', 0.5);
  }

  function drawRising(w) {
    const ctx = g();
    for (const r of w.rising) {
      if (r.t > 70 || (r.t > 40 && r.t % 2)) continue;
      const y = Math.round(r.y - r.t * r.t * 0.04);
      PS.sprites.drawPod(ctx, Math.round(r.x), y, tNow, r.seed || 0);
      ctx.fillStyle = dither(ctx, C.greenLt, 'c25'); ctx.fillRect(Math.round(r.x), y, 14, 14);
    }
  }

  // A sleep pod seen from the other side: a dotted outline (the full pod is in sprites.js).
  function drawPod(ctx, x, y) {
    ctx.fillStyle = C.amberLt;
    for (let i = 2; i < 12; i += 3) { ctx.fillRect(x + i, y, 2, 1); ctx.fillRect(x + i, y + 13, 2, 1); }
    ctx.fillRect(x, y + 4, 1, 2); ctx.fillRect(x + 13, y + 4, 1, 2); ctx.fillRect(x, y + 8, 1, 2); ctx.fillRect(x + 13, y + 8, 1, 2);
  }

  function drawDoor(d, layer) {
    // Button doors are neutral steel and exist on both sides; a door with a side uses its colour.
    const ctx = g(), k = d.layer === undefined ? STEEL : KIND[d.layer], active = PS.onSide(d, layer);
    for (const c of d.cells) {
      const shrink = Math.round(d.anim * 12);
      if (active) {
        ctx.fillStyle = C.ink; ctx.fillRect(c.x + 1, c.y, T - 2, T);
        ctx.fillStyle = C.steelDk; ctx.fillRect(c.x + 2, c.y, T - 4, T);
        if (shrink < 12) {
          const w = 12 - shrink, x = c.x + 2 + (shrink >> 1);
          ctx.fillStyle = k.base; ctx.fillRect(x, c.y, w, T);
          ctx.fillStyle = k.lt; ctx.fillRect(x, c.y, 1, T);
          ctx.fillStyle = k.dk; for (let i = 3; i < T; i += 4) ctx.fillRect(x, c.y + i, w, 1);
        }
      } else if (!d.isOpen) {
        ctx.fillStyle = k.lt;
        for (let i = 0; i < T; i += 4) { ctx.fillRect(c.x + 3, c.y + i, 1, 2); ctx.fillRect(c.x + 12, c.y + i, 1, 2); }
      }
    }
  }

  function drawPlate(p, layer) {
    const ctx = g(), k = KIND[p.layer], x = p.x, y = p.y, w = p.w;
    if (p.layer !== layer) { ctx.fillStyle = k.lt; for (let i = 2; i < w - 2; i += 3) ctx.fillRect(x + i, y + 2, 1, 1); return; }
    const dy = p.down ? 2 : 0;
    ctx.fillStyle = C.ink; ctx.fillRect(x + 1, y + dy - 1, w - 2, 6 - dy);
    ctx.fillStyle = p.down ? k.top : k.lt; ctx.fillRect(x + 2, y + dy, w - 4, 1);
    ctx.fillStyle = k.base; ctx.fillRect(x + 2, y + dy + 1, w - 4, 3 - dy);
  }

  function drawCrate(c, layer) {
    const ctx = g(), k = KIND[c.layer];
    const x = Math.round(c.x), y = Math.round(c.y);
    if (c.pod) return c.layer === layer ? PS.sprites.drawPod(ctx, x, y, tNow, c.seed || 0) : drawPod(ctx, x, y);
    if (c.layer !== layer) {
      ctx.fillStyle = k.lt;
      for (let i = 0; i < 14; i += 3) { ctx.fillRect(x + i, y, 2, 1); ctx.fillRect(x + i, y + 13, 2, 1); ctx.fillRect(x, y + i, 1, 2); ctx.fillRect(x + 13, y + i, 1, 2); }
      return;
    }
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, 14, 14);
    ctx.fillStyle = k.base; ctx.fillRect(x + 1, y + 1, 12, 12);
    ctx.fillStyle = k.lt; ctx.fillRect(x + 1, y + 1, 12, 1); ctx.fillRect(x + 1, y + 1, 1, 12);
    ctx.fillStyle = k.dk; ctx.fillRect(x + 1, y + 12, 12, 1); ctx.fillRect(x + 12, y + 1, 1, 12);
    ctx.fillStyle = k.dk; ctx.fillRect(x + 3, y + 3, 8, 8);
    ctx.fillStyle = k.base; ctx.fillRect(x + 4, y + 4, 6, 6);
    ctx.fillStyle = k.top; for (let i = 0; i < 6; i++) ctx.fillRect(x + 4 + i, y + 9 - i, 1, 1); // brace
  }

  function drawEmitter(e, t) {
    const ctx = g(), x = e.tx * T, y = e.ty * T;
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
    ctx.fillStyle = C.steelLt; ctx.fillRect(x + 1, y + 1, T - 2, 1);
    ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 4, 8, 8);
    const [dx, dy] = PS.DIRS[e.dir];
    ctx.fillStyle = e.active ? (t % 20 < 10 ? C.white : C.cream) : C.steelDk;
    ctx.fillRect(x + 6 + dx * 4, y + 6 + dy * 4, 4, 4);
    if (e.active) light(x + 8 + dx * 6, y + 8 + dy * 6, 22, '255,220,160', 0.5);
  }

  function drawReceptor(r, t) {
    const ctx = g(), x = r.tx * T, y = r.ty * T;
    const k = r.layer === 2 ? STEEL : KIND[r.layer];
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
    ctx.fillStyle = k.lt; ctx.fillRect(x + 3, y + 3, 10, 10);
    ctx.fillStyle = r.lit ? C.white : C.ink; ctx.fillRect(x + 5, y + 5, 6, 6);
    if (r.lit) light(x + 8, y + 8, 26, '255,240,200', 0.6);
  }

  function drawBeams(world, layer, t) {
    const ctx = g();
    for (const e of world.emitters) {
      for (let L = 0; L < 2; L++) {
        const pts = e.points && e.points[L];
        if (!pts || pts.length < 2) continue;
        const active = L === layer, k = KIND[L];
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
          const x = Math.min(x0, x1), y = Math.min(y0, y1);
          const horiz = y0 === y1, len = Math.abs(horiz ? x1 - x0 : y1 - y0);
          const R = (a, b, w, h) => (horiz ? ctx.fillRect(x, y + a, len, w) : ctx.fillRect(x + a, y, w, len));
          if (!active) {
            ctx.fillStyle = k.lt;
            for (let s = 0; s < len; s += 4) horiz ? ctx.fillRect(x + s, y, 2, 1) : ctx.fillRect(x, y + s, 1, 2);
            continue;
          }
          if (L === PS.PRIME) {
            // Deadly: hot flickering amber with a dithered glow.
            ctx.fillStyle = dither(ctx, k.lt, 'c50'); R(-3, 0, 7);
            ctx.fillStyle = t % 6 < 3 ? k.lt : k.top; R(-1, 0, 3);
            ctx.fillStyle = C.cream; R(0, 0, 1);
          } else {
            // Solid hard light: a calm bar you can stand on.
            ctx.fillStyle = C.ink; R(-3, 0, 6);
            ctx.fillStyle = k.base; R(-2, 0, 4);
            ctx.fillStyle = k.top; R(-2, 0, 1);
            ctx.fillStyle = k.lt;
            for (let s = (t >> 1) % 8; s < len; s += 8) horiz ? ctx.fillRect(x + s, y, 3, 1) : ctx.fillRect(x - 1, y + s, 1, 3);
          }
          for (let s = 8; s < len; s += 24) horiz ? light(x + s, y, 16, L === PS.PRIME ? '255,150,60' : '90,190,255', 0.35)
            : light(x, y + s, 16, L === PS.PRIME ? '255,150,60' : '90,190,255', 0.35);
        }
      }
    }
  }

  function drawExit(ex, t, layer) {
    const ctx = g(), x = ex.x, y = ex.y;
    if (ex.core) return drawCore(ex, t);
    if (ex.heart) return drawHeart(ex, t);
    if (ex.bonus) return drawCracked(ex, t);
    if (ex.whole) return drawWhole(ex, t);
    if (ex.layer !== undefined) {
      // Crystal anchor: only answers on its own side.
      if (ex.missing) {
        // Stolen: an empty socket on the pedestal, a few dashes where the crystal was.
        ctx.fillStyle = ex.layer === layer ? C.steel : C.steelDk;
        for (const [dx, dy] of [[7, 3], [4, 7], [11, 7], [2, 11], [13, 11], [7, 15]]) ctx.fillRect(x + dx, y + dy - 2, 2, 1);
        ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 14, 8, 2);
        return;
      }
      let k = KIND[ex.layer], on = ex.layer === layer, bob = Math.round(Math.sin(t * 0.08) * 2);
      if (ex.stealT) {
        // Being pulled to the blue side: flickers amber/blue faster and faster, lifting off.
        const rate = Math.max(2, 12 - (ex.stealT >> 3));
        if ((ex.stealT / rate | 0) % 2) k = KIND[1];
        on = true; bob = -Math.round(ex.stealT * 0.15);
        light(x + 8, y + 8 + bob, 30 + ex.stealT * 0.3, '100,200,255', 0.6);
      }
      const rows = ['....oo....', '...otto...', '..otllto..', '.otllllbo.', 'otlllllbbo', 'olllllbbbo', '.olllbbbo.', '..ollbbo..', '...obbo...', '....oo....'];
      sprite(ctx, rows, x + 3, y + 2 + bob, on ? { o: C.ink, t: k.top, l: k.lt, b: k.base } : { o: k.dk, t: k.base, l: k.dk, b: k.dk });
      if (on) light(x + 8, y + 8, 34, ex.layer === PS.PRIME ? '255,170,80' : '100,200,255', 0.7);
      return;
    }
    // Exit door: steel arch with a green glow inside.
    ctx.fillStyle = C.ink; ctx.fillRect(x, y - T, T, T * 2);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 1, y - T + 1, T - 2, T * 2 - 1);
    ctx.fillStyle = C.steelLt; ctx.fillRect(x + 1, y - T + 1, T - 2, 1);
    ctx.fillStyle = C.ink; ctx.fillRect(x + 3, y - T + 3, T - 6, T * 2 - 3);
    ctx.fillStyle = dither(ctx, C.green, 'c50'); ctx.fillRect(x + 3, y - T + 3, T - 6, T * 2 - 3);
    ctx.fillStyle = C.greenLt;
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + ((t * 0.3 + i * 5) % 8 | 0), y + T - 4 - ((t * 0.7 + i * 9) % 26 | 0), 1, 2);
    light(x + 8, y, 36, '120,255,150', 0.55);
  }

  // The backup core: a squat steel machine, two tiles wide, with the amber crystal glowing in
  // its window. Once the copy seals it, blue bars lock across the window and the glow dies.
  function drawCore(ex, t) {
    const ctx = g(), x = ex.x, y = ex.y - T;
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, 2 * T, 2 * T);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 1, y + 1, 2 * T - 2, 2 * T - 1);
    ctx.fillStyle = C.steelLt; ctx.fillRect(x + 1, y + 1, 2 * T - 2, 1); ctx.fillRect(x + 1, y + 1, 1, 2 * T - 2);
    ctx.fillStyle = C.steelDk; ctx.fillRect(x + 2 * T - 2, y + 2, 1, 2 * T - 2);
    for (const bx of [x + 3, x + 2 * T - 6]) { ctx.fillStyle = C.ink3; ctx.fillRect(bx, y + 4, 3, 3); }
    ctx.fillStyle = C.ink; ctx.fillRect(x + 8, y + 8, 16, 16);
    if (!ex.sealed) {
      const rows = ['....oo....', '...otto...', '..otllto..', '.otllllbo.', 'otlllllbbo', 'olllllbbbo', '.olllbbbo.', '..ollbbo..', '...obbo...', '....oo....'];
      const bob = Math.round(Math.sin(t * 0.08));
      sprite(ctx, rows, x + 11, y + 11 + bob, { o: C.ink, t: C.amberTop, l: C.amberLt, b: C.amber });
      light(x + T, y + T, 44, '255,170,80', 0.7);
    } else {
      ctx.fillStyle = C.blueDk; ctx.fillRect(x + 9, y + 9, 14, 14);
      ctx.fillStyle = C.blueLt; for (let i = 0; i < 4; i++) ctx.fillRect(x + 10 + i * 4, y + 8, 2, 16);
      ctx.fillStyle = C.blueTop; ctx.fillRect(x + 8, y + 15, 16, 2);
      light(x + T, y + T, 30, '100,200,255', 0.4);
    }
    ctx.fillStyle = ex.sealed ? C.blueLt : (t % 60 < 40 ? C.amberTop : C.amber); ctx.fillRect(x + 6, y + 2 * T - 5, 2, 2);
    ctx.fillStyle = C.greenLt; ctx.fillRect(x + 2 * T - 8, y + 2 * T - 5, 2, 2);
  }

  // A hidden way into a bonus room: it looks like a wall panel, but it's cracked, and now
  // and then a thin blue light runs along the cracks. Ren can walk straight into it.
  function drawCracked(ex, t) {
    const ctx = g(), x = ex.x, y = ex.y;
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
    ctx.fillStyle = C.steelLt; ctx.fillRect(x + 1, y + 1, T - 2, 1);
    ctx.fillStyle = C.steelDk; ctx.fillRect(x + 1, y + T - 2, T - 2, 1);
    const crack = [[4, 3], [5, 4], [5, 5], [6, 6], [7, 6], [8, 7], [8, 8], [7, 9], [7, 10], [9, 8], [10, 9], [11, 9], [6, 11], [5, 12]];
    const glint = t % 240 < 30, k = (t % 240) / 2;
    crack.forEach(([cx, cy], i) => {
      ctx.fillStyle = glint && Math.abs(i - k) < 3 ? C.blueTop : C.ink3;
      ctx.fillRect(x + cx, y + cy, 1, 1);
    });
    if (glint) light(x + 8, y + 8, 14, '100,200,255', 0.35);
  }

  // The third path in The Choice: ECHO, in the copy, waiting to be handed its notes.
  function drawWhole(ex, t) {
    const ctx = g(), cx = ex.x + 8, cy = ex.y + 6;
    for (let i = 0; i < 8; i++) {
      const a = t * 0.03 + i * Math.PI / 4, r = 12 + Math.sin(t * 0.05 + i) * 2;
      ctx.fillStyle = i % 2 ? C.amberTop : C.blueTop;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), 1, 1);
    }
    light(cx, cy, 30, '200,220,255', 0.5);
  }

  // ECHO's heart: a small blue heart-shaped crystal on a stand, beating slowly.
  function drawHeart(ex, t) {
    const ctx = g(), x = ex.x, y = ex.y;
    const beat = t % 70 < 6 || (t % 70 > 12 && t % 70 < 18);
    const rows = ['.oo...oo.', 'otlo.otlo', 'otllollbo', 'olllllbbo', '.olllbbo.', '..olbbo..', '...obo...', '....o....'];
    ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 12, 8, 4);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 5, y + 12, 6, 3);
    sprite(ctx, rows, x + 3, y + 2 - (beat ? 1 : 0), { o: C.ink, t: C.blueTop, l: beat ? C.blueTop : C.blueLt, b: C.blue });
    light(x + 8, y + 6, beat ? 40 : 32, '100,200,255', beat ? 0.8 : 0.55);
  }

  function drawTerminal(term, t, near) {
    const ctx = g(), x = term.x, y = term.y;
    const bounce = Math.round(Math.sin(t * 0.15));
    if (term.kind === 'note') {
      // One of ECHO's lost notes: a small blue page floating in the air, sealed until read.
      const fy = y + 2 + Math.round(Math.sin(t * 0.07) * 2);
      ctx.fillStyle = C.ink; ctx.fillRect(x + 3, fy, 10, 9);
      ctx.fillStyle = term.read ? C.blue : C.blueTop; ctx.fillRect(x + 4, fy + 1, 8, 7);
      ctx.fillStyle = term.read ? C.blueDk : C.blue;
      ctx.fillRect(x + 5, fy + 3, 6, 1); ctx.fillRect(x + 5, fy + 5, 4, 1);
      light(x + 8, fy + 4, 18, '100,200,255', term.read ? 0.2 : 0.5);
      if (!term.read && t % 30 < 15) { ctx.fillStyle = C.white; ctx.fillRect(x + 12 + (t % 3), fy - 2, 1, 1); }
      return;
    }
    if (term.kind === 'sign') {
      // Wooden instruction sign on a post.
      ctx.fillStyle = C.ink; ctx.fillRect(x + 6, y + 9, 4, 7); ctx.fillRect(x, y + 1, 16, 10);
      ctx.fillStyle = C.woodDk; ctx.fillRect(x + 7, y + 10, 2, 6);
      ctx.fillStyle = near ? C.woodLt : C.wood; ctx.fillRect(x + 1, y + 2, 14, 8);
      ctx.fillStyle = C.woodLt; ctx.fillRect(x + 1, y + 2, 14, 1);
      ctx.fillStyle = C.woodDk; ctx.fillRect(x + 3, y + 4, 9, 1); ctx.fillRect(x + 3, y + 6, 7, 1); ctx.fillRect(x + 1, y + 9, 14, 1);
      if (!term.read) PS.font.draw(ctx, '!', x + 6, y - 7 + bounce, { small: true, fixed: true, color: C.amberTop, shadow: C.ink });
      return;
    }
    // Story log: a little terminal with a green screen.
    ctx.fillStyle = C.ink; ctx.fillRect(x + 2, y + 3, 12, 13);
    ctx.fillStyle = C.steel; ctx.fillRect(x + 3, y + 4, 10, 11);
    ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 5, 8, 6);
    ctx.fillStyle = near ? C.greenLt : C.green;
    ctx.fillRect(x + 5, y + 6, 5, 1); ctx.fillRect(x + 5, y + 8, 3, 1);
    if (t % 40 < 20) ctx.fillRect(x + 9, y + 8, 1, 1);
    light(x + 8, y + 8, 14, '120,255,150', near ? 0.5 : 0.25);
    if (!term.read) PS.font.draw(ctx, '!', x + 6, y - 5 + bounce, { small: true, fixed: true, color: C.greenLt, shadow: C.ink });
  }

  // ---------- markers ----------
  // Marker geometry in world pixels, shared with the overlap checker in tools/.
  // label = { x, y (target tile), text, from: 'u'|'d'|'l'|'r' (where the sign sits), layer? }
  PS.labelBox = function (lb) {
    // Markers can read differently on each side (text2 = blue side); size fits the longer one.
    const w = Math.max(PS.font.width(lb.text, { small: true, fixed: true }), lb.text2 ? PS.font.width(lb.text2, { small: true, fixed: true }) : 0) + 6, h = 9, gap = 5;
    const cx = lb.x * T + T / 2, cy = lb.y * T + T / 2, from = lb.from || 'u';
    if (from === 'u') return { x: Math.round(cx - w / 2), y: cy - T / 2 - gap - h, w, h };
    if (from === 'd') return { x: Math.round(cx - w / 2), y: cy + T / 2 + gap, w, h };
    if (from === 'l') return { x: cx - T / 2 - gap - w, y: Math.round(cy - h / 2), w, h };
    // Diagonal: the box sits up-left of the tile and its arrow points at the tile's top-left corner.
    if (from === 'ul') return { x: lb.x * T - 4 - w, y: lb.y * T - 4 - h, w, h };
    return { x: cx + T / 2 + gap, y: Math.round(cy - h / 2), w, h };
  };

  function drawLabel(lb, player) {
    const ctx = g();
    const col = lb.layer === PS.PRIME ? C.amberLt : lb.layer === PS.ECHO ? C.blueLt : C.white;
    const box = PS.labelBox(lb);
    // Never hide Ren: a marker fades while it overlaps the player.
    ctx.globalAlpha = player && PS.overlap(box, player) ? 0.25 : 1;
    ctx.fillStyle = C.ink; ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = col;
    ctx.fillRect(box.x, box.y, box.w, 1); ctx.fillRect(box.x, box.y + box.h - 1, box.w, 1);
    ctx.fillRect(box.x, box.y, 1, box.h); ctx.fillRect(box.x + box.w - 1, box.y, 1, box.h);
    const str = player && player.layer === PS.ECHO && lb.text2 ? lb.text2 : lb.text;
    PS.font.draw(ctx, str, box.x + box.w / 2, box.y + 2, { small: true, fixed: true, color: col, shadow: false, align: 'center' });
    const from = lb.from || 'u', bx = box.x, by = box.y;
    ctx.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      if (from === 'u') ctx.fillRect(bx + (box.w >> 1) - 2 + i, by + box.h + i, 5 - i * 2, 1);
      if (from === 'd') ctx.fillRect(bx + (box.w >> 1) - 2 + i, by - 1 - i, 5 - i * 2, 1);
      if (from === 'l') ctx.fillRect(bx + box.w + i, by + 2 + i, 1, 5 - i * 2);
      if (from === 'r') ctx.fillRect(bx - 1 - i, by + 2 + i, 1, 5 - i * 2);
    }
    if (from === 'ul') {
      // Short diagonal arrow from the box's bottom-right corner to the target's corner.
      const ax = bx + box.w, ay = by + box.h;
      for (let i = 0; i < 4; i++) ctx.fillRect(ax + i, ay + i, 1, 1);
      ctx.fillRect(ax + 1, ay + 3, 3, 1); ctx.fillRect(ax + 3, ay + 1, 1, 3);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Ren ----------
  // Ren's art lives in sprites.js. On death Ren breaks up into pixels for a moment.
  function drawPlayer(p, t) {
    const ctx = g(), k = KIND[p.layer];
    const x = Math.round(p.x), y = Math.round(p.y);
    if (p.dead) {
      p.deadFx = (p.deadFx || 0) + 1;
      if (p.deadFx < 14) PS.sprites.drawRen(ctx, p, t, { flash: true, dissolve: p.deadFx / 14 });
      return;
    }
    const blocked = p.blockedFlash > 34 && t % 4 < 2;
    const core = blocked ? C.red : t % 40 < 20 ? k.lt : k.top;
    PS.sprites.drawRen(ctx, p, t, { core, flash: p.shiftCd > 3 });
    light(x + 5, y + 8, 22, p.layer === PS.PRIME ? '255,170,80' : '100,200,255', 0.35);

    // Air meter, only while it isn't full.
    if (p.air < PS.PHYS.airMax) {
      const f = p.air / PS.PHYS.airMax, by = y - (p.held ? 21 : 6);
      ctx.fillStyle = C.ink; ctx.fillRect(x - 4, by - 1, 18, 5);
      ctx.fillStyle = f > 0.5 ? C.waterTop : f > 0.25 ? C.amberTop : (t % 10 < 5 ? C.red : C.white);
      ctx.fillRect(x - 3, by, Math.max(1, Math.round(16 * f)), 3);
    }
  }

  // "Can't switch" bubble above Ren, drawn on top of everything so the reason is never hidden.
  function drawBubble(p, t) {
    if (p.dead || p.blockedFlash <= 0) return;
    const ctx = g(), x = Math.round(p.x), y = Math.round(p.y);
    const MSG = {
      damper: "CAN'T SWITCH IN HERE",
      blocked: "CAN'T SWITCH: SOMETHING'S IN THE WAY",
      pod: "CAN'T SWITCH WHILE CARRYING A SLEEPER",
      pulled: 'PULLED TO THE BLUE SIDE!',
      missing: 'THE AMBER CRYSTAL IS GONE.',
    };
    const msg = MSG[p.blockedReason] || MSG.blocked;
    const edge = p.blockedReason === 'pulled' ? C.blueLt : p.blockedReason === 'missing' ? C.amberLt : C.red;
    const w = PS.font.width(msg, { small: true, fixed: true }) + 6, h = 9;
    const bx = PS.clamp(x + 5 - (w >> 1), camX + 2, camX + W - w - 2), by = y - (p.held ? 30 : 15);
    ctx.fillStyle = C.ink; ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = edge; ctx.fillRect(bx, by, w, 1); ctx.fillRect(bx, by + h - 1, w, 1); ctx.fillRect(bx, by, 1, h); ctx.fillRect(bx + w - 1, by, 1, h);
    PS.font.draw(ctx, msg, bx + 3, by + 2, { small: true, fixed: true, color: C.white, shadow: false });
  }

  function drawFx() {
    const ctx = g();
    for (const p of PS.fx) {
      if (p.life < p.max * 0.3 && p.life % 2) continue; // flicker out instead of fading
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
  }

  // ---------- HD light layer ----------
  function light(x, y, r, rgb, a) { lights.push({ x, y, r, rgb, a }); }

  function drawLights() {
    dctx.save();
    dctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const cx = vx + (l.x - camNow.x) * vs, cy = vy + (l.y - camNow.y) * vs, r = l.r * vs;
      if (cx < -r || cy < -r || cx > display.width + r || cy > display.height + r) continue;
      const grad = dctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(${l.rgb},${l.a * 0.35})`);
      grad.addColorStop(1, `rgba(${l.rgb},0)`);
      dctx.fillStyle = grad;
      dctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    dctx.restore();
  }

  let scan = null;
  function scanlines() {
    // Thin CRT lines between logical pixel rows, at full device resolution.
    if (!scan) {
      const h = Math.max(2, Math.round(S));
      const c = mk(1, h), sg = c.getContext('2d');
      sg.fillStyle = 'rgba(0,0,0,0.22)'; sg.fillRect(0, h - Math.max(1, Math.round(S / 4)), 1, Math.max(1, Math.round(S / 4)));
      scan = dctx.createPattern(c, 'repeat');
    }
    dctx.save();
    dctx.translate(ox, oy);
    dctx.fillStyle = scan; dctx.fillRect(0, 0, W * S, H * S);
    dctx.restore();
  }

  function vignette() {
    const cx = vx + W * vs / 2, cy = vy + H * vs / 2;
    const grad = dctx.createRadialGradient(cx, cy, H * vs * 0.35, cx, cy, W * vs * 0.62);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.45)');
    dctx.fillStyle = grad; dctx.fillRect(vx, vy, W * vs, H * vs);
  }

  // ---------- frame ----------
  function beginFrame() {
    uctx.setTransform(1, 0, 0, 1, 0, 0);
    uctx.clearRect(0, 0, W, H);
    lights.length = 0;
    worldDrawn = false;
  }

  function world(w, player, cam, t, shiftFx) {
    worldDrawn = true; tNow = t;
    camNow = { x: cam.x, y: cam.y };
    shiftNow = shiftFx; shiftLayer = player.layer;
    const layer = player.layer;
    const cx = Math.floor(cam.x), cy = Math.floor(cam.y);
    camX = cx;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.fillStyle = C.ink; wctx.fillRect(0, 0, W + 2, H + 2);
    wctx.setTransform(1, 0, 0, 1, 1 - cx, 1 - cy); // world coordinates from here on
    wctx.drawImage(layerCanvas(w, layer), 0, 0);
    drawWires(w, t);
    drawFluid(w, layer, t);
    drawMembranes(w, t);
    drawFlicker(w, layer, t);
    for (const lf of w.lifts) drawLift(lf, t);
    for (const pl of w.plates) drawPlate(pl, layer);
    for (const d of w.doors) drawDoor(d, layer);
    drawBeams(w, layer, t);
    for (const e of w.emitters) drawEmitter(e, t);
    for (const r of w.receptors) drawReceptor(r, t);
    for (const ex of w.exits) drawExit(ex, t, layer);
    for (const term of w.terminals) drawTerminal(term, t, PS.overlap(term.zone, player));
    for (const c of w.crates) if (!c.held) drawCrate(c, layer);
    drawPlayer(player, t);
    // The copy only exists on the blue side: from the amber side it shows as a faint ghost.
    for (const c of w.copies) {
      if (c.dead) continue;
      const ghost = c === w.copy && layer === PS.PRIME ? 0.55 : 0;
      PS.sprites.drawRen(g(), c, t, { kind: 'copy', glitch: true, dissolve: Math.max(c.fade || 0, ghost) });
      if (c.held) drawCrate(c.held, layer);
    }
    if (player.held) drawCrate(player.held, layer);
    drawRising(w);
    drawFx();
    for (const lb of w.labels) drawLabel(lb, player);
    drawBubble(player, t);

    // Switching sides: a dithered wipe in the new side's colour sweeps down the screen.
    wctx.setTransform(1, 0, 0, 1, 1, 1);
    if (shiftFx > 0 && !PS.save.settings.calm) {
      const k = KIND[layer], sy = Math.round((1 - shiftFx / 12) * H);
      wctx.fillStyle = dither(wctx, k.lt, 'c25'); wctx.fillRect(0, 0, W, sy);
      wctx.fillStyle = dither(wctx, k.top, 'c50'); wctx.fillRect(0, sy - 6, W, 6);
      wctx.fillStyle = k.top; wctx.fillRect(0, sy, W, 1);
    }
  }

  function present() {
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.imageSmoothingEnabled = false;
    dctx.fillStyle = '#000'; dctx.fillRect(0, 0, display.width, display.height);
    if (worldDrawn) {
      // Sub-pixel camera: shift the crisp image by the fractional part for smooth scrolling.
      const fx = camNow.x - Math.floor(camNow.x), fy = camNow.y - Math.floor(camNow.y);
      vs = S * viewK;
      vx = Math.round(ox + (W * S - W * vs) / 2); vy = oy;
      dctx.drawImage(worldC, 1 + fx, 1 + fy, W, H, vx, vy, W * vs, H * vs);
      drawLights();
      if (shiftNow > 0 && !PS.save.settings.calm) {
        dctx.fillStyle = shiftLayer === PS.PRIME ? `rgba(255,170,80,${0.12 * shiftNow / 12})` : `rgba(100,200,255,${0.12 * shiftNow / 12})`;
        dctx.fillRect(vx, vy, W * vs, H * vs);
      }
      vignette();
    }
    dctx.drawImage(uiC, 0, 0, W, H, ox, oy, W * S, H * S);
    if (PS.save.settings.scanlines) scanlines();
    PS.touch.draw(dctx, shiftLayer);
    if (PS.touch.portrait()) PS.touch.drawPortrait(dctx, display.width, display.height);
  }

  // ---------- portraits (UI) ----------
  // 32x32 faces so it's always obvious who is talking.
  function portrait(ctx, who, x, y, t) {
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, 32, 32);
    const px = (a, b, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + a, y + b, w, h); };
    if (who === 'VESTA_WEAK') {
      // VESTA fading: same face, dimmer, with lines dropping out.
      portrait(ctx, 'VESTA', x, y, t);
      ctx.fillStyle = dither(ctx, C.ink, 'c50'); ctx.fillRect(x + 4, y + 4, 24, 18);
      for (let r = 0; r < 3; r++) { const ry = (t * 0.7 + r * 7) % 18 | 0; ctx.fillStyle = C.ink; ctx.fillRect(x + 4, y + 4 + ry, 24, 1); }
      return;
    }
    if (who === 'VESTA') {
      // The station's old computer: a cracked amber screen in a steel case.
      px(2, 2, 28, 24, C.steel); px(2, 2, 28, 1, C.steelLt); px(4, 4, 24, 18, C.amberDk);
      for (let r = 5; r < 22; r += 2) px(4, r, 24, 1, '#4a220b');
      const blink = t % 200 < 8, glitch = t % 97 < 3 ? 2 : 0;
      px(9 + glitch, 9, 4, blink ? 1 : 4, C.amberTop); px(19 + glitch, 9, 4, blink ? 1 : 4, C.amberTop);
      px(10, 17, 12, 1, C.amberLt);
      for (let i = 0; i < 6; i++) px(22 + (i >> 1), 4 + i, 1, 1, C.ink); // crack
      px(12, 26, 8, 3, C.steelDk); px(8, 29, 16, 2, C.steel);
    } else if (who === 'ECHO') {
      // The copy's friendly voice: a smooth glowing blue face.
      for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 32; xx++) {
        const d = Math.hypot(xx - 15.5, yy - 15.5);
        if (d < 14) px(xx, yy, 1, 1, d > 12.5 ? C.ink : (xx + yy < 18 ? C.blueTop : d < 9 ? C.blueLt : C.blue));
      }
      const blink = t % 180 < 6;
      // Happy eyes ^ ^ and a big smile.
      for (const ex of [9, 19]) { if (blink) px(ex, 12, 5, 1, C.ink); else { px(ex, 13, 1, 1, C.ink); px(ex + 1, 12, 1, 1, C.ink); px(ex + 2, 11, 1, 1, C.ink); px(ex + 3, 12, 1, 1, C.ink); px(ex + 4, 13, 1, 1, C.ink); } }
      px(10, 19, 1, 1, C.ink); px(11, 20, 1, 1, C.ink); px(12, 21, 8, 1, C.ink); px(20, 20, 1, 1, C.ink); px(21, 19, 1, 1, C.ink);
      if (t % 60 < 30) { px(26, 4, 1, 3, C.white); px(25, 5, 3, 1, C.white); }
    } else if (who === 'REN') {
      // Ren's helmet.
      for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 32; xx++) {
        const d = Math.hypot(xx - 15.5, yy - 17);
        if (d < 14) px(xx, yy, 1, 1, d > 12.5 ? C.ink : C.white);
      }
      // Dark visor with two glowing eyes (they blink), and the amber scarf below.
      px(7, 11, 18, 10, C.ink); px(8, 12, 16, 8, C.ink3); px(9, 13, 3, 1, C.steelDk);
      if (t % 220 >= 6) { px(14, 15, 2, 3, C.amberTop); px(19, 15, 2, 3, C.amberTop); }
      px(4, 28, 24, 3, C.amberLt); px(4, 30, 24, 1, C.amber); px(22, 28, 3, 4, C.amber);
    } else if (who === 'SIGN') {
      px(4, 6, 24, 14, C.wood); px(4, 6, 24, 2, C.woodLt); px(7, 10, 16, 1, C.woodDk); px(7, 14, 12, 1, C.woodDk); px(14, 20, 4, 10, C.woodDk);
    } else if (who === 'CORE') {
      const rows = ['....oo....', '...otto...', '..otllto..', '.otllllbo.', 'otlllllbbo', 'olllllbbbo', '.olllbbbo.', '..ollbbo..', '...obbo...', '....oo....'];
      sprite(ctx, rows, x + 3, y + 6, { o: C.ink, t: C.amberTop, l: C.amberLt, b: C.amber });
      sprite(ctx, rows, x + 18, y + 12, { o: C.ink, t: C.blueTop, l: C.blueLt, b: C.blue });
    } else {
      // A paper note left by the crew.
      px(7, 3, 18, 26, C.cream); px(7, 3, 18, 1, C.white); px(20, 3, 5, 5, C.woodLt);
      for (let r = 9; r < 26; r += 4) px(10, r, 12, 1, C.steel);
    }
  }

  function setView(k) { viewK = PS.clamp(k, 0.3, 1); }
  // The shown world area in UI (480x270) coordinates.
  function viewRect() { return { x: (W - W * viewK) / 2, y: 0, w: W * viewK, h: H * viewK }; }

  return { init, beginFrame, world, present, portrait, dither, cache, setView, viewRect, get ctx() { return uctx; } };
})();
