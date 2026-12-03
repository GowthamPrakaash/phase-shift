// Player and crates.
PS.fx = [];
PS.burst = function (x, y, color, n = 8, speed = 1.5, life = 24) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * speed;
    PS.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.3, life, max: life, color });
  }
};

PS.Crate = class Crate {
  constructor(x, y, layer) {
    this.x = x; this.y = y; this.w = 14; this.h = 14;
    this.vx = 0; this.vy = 0; this.layer = layer;
    this.held = false; this.inMembrane = false; this.ground = false;
    this.sx = x; this.sy = y; this.sl = layer;
  }

  update(world) {
    if (this.held) return;
    const P = PS.PHYS;
    const cx = this.x + this.w / 2;
    // Fluid under the box's bottom edge decides whether it floats.
    const surf = world.fluidSurface(cx, this.y + this.h - 2);
    if (surf === null) {
      this.floating = false;
      this.vy = Math.min(this.vy + P.gravity, P.maxFall);
    } else if (this.layer === PS.PRIME) {
      // Plain water: a metal box sinks slowly to the bottom, just like Ren.
      this.floating = false;
      this.vy = Math.min(this.vy + P.waterGravity, P.waterMaxFall) * 0.97;
      this.vx *= 0.9;
    } else {
      // Dense coolant: shoots up from deep down, then bobs to a stop on top instead of bouncing forever.
      const d = surf - P.floatCoolant - this.y;
      if (this.vy > 0 && d > -12) this.floating = true;
      if (d < -16) this.floating = false;
      if (this.floating) this.vy = PS.clamp((this.vy + PS.clamp(d * 0.12, -0.6, 0.6)) * 0.75, -2, 2);
      else this.vy = Math.max(this.vy + P.liftAccel, P.liftMax);
      this.vx *= 0.95;
    }

    const solids = world.solidsNear(this, this.layer, []);
    for (const c of world.crates) if (c !== this && !c.held && c.layer === this.layer) solids.push(c);
    const res = PS.moveBody(this, solids);
    if (res.ground && !this.ground && Math.abs(this.vyPrev || 0) > 2) PS.audio.play('land');
    this.ground = res.ground;
    this.vyPrev = this.vy;
    if (res.ground) this.vx *= 0.75;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;

    this.checkMembrane(world);
    // A dropped sleep pod that lands on spikes is sent back to where it started.
    if (this.y > world.ph + 64 || (this.pod && world.touchesSpikes(this, PS.PRIME))) this.respawn();
  }

  // Objects crossing a membrane flip layer, keeping their velocity.
  checkMembrane(world) {
    if (this.pod) return; // the crew only exist on the amber side
    const inside = world.inMembrane(this.x + this.w / 2, this.y + this.h / 2);
    if (inside && !this.inMembrane) this.flipPending = true;
    if (!inside) this.flipPending = false;
    // Keep trying while inside: the flip may be refused for a few frames by an obstruction.
    if (inside && this.flipPending) {
      const target = 1 - this.layer;
      const clear = world.boxFree(this, target) &&
        !world.crates.some((c) => c !== this && c.layer === target && !c.held && PS.overlap(c, this));
      if (clear) {
        this.layer = target;
        this.flipPending = false;
        PS.audio.play('membrane');
        PS.burst(this.x + 7, this.y + 7, PS.PAL[target].accent, 12, 2);
      }
    }
    this.inMembrane = inside;
  }

  respawn() {
    this.x = this.sx; this.y = this.sy; this.layer = this.sl; this.vx = this.vy = 0;
    PS.burst(this.x + 7, this.y + 7, '#fff', 10, 2);
  }
};

