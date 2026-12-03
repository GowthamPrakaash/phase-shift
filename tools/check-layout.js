// Layout lint: markers must not cover blocks, objects, beams or each other; signs and
// logs must stand on ground and be touched along the scripted solution route.
// Usage: node tools/check-layout.js
const PS = require('./sim.js');
const sols = require('./solutions.js');
const T = PS.T;
let problems = 0;
const report = (lvl, msg) => { problems++; console.log(`L${lvl + 1} ${PS.LEVELS[lvl].title}: ${msg}`); };

PS.LEVELS.forEach((def, lvl) => {
  const w = new PS.World(def);
  PS.traceBeams(w);
  const things = [];
  for (let ty = 0; ty < w.h; ty++)
    for (let tx = 0; tx < w.w; tx++)
      if (w.tile(tx, ty) !== ' ') things.push({ what: `tile '${w.tile(tx, ty)}' (${tx},${ty})`, x: tx * T, y: ty * T, w: T, h: T });
  w.crates.forEach((c) => things.push({ what: 'crate', x: c.x, y: c.y, w: c.w, h: c.h }));
  w.plates.forEach((p) => things.push({ what: 'plate', ...p }));
  w.lifts.forEach((l) => things.push({ what: 'lift', x: l.x, y: l.y - 18, w: l.w, h: 21 })); // pad plus its glow
  w.doors.forEach((d) => d.cells.forEach((c) => things.push({ what: 'door', ...c })));
  // Doors are two tiles tall; crystals (exits with a side) are one tile.
  w.exits.forEach((e) => things.push(e.core ? { what: 'core', x: e.x, y: e.y - T, w: 2 * T, h: 2 * T }
    : e.layer === undefined ? { what: 'exit', x: e.x, y: e.y - T, w: T, h: 2 * T } : { what: 'crystal', x: e.x, y: e.y, w: T, h: T }));
  w.terminals.forEach((t) => things.push({ what: t.kind, x: t.x, y: t.y, w: T, h: T }));
  w.emitters.forEach((e) => e.beams.forEach((segs) => segs.forEach((r) => things.push({ what: 'beam', ...r }))));
  things.push({ what: 'spawn', x: w.start.x, y: w.start.y, w: 10, h: 14 });

  const boxes = w.labels.map((lb) => ({ lb, box: PS.labelBox(lb) }));
  boxes.forEach(({ lb, box }, i) => {
    for (const th of things) if (PS.overlap(box, th)) report(lvl, `marker "${lb.text}" covers ${th.what}`);
    for (let j = i + 1; j < boxes.length; j++) if (PS.overlap(box, boxes[j].box)) report(lvl, `marker "${lb.text}" overlaps "${boxes[j].lb.text}"`);
    if (box.x < 0 || box.y < 0 || box.x + box.w > w.pw || box.y + box.h > w.ph) report(lvl, `marker "${lb.text}" is off the map`);
  });

  // Signs/logs must not be so close that standing at one also touches another.
  w.terminals.forEach((a, i) => w.terminals.slice(i + 1).forEach((b) => {
    const gap = { x: a.zone.x - 6, y: a.zone.y, w: a.zone.w + 12, h: a.zone.h };
    if (PS.overlap(gap, b.zone)) report(lvl, `${a.kind} at (${a.x / T},${a.y / T}) is too close to ${b.kind} at (${b.x / T},${b.y / T})`);
  }));

  for (const t of w.terminals) {
    const tx = t.x / T, ty = t.y / T + 1;
    if (!w.tileSolid(tx, ty, 0) && !w.tileSolid(tx, ty, 1)) report(lvl, `${t.kind} at (${tx},${t.y / T}) has no ground under it`);
  }
});

// Every sign/log should be touched on the way through (routes into cracked panels are side trips).
for (const [key, seq] of Object.entries(sols)) {
  if (/bonus/.test(key)) continue;
  const lvl = parseInt(key);
  let w;
  PS.game.run(lvl, seq(PS).map(([n, k, p, u]) => [n, k, p, (pl, wd) => { if (wd.def === PS.LEVELS[lvl]) w = wd; return u ? u(pl, wd) : false; }]));
  for (const t of w.terminals) if (!t.read) report(lvl, `${t.kind} at (${t.x / T},${t.y / T}) is never touched on route ${key}`);
}
console.log(problems ? `${problems} problem(s)` : 'layout OK');
process.exit(problems ? 1 : 0);
