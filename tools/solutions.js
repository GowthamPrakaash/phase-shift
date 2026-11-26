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
  // The Old Core: climb the blinking steps on the amber side (rest on the grey step), touch the amber crystal.
  15: () => [wait(3), [80, R, null, (p) => p.x >= 100], until(fresh(0, 40)), S, [60, R, null, (p) => p.x >= 186], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    until(fresh(1, 10)), [20, R, null, (p) => p.x >= 238], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [20, R, null, (p) => p.x >= 302], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground], [20, Lf, null, (p) => p.x <= 350], wait(4),
    S, until(onFor(0, 85)), S, [20, R, null, (p) => p.x >= 366], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    until(fresh(1, 10)), [20, R, null, (p) => p.x >= 430], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground],
    [20, R, null, (p) => p.x >= 484], [1, RJ, ['jump']], [40, RJ, null, (p) => p.ground], [200, R]],
  // ...or walk to the blue crystal.
  '15echo': () => [wait(3), [300, R]],
};
