// Makes the app icons and the link-preview image from the game's own pixel font and
// Ren sprite, so they always match the game. No packages needed.
// Usage: node tools/make-art.js   (writes icons/*.png and share.png)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const PS = require('./sim.js');
const C = PS.C, root = path.join(__dirname, '..');

// ---------- a tiny pixel canvas: just fillStyle + fillRect, which is all the art uses ----------
function hex(v) {
  const s = String(v).replace('#', '');
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.data = Buffer.alloc(w * h * 4); this.clip = null; }
  ctx() {
    const pix = this;
    let col = [0, 0, 0];
    return {
      set fillStyle(v) { col = hex(v); },
      fillRect(x, y, w, h) {
        const c = pix.clip || { x: 0, y: 0, w: pix.w, h: pix.h };
        const x0 = Math.max(Math.round(x), c.x), y0 = Math.max(Math.round(y), c.y);
        const x1 = Math.min(Math.round(x + w), c.x + c.w), y1 = Math.min(Math.round(y + h), c.y + c.h);
        for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
          const i = (yy * pix.w + xx) * 4;
          pix.data[i] = col[0]; pix.data[i + 1] = col[1]; pix.data[i + 2] = col[2]; pix.data[i + 3] = 255;
        }
      },
    };
  }
  // Nearest-neighbour upscale, so pixels stay crisp.
  cropped(h) { const out = new Pix(this.w, h); this.data.copy(out.data, 0, 0, this.w * h * 4); return out; }
  scaled(k) {
    const out = new Pix(Math.round(this.w * k), Math.round(this.h * k));
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
      const s = (Math.min(this.h - 1, Math.floor(y / k)) * this.w + Math.min(this.w - 1, Math.floor(x / k))) * 4;
      this.data.copy(out.data, (y * out.w + x) * 4, s, s + 4);
    }
    return out;
  }
  png() {
    const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type, body) => {
      const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
      const tb = Buffer.concat([Buffer.from(type), body]);
      const c = Buffer.alloc(4); c.writeUInt32BE(crc(tb));
      return Buffer.concat([len, tb, c]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0); ihdr.writeUInt32BE(this.h, 4); ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) this.data.copy(raw, y * (this.w * 4 + 1) + 1, y * this.w * 4, (y + 1) * this.w * 4);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  }
}

// ---------- pieces ----------
// The two sides' backdrops, as on the title screen: amber brick and blue grid.
function backdrop(pix, side, x0, x1, stars = 40) {
  const g = pix.ctx();
  pix.clip = { x: x0, y: 0, w: x1 - x0, h: pix.h };
  g.fillStyle = side ? C.bgB : C.bgA; g.fillRect(0, 0, pix.w, pix.h);
  for (let y = 0; y < pix.h; y += 16) for (let x = 0; x < pix.w; x += 16) {
    g.fillStyle = side ? C.bgB2 : C.bgA2;
    if (side) { g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 16); } else { g.fillRect(x, y + 15, 16, 1); g.fillRect(x + ((y >> 4) % 2 ? 0 : 8), y, 1, 15); }
  }
  for (let i = 0; i < stars; i++) {
    g.fillStyle = side ? C.blueLt : C.amberLt;
    g.fillRect((i * 53 + 7) % pix.w, (i * 97 + 11) % pix.h, 1, side && stars > 10 ? 2 : 1);
  }
  pix.clip = null;
}
// Ren standing, feet at (cx, footY), on one side, facing `facing`. Optionally clipped.
function ren(pix, cx, footY, layer, facing = 1, clip = null) {
  pix.clip = clip;
  const p = { x: cx - 5, y: footY - 14, w: 10, h: 14, layer, facing, vx: 0, vy: 0, ground: true, landT: 0, inFluid: false, held: null };
  PS.sprites.drawRen(pix.ctx(), p, 40, {});
  pix.clip = null;
}
function floor(pix, y, x0, x1, side) {
  const g = pix.ctx();
  for (let x = x0; x < x1; x += 16) {
    g.fillStyle = C.steelTop; g.fillRect(x, y, 16, 1);
    g.fillStyle = C.steel; g.fillRect(x, y + 1, 16, 15);
    g.fillStyle = C.steelDk; g.fillRect(x + 15, y + 1, 1, 15); g.fillRect(x, y + 15, 16, 1);
    g.fillStyle = side(x) ? C.blueLt : C.amberLt; g.fillRect(x + 3, y + 4, 1, 1);
  }
}

// ---------- icon: Ren, half amber and half blue, on both backdrops ----------
// Drawn at `n`x`n` pixels, then scaled. Ren sits inside the middle 60%, so the icon also
// works as a "maskable" icon that phones crop to a circle or rounded square.
function icon(n) {
  const pix = new Pix(n, n), half = n / 2;
  backdrop(pix, 0, 0, half, 6); backdrop(pix, 1, half, n, 6);
  const foot = Math.round(n / 2 + 8);
  const g = pix.ctx();
  g.fillStyle = C.steelDk; g.fillRect(0, foot, n, n - foot);
  g.fillStyle = C.steel; g.fillRect(0, foot, n, 1);
  ren(pix, half, foot, PS.PRIME, 1, { x: 0, y: 0, w: half, h: n });
  ren(pix, half, foot, PS.ECHO, 1, { x: half, y: 0, w: half, h: n });
  return pix;
}

// ---------- link preview: 1200x630, drawn at 300x158 and scaled 4x ----------
function share() {
  const W = 300, H = 158, pix = new Pix(W, H);
  backdrop(pix, 0, 0, W / 2, 24); backdrop(pix, 1, W / 2, W, 24);
  const g = pix.ctx();
  const text = (s, x, y, o) => PS.font.draw(g, s, x, y, { align: 'center', ...o });
  text('PHASE', W / 2 - 3, 8, { scale: 5, color: C.amberLt, shadow: C.amberDk });
  text('SHIFT', W / 2 + 3, 46, { scale: 5, color: C.blueLt, shadow: C.blueDk });
  text('ONE STATION. TWO SIDES. ONE CHOICE.', W / 2, 90, { color: C.cream });
  floor(pix, 128, 0, W, (x) => x >= W / 2);
  ren(pix, 104, 128, PS.PRIME, 1);
  ren(pix, 196, 128, PS.ECHO, -1);
  text('A RETRO PUZZLE-PLATFORMER. PLAY FREE IN YOUR BROWSER.', W / 2, 148, { small: true, color: C.white });
  return pix.scaled(4).cropped(630);
}

fs.mkdirSync(path.join(root, 'icons'), { recursive: true });
const out = {
  'icons/icon-512.png': icon(32).scaled(16),
  'icons/icon-192.png': icon(32).scaled(6),
  'icons/apple-touch-icon.png': icon(36).scaled(5),
  'icons/favicon-32.png': icon(32),
  'share.png': share(),
};
for (const [file, pix] of Object.entries(out)) {
  fs.writeFileSync(path.join(root, file), pix.png());
  console.log(`${file}  ${pix.w}x${pix.h}`);
}
