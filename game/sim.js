// 讓電腦扮演普通玩家（不用道具）打每一關：node sim.js 每關場數 從第幾關 到第幾關
// 加 pick 參數會替隨機擺設的關卡挑種子和三星時間（手排的關卡沒有種子可挑）
const C = require('./engine.js');
function play(lv, seed) {
  const u = Math.min(10, Math.round((lv.k - 1) * .38)), s = C.create(lv, { rate: u, atk: u >> 1, speed: u >> 1, start: u }); s.rs = seed * 9973 + 5; let nx = 1.5;
  while (!s.over && s.t < 360) { C.step(s, 1 / 30); s.ev.length = 0; if ((nx -= 1 / 30) <= 0) { nx = 1.7; C.think(s, 1, .55); } }
  return { w: s.over === 1, t: s.t, stuck: !s.over };
}
function many(lv, n) { const r = Array.from({ length: n }, (_, i) => play(lv, i + 1)), w = r.filter(q => q.w).map(q => q.t).sort((a, b) => a - b); return { w: w.length / n, m: w[w.length >> 1] || 360, st: r.filter(q => q.stuck).length }; }
if (process.argv[2] === 'pick') {
  const seeds = [], pars = [];
  for (const lv of C.LEVELS.filter(l => !l.map)) { const q = (lv.k - 1) / 23, W = lv.k <= 6 ? 1 : 1 - .3 * q, M = 45 + 65 * q; let best = null;
    for (let j = 0; j < 9; j++) { const c = { ...lv, seed: lv.seed + j * 13 }, s = C.create(c); if (s.nodes.length < lv.n || s.obs.length < Math.min(lv.o, 3)) continue; const r = many(c, 14), e = Math.abs(r.w - W) * (lv.k < 7 ? 5 : 2.6) + Math.abs(Math.log(r.m / M)) + r.st * .2; if (!best || e < best.e) best = { e, ...r, seed: c.seed, o: s.obs.length }; }
    seeds.push(best.seed); pars.push(Math.round(best.m * 1.2 / 5) * 5); console.log(lv.k, lv.name, 'n' + lv.n, 'e' + lv.e, 'd' + lv.d.toFixed(2), 'win ' + Math.round(best.w * 100) + '%', 'med ' + Math.round(best.m), 'stuck ' + best.st, 'props ' + best.o); }
  console.log(JSON.stringify(seeds)); console.log(JSON.stringify(pars));
} else for (const lv of C.LEVELS.slice((+process.argv[3] || 1) - 1, +process.argv[4] || 99)) { const r = many(lv, +process.argv[2] || 8), s = C.create(lv); console.log(lv.k, lv.name, lv.goal ? lv.goal.k : '', 'n' + s.nodes.length, 'e' + lv.e, 'd' + lv.d.toFixed(2), 'win ' + Math.round(r.w * 100) + '%', 'med ' + Math.round(r.m), 'stuck ' + r.st, 'props ' + s.obs.length); }
