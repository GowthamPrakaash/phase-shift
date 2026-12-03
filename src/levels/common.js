// Level data shared setup. See world.js for the tile legend. Per-level `legend` maps extra
// chars to entities. Layers: 0 = amber side (PRIME), 1 = blue side (ECHO). Things with no
// layer (like button doors) exist on both sides.
//
// Speakers in intros: VESTA (the real station's computer, amber), ECHO (the copy's
// computer, blue) and REN (you). Logs are written by VESTA, ECHO, CREW, DIRECTOR or CORE.
// Signs (wooden) explain new elements; logs (green screens) tell the story.
//
// Rooms are added act by act: ACT('TITLE') starts an act, L({...}) adds a room to it.
const P = 0, E = 1;

PS.LEVELS = [];
PS.ACTS = [];   // { title, subtitle, from } : index of the act's first room
const ACT = (title, subtitle) => PS.ACTS.push({ title, subtitle, from: PS.LEVELS.length });
const L = (def) => { def.act = PS.ACTS.length - 1; PS.LEVELS.push(def); };
// Bonus rooms (src/levels/bonus.js) come after the main rooms. Each is reached through a
// cracked panel in its host room (legend { t: 'exit', bonus: id }) and leads on to the
// room after the host. Each holds one of ECHO's lost notes (legend { t: 'note', id, text }).
const BONUS = (id, hostTitle, def) => {
  const host = PS.LEVELS.findIndex((d) => d.title === hostTitle);
  Object.assign(def, { id, bonus: true, host, act: PS.LEVELS[host].act });
  PS.LEVELS.push(def);
};
PS.mainCount = () => PS.LEVELS.filter((d) => !d.bonus).length;
PS.bonusIndex = (id) => PS.LEVELS.findIndex((d) => d.bonus && d.id === id);
PS.NOTES = 8; // ECHO's lost notes, one per bonus room
