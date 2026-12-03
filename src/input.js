// Keyboard and gamepad input with per-frame "pressed" edges. Tests can drive PS.input.sim.
PS.input = (() => {
  const down = new Set();
  const pressedQ = new Set();
  // One key can drive several actions (e.g. ↑ jumps in play and moves up in menus).
  const map = {
    ArrowLeft: ['left'], KeyA: ['left'],
    ArrowRight: ['right'], KeyD: ['right'],
    ArrowUp: ['jump', 'up'], KeyW: ['jump', 'up'], Space: ['jump', 'confirm'],
    ArrowDown: ['down'], KeyS: ['down'],
    ShiftLeft: ['shift'], ShiftRight: ['shift'], KeyK: ['shift'],
    KeyE: ['grab'], KeyJ: ['grab'],
    KeyF: ['throw'], KeyL: ['throw'],
    Escape: ['pause', 'back'], Backspace: ['back'], Enter: ['confirm'],
    KeyM: ['mute'],
  };
  const state = { held: {}, pressed: {} };
  let virtual = new Set(); // actions held by on-screen touch buttons

  addEventListener('keydown', (e) => {
    const acts = map[e.code];
    if (!acts) return;
    e.preventDefault();
    PS.controls.use('keys');
    for (const a of acts) {
      if (!down.has(a)) pressedQ.add(a);
      down.add(a);
    }
    PS.audio && PS.audio.unlock();
  });
  addEventListener('keyup', (e) => {
    for (const a of map[e.code] || []) down.delete(a);
  });
  addEventListener('blur', () => down.clear());

  // Gamepads (standard layout): A jump, B switch / back, X grab, Y throw,
  // shoulders and triggers switch, Start pause, D-pad or left stick to move.
  const PAD = [
    ['jump', 'confirm'], ['shift', 'back'], ['grab'], ['throw'],
    ['shift'], ['shift'], ['shift'], ['shift'],
    [], ['pause'], [], [],
    ['up'], ['down'], ['left'], ['right'],
  ];
  let padHeld = new Set();
  function readPads() {
    const now = new Set();
    let pads = [];
    try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
    for (const p of pads || []) {
      if (!p || !p.connected) continue;
      p.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.5) && PAD[i]) for (const a of PAD[i]) now.add(a); });
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (ax < -0.5) now.add('left');
      if (ax > 0.5) now.add('right');
      if (ay < -0.5) now.add('up');
      if (ay > 0.5) now.add('down');
    }
    for (const a of now) if (!padHeld.has(a)) { pressedQ.add(a); PS.controls.use('pad'); PS.audio && PS.audio.unlock(); }
    padHeld = now;
  }

  return {
    state,
    // Called once per fixed update.
    poll() {
      if (typeof navigator !== 'undefined') readPads();
      state.held = {};
      for (const a of down) state.held[a] = true;
      for (const a of virtual) state.held[a] = true;
      for (const a of padHeld) state.held[a] = true;
      state.pressed = {};
      for (const a of pressedQ) state.pressed[a] = true;
      pressedQ.clear();
    },
    // Touch buttons report the full set of actions they hold; new ones count as pressed.
    setVirtual(acts) {
      for (const a of acts) if (!virtual.has(a)) pressedQ.add(a);
      virtual = new Set(acts);
    },
    // Test helpers
    press(a) { pressedQ.add(a); down.add(a); },
    release(a) { down.delete(a); },
    releaseAll() { down.clear(); },
  };
})();
