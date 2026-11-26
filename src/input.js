// Keyboard input with per-frame "pressed" edges. Tests can drive PS.input.sim.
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

  return {
    state,
    // Called once per fixed update.
    poll() {
      state.held = {};
      for (const a of down) state.held[a] = true;
      for (const a of virtual) state.held[a] = true;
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
