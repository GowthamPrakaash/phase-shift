// Laser tracing. Each emitter casts one beam per layer, traced against that layer's
// geometry. PRIME beams kill; ECHO beams are hard light and become solid rects.
PS.DIRS = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
const MIRROR = {
  '/': { r: 'u', u: 'r', l: 'd', d: 'l' },
  '\\': { r: 'd', d: 'r', l: 'u', u: 'l' },
};
const BEAM_HALF = 2;

PS.traceBeams = function (world) {
  const T = PS.T;
  for (const r of world.receptors) r.litNow = false;

  for (const em of world.emitters) {
    em.active = world.test(em.on ? [].concat(em.on) : null);
    for (let layer = 0; layer < 2; layer++) {
      const segs = [];
      em.beams[layer] = segs;
      em.points = em.points || [[], []];
      em.points[layer] = [];
      if (!em.active) continue;

      let dir = em.dir;
      let tx = em.tx, ty = em.ty;
      let sx = tx * T + T / 2, sy = ty * T + T / 2; // segment start (pixels)
      const pts = em.points[layer];
      pts.push([sx, sy]);

      const closeSeg = (ex, ey) => {
        if (ex !== sx || ey !== sy) {
          segs.push({
            x: Math.min(sx, ex) - (sx === ex ? BEAM_HALF : 0),
            y: Math.min(sy, ey) - (sy === ey ? BEAM_HALF : 0),
            w: Math.abs(ex - sx) || BEAM_HALF * 2,
            h: Math.abs(ey - sy) || BEAM_HALF * 2,
            horiz: sy === ey,
          });
        }
        pts.push([ex, ey]);
        sx = ex; sy = ey;
      };

      for (let step = 0; step < 300; step++) {
        const [dx, dy] = PS.DIRS[dir];
        tx += dx; ty += dy;
        const cx = tx * T + T / 2, cy = ty * T + T / 2;
        // Edge of this tile where the beam enters.
        const enterX = cx - dx * T / 2, enterY = cy - dy * T / 2;

        if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) { closeSeg(enterX, enterY); break; }

        const c = world.tile(tx, ty);
        if (c === 'R') {
          const rc = world.receptors.find((r) => r.tx === tx && r.ty === ty);
          if (rc && (rc.layer === 2 || rc.layer === layer)) rc.litNow = true;
          closeSeg(enterX, enterY); break;
        }
        if (world.tileSolid(tx, ty, layer) || doorBlocks(world, tx, ty, layer)) { closeSeg(enterX, enterY); break; }

        // Crates in this layer stop the beam at their near edge.
        const hit = crateHit(world, layer, tx, ty, dx, dy, cx, cy);
        if (hit !== null) { dx ? closeSeg(hit, cy) : closeSeg(cx, hit); break; }

        if (MIRROR[c]) { closeSeg(cx, cy); dir = MIRROR[c][dir]; }
      }
    }
  }

  for (const r of world.receptors) {
    r.lit = r.litNow;
    world.signals[r.id] = r.lit;
  }
};

function doorBlocks(world, tx, ty, layer) {
  const T = PS.T;
  for (const d of world.doors) {
    if (!PS.onSide(d, layer) || d.isOpen) continue;
    for (const c of d.cells) if (c.x === tx * T && c.y === ty * T) return true;
  }
  return false;
}

function crateHit(world, layer, tx, ty, dx, dy, cx, cy) {
  const T = PS.T;
  const tileBox = dx
    ? { x: tx * T, y: cy - BEAM_HALF, w: T, h: BEAM_HALF * 2 }
    : { x: cx - BEAM_HALF, y: ty * T, w: BEAM_HALF * 2, h: T };
  let best = null;
  for (const cr of world.crates) {
    if (cr.layer !== layer || !PS.overlap(cr, tileBox)) continue;
    let edge;
    if (dx > 0) edge = cr.x; else if (dx < 0) edge = cr.x + cr.w;
    else if (dy > 0) edge = cr.y; else edge = cr.y + cr.h;
    const v = edge;
    if (best === null || (dx > 0 && v < best) || (dx < 0 && v > best) || (dy > 0 && v < best) || (dy < 0 && v > best)) best = v;
  }
  return best;
}