PS.Player = class Player {
  constructor(x, y, layer) {
    this.x = x; this.y = y; this.w = 10; this.h = 14;
    this.vx = 0; this.vy = 0; this.layer = layer;
    this.facing = 1; this.ground = false; this.coyote = 0; this.jumpBuf = 0;
    this.held = null; this.dead = false; this.shiftCd = 0; this.blockedFlash = 0;
    this.anim = 0; this.landT = 0; this.pushing = false; this.inFluid = false; this.dropThrough = false; this.floating = false;
    this.air = PS.PHYS.airMax;
    this.amberT = 0; // blue pull meter: fills on the amber side (rooms with an amberLimit)
  }

  // Collision box including a held crate.
  body() {
    if (!this.held) return { x: this.x, y: this.y, w: this.w, h: this.h };
    return { x: this.x - 2, y: this.y - 14, w: 14, h: 28 };
  }

  canOccupy(world, layer, box = this.body()) {
    if (!world.boxFree(box, layer)) return false;
    return !world.crates.some((c) => c !== this.held && c.layer === layer && !c.held && PS.overlap(c, box));
  }

  // Speech-bubble message above Ren (drawn by render.drawBubble).
  say(reason, sound = 'blocked') {
    if (sound && !(this.blockedFlash > 0 && this.blockedReason === reason)) PS.audio.play(sound);
    this.blockedFlash = 50;
    this.blockedReason = reason;
  }

  tryShift(world, forced = false) {
    if (this.shiftCd > 0 && !forced) return;
    const target = 1 - this.layer;
    const damper = !forced && world.inDamper(this.body());
    const pod = this.held && this.held.pod;
    if (damper || pod || !this.canOccupy(world, target)) {
      this.blockedFlash = 50;
      this.blockedReason = damper ? 'damper' : pod ? 'pod' : 'blocked';
      PS.audio.play('blocked');
      return false;
    }
    this.layer = target;
    if (this.held) this.held.layer = target;
    this.shiftCd = 6;
    PS.audio.play(target === PS.PRIME ? 'shiftPrime' : 'shiftEcho');
    PS.audio.drone(target);
    PS.burst(this.x + 5, this.y + 7, PS.PAL[target].accent, 14, 2.2, 20);
    PS.game.onShift(target);
    return true;
  }

  // E: pick up a crate, or put the held one down in front of you.
  grab(world) {
    if (this.held) {
      const c = this.held;
      const nx = this.facing > 0 ? this.x + this.w + 1 : this.x - 15;
      const spot = { x: nx, y: this.y + this.h - 14, w: 14, h: 14 };
      if (!this.canOccupy(world, this.layer, spot)) { PS.audio.play('blocked'); return; }
      c.x = spot.x; c.y = spot.y; c.vx = 0; c.vy = 0;
      this.release(world);
      PS.audio.play('grab');
      return;
    }
    const reach = { x: this.x - 7, y: this.y - 2, w: this.w + 14, h: this.h + 4 };
    let best = null, bd = 1e9;
    for (const c of world.crates) {
      if (c.held || c.layer !== this.layer || !PS.overlap(c, reach)) continue;
      // Can't lift a crate with something standing on it.
      const d = Math.abs(c.x + 7 - (this.x + 5)) + Math.abs(c.y + 7 - (this.y + 7)) * 0.5;
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return;
    const above = { x: this.x - 2, y: this.y - 14, w: 14, h: 14 };
    if (!world.boxFree(above, this.layer) ||
        world.crates.some((c) => c !== best && c.layer === this.layer && PS.overlap(c, above))) {
      PS.audio.play('blocked'); return;
    }
    best.held = true; best.vx = best.vy = 0;
    this.held = best;
    PS.audio.play('grab');
  }

  // F: throw the held crate forward and up.
  throwCrate(world) {
    if (!this.held) return;
    if (this.held.pod) return this.grab(world); // sleepers are set down gently, never thrown
    const c = this.held;
    c.vx = this.facing * PS.PHYS.throwX + this.vx * 0.4;
    c.vy = PS.PHYS.throwY + Math.min(0, this.vy * 0.5);
    this.release(world);
    PS.audio.play('throw');
  }

  release(world) {
    const c = this.held;
    c.held = false;
    c.inMembrane = world.inMembrane(c.x + 7, c.y + 7);
    this.held = null;
  }

  update(world, input) {
    const P = PS.PHYS;
    if (this.shiftCd > 0) this.shiftCd--;
    if (this.blockedFlash > 0) this.blockedFlash--;

    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    const fluid = world.inFluid(cx, cy);
    if (fluid !== this.inFluid) { PS.audio.play('splash'); PS.burst(cx, cy, PS.PAL[this.layer].fluidHi, 6, 1.2); }
    this.inFluid = fluid;
    const water = fluid && this.layer === PS.PRIME;
    // Blue coolant is dense: it shoots Ren up from deep down, and Ren bobs on top after falling back in.
    const surf = this.layer === PS.ECHO ? world.fluidSurface(cx, this.y + this.h - 2) : null;
    if (surf === null) this.floating = false;
    else {
      const d = surf - P.floatPlayer - this.y;
      if (this.vy > 0 && d > -12) this.floating = true;
      if (d < -16) this.floating = false;
    }
    const lift = fluid && this.layer === PS.ECHO && !this.floating;

    // Horizontal
    let dir = (input.held.right ? 1 : 0) - (input.held.left ? 1 : 0);
    if (dir) this.facing = dir;
    let top = P.run * (water ? 0.55 : lift ? 0.8 : 1);
    const acc = this.ground ? P.accel : P.airAccel;
    if (dir) this.vx += PS.clamp(dir * top - this.vx, -acc, acc);
    else this.vx *= this.ground ? P.friction : 0.9;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;

    // Jump with coyote time and buffering
    if (input.pressed.jump) this.jumpBuf = P.jumpBuffer;
    if (this.ground) this.coyote = P.coyote; else if (this.coyote > 0) this.coyote--;
    if (this.jumpBuf > 0) this.jumpBuf--;
    if (this.floating && this.jumpBuf > 0) { this.coyote = 1; }
    if (this.jumpBuf > 0 && this.coyote > 0 && !lift) {
      // Kicking up out of coolant is weaker than jumping off solid ground.
      this.vy = water ? -2.4 : this.floating ? -P.floatJump : -P.jump;
      this.floating = false;
      this.jumpBuf = 0; this.coyote = 0; this.jumping = true;
      PS.audio.play('jump');
    }
    if (this.vy >= 0 || lift) this.jumping = false;
    if (this.jumping && !input.held.jump && this.vy < -2) this.vy *= 0.8; // variable height

    // Vertical forces
    if (this.floating && this.vy >= -2) {
      const d = surf - P.floatPlayer - this.y;
      this.vy = PS.clamp((this.vy + PS.clamp(d * 0.12, -0.6, 0.6)) * 0.75, -2, 2);
    } else if (water) {
      this.vy = Math.min(this.vy + P.waterGravity, P.waterMaxFall);
      this.vy *= 0.97;
    } else if (lift) {
      this.vy = Math.max(this.vy + P.liftAccel, P.liftMax);
    } else {
      this.vy = Math.min(this.vy + P.gravity, P.maxFall);
    }

    // Drop through one-way platforms
    this.dropThrough = !!input.held.down;

    // Collide using composite body (player + held crate)
    const b = this.body();
    const offY = this.held ? 14 : 0, offX = this.held ? 2 : 0;
    const box = { x: b.x, y: b.y, w: b.w, h: b.h, vx: this.vx, vy: this.vy, dropThrough: this.dropThrough && !this.held };
    const solids = world.solidsNear(box, this.layer, []);
    for (const c of world.crates) if (!c.held && c.layer === this.layer) solids.push(c);
    const wasGround = this.ground, fallV = this.vy;
    const res = PS.moveBody(box, solids);
    this.x = box.x + offX; this.y = box.y + offY;
    this.vx = box.vx; this.vy = box.vy;
    this.ground = res.ground;
    if (res.ground && !wasGround) { PS.audio.play('land'); if (fallV > 2.5) this.landT = 6; }
    // For drawing only: landing squash and leaning into a wall.
    if (this.landT > 0) this.landT--;
    this.pushing = this.ground && dir !== 0 && res.wall === dir;

    if (this.held) { this.held.x = this.x - 2; this.held.y = this.y - 14; this.held.layer = this.layer; }

    if (input.pressed.shift) this.tryShift(world);
    if (input.pressed.grab) this.grab(world);
    if (input.pressed.throw) this.throwCrate(world);
    if (this.pullTick(world)) return;

    // Hazards
    const hb = { x: this.x + 1, y: this.y + 1, w: this.w - 2, h: this.h - 1 };
    if (world.touchesSpikes(hb, this.layer)) return this.die('spikes');
    if (this.layer === PS.PRIME)
      for (const e of world.emitters) for (const r of e.beams[PS.PRIME]) if (PS.overlap(hb, r)) return this.die('laser');
    if (this.y > world.ph + 32) return this.die('fall');

    // Oxygen drains while Ren's head is under coolant, in either layer.
    if (world.inFluid(this.x + 5, this.y + 3)) { if (--this.air <= 0) return this.die('drowned'); }
    else this.air = Math.min(P.airMax, this.air + P.airRefill);

    this.anim += Math.abs(this.vx) * 0.25;
  }

  // Blue pull (Act 2): time on the amber side fills a meter; when it's full the copy
  // yanks Ren over to the blue side. It drains on the blue side, and pauses in a
  // no-switch zone. A carried sleep pod is dropped first, since pods can't cross.
  pullTick(world) {
    const lim = world.def.amberLimit;
    if (!lim) return false;
    if (this.layer !== PS.PRIME) { this.amberT = Math.max(0, this.amberT - PS.PHYS.pullDrain); return false; }
    if (world.inDamper(this.body())) return false;
    this.amberT++;
    if (this.amberT > lim * 0.7 && this.amberT % 20 === 0) PS.audio.play('tick');
    if (this.amberT < lim) return false;
    if (this.held && this.held.pod) this.release(world);
    if (!this.canOccupy(world, PS.ECHO)) { this.die('pulled'); return true; }
    this.tryShift(world, true);
    this.say('pulled', 'pulled');
    return false;
  }

  die(cause) {
    if (this.dead) return;
    this.dead = true;
    if (this.held) { this.held.held = false; this.held = null; }
    PS.audio.play('death');
    PS.burst(this.x + 5, this.y + 7, PS.PAL[this.layer].danger, 30, 3, 40);
    PS.game.onDeath(cause);
  }
};


// Act 3: ECHO's copy of Ren. It lives on the blue side only and repeats Ren's moves
// (walk, jump, pick up, throw) `delay` frames later through its own physics, so it can't
// switch sides and gets stopped by blue walls Ren slipped through on the amber side.
// It presses blue buttons and carries blue boxes. If it touches Ren on the blue side,
// Ren is caught. Spikes or a fall break it up; it forms again where it started, `delay`
// frames later, and from then on repeats what Ren did after it broke.
PS.Copy = class Copy extends PS.Player {
  constructor(x, y, delay) {
    super(x, y, PS.ECHO);
    this.sx = x; this.sy = y; this.delay = delay;
    this.from = 0;      // first input (frame number) this body repeats
    this.reformAt = -1; // frame it forms again after breaking up
    this.fade = 1;      // drawing: 0 solid, 1 invisible
  }
  tryShift() { return false; }
  pullTick() { return false; }
  say() {}
  // Its frame for game frame f: the input Ren gave `delay` frames earlier, or nothing.
  step(world, f, hist) {
    if (this.dead) {
      if (f < this.reformAt) return;
      this.dead = false; this.x = this.sx; this.y = this.sy; this.vx = this.vy = 0;
      this.ground = false; this.air = PS.PHYS.airMax;
      PS.burst(this.x + 5, this.y + 7, PS.C.blueLt, 14, 1.6);
    }
    this.f = f;
    const k = f - this.delay;
    const input = k >= this.from && hist[k] ? hist[k] : { held: {}, pressed: {} };
    this.update(world, input);
    // Fades in while it waits for its first move.
    this.fade = this.from === 0 ? Math.max(0, 1 - f / this.delay) * 0.7 : Math.max(0, this.fade - 0.05);
  }
  die() {
    if (this.dead) return;
    this.dead = true;
    if (this.held) { this.held.held = false; this.held = null; }
    PS.burst(this.x + 5, this.y + 7, PS.C.blueTop, 24, 2.4, 30);
    this.from = this.f;
    this.reformAt = this.f + this.delay;
    this.fade = 1;
  }
};
