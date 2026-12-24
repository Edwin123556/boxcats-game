// 紙箱貓幫：遊戲規則（純邏輯，不碰畫面）
// 房間固定 400 x 600，狀態全是可以存成 JSON 的資料。
const Cats = (() => {
  const W = 400, H = 600, G = 10, GW = W / G, GH = H / G, STEP = 4, SPEED = 46;

  /* ---------- 四種紙箱，數值依等級排列 ---------- */
  const KIND = {
    nest: { name: '貓窩',   cap: [20, 40, 60], rate: [.8, 1.2, 1.7],    def: [1, 1.1, 1.2],    say: '生貓最快，出兵的主力' },
    gun:  { name: '水槍塔', cap: [20, 30, 40], rate: [.25, .3, .35],    def: [1.2, 1.3, 1.4],  say: '噴濕路過的敵貓，讓牠們回家', range: [80, 92, 106], cd: [.6, .44, .31] },
    can:  { name: '罐頭站', cap: [20, 30, 40], rate: [.35, .45, .55],   def: [1, 1.1, 1.2],    say: '全幫吃飽，打架更有力氣', atk: [.1, .18, .28] },
    fort: { name: '厚紙堡', cap: [30, 50, 70], rate: [.5, .7, .9],      def: [1.6, 1.9, 2.3],  say: '紙板加厚，很難攻下來' },
  };
  const UPCOST = [10, 20], SWAP = 10, OPEN = { up: 2, gun: 4, nest: 4, can: 5, fort: 7 };

  function rnd(s) { s.rs = (s.rs + 0x6D2B79F5) | 0; let t = Math.imul(s.rs ^ (s.rs >>> 15), 1 | s.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- 擺設：會擋路，貓要繞過去 ---------- */
  // [寬, 高]，以中心點擺放
  const PROPS = [
    { sofa: [112, 46], table: [74, 48], books: [38, 34], slipper: [34, 36], plant: [38, 38], yarn: [28, 28] },
    { counter: [118, 40], stool: [34, 34], pot: [42, 38], basket: [46, 40], bottle: [26, 30], plant: [38, 38] },
    { bench: [104, 36], plant: [38, 38], bucket: [36, 36], crate: [50, 42], fan: [42, 42], slipper: [34, 36] },
  ];

  // lv：{k, n 紙箱數, e 對手數, d 難度, o 擺設數, room, mix 中立箱的種類, seed}
  function create(lv, up = {}) {
    const s = { t: 0, rs: lv.seed | 0, lv: { ...lv }, d: lv.d, nodes: [], obs: [], cats: [], shots: [], ev: [], over: 0, nap: 0, nip: 0, dome: 0, think: [0, 0, 0, 0, 0], sent: 0, used: 0, id: 1,
      mods: { rate: 1 + .06 * (up.rate || 0), speed: 1 + .05 * (up.speed || 0), atk: 1 + .05 * (up.atk || 0), start: 2 * (up.start || 0) } };
    const homes = [[], [], [[200, 545], [200, 60]], [[200, 545], [66, 76], [334, 76]], [[70, 535], [330, 66], [70, 66], [330, 535]]][lv.e + 1];
    homes.forEach(([x, y], i) => s.nodes.push({ x: x + (rnd(s) - .5) * 36, y: y + (rnd(s) - .5) * 16, o: i + 1, k: 'nest', lv: lv.k > 12 ? 1 : 0 }));
    // 大擺設先放，再放紙箱；全部點對稱，兩邊才公平
    const props = PROPS[lv.room], big = Object.keys(props).slice(0, 2), small = Object.keys(props).slice(1);
    const clear = (x, y, w, h, m) => s.nodes.every(n => Math.abs(n.x - x) > w / 2 + m || Math.abs(n.y - y) > h / 2 + m) && s.obs.every(b => Math.abs(b.x - x) > (b.w + w) / 2 + 34 || Math.abs(b.y - y) > (b.h + h) / 2 + 34);
    const drop = (k, x, y, turn) => { let [w, h] = props[k]; if (turn) [w, h] = [h, w]; if (x - w / 2 < 26 || x + w / 2 > W - 26 || y - h / 2 < 40 || y + h / 2 > H - 40 || !clear(x, y, w, h, 40)) return false; s.obs.push({ k, x: Math.round(x), y: Math.round(y), w, h, turn: turn ? 1 : 0 }); return true; };
    let want = lv.o, tries = 0;
    if (lv.o >= 3) { const k = big[Math.floor(rnd(s) * 2)], t = 0; if (drop(k, 200, 300, t)) want--; }
    while (want > 0 && tries++ < 400) { const pool = tries < 60 && want > 2 ? big : small, k = pool[Math.floor(rnd(s) * pool.length)], x = 50 + rnd(s) * 300, y = 130 + rnd(s) * 170; if (drop(k, x, y, 0)) { want--; if (want > 0 && drop(k, W - x, H - y, 0)) want--; } }
    let gap = 88; tries = 0;
    const fits = p => p.x > 36 && p.x < W - 36 && p.y > 50 && p.y < H - 40 && s.nodes.every(n => dist(n, p) > gap) && s.obs.every(b => Math.abs(b.x - p.x) > b.w / 2 + 32 || Math.abs(b.y - p.y) > b.h / 2 + 34);
    while (s.nodes.length < lv.n && tries++ < 5000) {
      if (tries % 500 === 0) gap -= 4; const p = { x: 36 + rnd(s) * (W - 72), y: 50 + rnd(s) * (H - 90) }; if (!fits(p)) continue;
      const q = { x: W - p.x, y: H - p.y }, mix = lv.mix, k = rnd(s) < .56 ? 'nest' : mix[Math.floor(rnd(s) * mix.length)], l = rnd(s) < .2 + lv.d * .25 ? 1 : 0, n = Math.round(5 + l * 6 + rnd(s) * 7 + lv.d * 6);
      s.nodes.push({ ...p, o: 0, k, lv: l, n }); if (s.nodes.length < lv.n && fits(q)) s.nodes.push({ ...q, o: 0, k, lv: l, n });
    }
    s.nodes.forEach(n => { n.x = Math.round(n.x); n.y = Math.round(n.y); n.n = n.o === 1 ? 14 + s.mods.start : n.o ? Math.round(11 + lv.d * 24) : n.n; n.busy = 0; n.pop = 0; n.cd = 0; n.a = -.6; n.out = null; });
    return s;
  }

  /* ---------- 路線：避開擺設和別人的紙箱 ---------- */
  const memo = new Map();
  function map(s) {
    const key = s.lv.seed + '/' + s.lv.k + '/' + s.nodes.length; let m = memo.get(key); if (m) return m; if (memo.size > 6) memo.clear();
    const wall = new Uint8Array(GW * GH), box = new Int8Array(GW * GH).fill(-1);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const px = x * G + 5, py = y * G + 5, i = y * GW + x; if (px < 14 || px > W - 14 || py < 24 || py > H - 10) wall[i] = 1; for (const b of s.obs) if (Math.abs(px - b.x) < b.w / 2 + 13 && Math.abs(py - b.y) < b.h / 2 + 13) wall[i] = 1; s.nodes.forEach((n, j) => { if (Math.hypot(px - n.x, py - n.y) < 27) box[i] = j; }); }
    m = { wall, box, paths: new Map() }; memo.set(key, m); return m;
  }
  function route(s, a, b) {
    const m = map(s), key = a * 64 + b; let r = m.paths.get(key); if (r) return r;
    const A = s.nodes[a], B = s.nodes[b], bad = (x, y) => { if (x < 0 || y < 0 || x >= GW || y >= GH) return true; const i = y * GW + x, j = m.box[i]; if (j === a || j === b) return false; return m.wall[i] === 1 || j >= 0; };
    const see = (p, q) => { const n = Math.ceil(dist(p, q) / 5); for (let i = 0; i <= n; i++) { const t = i / n; if (bad(Math.floor((p.x + (q.x - p.x) * t) / G), Math.floor((p.y + (q.y - p.y) * t) / G))) return false; } return true; };
    let pts = [A, B];
    if (!see(A, B)) {
      const S = Math.floor(A.y / G) * GW + Math.floor(A.x / G), T = Math.floor(B.y / G) * GW + Math.floor(B.x / G), cost = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1), open = [[0, S]], tx = T % GW, ty = Math.floor(T / GW); cost[S] = 0;
      while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, c] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (c === T) break; const cx = c % GW, cy = Math.floor(c / GW);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (bad(x, y) || (dx && dy && (bad(cx + dx, cy) || bad(cx, cy + dy)))) continue; const i = y * GW + x, g = cost[c] + (dx && dy ? 1.414 : 1); if (g < cost[i] - .001) { cost[i] = g; from[i] = c; open.push([g + Math.hypot(x - tx, y - ty), i]); } } }
      if (from[T] >= 0) { const raw = [B]; for (let c = from[T]; c >= 0 && c !== S; c = from[c]) raw.push({ x: (c % GW) * G + 5, y: Math.floor(c / GW) * G + 5 }); raw.push(A); raw.reverse(); pts = [A]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !see(raw[i], raw[j])) j--; pts.push(raw[j]); i = j; } }
      for (let k = 0; k < 2; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; if (i) o.push({ x: p.x * .8 + q.x * .2, y: p.y * .8 + q.y * .2 }); if (i < pts.length - 2) o.push({ x: p.x * .2 + q.x * .8, y: p.y * .2 + q.y * .8 }); } o.push(pts[pts.length - 1]); pts = o; }
    }
    const out = [{ x: pts[0].x, y: pts[0].y }]; let need = STEP;
    for (let i = 1; i < pts.length; i++) { let a = pts[i - 1]; const b = pts[i]; let l = dist(a, b); while (l >= need) { const t = need / l; a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; out.push(a); l = dist(a, b); need = STEP; } need -= l; }
    r = { pts: out, len: (out.length - 1) * STEP }; m.paths.set(key, r); return r;
  }
  function at(p, d) { const i = Math.max(0, Math.min(p.pts.length - 2, Math.floor(d / STEP))), a = p.pts[i], b = p.pts[i + 1], t = Math.max(0, Math.min(1, d / STEP - i)), l = dist(a, b) || 1; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l }; }
  // 這條路會被幾隻敵方水槍噴到（預估損失）
  function danger(s, a, b, o) { let n = 0; const p = route(s, a, b); s.nodes.forEach((g, i) => { if (g.k !== 'gun' || g.o === o || !g.o || g.busy > 0) return; const r = KIND.gun.range[g.lv]; let c = 0; for (const q of p.pts) if (Math.hypot(q.x - g.x, q.y - g.y) < r) c++; n += c * STEP / SPEED / KIND.gun.cd[g.lv]; }); return n; }

  const power = (s, o) => Math.min(1.8, 1 + s.nodes.reduce((a, n) => a + (n.o === o && n.k === 'can' && !(n.busy > 0) ? KIND.can.atk[n.lv] : 0), 0)) * (o === 1 && !s.auto ? s.mods.atk * (s.nip ? 1.5 : 1) : 1);

  /* ---------- 指令 ---------- */
  function send(s, a, b, share = 1) { const n = s.nodes[a]; if (a === b || !n || !n.o || !s.nodes[b]) return false; const c = Math.floor(n.n * share + .001); if (c < 1) return false; n.out = { to: b, left: c, cd: 0 }; s.ev.push({ k: 'send', x: n.x, y: n.y, o: n.o }); return true; }
  function can(s, i, what) { const n = s.nodes[i]; if (!n || !n.o || n.busy > 0) return false; if (what === 'up') return n.lv < 2 && n.n >= UPCOST[n.lv]; return what !== n.k && n.n >= SWAP; }
  function work(s, i, what) { if (!can(s, i, what)) return false; const n = s.nodes[i]; if (what === 'up') { n.n -= UPCOST[n.lv]; n.lv++; } else { n.n -= SWAP; n.k = what; n.lv = 0; } n.busy = 1.6; n.pop = 1; s.ev.push({ k: 'work', x: n.x, y: n.y, o: n.o, up: what === 'up' }); return true; }

  function take(s, i, o) { const n = s.nodes[i], was = n.o; n.o = o; n.out = null; n.pop = 1; n.busy = 0; s.ev.push({ k: 'take', x: n.x, y: n.y, o, was }); }

  function step(s, dt) {
    if (s.over) return; s.t += dt; s.nap = Math.max(0, s.nap - dt); s.nip = Math.max(0, s.nip - dt); s.dome = Math.max(0, s.dome - dt); const N = s.nodes, asleep = o => s.nap > 0 && o > 1;
    N.forEach((n, i) => {
      n.pop = Math.max(0, n.pop - dt * 3); n.kick = Math.max(0, (n.kick || 0) - dt * 5); if (!n.o) return; const K = KIND[n.k], cap = K.cap[n.lv]; if (asleep(n.o)) return; if (n.busy > 0) { n.busy -= dt; }
      else { const m = n.o === 1 ? (s.auto ? 1 : s.mods.rate) : s.auto ? 1 : (.7 + s.d * .95); if (n.n < cap) n.n = Math.min(cap, n.n + K.rate[n.lv] * m * dt); else if (!(s.boost && n.o === 1)) n.n = Math.max(cap, n.n - 1.2 * dt); }
      if (n.out) { n.out.cd -= dt; while (n.out && n.out.cd <= 0) { const row = Math.min(4, n.out.left, Math.floor(n.n)); if (row < 1) { n.out = null; break; } for (let j = 0; j < row; j++) s.cats.push({ id: s.id++, o: n.o, a: i, b: n.out.to, d: 10, lane: (j - (row - 1) / 2) * 8.5, x: n.x, y: n.y, dx: 0, dy: 1, ph: rnd(s) }); n.n -= row; n.out.left -= row; n.out.cd += n.out.left > 60 ? .16 : .24; if (n.o === 1) s.sent += row; if (n.out.left < 1) n.out = null; } }
      if (n.k === 'gun' && !(n.busy > 0)) { n.cd -= dt; if (n.cd <= 0) { let best = null, bd = KIND.gun.range[n.lv]; for (const c of s.cats) if (!c.gone && c.o !== n.o) { const d = dist(c, n); if (d < bd) { bd = d; best = c; } } if (best) { n.cd = KIND.gun.cd[n.lv]; n.a = Math.atan2(best.y - n.y, best.x - n.x); n.kick = 1; best.gone = 1; s.ev.push({ k: 'squirt', x: n.x, y: n.y, tx: best.x, ty: best.y, o: best.o }); } } }
    });
    const pw = [0, 1, 2, 3, 4].map(o => o ? power(s, o) : 1);
    for (const c of s.cats) {
      if (c.gone || asleep(c.o)) continue; const p = route(s, c.a, c.b), me = c.o === 1 && !s.auto; c.d += SPEED * (me ? s.mods.speed * (s.nip ? 1.9 : 1) : 1) * dt; const q = at(p, c.d), w = c.lane * Math.max(0, Math.min(1, Math.min(c.d - 6, p.len - c.d) / 30)); c.x = q.x - q.dy * w; c.y = q.y + q.dx * w; c.dx = q.dx; c.dy = q.dy;
      if (c.d < p.len - 20) continue; c.gone = 1; const t = N[c.b];
      if (t.o === c.o) { t.n++; continue; } if (s.dome && t.o === 1) { s.ev.push({ k: 'poof', x: c.x, y: c.y, o: c.o }); continue; }
      t.n -= pw[c.o] / KIND[t.k].def[t.lv]; t.pop = Math.max(t.pop, .3); s.ev.push({ k: 'hit', x: c.x, y: c.y, o: c.o }); if (t.n < 0) { t.n = 1; take(s, c.b, c.o); }
    }
    s.cats = s.cats.filter(c => !c.gone);
    if (!s.nap || s.auto) for (let o = s.auto ? 1 : 2; o <= 4; o++) { s.think[o] -= dt; if (s.think[o] <= 0) { s.think[o] = (3.4 - 2.75 * s.d) * (.75 + rnd(s) * .5); think(s, o, s.d); } }
    const live = new Set(); N.forEach(n => n.o && live.add(n.o)); s.cats.forEach(c => live.add(c.o)); if (live.size === 1 && live.has(1)) s.over = 1; else if (!live.has(1)) s.over = 2;
  }

  /* ---------- 對手的腦袋 ---------- */
  function think(s, o, d) {
    const N = s.nodes, inn = N.map(() => ({ me: 0, foe: 0 })); for (const c of s.cats) c.o === o ? inn[c.b].me++ : inn[c.b].foe++; N.forEach(n => { if (n.out) n.o === o ? inn[n.out.to].me += n.out.left : inn[n.out.to].foe += n.out.left; });
    const mine = N.map((_, i) => i).filter(i => N[i].o === o && !N[i].out); if (!mine.length) return; const pw = power(s, o), spare = i => Math.max(0, N[i].n - (d > .25 ? inn[i].foe : 0) - 1 - (o === 1 ? 0 : d * 5)), foes = N.map((_, i) => i).filter(i => N[i].o && N[i].o !== o), edge = i => foes.length ? Math.min(...foes.map(j => dist(N[i], N[j]))) : 999;
    if (d > .28) for (const i of mine) { const gap = inn[i].foe - N[i].n * KIND[N[i].k].def[N[i].lv] - inn[i].me; if (gap > 0 && gap < 40) { const h = mine.filter(j => j !== i && spare(j) > gap + 2).sort((a, b) => dist(N[a], N[i]) - dist(N[b], N[i]))[0]; if (h != null) { send(s, h, i, Math.min(1, (gap + 3) / N[h].n)); return; } } }
    const plans = []; N.forEach((t, k) => {
      if (t.o === o) return; const near = mine.slice().sort((a, b) => route(s, a, k).len - route(s, b, k).len), team = d < .3 ? 1 : d < .6 ? 2 : 4, K = KIND[t.k]; let have = 0, need = 0; const use = [];
      for (const i of near.slice(0, team)) { const L = route(s, i, k).len; need = ((t.n + (t.o ? K.rate[t.lv] * L / SPEED * .8 : 0)) * K.def[t.lv] / pw) + (d > .35 ? danger(s, i, k, o) : 0) + 3 - inn[k].me; if (spare(i) < 4) continue; use.push(i); have += spare(i); if (have >= need) break; }
      if (need <= 0 || have < need || !use.length) return; const val = { nest: 22 * K.rate[t.lv], gun: 16, can: 20, fort: 14 }[t.k]; plans.push({ k, use, need, have, v: (val + (t.o ? 9 : 0)) / (need + route(s, use[0], k).len * .06 + 6) * (1 + (rnd(s) - .5) * (1.1 - d)) });
    });
    const full = i => N[i].n / KIND[N[i].k].cap[N[i].lv], safe = mine.filter(i => !inn[i].foe && !(N[i].busy > 0));
    // 有餘力就升級、改建
    const up = safe.filter(i => can(s, i, 'up') && N[i].n > UPCOST[N[i].lv] + 5 && (full(i) > .8 || edge(i) > 170)); if (up.length && rnd(s) < .25 + d * .4 && s.lv.k > 1) { work(s, up.sort((a, b) => edge(b) - edge(a))[0], 'up'); return; }
    if (d > .4 && safe.length > 3 && rnd(s) < .16) { const cnt = k => mine.filter(i => N[i].k === k).length, nests = safe.filter(i => N[i].k === 'nest' && N[i].n > SWAP + 6 && N[i].lv === 0); if (nests.length > 2) { const k = cnt('gun') < mine.length * .2 ? 'gun' : cnt('can') < mine.length * .2 ? 'can' : null; if (k) { nests.sort((a, b) => edge(a) - edge(b)); work(s, k === 'gun' ? nests[0] : nests[nests.length - 1], k); return; } } }
    if (plans.length) { const p = plans.sort((a, b) => b.v - a.v)[0], share = Math.min(1, p.need * 1.18 / p.have); for (const i of p.use) send(s, i, p.k, Math.min(1, spare(i) * share / N[i].n)); return; }
    const lot = mine.filter(i => full(i) > .92 && !(N[i].k === 'gun' && edge(i) < 130)); if (lot.length && foes.length) { const front = mine.slice().sort((a, b) => edge(a) - edge(b))[0], i = lot[Math.floor(rnd(s) * lot.length)]; if (i !== front && full(front) < 1.6) send(s, i, front, .7); else send(s, i, foes.sort((a, b) => N[a].n * KIND[N[a].k].def[N[a].lv] - N[b].n * KIND[N[b].k].def[N[b].lv])[0], .9); }
  }

  /* ---------- 六種道具技能：不限次數、沒有冷卻 ---------- */
  const SKILL = {
    call: s => { s.boost = 1; s.nodes.forEach(n => { if (n.o === 1) { n.n = Math.max(n.n, Math.min(150, n.n + 10)); n.pop = .8; } }); },
    nap:  s => { s.nap = 6; },
    nip:  s => { s.nip = 8; },
    dome: s => { s.dome = 6; },
    ball: (s, x, y) => { s.cats = s.cats.filter(c => { const out = c.o !== 1 && Math.hypot(c.x - x, c.y - y) < 66; if (out) s.ev.push({ k: 'poof', x: c.x, y: c.y, o: c.o }); return !out; }); s.nodes.forEach(n => { if (n.o !== 1 && Math.hypot(n.x - x, n.y - y) < 66) { n.n = Math.max(0, n.n - 15); n.pop = .7; } }); },
    fish: (s, x, y) => { let b = -1, bd = 46; s.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (n.o !== 1 && d < bd) { bd = d; b = i; } }); if (b < 0) return false; s.nodes[b].n = Math.max(1, s.nodes[b].n); take(s, b, 1); },
  };
  const AIMED = { ball: 1, fish: 1 };
  function skill(s, k, x, y) { if (s.over || SKILL[k](s, x, y) === false) return false; s.used++; s.ev.push({ k: 'skill', id: k, x, y }); return true; }

  /* ---------- 24 關，三個房間 ---------- */
  const ROOMS = ['客廳', '廚房', '陽台'];
  const NAMES = '第一個紙箱,疊高高,水槍,換新裝,開罐頭,繞過茶几,厚紙板,三隻腳,碗櫥下,瓦斯爐旁,洗碗槽,菜籃邊,冰箱縫,三國鼎立,滿地鍋蓋,宵夜時間,曬衣場,花盆陣,水桶邊,午後雷陣雨,鐵窗下,四方幫,颱風前夕,整棟歸我'.split(',');
  // 由 sim.js pick 模擬挑出
  const SEEDS = [591,644,827,945,1128,1194,1351,1430,1600,1783,1836,2045,2111,2242,2334,2478,2596,2818,2897,3093,3185,3277,3460,3578], PARS = [55,60,70,80,80,75,100,95,105,155,110,85,115,140,90,125,110,130,155,115,120,150,110,160];
  const LEVELS = NAMES.map((name, i) => { const k = i + 1, e = [1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 3, 2, 3][i], mix = ['nest', 'nest', 'gun'].slice(k < 3 ? 0 : 2, 3).filter(q => k >= 3 || q === 'nest').concat(k >= 5 ? ['can'] : [], k >= 7 ? ['fort'] : []);
    return { k, name, room: Math.floor(i / 8), e, n: Math.min(15, [4, 5, 6, 7, 7, 8, 8, 9][i] || 8 + Math.floor(k / 5) + e), o: k < 3 ? 0 : k < 6 ? 2 : 3 + (k % 3), d: Math.min(1, .05 + k * .042 - (e - 1) * .05), mix, seed: SEEDS[i], par: PARS[i] }; });
  const NEWS = {
    1: ['第一個紙箱', '按住橘色紙箱，拖到另一個再放開，貓就會衝過去。對方數字歸零，箱子就是你的。'],
    2: ['紙箱可以疊高', '點一下自己的箱子，再按「升級」。會用掉幾隻貓，但之後生得更快、裝得更多。'],
    3: ['小心水槍塔', '貓怕水。走進敵方水槍的圈圈就會被噴回家，先繞開，或一次衝多一點。'],
    4: ['紙箱可以改建', '點自己的箱子，花 10 隻貓改成水槍塔，擺在路口最好用。'],
    5: ['罐頭站', '每有一個罐頭站，全幫的力氣都會變大，放在後方慢慢吃。'],
    6: ['家具會擋路', '貓會自己繞過去，拖曳時的虛線就是牠們要走的路。'],
    7: ['厚紙堡', '紙板加厚，攻它要多帶一倍的貓。自己守要道也很好用。'],
    8: ['兩個貓幫', '牠們也會互相搶。等牠們打累了再出手。'],
  };
  return { W, H, STEP, KIND, UPCOST, SWAP, OPEN, PROPS, ROOMS, LEVELS, NEWS, AIMED, create, step, send, can, work, skill, think, route, at, danger, power, dist };
})();
if (typeof module !== 'undefined') module.exports = Cats;
