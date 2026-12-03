// Level parsing, tile queries, signals and collision primitives.
//
// Tile chars:
//   #  solid in both layers          a  solid in PRIME only     b  solid in ECHO only
//   =  one-way platform (both)       x  spikes PRIME   y spikes ECHO   z spikes both
//   ~  coolant (water in PRIME, updraft in ECHO)
//   %  damper (cannot shift here)    |  phase membrane (flips objects)
//   /  \  mirrors (both layers)      @  player start    E  exit
//   f  g  blinking blocks (amber side only), solid while their half of the cycle is on
// Rooms with `copy: { delay }` get ECHO's copy of Ren (legend { t: 'copy' } marks its start).
// Anything else is looked up in the level's legend (crates, plates, doors, lasers...).
PS.World = class World {
  constructor(def) {
    const T = PS.T;
    this.def = def;
    this.h = def.map.length;
    this.w = Math.max(...def.map.map((r) => r.length));
    this.tiles = [];
    this.crates = [];
    this.plates = [];
    this.doors = [];
    this.emitters = [];
    this.receptors = [];
    this.terminals = [];
    this.exits = [];
    this.lifts = [];
    this.signals = {};
    this.saved = 0;        // crew members sent up a lift in this room
    this.rising = [];      // pods being carried away (drawing only)
    this.copies = [];      // ECHO's copies of Ren (drawn in the blue copy style)
    // Blinking blocks: 'f' and 'g' take turns. flick[0] is f, flick[1] is g.
    this.t = 0;
    this.flick = [this.flickerWant(0, 0), this.flickerWant(1, 0)];
    this.flickCells = [[], []];
    this.start = { x: T, y: T };
    const legend = def.legend || {};
    const doorGroups = {};

    for (let ty = 0; ty < this.h; ty++) {
      const row = [];
      for (let tx = 0; tx < this.w; tx++) {
        let ch = def.map[ty][tx] || ' ';
        const L = legend[ch];
        if (L) {
          const px = tx * T, py = ty * T;
          switch (L.t) {
            case 'crate': {
              const c = new PS.Crate(px + 1, py + 2, L.pod ? PS.PRIME : L.layer);
              if (L.pod) { c.pod = true; c.crew = L.crew || 1; c.seed = this.crates.length; }
              this.crates.push(c);
              break;
            }
            case 'lift': {
              // A pad that sends a sleep pod resting on it to safety. Neighbours merge.
              const prev = this.lifts[this.lifts.length - 1];
              if (prev && prev.ch === ch && prev.y === py + T - 3 && prev.x + prev.w === px) prev.w += T;
              else this.lifts.push({ x: px, y: py + T - 3, w: T, h: 3, ch });
              break;
            }
            case 'plate':
            {
              // Side-by-side cells of the same button char form one wide button.
              const prev = this.plates[this.plates.length - 1];
              if (prev && prev.ch === ch && prev.y === py + T - 4 && prev.x + prev.w === px) prev.w += T;
              else this.plates.push({ x: px, y: py + T - 4, w: T, h: 4, layer: L.layer, id: L.id, down: false, ch });
            }
              break;
            case 'door': {
              // Contiguous cells sharing a legend char form one door.
              const key = ch;
              if (!doorGroups[key]) {
                doorGroups[key] = { cells: [], layer: L.layer, open: [].concat(L.open), isOpen: false, anim: 0 };
                this.doors.push(doorGroups[key]);
              }
              doorGroups[key].cells.push({ x: px, y: py, w: T, h: T });
              break;
            }
            case 'emitter':
              this.emitters.push({ tx, ty, dir: L.dir, on: L.on, beams: [[], []] });
              ch = 'L';
              break;
            case 'receptor':
              this.receptors.push({ tx, ty, layer: L.layer, id: L.id, lit: false });
              ch = 'R';
              break;
            case 'exit':
              // The third path in The Choice only opens once all of ECHO's notes are found.
              if (L.whole && PS.save.progress.notes.length < PS.NOTES) break;
              this.exits.push({ x: px, y: py, w: T, h: T, layer: L.layer, ending: L.ending, steal: L.steal, core: L.core, heart: L.heart, talk: L.talk, bonus: L.bonus, whole: L.whole });
              break;
            case 'note': // one of ECHO's lost notes (bonus rooms)
              this.terminals.push({ x: px, y: py, w: T, h: T, kind: 'note', note: L.id, text: L.text, who: 'LOST', read: false });
              break;
            case 'copy': // where ECHO's copy of Ren starts (Act 3)
              this.copySpawn = { x: px + 3, y: py + 2 };
              break;
            case 'term': // story log terminal
            case 'sign': // wooden instruction sign
              this.terminals.push({ x: px, y: py, w: T, h: T, kind: L.t === 'sign' ? 'sign' : 'log', text: L.text, who: L.who || (L.t === 'sign' ? 'SIGN' : 'LOG'), read: false });
              break;
          }
          if (ch !== 'L' && ch !== 'R') ch = L.under || ' ';
        }
        if (ch === '@') { this.start = { x: tx * T + 3, y: ty * T + 2 }; ch = ' '; }
        if (ch === 'E') { this.exits.push({ x: tx * T, y: ty * T, w: T, h: T }); ch = ' '; }
        if (ch === 'f' || ch === 'g') this.flickCells[ch === 'f' ? 0 : 1].push({ x: tx * T, y: ty * T, w: T, h: T });
        row.push(ch);
      }
      this.tiles.push(row);
    }
    this.pw = this.w * T;
    this.labels = (def.labels || []).map((lb) => ({ ...lb })); // copies: a marker's text can change in play
    // Signs and logs always stand on the floor below where they're placed,
    // and are read only while Ren is touching them.
    for (const term of this.terminals) {
      const tx = term.x / T;
      let ty = term.y / T;
      while (ty < this.h - 1 && !this.tileSolid(tx, ty + 1, PS.PRIME) && !this.tileSolid(tx, ty + 1, PS.ECHO) && this.tile(tx, ty + 1) !== '=') ty++;
      term.y = ty * T;
      term.zone = { x: term.x - 3, y: term.y - 6, w: T + 6, h: T + 6 };
    }
    this.ph = this.h * T;
    // Act 3 rooms: the copy, at its own mark or else where Ren starts.
    if (def.copy) {
      const at = this.copySpawn || this.start;
      this.copy = new PS.Copy(at.x, at.y, def.copy.delay || 120);
      this.copies.push(this.copy);
    } else if (this.copySpawn) {
      // A copy that only stands and watches (story rooms).
      const at = this.copySpawn;
      this.copies.push({ x: at.x, y: at.y, w: 10, h: 14, layer: PS.ECHO, facing: -1, vx: 0, vy: 0, ground: true, anim: 0, fade: 0 });
    }
  }

  tile(tx, ty) {
    if (ty < 0 || tx < 0 || tx >= this.w) return '#';
    if (ty >= this.h) return ' '; // falling out the bottom is a death, not a floor
    return this.tiles[ty][tx];
  }

  // Static tile solidity for a layer (emitters/receptors are solid in both).
  tileSolid(tx, ty, layer) {
    const c = this.tile(tx, ty);
    if (c === '#' || c === 'L' || c === 'R') return true;
    if (c === 'a') return layer === PS.PRIME;
    if (c === 'b') return layer === PS.ECHO;
    if (c === 'f') return layer === PS.PRIME && this.flick[0];
    if (c === 'g') return layer === PS.PRIME && this.flick[1];
    return false;
  }

  // Blinking blocks follow the room clock. A block never appears inside something:
  // it waits until the space is clear.
  flickerCycle() { const f = this.def.flicker || {}; return { on: f.on || 150, off: f.off || 90 }; }
  flickerWant(i, t = this.t) {
    const { on, off } = this.flickerCycle(), n = on + off;
    return ((t + (i ? n / 2 : 0)) % n) < on;
  }
  // Frames until phase i switches off (0 if it's off).
  flickerLeft(i) {
    if (!this.flick[i]) return 0;
    const { on, off } = this.flickerCycle(), n = on + off;
    return on - ((this.t + (i ? n / 2 : 0)) % n);
  }
  updateFlicker(bodies) {
    this.t++;
    for (let i = 0; i < 2; i++) {
      const want = this.flickerWant(i);
      if (want && !this.flick[i] && this.flickCells[i].some((c) => bodies.some((b) => PS.overlap(b, c)))) continue;
      this.flick[i] = want;
    }
  }

  // Solid rects (excluding crates) overlapping a box, for a given layer.
  solidsNear(box, layer, out) {
    const T = PS.T;
    const x0 = Math.floor(box.x / T) - 1, x1 = Math.floor((box.x + box.w) / T) + 1;
    const y0 = Math.floor(box.y / T) - 1, y1 = Math.floor((box.y + box.h) / T) + 1;
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        if (this.tileSolid(tx, ty, layer)) out.push({ x: tx * T, y: ty * T, w: T, h: T });
        else if (this.tile(tx, ty) === '=') out.push({ x: tx * T, y: ty * T, w: T, h: 4, oneWay: true });
      }
    for (const d of this.doors)
      if (PS.onSide(d, layer) && !d.isOpen) for (const c of d.cells) out.push(c);
    if (layer === PS.ECHO)
      for (const e of this.emitters) for (const r of e.beams[PS.ECHO]) out.push(r);
    return out;
  }

  // Is a box free of static solids (tiles, doors, hard light) in a layer?
  boxFree(box, layer) {
    const list = this.solidsNear(box, layer, []);
    for (const r of list) if (!r.oneWay && PS.overlap(box, r)) return false;
    return true;
  }

  tileAtPoint(x, y) { return this.tile(Math.floor(x / PS.T), Math.floor(y / PS.T)); }
  inFluid(x, y) { return this.tileAtPoint(x, y) === '~'; }
  // Top edge (y) of the fluid column containing point (x, y), or null if the point is dry.
  fluidSurface(x, y) {
    if (!this.inFluid(x, y)) return null;
    const T = PS.T, tx = Math.floor(x / T);
    let ty = Math.floor(y / T);
    while (this.tile(tx, ty - 1) === '~') ty--;
    return ty * T;
  }
  inDamper(box) {
    const T = PS.T;
    for (let ty = Math.floor(box.y / T); ty <= Math.floor((box.y + box.h - 1) / T); ty++)
      for (let tx = Math.floor(box.x / T); tx <= Math.floor((box.x + box.w - 1) / T); tx++)
        if (this.tile(tx, ty) === '%') return true;
    return false;
  }
  inMembrane(x, y) { return this.tileAtPoint(x, y) === '|'; }

  // Spikes: lower part of the tile is the hurtbox.
  touchesSpikes(box, layer) {
    const T = PS.T;
    for (let ty = Math.floor(box.y / T); ty <= Math.floor((box.y + box.h - 1) / T); ty++)
      for (let tx = Math.floor(box.x / T); tx <= Math.floor((box.x + box.w - 1) / T); tx++) {
        const c = this.tile(tx, ty);
        const hit = c === 'z' || (c === 'x' && layer === PS.PRIME) || (c === 'y' && layer === PS.ECHO);
        if (hit && PS.overlap(box, { x: tx * T + 2, y: ty * T + 9, w: T - 4, h: 7 })) return true;
      }
    return false;
  }

  // Evaluate a requirement list like ['p1', '!r2'].
  test(reqs) {
    if (!reqs || reqs.length === 0 || reqs[0] === undefined) return true;
    return reqs.every((r) => (r[0] === '!' ? !this.signals[r.slice(1)] : !!this.signals[r]));
  }
};

