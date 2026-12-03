// Progress and settings, kept in localStorage. Progress and settings are stored apart, so
// resetting progress never touches the player's settings.
//
// Progress (v2): {
//   v: 2,
//   reached,            index of the furthest room unlocked (rooms before it are completed)
//   finished,           reached an ending at least once
//   crew: {room: n},    best number of sleepers saved in each room
//   notes: [id],        ECHO's lost notes found (bonus rooms)
//   bonusFound: [id],   bonus rooms discovered
//   best: {room: {time, falls}}   best time (frames) and fewest falls per completed room
//   endings: [name],    endings seen
// }
PS.save = (() => {
  const KEY = 'phaseshift.save', SKEY = 'phaseshift.settings';
  const DEFAULTS = {
    music: 7,          // 0-10
    sound: 8,          // 0-10
    largeText: false,  // bigger dialogue and marker text (small phones)
    textSpeed: 1,      // 0 normal, 1 fast, 2 instant
    scanlines: true,
    calm: false,       // reduce flashing
    timer: false,      // show the room timer
  };

  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function blank() { return { v: 2, reached: 0, finished: false, crew: {}, notes: [], bonusFound: [], best: {}, endings: [] }; }

  // Older saves had only { reached, finished, crew }; carry those over.
  function migrate(raw) {
    const s = blank();
    if (!raw || typeof raw !== 'object') return s;
    s.reached = PS.clamp(raw.reached | 0, 0, PS.mainCount() - 1);
    s.finished = !!raw.finished;
    const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
    const arr = (x) => (Array.isArray(x) ? x : []);
    s.crew = obj(raw.crew);
    s.best = obj(raw.best);
    s.notes = arr(raw.notes);
    s.bonusFound = arr(raw.bonusFound);
    s.endings = arr(raw.endings);
    return s;
  }

  let progress = migrate(read(KEY));
  let settings = { ...DEFAULTS, ...(read(SKEY) || {}) };

  return {
    get progress() { return progress; },
    get settings() { return settings; },
    reload() { progress = migrate(read(KEY)); settings = { ...DEFAULTS, ...(read(SKEY) || {}) }; },
    commit() { write(KEY, progress); },
    setSetting(k, v) { settings[k] = v; write(SKEY, settings); },
    reset() { progress = blank(); write(KEY, progress); },

    // A room was completed: unlock the next one and keep the best results.
    completeRoom(i, { saved = 0, time = 0, falls = 0, finished = false, ending = null } = {}) {
      const p = progress;
      if (saved) p.crew[i] = Math.max(p.crew[i] | 0, saved);
      if (!PS.LEVELS[i].bonus) p.reached = Math.max(p.reached, Math.min(i + 1, PS.mainCount() - 1));
      const b = p.best[i];
      p.best[i] = { time: b ? Math.min(b.time, time) : time, falls: b ? Math.min(b.falls, falls) : falls };
      if (finished) p.finished = true;
      if (ending && !p.endings.includes(ending)) p.endings.push(ending);
      write(KEY, p);
    },
    addNote(id) { if (progress.notes.includes(id)) return false; progress.notes.push(id); write(KEY, progress); return true; },
    addBonus(id) { if (!progress.bonusFound.includes(id)) { progress.bonusFound.push(id); write(KEY, progress); } },
    crewSaved() { const c = progress.crew; return Object.keys(c).reduce((n, k) => n + (c[k] | 0), 0); },
  };
})();

// What to call each control on the device the player last used. Sign text can use
// {MOVE} {JUMP} {SWITCH} {GRAB} {THROW} {PRESS} and gets the right words.
PS.controls = (() => {
  const WORDS = {
    keys: { MOVE: 'ARROW KEYS (or A and D)', JUMP: 'SPACE (or W)', SWITCH: 'SHIFT', GRAB: 'E', THROW: 'F', PRESS: 'press', CONFIRM: 'SPACE', SW: 'SHIFT' },
    touch: { MOVE: 'the ← → buttons', JUMP: 'the JUMP button', SWITCH: 'SWITCH', GRAB: 'GRAB', THROW: 'THROW', PRESS: 'tap', CONFIRM: 'TAP', SW: 'SWITCH' },
    pad: { MOVE: 'the D-pad (or left stick)', JUMP: 'A', SWITCH: 'B (or a shoulder button)', GRAB: 'X', THROW: 'Y', PRESS: 'press', CONFIRM: 'A', SW: 'B' },
  };
  let device = 'keys';
  return {
    get device() { return device; },
    use(d) { if (WORDS[d]) device = d; },
    word(k) { return WORDS[device][k]; },
    fill(str) { return String(str).replace(/\{(\w+)\}/g, (m, k) => WORDS[device][k] || m); },
  };
})();
