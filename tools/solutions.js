// Scripted solutions: each step is [frames, heldKeys, pressedKeysOnFirstFrame].
// Run with: node tools/sim.js tools/solutions.js   (V=1 for position logs)
const R = { right: true }, Lf = { left: true }, RJ = { right: true, jump: true }, LJ = { left: true, jump: true };
const S = [1, {}, ['shift']], G = [1, {}, ['grab']], DROP = G, THROW = [1, {}, ['throw']];
const wait = (n) => [n, {}];
const until = (cond, n = 400) => [n, {}, null, cond];
const phase = (k) => (p, w) => w.t % 240 === k; // room clock position (flicker cycle 240)
// Blinking group i switched on no more than k frames ago.
const onFor = (i, k) => (p, w) => w.flick[i] && w.flickerCycle().on - w.flickerLeft(i) >= k;
const fresh = (i, k) => (p, w) => w.flick[i] && w.flickerLeft(i) >= w.flickerCycle().on - k;
// Stand on the blue side until the blue pull meter is empty.
const DRAIN = [[1, {}, ['shift']], [200, {}, null, (p) => p.amberT === 0], [1, {}, ['shift']]];
// Jump and hold the direction until landing.
const JR = [[1, RJ, ['jump']], [60, RJ, null, (p) => p.ground]], JL = [[1, LJ, ['jump']], [60, LJ, null, (p) => p.ground]];
// Jump right, switching sides `k` frames into the jump.
const JRS = (k) => [[1, RJ, ['jump']], [k, RJ], [1, RJ, ['shift']], [60, RJ, null, (p) => p.ground]];
// Run to `x` and switch to the blue side, stop a little further on, wait for the pull meter to empty, switch back.
const rest = (x) => [[200, R, null, (p) => p.x >= x], S, [60, R, null, (p) => p.x >= x + 31], until((p) => p.amberT === 0, 200), S];
// Room clock position for a 160-frame blink cycle.
const ph = (k) => (p, w) => w.t % 160 === k;

