// Touch controls for phones and tablets. Buttons live in panels at the left and right of
// the screen, beside the level (the level is shrunk to make room), so a thumb never covers
// anything in the room. Taps on the level area go to menus and dialogue (see PS.game.tap).
// Force on or off for testing with ?touch=1 or ?touch=0.
PS.touch = (() => {
  let enabled = false;
  try {
    const q = new URLSearchParams(location.search).get('touch');
    enabled = q === '1' || (q !== '0' && navigator.maxTouchPoints > 0 &&
      (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)));
  } catch (e) { enabled = false; } // no browser (headless tests)

  const C = PS.C;
  let buttons = [];
  const held = new Map(); // pointerId -> button id
  let game = { x: 0, y: 0, w: 0, h: 0, s: 1 };
  let dpr = 1, side = 0;

  // Width of each side panel in CSS pixels.
  function panelWidth(cssW) { return enabled ? Math.round(PS.clamp(cssW * 0.17, 96, 190)) : 0; }

  function layout(dw, dh, P, ratio, gameRect) {
    dpr = ratio; game = gameRect;
    const m = Math.round(8 * dpr), bw = P - 2 * m, small = Math.round(34 * dpr);
    const x0 = m, x1 = dw - P + m;
    const mh = Math.round(Math.min(dh * 0.34, bw * 1.3));
    const half = Math.round((bw - m) / 2);
    const jh = Math.round(dh * 0.24), sh = Math.round(dh * 0.2), gh = Math.round(dh * 0.15);
    const jy = dh - m - jh, sy = jy - m - sh, gy = sy - m - gh;
    buttons = [
      { id: 'sound', label: 'SOUND', acts: ['mute'], x: x0, y: m, w: bw, h: small },
      { id: 'left', label: '←', acts: ['left'], x: x0, y: dh - m - mh, w: half, h: mh, big: true },
      { id: 'right', label: '→', acts: ['right'], x: x0 + half + m, y: dh - m - mh, w: bw - half - m, h: mh, big: true },
      { id: 'pause', label: 'PAUSE', acts: ['pause', 'back'], x: x1, y: m, w: bw, h: small },
      { id: 'grab', label: 'GRAB', acts: ['grab'], x: x1, y: gy, w: half, h: gh },
      { id: 'throw', label: 'THROW', acts: ['throw'], x: x1 + half + m, y: gy, w: bw - half - m, h: gh },
      { id: 'switch', label: 'SWITCH', acts: ['shift'], x: x1, y: sy, w: bw, h: sh, big: true },
      { id: 'jump', label: 'JUMP', acts: ['jump', 'confirm'], x: x1, y: jy, w: bw, h: jh, big: true },
    ];
  }

  const hit = (x, y) => buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);

  function sync() {
    const acts = new Set();
    for (const id of held.values()) { const b = buttons.find((x) => x.id === id); if (b) b.acts.forEach((a) => acts.add(a)); }
    PS.input.setVirtual(acts);
  }

  function attach(canvas) {
    if (!canvas.addEventListener) return; // headless tests
    const pt = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      PS.audio && PS.audio.unlock();
      if (e.pointerType === 'touch') PS.controls.use('touch');
      if (enabled && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      const [x, y] = pt(e);
      const b = enabled && hit(x, y);
      if (b) {
        held.set(e.pointerId, b.id); sync();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      } else if (x >= game.x && x < game.x + game.w && y >= game.y && y < game.y + game.h) {
        PS.game.tap((x - game.x) / game.s, (y - game.y) / game.s);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!held.has(e.pointerId)) return;
      // Sliding a thumb between ← and → switches direction without lifting.
      const [x, y] = pt(e), b = hit(x, y), cur = held.get(e.pointerId);
      if (b && b.id !== cur && (cur === 'left' || cur === 'right') && (b.id === 'left' || b.id === 'right')) { held.set(e.pointerId, b.id); sync(); }
    });
    const end = (e) => { if (held.delete(e.pointerId)) sync(); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function draw(ctx, layer) {
    if (!enabled) return;
    side = layer;
    const u = Math.max(1, Math.round(dpr));
    const down = new Set(held.values());
    for (const b of buttons) {
      const on = down.has(b.id);
      let col = C.steelTop;
      if (b.id === 'switch') col = PS.SIDE[1 - side].color; // shows the side you'd switch to
      ctx.fillStyle = C.ink; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = on ? C.steelDk : C.ink2; ctx.fillRect(b.x + 2 * u, b.y + 2 * u, b.w - 4 * u, b.h - 4 * u);
      ctx.fillStyle = on ? col : C.steel;
      ctx.fillRect(b.x, b.y, b.w, u); ctx.fillRect(b.x, b.y + b.h - u, b.w, u);
      ctx.fillRect(b.x, b.y, u, b.h); ctx.fillRect(b.x + b.w - u, b.y, u, b.h);
      const tw = PS.font.width(b.label);
      const sc = Math.max(1, Math.floor(Math.min((b.h * (b.big ? 0.32 : 0.45)) / 7, (b.w * 0.8) / tw)));
      PS.font.draw(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - 3.5 * sc, { scale: sc, align: 'center', color: col, shadow: false });
    }
  }

  // Phones held upright: ask the player to turn sideways.
  function portrait() { return enabled && innerHeight > innerWidth; }
  function drawPortrait(ctx, dw, dh) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, dw, dh);
    const sc = Math.max(2, Math.floor(dw / 160));
    PS.font.draw(ctx, 'TURN YOUR PHONE', dw / 2, dh / 2 - 10 * sc, { scale: sc, align: 'center', color: C.amberLt });
    PS.font.draw(ctx, 'SIDEWAYS', dw / 2, dh / 2 + 2 * sc, { scale: sc, align: 'center', color: C.blueLt });
  }

  return { get enabled() { return enabled; }, panelWidth, layout, attach, draw, portrait, drawPortrait };
})();
