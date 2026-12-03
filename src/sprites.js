// Character art. Ren is a small station engineer in a round helmet with a scarf in the
// colour of the side they're on. The head and body are drawn from rows of characters;
// arms, legs and scarf are posed every frame, so one design covers idle, running,
// jumping, falling, landing, pushing, swimming and carrying.
//
// Ren's art is a 12x16 frame drawn 1px left and 2px above the 10x14 hitbox, so the
// boots sit on the hitbox's bottom edge. Poses face right and are mirrored for left.
PS.sprites = (() => {
  const C = PS.C;

  // o outline  W helmet  w helmet shade  v visor  e eyes (glow)
  const HEAD = [
    '...oooooo...',
    '..oWWWWWWo..',
    '.oWWWWWWWWo.',
    '.oWWvvvvvvo.',
    '.oWWvvevevo.',
    '.owWvvvvvvo.',
    '..owwwwwwo..',
  ];
  // k scarf  S suit  s suit shade  c core (switch device)  d belt
  const BODY = [
    '..okkkkkko..',
    '.oSSSSSSSSo.',
    '.oSScSSSSso.',
    '.osSSSSSSso.',
    '..oddddddo..',
  ];

  // Colours for each side. The copy (Act 3) uses its own glitchy blue set.
  function palette(layer, kind = 'ren') {
    const amber = layer === PS.PRIME;
    if (kind === 'copy') return {
      o: C.ink, W: C.blueLt, w: C.blue, v: C.blueDk, e: C.white, k: C.blueTop, K: C.blueLt,
      S: C.blue, s: C.blueDk, c: C.blueTop, d: C.ink3, b: C.blueDk, limb: C.blue, limbBack: C.blueDk,
    };
    return {
      o: C.ink, W: C.white, w: C.steelTop, v: C.ink3, e: amber ? C.amberTop : C.blueTop,
      k: amber ? C.amberLt : C.blueLt, K: amber ? C.amber : C.blue,
      S: amber ? C.cream : C.blueTop, s: amber ? C.woodLt : C.blueLt, c: amber ? C.amberLt : C.blueLt,
      d: C.steelDk, b: C.steel, limb: amber ? C.cream : C.blueTop, limbBack: amber ? C.woodLt : C.blueLt,
    };
  }

  // Pose for this frame, from what Ren is doing. All points are in frame pixels (12x16).
  // feet: [back, front] boot positions (bottom row of the boot); hands: [back, front].
  function pose(p, t) {
    const out = { bodyY: 0, headY: 0, lean: 0, feet: [[3, 15], [7, 15]], hands: [[3, 10], [8, 10]], blink: t % 220 < 6 };
    const carry = !!p.held;
    if (p.landT > 0) {
      // Squash on landing.
      out.bodyY = p.landT > 3 ? 2 : 1;
      out.feet = [[2, 15], [8, 15]];
      out.hands = [[1, 11], [10, 11]];
    } else if (p.inFluid && !p.ground) {
      // Swimming: legs kick, arms paddle.
      const ph = t * 0.18;
      out.feet = [[2 + Math.round(Math.sin(ph)), 15], [7 + Math.round(Math.sin(ph + Math.PI)), 14]];
      out.hands = [[2, 7 + Math.round(Math.sin(ph) * 2)], [10, 7 + Math.round(Math.cos(ph) * 2)]];
    } else if (!p.ground) {
      if (p.vy < -0.6) {
        // Rising: knees tucked, front arm reaching up.
        out.feet = [[2, 14], [8, 13]];
        out.hands = [[1, 11], [10, 5]];
      } else if (p.vy > 1.2) {
        // Falling: legs apart, arms up.
        out.feet = [[2, 15], [8, 15]];
        out.hands = [[1, 6], [10, 5]];
        out.headY = -0;
      } else {
        out.feet = [[3, 14], [8, 14]];
        out.hands = [[1, 9], [10, 8]];
      }
    } else if (p.pushing) {
      // Leaning into a wall.
      out.lean = 1;
      out.feet = [[1, 15], [7, 15]];
      out.hands = [[8, 9], [11, 9]];
    } else if (Math.abs(p.vx) > 0.2) {
      // Running: a six-step cycle with a little bob.
      const ph = Math.floor(p.anim * 0.9) % 6 / 6 * Math.PI * 2;
      const s = Math.sin(ph), c = Math.cos(ph);
      out.bodyY = Math.abs(s) > 0.8 ? 1 : 0;
      out.feet = [
        [4 - Math.round(s * 2.5), 15 - (c < 0 ? Math.round(-c * 2) : 0)],
        [6 + Math.round(s * 2.5), 15 - (c > 0 ? Math.round(c * 2) : 0)],
      ];
      out.hands = [[4 + Math.round(s * 2), 10], [7 - Math.round(s * 2), 10]];
      out.lean = 0;
    } else {
      // Idle: the helmet bobs as Ren breathes.
      out.headY = t % 90 < 45 ? 0 : 1;
    }
    if (carry) out.hands = [[1, 2 + out.bodyY], [10, 2 + out.bodyY]];
    return out;
  }

  // Draw Ren (or the copy). opts: { core: chest light colour, flash: white silhouette,
  // dissolve: 0..1 (breaking up), glitch: rows tear sideways, kind: 'ren' | 'copy' }.
  // Parts are painted into a small grid first (later parts cover earlier ones), then one
  // outline is drawn around the whole silhouette, so limbs never turn into dark blobs.
  function drawRen(g, p, t, opts = {}) {
    const pal = palette(p.layer, opts.kind || 'ren');
    const ps = pose(p, t);
    const fx = Math.round(p.x) - 1, fy = Math.round(p.y) - 2, flip = p.facing < 0;
    const grid = new Map();
    const put = (c, r, col) => { if (col && r < 16) grid.set(c + ',' + r, col); };

    function rows(list, r0, c0) {
      for (let r = 0; r < list.length; r++)
        for (let c = 0; c < list[r].length; c++) {
          const ch = list[r][c];
          if (ch === '.' || ch === 'o') continue;
          let col = pal[ch];
          if (ch === 'e' && ps.blink) col = pal.v;
          if (ch === 'c' && opts.core) col = opts.core;
          put(c + c0, r + r0, col);
        }
    }
    function line(a, b, col, w) {
      const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
      for (let i = 0; i <= n; i++) {
        const x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n);
        for (let dx = 0; dx < w; dx++) put(x + dx, y, col);
      }
    }
    function boot([x, y], col, sole) { for (let dx = 0; dx < 3; dx++) { put(x + dx, y - 1, col); put(x + dx, y, sole); } }

    const by = ps.bodyY, lean = ps.lean;
    const hipB = [3 + lean, 12 + by], hipF = [6 + lean, 12 + by];
    const shB = [3 + lean, 8 + by], shF = [7 + lean, 8 + by];

    // Scarf, trailing behind. Longer and wavier on the move.
    const speed = Math.min(1, Math.abs(p.vx) / 2 + (p.ground ? 0 : 0.6));
    const len = 2 + Math.round(speed * 3);
    for (let i = 0; i < len; i++) {
      const sx = 1 + lean - i, sy = 7 + by + Math.round(Math.sin(t * 0.25 - i * 0.9) * (0.4 + speed) + (p.vy > 1 ? -i * 0.5 : i * 0.2));
      put(sx, sy, i < len - 1 ? pal.k : pal.K);
      if (i < len - 2) put(sx, sy + 1, pal.K);
    }
    // Back limbs, body, then front limbs.
    line(hipB, [ps.feet[0][0], ps.feet[0][1] - 2], pal.limbBack, 2);
    boot(ps.feet[0], C.steelDk, C.ink3);
    line(shB, ps.hands[0], pal.limbBack, 1);
    put(ps.hands[0][0], ps.hands[0][1], C.steelDk);
    rows(BODY, 7 + by, lean);
    rows(HEAD, ps.headY + by, lean);
    line(hipF, [ps.feet[1][0], ps.feet[1][1] - 2], pal.limb, 2);
    boot(ps.feet[1], pal.b, C.steelDk);
    line(shF, ps.hands[1], pal.s, 1);
    put(ps.hands[1][0], ps.hands[1][1], pal.b);
    if (p.held) { put(ps.hands[0][0], ps.hands[0][1] - 1, C.steelDk); put(ps.hands[1][0], ps.hands[1][1] - 1, pal.b); }

    // The copy's rows tear sideways now and then.
    const tear = opts.glitch && (t % 37 < 3 || t % 71 < 2);
    const shift = (r) => (tear && (r * 7 + t) % 5 === 0 ? ((r + t) % 2 ? 1 : -1) : 0);
    const dissolve = opts.dissolve || 0;
    function draw(c, r, col) {
      if (dissolve && ((c * 13 + r * 7 + (c * r) % 5) % 10) / 10 < dissolve) return;
      if (opts.flash && col !== C.ink) col = C.white;
      g.fillStyle = col;
      g.fillRect(fx + (flip ? 11 - c : c) + shift(r), fy + r, 1, 1);
    }
    // Outline: every empty cell next to a filled one (not below the boots).
    const outline = new Set();
    for (const key of grid.keys()) {
      const [c, r] = key.split(',').map(Number);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k2 = (c + dc) + ',' + (r + dr);
        if (!grid.has(k2) && r + dr < 16) outline.add(k2);
      }
    }
    for (const key of outline) { const [c, r] = key.split(',').map(Number); draw(c, r, C.ink); }
    for (const [key, col] of grid) { const [c, r] = key.split(',').map(Number); draw(c, r, col); }
  }

  // A sleep pod: a glass capsule on a steel base, with a sleeping crew member inside.
  // Each sleeper gets their own hair colour.
  const POD = [
    '...oooooooo...',
    '..oggggggwgo..',
    '.oggghhhhgwgo.',
    '.oghhhhhhhhgo.',
    '.oghffffffhgo.',
    '.ogffeffeffgo.',
    '.ogffffffffgo.',
    '.oggfffmffggo.',
    '.oqqqqqqqqqqo.',
    '.oqQqqqqqqQqo.',
    'oSSSSSSSSSSSSo',
    'osssssssssssso',
    'osLssssssssGso',
    '.oooooooooooo.',
  ];
  const HAIR = [C.woodDk, C.ink3, C.amber, C.steelLt, C.woodLt, '#7a3b2e', C.steel];
  function drawPod(g, x, y, t, seed = 0) {
    const pal = {
      o: C.ink, g: '#24344c', w: C.blueTop, h: HAIR[seed % HAIR.length], f: C.cream, e: C.woodDk, m: C.woodLt,
      q: C.amber, Q: C.amberLt, S: C.steelTop, s: C.steelLt,
      L: t % 60 < 40 ? C.amberTop : C.amber, G: C.greenLt,
    };
    for (let r = 0; r < POD.length; r++)
      for (let c = 0; c < 14; c++) {
        const col = pal[POD[r][c]];
        if (!col) continue;
        g.fillStyle = col; g.fillRect(x + c, y + r, 1, 1);
      }
    // Frost on the glass, and a slow "z" now and then.
    g.fillStyle = PS.render.dither(g, C.blueTop, 'c25'); g.fillRect(x + 2, y + 2, 10, 6);
    const zt = (t + seed * 53) % 240;
    if (zt < 50) {
      const zx = x + 11 + Math.round(zt / 25), zy = y - 2 - Math.round(zt / 8);
      g.fillStyle = C.steelTop;
      g.fillRect(zx, zy, 3, 1); g.fillRect(zx + 1, zy + 1, 1, 1); g.fillRect(zx, zy + 2, 3, 1);
    }
  }

  return { drawRen, drawPod, pose };
})();