// Shared route for the finale, ending inside the core room on the amber side:
// sink a box onto the underwater button to power the laser, cross its solid beam on the
// blue side carrying the second box, then drop that box (amber) into the slot so it
// blocks the amber beam, darkening the target that holds the core door shut.
const coreRoute = () => [wait(3), [60, Lf, null, (p) => p.x <= 50], wait(6), G,
  [80, R, null, (p) => p.x >= 150], wait(8), DROP, wait(90),
  [80, Lf, null, (p) => p.x <= 34], wait(6), G,
  [60, R, null, (p) => p.x >= 150], S, wait(2), [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
  [300, R, null, (p) => p.x >= 470], [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground && p.y < 180],
  S, [30, Lf, null, (p) => p.x <= 496], wait(8), DROP, wait(60),
  [300, R, null, (p) => p.x >= 600]];

module.exports = {
  // Wake Up: walk, hop the steps, switch to blue to pass the amber wall.
  0: () => [wait(3), [80, R, null, (p) => p.x >= 88], [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground && p.x > 160],
    [100, R, null, (p) => p.x >= 215], S, [200, R]],
  // Two Sides: starts blue; switch to amber for the blue wall, back to blue for the blue floor.
  1: () => [wait(3), [100, R, null, (p) => p.x >= 135], S, [100, R, null, (p) => p.x >= 216], S, [300, R]],
  // Mind the Gap: switch on each grey stretch.
  2: () => [wait(3), [100, R, null, (p) => p.x >= 150], S, [100, R, null, (p) => p.x >= 292], S,
    [100, R, null, (p) => p.x >= 420], S, [200, R]],
  3: () => [wait(3), [16, R], wait(5), G, [70, R], wait(20), S, DROP,
    wait(5), S, [62, R], wait(10), S, [80, R]],
  4: () => [wait(3), [42, R], wait(4), G, [49, R], wait(12), THROW, wait(30),
    [10, Lf], wait(10), [1, { jump: true }, ['jump']], [20, { jump: true }], wait(10),
    [6, R], [1, RJ, ['jump']], [25, RJ], [160, R]],
  // Undertow: sink under the wall in PRIME, rise in ECHO, lift-and-shift to the ledge.
  5: () => [wait(3), [200, R, null, (p) => p.x > 165 && p.ground], S, [120, R, null, (p) => p.x > 200 && p.ground],
    [200, R, null, (p) => p.y + p.h < 76 && p.vy > -2], S, [200, R]],
  // Sink or Float: throw a box in on the blue side so it floats, carry the second box across
  // (kick up onto the floating box, jump out), then drop it in the well on the amber side so it sinks onto the button.
  6: () => [wait(3), [40, Lf, null, (p) => p.x <= 66], [1, R], wait(6), G, S, wait(2), THROW, wait(120),
    S, [40, Lf, null, (p) => p.x <= 50], wait(6), G,
    [80, R, null, (p) => p.x >= 112], S, wait(2), [80, R, null, (p) => p.floating], wait(20),
    [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 212], [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground && p.y < 120],
    S, [60, R, null, (p) => p.x >= 276], wait(8), DROP, wait(90),
    [1, RJ, ['jump']], [30, RJ], [200, R]],
  // Hard Light: walk the ECHO bridge; every shift happens standing on a grey ledge.
  7: () => [wait(3), S, [300, R, null, (p) => p.x >= 180 && p.ground], [1, RJ, ['jump']], [30, RJ, null, (p) => p.ground && p.x > 192],
    [60, R, null, (p) => p.x >= 204], wait(15), S, [60, R, null, (p) => p.x >= 246], wait(15), S,
    [100, R, null, (p) => p.x >= 292 && p.ground && p.y > 200], [1, RJ, ['jump']], [30, RJ, null, (p) => p.ground && p.x > 304],
    [60, R, null, (p) => p.x >= 312], wait(15), S, [20, R, null, (p) => p.x >= 320], [1, RJ, ['jump']], [30, RJ], [200, R]],
  // Eclipse: throw the PRIME crate into the beam, cross on the ECHO bridge, go through in PRIME.
  8: () => [wait(3), [40, R, null, (p) => p.x >= 52], wait(5), G, [60, R, null, (p) => p.x >= 80], wait(5), THROW, wait(60),
    S, [200, R, null, (p) => p.x >= 352 && p.ground], [1, RJ, ['jump']], [30, RJ], wait(5), S, [200, R]],
  // Static: throw the PRIME crate through the ECHO roof and grid; the membrane flips it onto the plate.
  9: () => [wait(3), [40, R, null, (p) => p.x >= 66], wait(5), G, [60, R, null, (p) => p.x >= 100], wait(10), THROW, wait(90),
    S, [300, R, null, (p) => p.x >= 330], wait(8), S, [300, R]],
  // The Core: power the bridge, unlock the door, then pick a crystal.
  // The Core: the amber crystal is dark (ECHO switched it off), so only the blue one works.
  10: () => [...coreRoute(), [60, R, null, (p) => p.x >= 664], [1, LJ, ['jump']], [60, LJ, null, (p) => p.ground && p.y < 160], wait(10),
    [60, R, null, (p) => p.x >= 660 && p.ground && p.y > 170], [30, Lf, null, (p) => p.x <= 660], wait(4), S, [1, RJ, ['jump']], [60, RJ]],
  // Pulled Under: cross each amber stretch in one go, emptying the meter on the grey spots.
  11: () => [wait(3), [60, R, null, (p) => p.x >= 82], wait(4), S, [200, R, null, (p) => p.x >= 262 && p.ground], wait(6),
    ...DRAIN, [200, R, null, (p) => p.x >= 534 && p.ground], wait(6), ...DRAIN, [300, R]],
  // Sleep Bay: carry the pod; rest it on the grey spot to empty the meter; hop the step; set it on the lift.
  12: () => [wait(3), [60, R, null, (p) => p.x >= 80], S, G, [200, R, null, (p) => p.x >= 360 && p.ground], wait(4), DROP,
    ...DRAIN, G, [200, R, null, (p) => p.x >= 486], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [200, R, null, (p) => p.x >= 668], wait(4), DROP, wait(30), [200, R]],
  // Flicker: cross each blinking stretch while it's lit, resting the pod on islands to empty the meter;
  // jump the gaps of the mixed stretch.
  13: () => [wait(3), [60, R, null, (p) => p.x >= 64], until(phase(0)), S, G, [200, R, null, (p) => p.x >= 212 && p.ground], wait(4), DROP,
    ...DRAIN, until((p, w) => w.flick[1]), G, [200, R, null, (p) => p.x >= 340 && p.ground], wait(4), DROP,
    ...DRAIN, until(phase(0)), G, [200, R, null, (p) => p.x >= 512], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [40, R, null, (p) => p.x >= 576], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [200, R, null, (p) => p.x >= 652], wait(4), DROP, wait(30), [200, R]],
  // Deep Water: carry the pod down through the water and set it on the lift in the tunnel (open
  // only on the amber side), get out of the tunnel before the pull, then rise on the blue side.
  14: () => [wait(3), [60, R, null, (p) => p.x >= 80], S, G, [300, R, null, (p) => p.x >= 284 && p.ground], wait(3), DROP,
    [200, R, null, (p) => p.x >= 422], S, [120, R, null, (p) => p.floating], wait(10), [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
    [200, R]],
  // The Climb: climb the blinking steps on the amber side (rest on the grey step), out the top exit.
  15: () => [wait(3), [80, R, null, (p) => p.x >= 100], until(fresh(0, 40)), S, [60, R, null, (p) => p.x >= 186], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    until(fresh(1, 10)), [20, R, null, (p) => p.x >= 238], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [20, R, null, (p) => p.x >= 302], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground], [20, Lf, null, (p) => p.x <= 350], wait(4),
    S, until(onFor(0, 85)), S, [20, R, null, (p) => p.x >= 366], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    until(fresh(1, 10)), [20, R, null, (p) => p.x >= 430], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [20, R, null, (p) => p.x >= 484], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground], [200, R]],
  // Cold Storage: a carried pod shields Ren from the fences. Rest in the middle, send the first
  // pod down the lift, come back over the top on the blue side, then fetch the second.
  16: () => [wait(3), [60, R, null, (p) => p.x >= 98], S, G, [200, R, null, (p) => p.x >= 290], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [200, R, null, (p) => p.x >= 400], wait(3), DROP, ...DRAIN, G, [200, R, null, (p) => p.x >= 590], wait(3), DROP, wait(30),
    S, [20, Lf, null, (p) => p.x <= 570], [40, R, null, (p) => p.x >= 600], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 666], [30, Lf, null, (p) => p.x <= 640], [1, LJ, ['jump']], [40, LJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 600], [30, Lf, null, (p) => p.x <= 586], [1, LJ, ['jump']], [40, LJ, null, (p) => p.ground],
    [200, Lf, null, (p) => p.y > 200 && p.ground], S, [200, Lf, null, (p) => p.x <= 345], wait(3), G,
    [300, R, null, (p) => p.x >= 590], wait(3), DROP, wait(30), [300, R]],
  // Dead Weight, the hard way: carry the sleeper over the wall, resting it on the steps, then the lift.
  17: () => [wait(3), [30, R, null, (p) => p.x >= 66], S, G, [60, R, null, (p) => p.x >= 168], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 224], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [2, Lf], wait(3), DROP, S, until((p, w) => p.amberT === 0 && fresh(0, 20)(p, w)), S, G,
    [30, R, null, (p) => p.x >= 274], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 334], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [2, Lf], wait(3), DROP, ...DRAIN, G, [30, R, null, (p) => p.x >= 404], [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
    [200, R, null, (p) => p.x >= 540], wait(3), DROP, wait(30), [300, R]],
  // ...or the easy way: leave the sleeper on the button.
  '17easy': () => [wait(3), [30, R, null, (p) => p.x >= 66], S, G, [200, R, null, (p) => p.x >= 118], wait(3), DROP, wait(10),
    [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground], [400, R]],
  // Backup Core: drop floor by floor, switching sides to land clear of the spikes.
  18: () => [wait(3), S, [100, R, null, (p) => p.x >= 150 && p.ground], wait(3), S, [100, {}, null, (p) => p.ground && p.y > 170], wait(3),
    S, [100, {}, null, (p) => p.ground && p.y > 250], wait(3), S, [100, {}, null, (p) => p.ground && p.y > 330], wait(3),
    [100, R, null, (p) => p.x >= 230], S, [200, {}]],

  // ---- Act 3: the copy repeats every input 2 s later (1.5 s in Last Light), on the blue side.
  // Second Ren: cross the blue bridge and wait at the door; the copy steps on the button behind you.
  19: () => [wait(3), [80, R, null, (p) => p.x >= 100], S, [600, R]],
  // Follow Me: jump on the top track wherever the copy has to jump on the bottom one.
  20: () => [wait(3), [80, R, null, (p) => p.x >= 112], ...JR, [80, R, null, (p) => p.x >= 250], ...JR,
    [80, R, null, (p) => p.x >= 330], S, [800, R]],
  // Heavy Hands: pick up above the box and put down above the button, so the copy carries it;
  // jump so the copy hops the box, then it ends up on the second button against its track's end.
  21: () => [wait(3), [80, R, null, (p) => p.x >= 100], wait(8), G, [80, R, null, (p) => p.x >= 192], wait(8), G,
    wait(4), ...JR, [900, R]],
  // Mirror Hall: slip through the blue wall on the amber side so the copy is stuck on the button;
  // a jump makes it hop off the button two seconds later, which opens the second door.
  22: () => [wait(3), [80, R, null, (p) => p.x >= 120], S, [80, R, null, (p) => p.x >= 200], S, [300, R, null, (p) => p.x >= 300], S,
    [300, R, null, (p) => p.x >= 330], [1, RJ, ['jump']], [60, R, null, (p) => p.ground], [600, R]],
  // ECHO's Heart: fetch the box, wait on the amber side until the copy has caught up, then carry
  // the box back past it and put it on the button.
  23: () => [wait(3), [80, R, null, (p) => p.x >= 200], S, [300, R, null, (p) => p.x >= 556], wait(8), G, S,
    until((p, w) => w.copy.x >= 550 && Math.abs(w.copy.vx) < 0.1, 300), wait(5), [100, Lf, null, (p) => p.x <= 472], S,
    [300, Lf, null, (p) => p.x <= 180], wait(8), G, wait(4), ...JL, [300, Lf]],
  // Last Light: climb, waiting for the blinking steps on grey ledges on the amber side.
  24: () => [wait(3), S, [80, R, null, (p) => p.x >= 76], ...JR, [80, R, null, (p) => p.x >= 150], ...JR,
    S, [60, R, null, (p) => p.x >= 240], wait(4), until(fresh(0, 2), 300),
    [60, R, null, (p) => p.x >= 276], ...JR, [30, R, null, (p) => p.x >= 330], [60, Lf, null, (p) => p.x <= 312], ...JL,
    [60, Lf, null, (p) => p.x <= 214], S, ...JL, [60, Lf, null, (p) => p.x <= 134], ...JL,
    S, [40, Lf, null, (p) => p.x <= 40], until(fresh(1, 2), 300), [40, R, null, (p) => p.x >= 84], ...JR,
    [40, R, null, (p) => p.x >= 146], [1, RJ, ['jump']], [6, RJ], S, [60, RJ, null, (p) => p.ground],
    [40, R, null, (p) => p.x >= 244], ...JR, [40, R, null, (p) => p.x >= 330], S, wait(4), until(fresh(0, 2), 300),
    S, [40, Lf, null, (p) => p.x <= 282], ...JL, [40, Lf, null, (p) => p.x <= 188], [1, LJ, ['jump']], [6, LJ], S, [60, LJ, null, (p) => p.ground],
    [40, Lf, null, (p) => p.x <= 124], ...JL, [200, Lf]],
  // Loose Tiles: switch at each gap; jump the wide ones, switching mid-air.
  26: () => [wait(3), [80, R, null, (p) => p.x >= 106], [1, R, ['shift']], [80, R, null, (p) => p.x >= 154], [1, R, ['shift']],
    [80, R, null, (p) => p.x >= 196], ...JRS(8), [80, R, null, (p) => p.x >= 258], ...JRS(10), [80, R, null, (p) => p.x >= 340], ...JRS(8), [300, R]],
  // Rip Current: sink on the amber side, bob up on the blue side to clear each wall.
  27: () => [wait(3), [300, R, null, (p) => p.x >= 180 && p.ground && p.y > 200], S, [200, R, null, (p) => p.floating], [200, R, null, (p) => p.x >= 266], S,
  [300, R, null, (p) => p.x >= 345 && p.ground && p.y > 200], S, [200, R, null, (p) => p.floating], wait(10), [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground], [100, R]],
  // Blackout: throw the box out of the beam so the receptor lights and the door opens.
  28: () => [wait(3), G, THROW, wait(60), S, [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground], [300, R, null, (p) => p.x >= 362], ...JR, [200, R]],
  // Riptide: short amber runs, emptying the meter on each blue stretch.
  29: () => [wait(3), [60, R, null, (p) => p.x >= 58], S, ...rest(218), ...rest(410), [300, R]],
  // Strobe: wait on the grey islands (on the blue side) for each stretch to light.
  30: () => [wait(3), [60, R, null, (p) => p.x >= 46], until(ph(155)), S, [100, R, null, (p) => p.x >= 148], S, until(ph(70)), S,
  [100, R, null, (p) => p.x >= 260], S, until(ph(45)), S, [100, R, null, (p) => p.x >= 390], S, until(ph(105)), S, [300, R]],
  // Cold Light: carry the box overhead under the fences; put it down on grey to empty the meter.
  31: () => [wait(3), S, wait(2), G, [200, R, null, (p) => p.x >= 200], wait(3), G, ...DRAIN, G,
  [200, R, null, (p) => p.x >= 392], wait(3), G, ...DRAIN, G, [300, R]],
  // Double Track: the copy carries the box over its wall and drops it on the first button; switch to cross the spikes.
  32: () => [wait(3), [80, R, null, (p) => p.x >= 84], wait(8), G, [80, R, null, (p) => p.x >= 135], S, [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
  [80, R, null, (p) => p.x >= 236], wait(8), G, S, wait(4), [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground], [900, R]],
  // Looking Glass: jump once past the first door so the copy hops onto the second button; past the
  // second door, walk back and jump left so it hops back onto the first one, which opens the third.
  33: () => [wait(3), [300, R, null, (p) => p.x >= 290], wait(2), [1, RJ, ['jump']], [60, RJ, null, (p) => p.ground],
    [400, R, null, (p) => p.x >= 560], [40, Lf], [1, LJ, ['jump']], [60, LJ, null, (p) => p.ground], [900, R]],
  // The Choice: the amber crystal on the amber side, or the blue one on the blue side.
  '25prime': () => [wait(3), [80, R, null, (p) => p.x >= 92], ...JR, [60, R]],
  '25echo': () => [wait(3), S, [200, R, null, (p) => p.x >= 300], ...JR, [60, R]],
  // Whole Again: with all eight of ECHO's notes, the third way opens between the crystals.
  '25whole': (PS) => { PS.save.progress.notes = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8']; return [wait(3), [600, R]]; },
  // Routes into each cracked panel (bonus rooms).
  '2bonus': () => [wait(3), [100, Lf]],
  '5bonus': () => [wait(3), [100, R, null, (p) => p.x >= 98], [200, {}, null, (p) => p.ground], [100, Lf]],
  '8bonus': () => [wait(3), ...JL, [60, Lf]],
  '11bonus': () => [wait(3), [60, R, null, (p) => p.x >= 82], wait(4), S, [200, R, null, (p) => p.x >= 262 && p.ground], wait(6),
    ...DRAIN, [200, R, null, (p) => p.x >= 534 && p.ground], wait(6), ...DRAIN, [300, R, null, (p) => p.x >= 880], ...JR, [30, R]],
  '13bonus': () => [wait(3), [100, Lf]],
  '16bonus': () => [wait(3), [60, R, null, (p) => p.x >= 98], S, G, [200, R, null, (p) => p.x >= 290], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [200, R, null, (p) => p.x >= 400], wait(3), DROP, ...DRAIN, G, [200, R, null, (p) => p.x >= 590], wait(3), DROP, wait(30),
    S, [20, Lf, null, (p) => p.x <= 570], [40, R, null, (p) => p.x >= 600], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 666], [30, Lf, null, (p) => p.x <= 640], [1, LJ, ['jump']], [40, LJ, null, (p) => p.ground],
    [30, R, null, (p) => p.x >= 600], [30, Lf, null, (p) => p.x <= 586], [1, LJ, ['jump']], [40, LJ, null, (p) => p.ground],
    [200, Lf, null, (p) => p.x <= 436], ...JL, [400, Lf]],
  '20bonus': () => [wait(3), ...JL, [60, Lf]],
  '22bonus': () => [wait(3), [80, R, null, (p) => p.x >= 120], S, [80, R, null, (p) => p.x >= 200], S, [300, R, null, (p) => p.x >= 280], ...JR, [60, {}]],
};
