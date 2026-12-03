// Headless harness: loads the real game scripts with DOM stubs so levels can be
// solved by scripted input. Usage: node tools/sim.js <solutions-file>
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const stubCtx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => ((t[k] = v), true) });
const ctx = {
  console, Math, JSON, Object, Array, Set, Map, String, Number, Date, parseInt, Proxy,
  addEventListener() {}, innerWidth: 960, innerHeight: 540,
  requestAnimationFrame() {},
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  document: { getElementById: () => ({ style: {}, getContext: () => stubCtx }), createElement: () => ({ getContext: () => stubCtx }) },
};
ctx.window = ctx;
vm.createContext(ctx);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [, src] of html.matchAll(/<script src="([^"]+)"/g))
  vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), ctx, { filename: src });
module.exports = ctx.PS;
if (require.main === module) {
  const PS = ctx.PS;
  const sols = require(path.resolve(process.argv[2]));
  let fail = 0;
  for (const [lvl, seq] of Object.entries(sols)) {
    const r = PS.game.run(parseInt(lvl), seq(PS));
    // A route named 'Nbonus' must end in a cracked panel; every other route must not.
    if (r.solved && !r.bonus !== !/bonus/.test(lvl)) { r.solved = false; r.log.push(r.bonus ? 'took a cracked panel' : 'missed the cracked panel'); }
    console.log(`L${parseInt(lvl) + 1} ${PS.LEVELS[parseInt(lvl)].title + (/\D/.test(lvl) ? " (" + lvl + ")" : "")}: ${r.solved ? 'SOLVED' : 'FAILED'}${r.ending ? ' -> ending ' + r.ending : ''}${r.bonus ? " -> bonus " + r.bonus : ""}${r.saved ? ' (saved ' + r.saved + ')' : ''}`);
    if (!r.solved || process.env.V) console.log('   ' + r.log.join(' | '));
    if (!r.solved) fail++;
  }
  process.exit(fail ? 1 : 0);
}
