// Global namespace and tuning constants.
const PS = window.PS = {};
PS.VERSION = '1.0.0';

PS.W = 480;
PS.H = 270;
PS.T = 16; // tile size

PS.PRIME = 0;
PS.ECHO = 1;

PS.PHYS = {
  gravity: 0.34,
  maxFall: 7,
  run: 1.9,
  accel: 0.35,
  airAccel: 0.22,
  friction: 0.7,
  jump: 5.7,
  coyote: 6,
  jumpBuffer: 7,
  // Prime coolant (water)
  waterGravity: 0.1,
  waterMaxFall: 1.6,
  waterDrag: 0.9,
  swimUp: 2.2,
  crateBuoy: -0.18,
  // How high things ride on the surface: pixels of a box above the surface line.
  floatCoolant: 10,  // blue side: dense coolant floats things higher
  floatPlayer: 9,    // Ren bobbing on blue coolant, head out of it
  floatJump: 4.2,    // jump speed off the coolant surface (about 26px high; a full jump is 45px)
  // Echo coolant (inverted current)
  liftAccel: -0.55,
  liftMax: -4.6,
  // Oxygen: lenient, ~10 s submerged, refills four times as fast in air.
  airMax: 600,
  airRefill: 4,
  pullDrain: 3,       // blue pull meter empties this many times faster than it fills
  throwX: 4.2,
  throwY: -3.2,
};

// Fixed retro palette. Every colour drawn in the world comes from here.
PS.C = {
  ink: '#0e0b16', ink2: '#1b1626', ink3: '#2a2540',
  steelDk: '#33304a', steel: '#56536e', steelLt: '#8a87a3', steelTop: '#c2bfd4',
  amberDk: '#5a2a0e', amber: '#a8561c', amberLt: '#e8913a', amberTop: '#ffcf7a',
  blueDk: '#132a5c', blue: '#2a62b0', blueLt: '#56b6f0', blueTop: '#bdf0ff',
  bgA: '#1a1311', bgA2: '#251a15', bgA3: '#33241c',
  bgB: '#0b1024', bgB2: '#121a3a', bgB3: '#1c2752',
  water: '#2f6f8f', waterTop: '#a8e4f0', lift: '#5c44b0', liftTop: '#d8c8ff',
  violet: '#7a4ac0', violetLt: '#b48cff', green: '#4fb860', greenLt: '#b8f5a0',
  red: '#e0453a', white: '#f2efe4', cream: '#ffe9b8',
  wood: '#9c6b3a', woodDk: '#5a3a1e', woodLt: '#c8925a',
};

// How the two layers are presented to players: by colour, not jargon.
PS.SIDE = [
  { name: 'AMBER SIDE', short: 'AMBER', color: PS.C.amberLt, light: PS.C.amberTop, dark: PS.C.amberDk },
  { name: 'BLUE SIDE', short: 'BLUE', color: PS.C.blueLt, light: PS.C.blueTop, dark: PS.C.blueDk },
];

// Colours used by gameplay effects (particles).
PS.PAL = [
  { accent: PS.C.amberLt, fluidHi: PS.C.waterTop, danger: PS.C.red },
  { accent: PS.C.blueLt, fluidHi: PS.C.liftTop, danger: PS.C.red },
];

// Things with no side (like button doors) exist on both sides.
PS.onSide = (obj, layer) => obj.layer === undefined || obj.layer === layer;
PS.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
PS.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