// Move a body through solids one axis at a time. Returns contact flags.
PS.moveBody = function (body, solids) {
  const res = { ground: false, ceil: false, wall: 0, groundRef: null };
  body.x += body.vx;
  for (const r of solids) {
    if (r.oneWay || !PS.overlap(body, r)) continue;
    if (body.vx > 0) body.x = r.x - body.w;
    else if (body.vx < 0) body.x = r.x + r.w;
    else {
      // Pushed into something without moving (e.g. door closed on us): nudge out the short way.
      const left = body.x + body.w - r.x, right = r.x + r.w - body.x;
      body.x += left < right ? -left : right;
    }
    res.wall = body.vx > 0 ? 1 : -1;
    body.vx = 0;
  }
  const prevBottom = body.y + body.h;
  body.y += body.vy;
  for (const r of solids) {
    if (!PS.overlap(body, r)) continue;
    if (r.oneWay) {
      if (body.vy >= 0 && prevBottom <= r.y + 0.01 && !body.dropThrough) {
        body.y = r.y - body.h; body.vy = 0; res.ground = true; res.groundRef = r;
      }
      continue;
    }
    if (body.vy > 0) { body.y = r.y - body.h; res.ground = true; res.groundRef = r; }
    else if (body.vy < 0) { body.y = r.y + r.h; res.ceil = true; }
    else { body.y = r.y - body.h; res.ground = true; res.groundRef = r; }
    body.vy = 0;
  }
  return res;
};
