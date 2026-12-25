// 紙箱貓幫：遊戲規則（純邏輯，不碰畫面）
// 房間固定 400 x 600，狀態全是可以存成 JSON 的資料。
const Cats = (() => {
  const W = 400, H = 600, G = 10, GW = W / G, GH = H / G, STEP = 4, SPEED = 46;

  /* ---------- 四種紙箱，數值依等級排列 ---------- */
  // 每個箱子最多都是 CAP 隻，跟種類、等級無關。soft 不是上限，是對手覺得「夠多了，該出兵」的數量
  const CAP = 9999;
  const KIND = {
    nest: { name: '貓窩',   soft: [20, 40, 60], rate: [.8, 1.5, 2.6],    def: [1, 1.15, 1.3],    say: '生貓最快，出兵的主力' },
    gun:  { name: '水槍塔', soft: [20, 30, 40], rate: [.25, .4, .6],     def: [1.2, 1.4, 1.7],  say: '噴濕路過的敵貓，讓牠們回家', range: [80, 92, 106], cd: [.6, .38, .22], jet: [15, 30, 60] },
    can:  { name: '罐頭站', soft: [20, 30, 40], rate: [.35, .55, .8],    def: [1, 1.15, 1.3],    say: '全幫吃飽，打架更有力氣', atk: [.12, .25, .45] },
    fort: { name: '厚紙堡', soft: [30, 50, 70], rate: [.5, .8, 1.2],     def: [1.6, 2.2, 3],  say: '紙板加厚，很難攻下來' },
  };
  const UPCOST = [10, 20], SWAP = 10, OPEN = { up: 2, job: 2, gun: 4, nest: 4, can: 5, fort: 7 };

  function rnd(s) { s.rs = (s.rs + 0x6D2B79F5) | 0; let t = Math.imul(s.rs ^ (s.rs >>> 15), 1 | s.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- 擺設：會擋路，貓要繞過去 ---------- */
  // [寬, 高]，以中心點擺放
  const PROPS = [
    { sofa: [112, 46], table: [74, 48], books: [38, 34], slipper: [34, 36], plant: [38, 38], yarn: [28, 28] },
    { counter: [118, 40], stool: [34, 34], pot: [42, 38], basket: [46, 40], bottle: [26, 30], plant: [38, 38] },
    { bench: [104, 36], plant: [38, 38], bucket: [36, 36], crate: [50, 42], fan: [42, 42], slipper: [34, 36] },
    { desk: [116, 46], shelf: [104, 34], globe: [36, 42], lamp: [30, 44], bin: [30, 34], books: [38, 34] },
    { tub: [116, 52], washer: [50, 50], duck: [34, 32], towels: [44, 36], basin: [40, 32], bottle: [26, 30] },
    { solar: [108, 40], tank: [54, 58], ac: [48, 38], dish: [40, 42], plant: [38, 38], crate: [50, 42] },
    { rack: [110, 40], forklift: [58, 48], pallet: [48, 40], cone: [28, 34], drum: [34, 40], crate: [50, 42] },
    { pond: [112, 56], hedge: [100, 34], doghouse: [50, 48], shroom: [36, 34], can: [42, 36], plant: [38, 38] },
    { stall: [104, 50], scooter: [56, 44], lantern: [30, 44], gas: [30, 40], stool: [34, 34], crate: [50, 42] },
    { wood: [60, 30], shroom: [36, 34] }, // 9 黑森林：只給對戰地圖用，不在 ROOMS 裡
  ];

  // 強化每一級加多少：生貓、力氣、腳程是比例，開局是隻數
  const PERK = { rate: .12, atk: .15, speed: .08, start: 5 };
  // lv：{k, n 紙箱數, e 對手數, d 難度, o 擺設數, room, mix 中立箱的種類, seed}
  // 手排的關卡多了 map（紙箱）和 put（擺設），寫法見關卡表；
  // 地板上的東西：hole 貓洞、robo 掃地機器人、zone 水窪、肥皂、輸送帶、spray 灑水器、wind 風；gift 快遞、dark 停電；goal 是特別的過關條件
  function create(lv, up = {}) {
    const s = { t: 0, rs: lv.seed | 0, lv: { ...lv }, d: lv.d, nodes: [], obs: [], cats: [], shots: [], ev: [], over: 0, nap: 0, nip: 0, dome: 0, think: [0, 0, 0, 0, 0], sent: 0, used: 0, id: 1,
      hold: [0, 0, 0, 0, 0], hole: lv.hole || [], robo: lv.robo || [], zone: lv.zone || [], spray: lv.spray || [], jobs: [], goal: lv.goal || null, mods: { rate: 1 + PERK.rate * (up.rate || 0), speed: 1 + PERK.speed * (up.speed || 0), atk: 1 + PERK.atk * (up.atk || 0), start: PERK.start * (up.start || 0) } };
    if (lv.map) return laid(s, lv);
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
    s.nodes.forEach(n => { n.x = Math.round(n.x); n.y = Math.round(n.y); n.n = n.o === 1 ? 14 + s.mods.start : n.o ? Math.round(11 + lv.d * 24) + (lv.plus | 0) : n.n; n.busy = 0; n.pop = 0; n.cd = 0; n.a = -.6; n.out = null; });
    return s;
  }

  // 手排的關卡。紙箱「x/y:o幫派 種類 等級 *王冠 !收快遞 #隘口 =隻數」，擺設「名字/x/y/寬/高」，結尾 + 是點對稱再放一個
  const KEYS = { n: 'nest', g: 'gun', c: 'can', f: 'fort' };
  function laid(s, lv) {
    for (const w of lv.map.split(' ')) {
      const [, x, y, o = 0, k = 'n', l, star, post, gate, n, twin] = w.match(/^(\d+)\/(\d+)(?::(?:o(\d))?([ngcf])?(\d)?(\*)?(!)?(#)?(?:=(\d+))?)?(\+)?$/), L = +l || 0;
      const one = (x, y) => s.nodes.push({ x, y, o: +o, k: KEYS[k], lv: L, n: (n ? +n : +o === 1 ? 14 : +o ? Math.round(11 + lv.d * 24) + (lv.plus | 0) : Math.round(8 + L * 6 + lv.d * 6)) + (+o === 1 ? s.mods.start : 0), busy: 0, pop: 0, cd: 0, a: -.6, out: null, ...(star ? { star: 1 } : {}), ...(post ? { post: 1 } : {}), ...(gate ? { gate: 1, nat: +o } : {}) });
      one(+x, +y); if (twin) one(W - x, H - y);
    }
    for (const w of (lv.put || '').split(' ').filter(Boolean)) { const [k, x, y, a, b] = w.replace('+', '').split('/'), [w0, h0] = PROPS[lv.room][k], one = (x, y) => s.obs.push({ k, x, y, w: +a || w0, h: +b || h0, turn: 0 }); one(+x, +y); if (w.endsWith('+')) one(W - x, H - y); }
    return s;
  }
  // 舊版留下的殘局沒有後來新增的欄位，補上才能接著玩
  function mend(s) { s.hold ||= [0, 0, 0, 0, 0]; s.hole ||= []; s.robo ||= []; s.zone ||= []; s.spray ||= []; s.jobs ||= []; s.goal ||= null; for (const c of s.cats) c.m ||= 1; for (const n of s.nodes) n.bug ||= 0; return s; }

  /* ---------- 地板上的東西 ---------- */
  const ROBO = 17;
  function roboAt(r, t) { // 沿著折線來回走；loop 是繞圈
    const P = r.loop ? [...r.p, r.p[0]] : r.p, L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), sum = L.reduce((a, b) => a + b, 0); let d = (t * r.v + (r.at || 0) * sum) % (r.loop ? sum : sum * 2), back = 1; if (d > sum) { d = sum * 2 - d; back = -1; }
    let i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const q = d / L[i], [a, b] = [P[i], P[i + 1]]; return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, a: Math.atan2((b[1] - a[1]) * back, (b[0] - a[0]) * back) };
  }
  function windAt(s) { const w = s.lv.wind; if (!w) return null; const i = Math.floor(s.t / w.p), f = s.t - i * w.p, m = w.f * Math.max(0, Math.min(1, f / 1.2, (w.p - f) / 1.2)), a = w.a[i % w.a.length] * Math.PI / 180; return { x: Math.cos(a) * m, y: Math.sin(a) * m, m, a }; }
  const inZone = (z, x, y) => ((x - z.x) / z.w) ** 2 + ((y - z.y) / z.h) ** 2 < 1, PACE = { wet: .5, soap: 1.9 };
  // 每一步的快慢；輸送帶要看方向，順著走快、逆著走慢
  const pace = (s, x, y, dx = 0, dy = 0) => { let m = 1; for (const z of s.zone) if (z.k === 'belt') { if (Math.abs(x - z.x) < z.w && Math.abs(y - z.y) < z.h) m = 1 + .75 * (Math.cos(z.a * Math.PI / 180) * dx + Math.sin(z.a * Math.PI / 180) * dy); } else if (inZone(z, x, y)) m = PACE[z.k]; return m; };
  // 灑水器：每 p 秒噴 on 秒。回傳 0 停、1 快要噴了、2 正在噴
  const sprayAt = (w, t) => { const f = (t + (w.at || 0) + w.p - w.on - 1) % w.p; return f >= w.p - w.on ? 2 : f >= w.p - w.on - 1.5 ? 1 : 0; };

  /* ---------- 路線：避開擺設和別人的紙箱 ---------- */
  const memo = new Map();
  // lab 是森林切出來的區域，yard 是每個隘口後面的腹地屬於哪一塊
  function map(s) {
    const key = s.lv.seed + '/' + s.lv.k + '/' + s.nodes.length + '/' + s.obs.length + '/' + s.nodes[s.nodes.length - 1].x + '/' + s.hole.length + (s.lv.wood ? s.lv.wood + s.lv.flip : ''); let m = memo.get(key); if (m) return m; if (memo.size > 6) memo.clear();
    const wall = new Uint8Array(GW * GH), box = new Int8Array(GW * GH).fill(-1);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const px = x * G + 5, py = y * G + 5, i = y * GW + x; if (px < 14 || px > W - 14 || py < 24 || py > H - 10) wall[i] = 1; for (const b of s.obs) if (Math.abs(px - b.x) < b.w / 2 + 13 && Math.abs(py - b.y) < b.h / 2 + 13) wall[i] = 1; s.nodes.forEach((n, j) => { if (Math.hypot(px - n.x, py - n.y) < 27) box[i] = j; }); }
    m = { wall, box, paths: new Map(), gate: s.nodes.map(n => !!n.gate), gates: s.nodes.map((n, i) => i).filter(i => s.nodes[i].gate), lab: null }; if (m.gates.length) { m.lab = label(m); const two = m.gates.map(i => [-42, 42].map(d => m.lab[Math.floor((s.nodes[i].y + d) / G) * GW + Math.floor(s.nodes[i].x / G)])), all = two.flat(); m.yard = two.map(q => q.find(l => all.filter(k => k === l).length < 2)); } memo.set(key, m); return m;
  }
  // 把隘口全部當成關著，看地圖被森林切成幾塊。0 是牆或隘口，1 以後是各個區域
  function label(m) {
    const lab = new Uint8Array(GW * GH); let id = 0;
    for (let i = 0; i < lab.length; i++) { const shut = j => m.wall[j] || (m.box[j] >= 0 && m.gate[m.box[j]]); if (lab[i] || shut(i)) continue; const q = [i]; lab[i] = ++id; while (q.length) { const c = q.pop(), x = c % GW; for (const j of [x > 0 ? c - 1 : -1, x < GW - 1 ? c + 1 : -1, c - GW, c + GW]) if (j >= 0 && j < lab.length && !lab[j] && !shut(j)) { lab[j] = id; q.push(j); } } }
    return lab;
  }
  // 從 A 走到 B 的一段路；箱子把路全塞住時，才准從別人的箱子旁邊擠過去
  // 有隘口的地圖：先找不必過隘口的路，找不到才穿過隘口。路線跟隘口現在是誰的無關，能不能過由 bar() 和 step() 決定
  function trace(s, A, B, a, b, through, pry) {
    const m = map(s);
    const bad = (x, y) => { if (x < 0 || y < 0 || x >= GW || y >= GH) return true; const i = y * GW + x, j = m.box[i]; if (m.lab ? j >= 0 && !m.wall[i] && (j === a || j === b) : j === a || j === b) return false; return m.wall[i] === 1 || (!through && j >= 0 && !(pry && m.gate[j])); };
    const see = (p, q) => { const n = Math.ceil(dist(p, q) / 5); for (let i = 0; i <= n; i++) { const t = i / n; if (bad(Math.floor((p.x + (q.x - p.x) * t) / G), Math.floor((p.y + (q.y - p.y) * t) / G))) return false; } return true; };
    let pts = [A, B];
    if (!see(A, B)) {
      const S = Math.floor(A.y / G) * GW + Math.floor(A.x / G), T = Math.floor(B.y / G) * GW + Math.floor(B.x / G), cost = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1), open = [[0, S]], tx = T % GW, ty = Math.floor(T / GW); cost[S] = 0;
      while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, c] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (c === T) break; const cx = c % GW, cy = Math.floor(c / GW);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (bad(x, y) || (dx && dy && (bad(cx + dx, cy) || bad(cx, cy + dy)))) continue; const i = y * GW + x, g = cost[c] + (dx && dy ? 1.414 : 1); if (g < cost[i] - .001) { cost[i] = g; from[i] = c; open.push([g + Math.hypot(x - tx, y - ty), i]); } } }
      if (from[T] < 0 && m.lab && !pry) return trace(s, A, B, a, b, through, true);
      if (from[T] < 0) return through ? { pts: [A, B], len: dist(A, B), lost: 1 } : trace(s, A, B, a, b, true, pry);
      { const raw = [B]; for (let c = from[T]; c >= 0 && c !== S; c = from[c]) raw.push({ x: (c % GW) * G + 5, y: Math.floor(c / GW) * G + 5 }); raw.push(A); raw.reverse(); pts = [A]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !see(raw[i], raw[j])) j--; pts.push(raw[j]); i = j; } }
      for (let k = 0; k < 2; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; if (i) o.push({ x: p.x * .8 + q.x * .2, y: p.y * .8 + q.y * .2 }); if (i < pts.length - 2) o.push({ x: p.x * .2 + q.x * .8, y: p.y * .2 + q.y * .8 }); } o.push(pts[pts.length - 1]); pts = o; }
    }
    const out = [{ x: pts[0].x, y: pts[0].y }]; let need = STEP;
    for (let i = 1; i < pts.length; i++) { let a = pts[i - 1]; const b = pts[i]; let l = dist(a, b); while (l >= need) { const t = need / l; a = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; out.push(a); l = dist(a, b); need = STEP; } need -= l; }
    return m.lab ? doors(m, { pts: out, len: (out.length - 1) * STEP, through }, s, a, b, B) : { pts: out, len: (out.length - 1) * STEP, through };
  }
  // 這條路依序穿過哪些隘口：[隘口, 走到門口的距離, 走到正中間的距離]
  function doors(m, p, s, a, b, B) {
    p.pass = []; let was = 0, w0 = 0; [...p.pts, B].forEach((q, i) => { const l = m.lab[Math.floor(q.y / G) * GW + Math.floor(q.x / G)]; if (!l) return; if (was && l !== was) { let g = -1, bd = 1e9, mid = 0; for (const j of m.gates) for (let k = w0; k <= i && k < p.pts.length; k++) { const d = dist(s.nodes[j], p.pts[k]); if (d < bd) { bd = d; g = j; mid = k; } } if (g !== a && g !== b) p.pass.push([g, w0 * STEP, mid * STEP]); } was = l; w0 = i; });
    return p;
  }
  // 幫派 o 走這條路，會先被哪個隘口擋下來；沒有就是 -1
  const barOn = (s, o, p) => { if (p.pass) for (const [g] of p.pass) if (s.nodes[g].o !== o) return g; return -1; };
  const bar = (s, o, a, b) => s.lv.wood ? barOn(s, o, route(s, a, b)) : -1;
  // o 有沒有辦法從自己的某個箱子走到 b
  const reach = (s, o, b) => !s.lv.wood || s.nodes.some((n, i) => n.o === o && i !== b && bar(s, o, i, b) < 0);
  function route(s, a, b) {
    const m = map(s), key = a * 64 + b; let r = m.paths.get(key); if (r) return r;
    const A = s.nodes[a], B = s.nodes[b], bad = p => (p.through ? 400 : 0) + (p.lost ? 5000 : 0) + p.len; r = trace(s, A, B, a, b); r.jump = -1;
    // 鑽貓洞比較近就鑽
    for (const [x, y, u, v] of s.hole) for (const [p, q] of [[{ x, y }, { x: u, y: v }], [{ x: u, y: v }, { x, y }]]) { const f = trace(s, A, p, a, b), g = trace(s, q, B, a, b); if (bad(f) + bad(g) + 12 < bad(r)) r = { pts: [...f.pts, ...g.pts], len: (f.pts.length + g.pts.length - 1) * STEP, jump: f.pts.length - 1, through: f.through || g.through, lost: f.lost || g.lost }; }
    r.eff = r.pts.reduce((n, p, i) => { const q = r.pts[Math.max(0, i - 1)]; return n + STEP / pace(s, p.x, p.y, (p.x - q.x) / STEP, (p.y - q.y) / STEP); }, 0); r.robo = s.robo.filter(o => { const P = o.loop ? [...o.p, o.p[0]] : o.p; return r.pts.some(q => P.some((c, i) => i && near(q, P[i - 1], c) < ROBO)); }).length + s.spray.filter(w => r.pts.some(q => Math.hypot(q.x - w.x, q.y - w.y) < w.r)).length;
    r.wash = s.spray.map(w => { const i = r.pts.findIndex(q => Math.hypot(q.x - w.x, q.y - w.y) < w.r); return i < 0 ? null : [w, i * STEP / SPEED, r.pts.filter(q => Math.hypot(q.x - w.x, q.y - w.y) < w.r).length * STEP / SPEED]; }).filter(Boolean);
    m.paths.set(key, r); return r;
  }
  function near(q, [ax, ay], [bx, by]) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q.x - ax - dx * t, q.y - ay - dy * t); }
  function at(p, d) { const i = Math.max(0, Math.min(p.pts.length - 2, Math.floor(d / STEP))), a = p.pts[i], b = p.pts[i + 1], t = Math.max(0, Math.min(1, d / STEP - i)), l = dist(a, b) || 1; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l }; }
  // 這條路會被幾隻敵方水槍噴到（預估損失）
  function danger(s, a, b, o) { let n = 0; const p = route(s, a, b); s.nodes.forEach((g, i) => { if (g.k !== 'gun' || g.o === o || !g.o || g.busy > 0) return; const r = KIND.gun.range[g.lv]; let c = 0; for (const q of p.pts) if (Math.hypot(q.x - g.x, q.y - g.y) < r) c += 1 / pace(s, q.x, q.y); n += c * STEP / SPEED / KIND.gun.cd[g.lv]; }); return n; }

  const power = (s, o) => Math.min(2.2, 1 + s.nodes.reduce((a, n) => a + (n.o === o && n.k === 'can' && !(n.busy > 0) ? KIND.can.atk[n.lv] : 0), 0)) * (o === 1 && !s.auto ? s.mods.atk * (s.nip ? 1.5 : 1) : 1);

  /* ---------- 指令 ---------- */
  // 一次出兵最多畫 CROWD 隻，人多的時候一隻代表好幾隻（c.m），所以幾千隻也只要三四秒就走完
  const CROWD = 64;
  function send(s, a, b, share = 1) { const n = s.nodes[a]; if (a === b || !n || !n.o || !s.nodes[b]) return false; const g = bar(s, n.o, a, b); if (g >= 0) b = g; // 隘口在別人手上，過不去，改成先攻隘口
     const c = Math.floor(n.n * share + .001); if (c < 1) return false; n.out = { to: b, left: c, cd: 0, m: Math.max(1, Math.ceil(c / CROWD)) }; s.ev.push({ k: 'send', x: n.x, y: n.y, o: n.o }); return true; }
  function can(s, i, what) { const n = s.nodes[i]; if (!n || !n.o || n.busy > 0) return false; if (what === 'up') return n.lv < 2 && n.n >= UPCOST[n.lv]; return what !== n.k && n.n >= SWAP; }
  function work(s, i, what) { if (!can(s, i, what)) return false; const n = s.nodes[i]; if (what === 'up') { n.n -= UPCOST[n.lv]; n.lv++; } else { n.n -= SWAP; n.k = what; n.lv = 0; } n.busy = 1.6; n.pop = 1; s.ev.push({ k: 'work', x: n.x, y: n.y, o: n.o, up: what === 'up' }); return true; }

  /* ---------- 長期命令：一個箱子派一個，做到取消為止 ---------- */
  // walk 巡邏：在自己的兩個箱子之間來回走，整條路就是防線
  // hold 守線：到地板上指定的地方排成一排站著
  // bug  騷擾：圍著敵方的箱子打轉，不會佔領，牠生貓會變慢。圍的貓比箱子裡的多越多就越慢，但最多慢 SLOW，不會停
  // feed 補給：留 KEEP 隻，多的每隔幾秒送去另一個自己的箱子
  // 派出去的人數跟著箱子的庫存走，少了會自動補；箱子至少留 5 隻看家
  const JOBS = { walk: '巡邏', hold: '守線', bug: '騷擾', feed: '補給' }, KEEP = 20, RING = 42, LINE = 12, SLOW = .7, PART = { walk: .25, hold: .35, bug: .2 };
  const slowed = (m, n) => m > 0 ? SLOW * m / (m + n * .5 + 5) : 0; // m 圍著的貓（幾個箱子一起騷擾就加總），n 箱子裡的貓
  const jobOf = (s, i) => s.jobs.find(w => w.a === i) || null, home = (s, w) => w.k === 'walk' ? s.nodes[w.a].n + s.nodes[w.b].n : s.nodes[w.a].n;
  const jobSize = (s, w) => w.k === 'hold' ? LINE : w.k === 'bug' ? 8 : Math.max(8, Math.min(30, Math.round(route(s, w.a, w.b).len / 9)));
  function canJob(s, k, a, b, x, y) {
    const A = s.nodes[a], B = s.nodes[b]; if (!A || A.o !== 1 || !JOBS[k]) return false;
    if (k === 'hold') { const i = Math.floor(y / G) * GW + Math.floor(x / G), m = map(s); return x > 14 && x < W - 14 && y > 24 && y < H - 10 && !m.wall[i] && m.box[i] < 0 && (!m.lab || barOn(s, 1, post(s, { a, x: Math.round(x), y: Math.round(y) })) < 0); }
    if (A && B && a !== b && bar(s, 1, a, b) >= 0) return false; // 隘口還沒打下來
    return a !== b && !!B && (k === 'bug' ? B.o > 1 : B.o === 1) && !(k === 'walk' && s.jobs.some(w => w.k === 'walk' && w.a === b && w.b === a)) && !(k === 'feed' && s.jobs.some(w => w.k === 'feed' && w.a === b && w.b === a));
  }
  function job(s, k, a, b, x, y) { if (!canJob(s, k, a, b, x, y)) return false; endJob(s, a); const w = { id: s.id++, k, a, cd: 0, n: 0, m: 0 }; if (k === 'hold') { w.x = Math.round(x); w.y = Math.round(y); } else w.b = b; s.jobs.push(w); s.ev.push({ k: 'job', x: s.nodes[a].x, y: s.nodes[a].y, job: k }); return true; }
  // 取消後，路上的貓走回派牠出來的箱子
  function drop(s, w) { s.jobs = s.jobs.filter(q => q !== w); for (const c of s.cats) if (c.w === w.id) { c.w = 0; if (w.k !== 'walk') { c.px = Math.round(c.x / G) * G; c.py = Math.round(c.y / G) * G; if (s.lv.wood) snap(s, c); c.b = w.a; c.d = 0; c.st = 0; } } }
  // 命令的路被隘口擋住：先停著不再派貓，隘口搶回來就接著做
  const stuck = (s, w) => !s.lv.wood ? -1 : barOn(s, 1, w.k === 'hold' ? post(s, w) : route(s, w.a, w.b));
  function snap(s, c) { // 起點落在樹邊就挪到最近的空地，免得找不到路
    const m = map(s); let bd = 1e9; for (let i = 0; i < m.lab.length; i++) if (m.lab[i]) { const x = (i % GW) * G + 5, y = Math.floor(i / GW) * G + 5, d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; c.px = x; c.py = y; } }
  }
  function endJob(s, a) { const w = jobOf(s, a); if (w) drop(s, w); return !!w; }
  // 守線的位置：以目標點為中心，跟來的方向垂直排開，撞到家具就往旁邊擠
  function slots(s, w) {
    const m = map(s), key = 's' + w.a + ',' + w.x + ',' + w.y; let r = m.paths.get(key); if (r) return r; const p = post(s, w).pts, e = p[p.length - 1], q = p[Math.max(0, p.length - 8)], l = dist(e, q) || 1, nx = -(e.y - q.y) / l, ny = (e.x - q.x) / l; r = [];
    if (m.lab) { // 有森林牆的地圖：只能站在同一塊空地、中間沒有隔著牆的地方，一排站不下就往後排
      const c0 = (x, y) => m.lab[Math.floor(y / G) * GW + Math.floor(x / G)], me = c0(w.x, w.y), ok = (x, y) => { if (x < 10 || x > W - 10 || y < 20 || y > H - 10) return false; for (let i = 0; i <= 12; i++) { const u = w.x + (x - w.x) * i / 12, v = w.y + (y - w.y) * i / 12; if (m.wall[Math.floor(v / G) * GW + Math.floor(u / G)]) return false; } return !me || c0(x, y) === me; };
      for (let row = 0; row < 6 && r.length < LINE; row++) for (let i = 0; r.length < LINE && i < 14; i++) { const o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 11, back = row * 11, x = w.x + nx * o - ny * back, y = w.y + ny * o + nx * back; if (ok(x, y)) r.push({ x, y }); }
      m.paths.set(key, r); return r;
    }
    for (let i = 0; r.length < LINE && i < 60; i++) { const o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 11, back = i < 40 ? 0 : 12, x = w.x + nx * o - ny * back, y = w.y + ny * o + nx * back, c = Math.floor(y / G) * GW + Math.floor(x / G); if (x > 10 && x < W - 10 && y > 20 && y < H - 10 && !m.wall[c]) r.push({ x, y }); }
    m.paths.set(key, r); return r;
  }
  const cached = (s, key, A, B, a, b) => { const m = map(s); let r = m.paths.get(key); if (!r) { r = trace(s, A, B, a, b); r.jump = -1; m.paths.set(key, r); } return r; };
  const post = (s, w) => cached(s, 'p' + w.a + ',' + w.x + ',' + w.y, s.nodes[w.a], w, w.a, -1); // 從箱子走到守線的地方
  const back = (s, c) => cached(s, 'b' + c.px + ',' + c.py + ',' + c.b, { x: c.px, y: c.py }, s.nodes[c.b], -1, c.b); // 從半路走回箱子
  const pathOf = (s, c) => { if (c.px != null) return back(s, c); if (c.w) { const w = s.jobs.find(q => q.id === c.w); if (w?.k === 'hold') return post(s, w); } return route(s, c.a, c.b); };
  function jobs(s, dt) {
    for (const n of s.nodes) n.bug = 0; for (const w of s.jobs) w.n = w.m = w.at = w.r = 0; const by = new Map(s.jobs.map(w => [w.id, w]));
    for (const c of s.cats) { const w = c.w && by.get(c.w); if (!w) continue; w.n++; w.m += c.m; if (c.st) { w.at++; w.r += c.m; } }
    for (const w of [...s.jobs]) {
      const A = s.nodes[w.a], B = s.nodes[w.b]; if (A.o !== 1 || (w.k === 'bug' ? B.o < 2 : B && B.o !== 1)) { drop(s, w); continue; }
      if (w.k === 'bug' && w.at) { B.bug += w.r; if ((w.tick = (w.tick || 0) + dt) > 1) { w.tick = 0; const L = s.cats.filter(c => c.w === w.id && c.st); let q = Math.max(1, Math.round(L.reduce((a, c) => a + c.m, 0) * .04)); for (const c of L) { const k = Math.min(q, c.m); c.m -= k; q -= k; if (c.m < 1) { c.gone = 1; s.ev.push({ k: 'poof', x: c.x, y: c.y, o: 1 }); } if (!q) break; } } }
      if ((w.cd -= dt) > 0) continue; if (stuck(s, w) >= 0) { w.cd = .5; continue; }
      if (w.k === 'feed') { w.cd = 3; if (!A.out && !(A.busy > 0) && A.n >= KEEP + 8) send(s, w.a, w.b, (A.n - KEEP) / A.n); continue; }
      w.cd = .28; const size = jobSize(s, w), each = Math.max(1, Math.round(home(s, w) * PART[w.k] / size)); if (w.n >= size && (w.k === 'walk' || w.m >= size * each * .8 || w.n > size + 3)) continue;
      const [a, b] = w.k === 'walk' && B.n > A.n ? [w.b, w.a] : [w.a, w.b ?? w.a], n = s.nodes[a]; if (n.n < 6 || n.busy > 0) continue; const m = Math.min(each, Math.floor(n.n) - 5); n.n -= m;
      s.cats.push({ id: s.id++, o: 1, a, b, d: 10, lane: w.k === 'walk' ? 5 : (s.id % 3 - 1) * 7, x: n.x, y: n.y, dx: 0, dy: 1, ph: rnd(s), w: w.id, m });
    }
    for (const n of s.nodes) if (n.bug) n.bug = slowed(n.bug, n.n);
  }
  // 已經就位的貓：守線站在自己的格子，騷擾繞著箱子轉。回傳 true 表示不用再走路線
  function stand(s, c, w, dt) {
    if (w.k === 'hold') { const L = slots(s, w), q = L[c.sl % L.length] || w, dx = q.x - c.x, dy = q.y - c.y, l = Math.hypot(dx, dy); if (l > 1) { const v = Math.min(l, SPEED * dt); c.x += dx / l * v; c.y += dy / l * v; c.dx = dx / l; c.dy = dy / l; } else c.idle = 1; }
    else if (s.nodes[w.b].gate) { const B = s.nodes[w.b], P = route(s, w.a, w.b).pts, q = P[Math.max(0, P.length - 12)], side = Math.sign(q.y - B.y) || 1; c.g += dt * 1.3; const u = Math.sin(c.g + c.id * 1.7) * .62, x = B.x + Math.sin(u) * 56, y = B.y + side * Math.cos(u) * 56; c.dx = Math.cos(c.g + c.id * 1.7); c.dy = 0; c.x = x; c.y = y; }
    else { const B = s.nodes[w.b]; c.g += SPEED * 1.2 / RING * dt; const x = B.x + Math.cos(c.g) * RING, y = B.y + 4 + Math.sin(c.g) * RING * .82; c.dx = -Math.sin(c.g); c.dy = Math.cos(c.g); c.x = x; c.y = y; }
  }
  function settle(s, c, w) { // 剛走到：有空位就站進去，滿了就併到人最少的那隻
    const L = s.cats.filter(q => q.w === w.id && q.st && !q.gone), size = jobSize(s, w); if (L.length >= size) { const q = L.reduce((a, b) => b.m < a.m ? b : a); q.m += c.m; c.gone = 1; return; }
    c.st = 1; if (w.k === 'hold') { const used = new Set(L.map(q => q.sl)); let i = 0; while (used.has(i)) i++; c.sl = i; } else { const B = s.nodes[w.b]; c.g = Math.atan2(c.y - B.y, c.x - B.x); if (L.length) { const want = L[0].g + Math.PI * 2 / size * L.length; c.g += ((want - c.g) % 6.283) * .5; } }
  }
  const relieve = (s, c, w, n) => { if (n.busy > 0) return; const q = Math.min(Math.max(1, Math.round(home(s, w) * PART.walk / jobSize(s, w))) - c.m, Math.floor(n.n) - 5); if (q > 0) { c.m += q; n.n -= q; } };

  /* ---------- 狹路相逢：不同幫的貓碰到就抵消 ---------- */
  // 一隻換一隻，人多的留下剩的；罐頭站和貓草的力氣也算。睡著的貓力氣減半
  const TOUCH = 11, CW = 36, cell = new Int32Array(CW * 54);
  function clash(s, pw, asleep) {
    const L = s.cats, n = L.length; let first = 0, mixed = false; for (const c of L) if (!c.gone) { if (!first) first = c.o; else if (c.o !== first) { mixed = true; break; } } if (!mixed) return;
    cell.fill(-1); const next = new Int32Array(n), at = c => Math.max(0, Math.min(CW - 1, Math.floor(c.x / 12))) + CW * Math.max(0, Math.min(53, Math.floor(c.y / 12)));
    for (let i = 0; i < n; i++) {
      const c = L[i]; if (c.gone || c.z < .5) continue; const h = at(c), cx = h % CW, cy = (h - cx) / CW; let foe = -1, bd = TOUCH;
      for (let y = Math.max(0, cy - 1); y <= Math.min(53, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(CW - 1, cx + 1); x++) for (let j = cell[y * CW + x]; j >= 0; j = next[j]) { const q = L[j]; if (q.gone || q.o === c.o) continue; const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; foe = j; } }
      if (foe >= 0) { const q = L[foe], P = pw[c.o] * (asleep(c.o) ? .5 : 1), Q = pw[q.o] * (asleep(q.o) ? .5 : 1), A = (c.m || 1) * P, B = (q.m || 1) * Q, r = rnd(s); c.m = A > B ? Math.floor((A - B) / P + r) : 0; q.m = B > A ? Math.floor((B - A) / Q + r) : 0; if (c.m < 1) c.gone = 1; if (q.m < 1) q.gone = 1; s.ev.push({ k: 'clash', x: (c.x + q.x) / 2, y: (c.y + q.y) / 2, o: c.o, p: q.o }); }
      if (!c.gone) { next[i] = cell[h]; cell[h] = i; }
    }
  }

  function take(s, i, o) { const n = s.nodes[i], was = n.o; n.o = o; n.out = null; n.pop = 1; n.busy = 0; s.ev.push({ k: 'take', x: n.x, y: n.y, o, was }); }

  function step(s, dt) {
    if (s.over) return; s.t += dt; s.nap = Math.max(0, s.nap - dt); s.nip = Math.max(0, s.nip - dt); s.dome = Math.max(0, s.dome - dt); const N = s.nodes, asleep = o => s.nap > 0 && o > 1, wind = windAt(s), robo = s.robo.map(r => roboAt(r, s.t)), wash = s.spray.filter(w => sprayAt(w, s.t) === 2), post = s.lv.gift, tired = !s.lv.wood ? 1 : s.lv.hard > 1 ? Math.max(.6, 1 - Math.max(0, s.t - 720) / 600) : Math.max(.45, 1 - Math.max(0, s.t - 480) / 600); // 黑森林打超過 8 分鐘（兇猛 12 分鐘），對手慢慢累了，生貓變慢，才不會僵持到底
    
    if (post && Math.floor(s.t / post.p) > Math.floor((s.t - dt) / post.p)) N.forEach(n => { if (n.post && n.o) { n.n = Math.min(CAP, n.n + Math.max(post.n, Math.round(n.n * .1))); n.pop = 1; s.ev.push({ k: 'gift', x: n.x, y: n.y, o: n.o, n: post.n }); } });
    N.forEach((n, i) => {
      n.pop = Math.max(0, n.pop - dt * 3); n.kick = Math.max(0, (n.kick || 0) - dt * 5); if (!n.o) return; const K = KIND[n.k]; if (asleep(n.o)) return; if (n.busy > 0) { n.busy -= dt; }
      else { const m = n.o === 1 ? (s.auto ? 1 : s.mods.rate) : s.auto ? 1 : (.35 + s.d * 1.3) * (n.n > K.soft[n.lv] ? .3 : 1) * tired; // 對手囤太多就生得慢，免得慢慢玩的人越拖越難打
        n.n = Math.min(CAP, n.n + K.rate[n.lv] * m * (1 - Math.min(SLOW, n.bug || 0)) * dt); }
      if (n.out) { n.out.cd -= dt; while (n.out && n.out.cd <= 0) { const m = n.out.m || 1; let row = 0; for (let j = 0; j < 4; j++) { const q = Math.min(m, n.out.left, Math.floor(n.n)); if (q < 1) break; s.cats.push({ id: s.id++, o: n.o, a: i, b: n.out.to, d: 10, lane: (j - 1.5) * 8.5, x: n.x, y: n.y, dx: 0, dy: 1, ph: rnd(s), m: q }); n.n -= q; n.out.left -= q; row += q; } if (!row) { n.out = null; break; } n.out.cd += n.out.left > 60 * m ? .16 : .24; if (n.o === 1) s.sent += row; if (n.out.left < 1) n.out = null; } }
      if (n.k === 'gun' && !(n.busy > 0)) { n.cd -= dt; if (n.cd <= 0) { let best = null, bd = KIND.gun.range[n.lv]; for (const c of s.cats) if (!c.gone && c.o !== n.o) { const d = dist(c, n); if (d < bd) { bd = d; best = c; } } if (best) { n.cd = KIND.gun.cd[n.lv]; n.a = Math.atan2(best.y - n.y, best.x - n.x); n.kick = 1; best.m = (best.m || 1) - KIND.gun.jet[n.lv]; if (best.m < 1) best.gone = 1; s.ev.push({ k: 'squirt', x: n.x, y: n.y, tx: best.x, ty: best.y, o: best.o }); } } }
    });
    if (s.jobs.length) jobs(s, dt); else for (const n of N) n.bug = 0;
    const by = new Map(s.jobs.map(w => [w.id, w]));
    const pw = [0, 1, 2, 3, 4].map(o => o ? power(s, o) : 1);
    clash(s, pw, asleep);
    function blow(c, i) { // 一隻貓走進箱子：自己人就住下來，別人的就打
      c.gone = 1; const t = N[i];
      const m = c.m || 1; if (t.o === c.o) { t.n = Math.min(CAP, t.n + m); return; } if (s.dome && t.o === 1) { s.ev.push({ k: 'poof', x: c.x, y: c.y, o: c.o }); return; }
      if (c.o === 1 && t.o > 1) s.mad = 1; const hurt = pw[c.o] / KIND[t.k].def[t.lv]; t.n -= m * hurt; t.pop = Math.max(t.pop, .3); s.ev.push({ k: 'hit', x: c.x, y: c.y, o: c.o, i, n: m * hurt }); if (t.n < 0) { t.n = Math.max(1, Math.floor(-t.n / hurt)); take(s, i, c.o); }
    }
    for (const c of s.cats) {
      if (c.gone || asleep(c.o)) continue; const w = c.w ? by.get(c.w) : null, p = c.st && w ? null : pathOf(s, c), me = c.o === 1 && !s.auto; let hitG = -1;
      if (!p) stand(s, c, w, dt); else {
        c.d += SPEED * (me ? s.mods.speed * (s.nip ? 1.9 : 1) : 1) * pace(s, c.x, c.y, c.dx, c.dy) * (wind ? 1 + wind.x * c.dx + wind.y * c.dy : 1) * dt; c.z = p.jump < 0 ? 1 : Math.max(.12, Math.min(1, Math.abs(c.d - (p.jump + .5) * STEP) / 16)); if (p.pass && p.pass.length) for (const [g, d0, d1] of p.pass) if (c.d >= d0 && c.d <= d1 + 6 && N[g].o !== c.o) { hitG = g; break; }
        const q = at(p, c.d), side = c.z * c.lane * Math.max(0, Math.min(1, Math.min(c.d - 6, p.len - c.d) / 30)); c.x = q.x - q.dy * side; c.y = q.y + q.dx * side; c.dx = q.dx; c.dy = q.dy; }
      if (robo.some(r => Math.hypot(r.x - c.x, r.y - c.y) < ROBO)) { c.gone = 1; s.ev.push({ k: 'sweep', x: c.x, y: c.y, o: c.o }); continue; }
      if (wash.some(w => Math.hypot(w.x - c.x, w.y - c.y) < w.r)) { c.gone = 1; s.ev.push({ k: 'poof', x: c.x, y: c.y, o: c.o }); continue; }
      if (!p) continue;
      if (hitG >= 0) { blow(c, hitG); continue; } // 隘口不是自己的，誰都走不過去，直接打起來
      if (w && w.k !== 'walk') { if (c.d > p.len - (w.k === 'bug' ? RING + 4 : 6)) settle(s, c, w); continue; }
      if (w && c.d > p.len - 26) { relieve(s, c, w, s.nodes[c.b]); [c.a, c.b] = [c.b, c.a]; c.d = 26; continue; }
      if (c.d < p.len - 20) continue; blow(c, c.b);
    }
    s.cats = s.cats.filter(c => !c.gone);
    if (!s.nap || s.auto) for (let o = s.auto ? 1 : 2; o <= 4; o++) { s.think[o] -= dt; if (s.think[o] <= 0) { s.think[o] = (3.4 - 2.75 * s.d) * (.75 + rnd(s) * .5); think(s, o, s.d); } }
    const live = new Set(); N.forEach(n => n.o && live.add(n.o)); s.cats.forEach(c => live.add(c.o)); if (live.size === 1 && live.has(1)) s.over = 1; else if (!live.has(1)) s.over = 2; else if (s.goal) judge(s, dt, asleep);
  }
  // 特別的過關條件：boss 攻下所有戴王冠的箱子；guard 守住王冠箱到時間到；hill 佔住金箱，先集滿秒數的贏；
  // count 同時佔滿幾個箱子的先贏；rush 限時內要全部攻下
  function judge(s, dt, asleep) {
    const g = s.goal, star = s.nodes.filter(n => n.star);
    if (g.k === 'boss') { if (star.every(n => n.o === 1)) s.over = 1; }
    if (g.k === 'guard') { if (star.some(n => n.o !== 1)) s.over = 2; else if (s.t >= g.t) s.over = 1; }
    if (g.k === 'count') { for (let o = 1; o <= 4; o++) if (s.nodes.filter(n => n.o === o).length >= g.n) { s.over = o === 1 ? 1 : 2; return; } }
    if (g.k === 'rush' && s.t >= g.t) s.over = 2;
    if (g.k === 'hill') { for (const n of star) if (n.o && !asleep(n.o)) { s.hold[n.o] += dt; if (s.hold[n.o] >= g.t) { s.over = n.o === 1 ? 1 : 2; return; } } }
  }

  /* ---------- 對手的腦袋 ---------- */
  const GUARD = .5; // 隘口至少留這個比例的人
  // 開場 CALM 秒內對手只搶沒人要的箱子，不會衝你的老家，讓人有時間慢慢佈置
  // 黑森林：隘口擋住的箱子打不到，先不考慮；離敵人多遠要照路走，不能隔著森林算直線；隘口自己要留人守
  const CALM = 40, CALM2 = 75; // 黑森林給久一點，先把腹地蓋起來；你先動手，牠們就不客氣了
  function think(s, o, d) {
    const wood = s.lv.wood, can2 = (i, k) => !wood || i === k || bar(s, o, i, k) < 0;
    const shy = o !== 1 && (wood ? s.t < CALM2 && !s.mad : s.t < CALM) && s.goal?.k !== 'guard';
    const N = s.nodes, inn = N.map(() => ({ me: 0, foe: 0 })); for (const c of s.cats) if (!c.w) c.o === o ? inn[c.b].me += c.m || 1 : inn[c.b].foe += c.m || 1; N.forEach(n => { if (n.out) n.o === o ? inn[n.out.to].me += n.out.left : inn[n.out.to].foe += n.out.left; });
    const mine = N.map((_, i) => i).filter(i => N[i].o === o && !N[i].out); if (!mine.length) return; const pw = power(s, o), spare = i => Math.max(0, N[i].n - (d > .25 ? inn[i].foe : 0) - 1 - (o === 1 ? 0 : d * 5) - (N[i].star ? KIND[N[i].k].soft[N[i].lv] * .4 : 0) - (N[i].gate ? KIND[N[i].k].soft[N[i].lv] * GUARD : 0)), foes = N.map((_, i) => i).filter(i => N[i].o && N[i].o !== o), edge = i => foes.length ? Math.min(...foes.map(j => wood ? route(s, i, j).len : dist(N[i], N[j]))) : 999;
    if (d > .28) for (const i of mine) { const gap = inn[i].foe - N[i].n * KIND[N[i].k].def[N[i].lv] - inn[i].me; if (gap > 0 && gap < (N[i].gate ? 120 : 40)) { const h = mine.filter(j => j !== i && spare(j) > gap + 2 && can2(j, i)).sort((a, b) => dist(N[a], N[i]) - dist(N[b], N[i]))[0]; if (h != null) { send(s, h, i, Math.min(1, (gap + 3) / N[h].n)); return; } } }
    const plans = []; N.forEach((t, k) => {
      if (t.o === o || (shy && t.o === 1)) return; const near = mine.filter(i => can2(i, k)).sort((a, b) => route(s, a, k).eff - route(s, b, k).eff), team = d < .3 ? 1 : d < .6 ? 2 : wood ? 7 : 4, K = KIND[t.k]; let have = 0, need = 0; const use = [];
      for (const i of near.slice(0, team)) { const p = route(s, i, k), L = p.eff; need = ((t.n + (t.o ? K.rate[t.lv] * L / SPEED * .8 : 0)) * K.def[t.lv] / pw) + (d > .35 ? danger(s, i, k, o) + p.robo * 5 : 0) + 3 - inn[k].me; if (spare(i) < 4) continue; use.push(i); have += spare(i); if (have >= need) break; }
      if (need <= 0 || have < need || !use.length) return;
      // 路上會淋到水就先等等
      if (d > .5 && use.some(i => route(s, i, k).wash.some(([w, a, l]) => [0, .5, 1].some(q => sprayAt(w, s.t + a + l * q) === 2)))) return;
      const val = (t.star ? s.goal?.k === 'boss' ? 8 : 40 : 0) + (t.post ? 16 : 0) + (t.gate ? (t.nat === o ? 60 : t.o ? 24 : 12) : 0) + { nest: 22 * K.rate[t.lv], gun: 16, can: 20, fort: 14 }[t.k]; plans.push({ k, use, need, have, v: (val + (t.o ? 9 : 0)) / (need + route(s, use[0], k).eff * .06 + 6) * (1 + (rnd(s) - .5) * (1.1 - d)) });
    });
    const full = i => N[i].n / KIND[N[i].k].soft[N[i].lv], safe = mine.filter(i => !inn[i].foe && !(N[i].busy > 0));
    // 有餘力就升級、改建
    const up = safe.filter(i => can(s, i, 'up') && N[i].n > UPCOST[N[i].lv] + 5 && (full(i) > .8 || edge(i) > 170)); if (up.length && rnd(s) < .25 + d * .4 && s.lv.k > 1) { work(s, up.sort((a, b) => edge(b) - edge(a))[0], 'up'); return; }
    if (d > .4 && safe.length > 3 && rnd(s) < .16) { const cnt = k => mine.filter(i => N[i].k === k).length, nests = safe.filter(i => N[i].k === 'nest' && N[i].n > SWAP + 6 && N[i].lv === 0); if (nests.length > 2) { const k = cnt('gun') < mine.length * .2 ? 'gun' : cnt('can') < mine.length * .2 ? 'can' : null; if (k) { nests.sort((a, b) => edge(a) - edge(b)); work(s, k === 'gun' ? nests[0] : nests[nests.length - 1], k); return; } } }
    const meet = p => { const P = route(s, p.use[0], p.k).pts; let n = 0; for (const c of s.cats) if (c.o !== o) for (let i = 4; i < P.length - 4; i += 5) if (Math.abs(P[i].x - c.x) < 24 && Math.abs(P[i].y - c.y) < 24) { n += c.m || 1; break; } return n; }; // 路上會撞見幾隻敵貓
    if (plans.length) { plans.sort((a, b) => b.v - a.v); let p = plans[0]; if (d > .35) { for (const q of plans.slice(0, 4)) { q.m = meet(q) * .8; if (q.have >= q.need + q.m) { p = q; break; } p = null; } if (!p) return; p.need += p.m; } const share = Math.min(1, p.need * 1.18 / p.have); for (const i of p.use) send(s, i, p.k, Math.min(1, spare(i) * share / N[i].n)); return; }
    const hit = wood ? foes.filter(j => !(shy && N[j].o === 1) && mine.some(i => can2(i, j))) : foes, lot = mine.filter(i => full(i) > .92 && !(N[i].k === 'gun' && edge(i) < 130)); if (lot.length && foes.length && !shy) { const front = mine.slice().sort((a, b) => edge(a) - edge(b))[0], i = lot[Math.floor(rnd(s) * lot.length)]; if (i !== front && full(front) < (wood ? 2.2 : 1.6) && can2(i, front)) send(s, i, front, .7); else if (hit.length) send(s, i, hit.sort((a, b) => N[a].n * KIND[N[a].k].def[N[a].lv] - N[b].n * KIND[N[b].k].def[N[b].lv])[0], .9); }
  }

  /* ---------- 星星：兩條路，取比較好的那條 ---------- */
  // 打得快：par 秒內三顆，1.6 倍內兩顆（守城關看剩下幾個箱子）
  // 蓋得滿：不看時間，看自己的箱子有幾個是最高級。最後那個箱子剛搶到還來不及升，所以容許少一兩個
  //   有時限的關卡（守城、搶金箱、限時）來不及全部升級，標準放寬
  function rank(s) {
    const l = LEVELS[s.lv.k - 1] || s.lv, g = s.goal?.k, t = Math.round(s.t), mine = s.nodes.filter(n => n.o === 1), own = mine.length, top = mine.filter(n => n.lv > 1).length, hurry = g === 'guard' || g === 'hill' || g === 'rush';
    const fast = g === 'guard' ? own >= l.par || t < s.goal.t ? 3 : own >= l.par / 2 ? 2 : 1 : t <= l.par ? 3 : t <= l.par * 1.6 ? 2 : 1;
    const need3 = Math.min(own, Math.max(3, hurry ? Math.ceil(own * .5) : own - Math.max(1, Math.floor(own * .2)))), need2 = Math.min(own, Math.max(2, Math.ceil(own * (hurry ? .25 : .5))));
    const tall = s.lv.k < OPEN.up ? 3 : own < 2 ? 1 : top >= need3 && top > 2 ? 3 : top >= need2 ? 2 : 1;
    return { st: Math.max(fast, tall), fast, tall, own, top, need: tall > 2 ? 0 : tall > 1 ? Math.max(3, need3) : need2, t, par: l.par };
  }

  /* ---------- 六種道具技能：不限次數、沒有冷卻 ---------- */
  const SKILL = {
    call: s => { s.nodes.forEach(n => { if (n.o === 1) { n.n = Math.min(CAP, n.n + Math.max(10, Math.round(n.n * .1))); n.pop = .8; } }); },
    nap:  s => { s.nap = 6; },
    nip:  s => { s.nip = 8; },
    dome: s => { s.dome = 6; },
    ball: (s, x, y) => { s.cats = s.cats.filter(c => { const out = c.o !== 1 && Math.hypot(c.x - x, c.y - y) < 66; if (out) s.ev.push({ k: 'poof', x: c.x, y: c.y, o: c.o }); return !out; }); s.nodes.forEach(n => { if (n.o !== 1 && Math.hypot(n.x - x, n.y - y) < 66) { n.n = Math.max(0, n.n - Math.max(15, n.n * .3)); n.pop = .7; } }); },
    fish: (s, x, y) => { let b = -1, bd = 46; s.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.y - y); if (n.o !== 1 && d < bd) { bd = d; b = i; } }); if (b < 0 || !reach(s, 1, b)) return false; s.nodes[b].n = Math.max(1, s.nodes[b].n); take(s, b, 1); },
  };
  const AIMED = { ball: 1, fish: 1 };
  function skill(s, k, x, y) { if (s.over || SKILL[k](s, x, y) === false) return false; s.used++; s.ev.push({ k: 'skill', id: k, x, y }); return true; }

  /* ---------- 72 關，九個地方，每個地方 8 關 ---------- */
  const ROOMS = ['客廳', '廚房', '陽台', '書房', '浴室', '屋頂', '倉庫', '院子', '巷子'];
  const NAMES = '第一個紙箱,疊高高,水槍,換新裝,開罐頭,繞過茶几,厚紙板,三隻腳,碗櫥下,瓦斯爐旁,洗碗槽,菜籃邊,冰箱縫,三國鼎立,滿地鍋蓋,宵夜時間,曬衣場,花盆陣,水桶邊,午後雷陣雨,鐵窗下,四方幫,颱風前夕,陽台歸我'.split(',');
  // 由 sim.js pick 模擬挑出
  const SEEDS = [591,644,827,945,1128,1194,1351,1430,1600,1783,1836,2045,2111,2242,2334,2478,2596,2818,2897,3093,3185,3277,3460,3578], PARS = [55,60,70,80,80,75,100,95,105,155,110,85,115,140,90,125,110,130,155,115,120,150,110,160];
  // 1.1 版改過的舊關：蓋過上面公式算出來的值
  const TWEAK = {
    13: { news: 'hole', d: .55, par: 105, hole: [[62, 398, 338, 202]], put: 'counter/68/300/136/44 counter/332/300/136/44 bottle/200/372+', map: '200/545:o1 200/55:o2 60/485:n+ 340/480:n+ 130/420:n+ 275/395:c+ 200/300:g1' },
    16: { news: 'hill', d: .62, par: 130, goal: { k: 'hill', t: 40 }, put: 'pot/140/420 basket/262/420 stool/200/215', map: '200/545:o1 60/80:o2 340/80:o3 200/300:n1*=24 70/480:n 330/480:n 200/455:n 75/345:c 325/345:c 100/215:n 300/215:n 200/110:g' },
    20: { news: 'wet', d: .8, par: 145, zone: [{ k: 'wet', x: 105, y: 300, w: 78, h: 52 }, { k: 'wet', x: 295, y: 300, w: 78, h: 52 }] },
    23: { news: 'wind', d: .9, par: 120, wind: { f: .5, p: 11, a: [-90, 0, 90, 180] } },
    24: { d: .88, par: 165, plus: 8 },
  };
  // 第 25 關以後全部手排。d 是對手多聰明，plus 是對手開局多幾隻，par 是三星的秒數（守城關是箱子數）
  const LOOP = (x, y, w, h) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];
  const MORE = [
    // 書房
    { name: '機器人出動', news: 'robo', e: 1, d: .7, plus: 4, par: 120, robo: [{ p: [[36, 300], [364, 300]], v: 70 }], put: 'globe/140/450+ bin/268/440+', map: '200/545:o1 200/55:o2 65/490:n+ 335/490:n+ 200/420:n+ 70/375:g+ 330/375:n+' },
    { name: '書架迷宮', e: 1, d: .78, plus: 8, par: 105, put: 'shelf/135/392/270/34+', map: '200/545:o1 200/55:o2 70/470:n+ 330/500:n+ 70/548:c+ 200/300:f1 75/300:n+' },
    { name: '抽屜密道', e: 1, d: .86, plus: 6, par: 105, hole: [[66, 392, 334, 208], [334, 392, 66, 208]], put: 'desk/70/300/140/46 shelf/200/300/120/36 desk/330/300/140/46', map: '200/545:o1 200/55:o2 60/480:n+ 340/480:n+ 200/455:c+ 130/400:g+ 270/400:n+' },
    { name: '大王的書桌', news: 'boss', e: 1, d: .82, plus: 4, par: 240, goal: { k: 'boss' }, put: 'desk/200/215 lamp/60/250 globe/340/250', map: '200/545:o1 80/520:o1 320/520:o1 200/75:o2f2*=45 100/140:o2g1=24 300/140:o2g1=24 50/60:o2=20 350/60:o2=20 60/400:n 340/400:n 200/420:c1 130/310:n 270/310:n' },
    { name: '檯燈下', e: 2, d: .86, plus: 14, par: 115, goal: { k: 'hill', t: 45 }, robo: [{ p: LOOP(200, 300, 72, 66), v: 62, loop: 1 }], put: 'books/60/300 books/340/300', map: '200/545:o1 60/70:o2 340/70:o3 200/300:f*=22 60/490:n 340/490:n 90/400:n 310/400:n 200/440:g 90/200:n 310/200:n 200/70:c 200/170:g' },
    { name: '兩台機器人', e: 2, d: .6, par: 100, robo: [{ p: [[130, 90], [130, 510]], v: 85 }, { p: [[270, 90], [270, 510]], v: 85, at: 1 }], put: 'bin/200/240 globe/200/360', map: '200/550:o1 60/70:o2 340/70:o3 60/480:n 340/480:n 200/440:n 60/360:c 340/360:c 200/300:f1 60/235:n 340/235:n 200/165:n 200/60:g' },
    { name: '貓窩荒', e: 1, d: .86, plus: 12, par: 145, put: 'shelf/90/400+ lamp/330/400+', map: '200/545:o1 200/55:o2 200/300:n1=26 80/300:n=18 320/300:n=18 60/500:c+ 340/500:g+ 200/425:f+' },
    { name: '書房歸我', e: 3, d: .8, plus: 8, par: 120, robo: [{ p: LOOP(200, 300, 50, 118), v: 80, loop: 1 }], hole: [[62, 300, 338, 300]], put: 'globe/200/372 globe/200/228', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/545:c 200/55:c 60/425:n+ 340/425:n+ 200/300:f1 115/360:g+ 285/360:n+ 200/455:n+' },
    // 浴室
    { name: '滑滑地板', news: 'soap', e: 1, d: .82, plus: 10, par: 105, zone: [{ k: 'soap', x: 95, y: 300, w: 48, h: 150 }, { k: 'soap', x: 305, y: 300, w: 48, h: 150 }], put: 'tub/200/372 tub/200/228', map: '200/545:o1 200/55:o2 60/500:n+ 340/500:n+ 200/460:c+ 95/400:n+ 305/400:n+ 200/300:g1' },
    { name: '守住浴缸', news: 'guard', e: 2, d: .93, plus: 26, par: 8, goal: { k: 'guard', t: 75 }, put: 'duck/200/390 duck/200/200 basin/60/400 basin/340/200', map: '200/300:o1f1*=30 110/330:o1=14 290/270:o1=14 60/65:o2 340/535:o3 200/65:n 200/535:n 60/535:n 340/65:n 60/210:o2=16 340/390:o3=16 130/470:g 270/130:g' },
    { name: '淹水了', e: 1, d: .82, plus: 12, par: 160, zone: [{ k: 'wet', x: 200, y: 300, w: 172, h: 62 }], put: 'towels/60/440+ washer/330/435+', map: '200/545:o1 200/55:o2 60/520:n+ 340/520:n+ 200/430:n+ 110/335:n+ 290/335:n+ 200/300:c1' },
    { name: '洗衣機巷', e: 1, d: .7, par: 75, zone: [{ k: 'soap', x: 88, y: 300, w: 30, h: 120 }, { k: 'soap', x: 312, y: 300, w: 30, h: 120 }, { k: 'wet', x: 200, y: 300, w: 36, h: 90 }], put: 'washer/142/335/44/70 washer/142/265/44/70 washer/258/335/44/70 washer/258/265/44/70', map: '200/550:o1 200/50:o2 60/480:n+ 340/480:n+ 135/435:c+ 265/435:n+ 48/300:g1 352/300:g1 200/470:n+' },
    { name: '水管密道', e: 2, d: .82, plus: 6, par: 60, hole: [[60, 440, 340, 150], [340, 440, 60, 150]], zone: [{ k: 'wet', x: 200, y: 300, w: 150, h: 46 }], put: 'tub/105/375 tub/295/375 basin/200/215', map: '200/550:o1 60/65:o2 340/65:o3 70/510:n 330/510:n 200/400:g 60/300:n 340/300:n 200/300:c1 90/215:n 270/170:n 200/60:n 200/465:n' },
    { name: '香皂賽跑', e: 2, d: .86, plus: 12, par: 80, goal: { k: 'hill', t: 60 }, zone: [{ k: 'soap', x: 200, y: 425, w: 36, h: 82 }, { k: 'soap', x: 110, y: 172, w: 62, h: 52 }, { k: 'soap', x: 290, y: 172, w: 62, h: 52 }, { k: 'wet', x: 70, y: 340, w: 50, h: 44 }, { k: 'wet', x: 330, y: 340, w: 50, h: 44 }], put: 'towels/130/400 towels/270/400', map: '200/550:o1 60/66:o2 340/66:o3 200/270:n1*=30 70/500:n 330/500:n 60/420:c 340/420:c 60/255:n 340/255:n 200/150:g 200/60:n' },
    { name: '水槍大戰', e: 1, d: .82, plus: 5, par: 125, zone: [{ k: 'soap', x: 200, y: 300, w: 44, h: 90 }], put: 'washer/75/300 washer/325/300', map: '200/545:o1 200/55:o2 65/540:o1c 335/60:o2c 90/440:g+ 310/440:g+ 200/430:g1+ 140/355:n+ 260/355:n+ 335/530:g+' },
    { name: '浴室歸我', e: 2, d: .95, plus: 26, par: 195, goal: { k: 'boss' }, hole: [[60, 330, 340, 330]], zone: [{ k: 'soap', x: 200, y: 420, w: 34, h: 70 }, { k: 'wet', x: 200, y: 215, w: 120, h: 40 }], put: 'tub/120/395 tub/280/395 towels/200/140', map: '200/545:o1 90/530:c 310/530:n 75/75:o2f1*=50 325/75:o3f1*=50 200/70:n1 65/165:o2g=20 335/165:o3g=20 60/255:n 340/255:n 200/300:g1 130/310:n 270/310:n 60/460:n 340/460:n' },
    // 屋頂
    { name: '起風了', e: 1, d: .86, par: 80, wind: { f: .6, p: 10, a: [-90, 90] }, put: 'tank/200/300 ac/90/400+', map: '200/545:o1 200/55:o2 60/480:n+ 340/490:n+ 200/440:n+ 290/405:g+ 70/330:n+ 320/335:c+' },
    { name: '隔壁屋頂', e: 2, d: .72, plus: 3, par: 100, hole: [[350, 372, 50, 228]], put: 'solar/112/300/224/44 solar/352/300/96/44', map: '200/545:o1 60/70:o2 340/70:o3 70/500:n 330/500:n 200/440:n 80/390:c 268/385:g 140/215:n 268/215:g 340/205:n 200/120:n 60/165:n' },
    { name: '以少擊多', e: 1, d: .54, par: 200, put: 'dish/90/390 dish/310/390 tank/200/220', map: '200/545:o1n2=45 200/60:o2=12 70/70:o2=10 330/70:o2=10 70/200:o2=10 330/200:o2=10 200/140:c 130/295:o2g=10 270/295:o2g=10 60/470:n 340/470:n 200/400:n' },
    { name: '水塔守夜', e: 3, d: .86, plus: 12, par: 7, goal: { k: 'guard', t: 90 }, wind: { f: .45, p: 12, a: [90, -90] }, put: 'tank/200/400 ac/90/300 ac/310/300', map: '200/500:o1f1*=34 90/470:n 310/470:n 60/65:o2 200/60:o3 340/65:o4 200/300:g 70/375:n 330/375:n 60/200:o2=14 340/200:o4=14 200/190:o3=14 130/550:n 270/550:n' },
    { name: '四面楚歌', e: 3, d: .86, plus: 12, par: 80, put: 'ac/200/380 ac/200/225 plant/75/300 plant/325/300', map: '200/300:o1n1=30 200/60:o2 60/540:o3 340/540:o4 120/250:n 280/250:n 130/375:n 270/375:n 65/180:c 335/180:c 60/420:g 340/420:g 200/470:n 200/150:f 80/75:n 320/75:n 200/550:n' },
    { name: '跨年煙火', e: 3, d: .78, plus: 6, par: 115, goal: { k: 'hill', t: 45 }, wind: { f: .45, p: 10, a: [0, 180] }, put: 'dish/135/300 dish/265/300', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/300:f1*=26 200/430:n+ 60/420:n+ 340/420:n+ 60/300:g 340/300:g 200/545:c+ 125/375:n+' },
    { name: '大王集合', e: 3, d: .94, plus: 6, par: 220, goal: { k: 'boss' }, put: 'solar/200/215 tank/60/330 tank/340/330', map: '200/545:o1n1=24 90/530:n 310/530:c 200/65:o2f1*=45 60/90:o3n1*=36 340/90:o4n1*=36 125/150:n 275/150:n 60/215:g 340/215:g 130/300:n 270/300:n 200/340:g1 70/430:n 330/430:n 200/440:n' },
    { name: '整棟歸我', e: 3, d: .81, plus: 6, par: 130, wind: { f: .4, p: 12, a: [-90, 0, 90, 180] }, hole: [[60, 300, 340, 300]], robo: [{ p: LOOP(200, 300, 56, 62), v: 75, loop: 1 }], put: 'solar/200/420 solar/200/180', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/300:n2=40 200/480:g+ 55/420:n+ 345/420:n+ 115/455:n+ 285/465:n+ 200/550:c+ 110/360:n+' },
    // 倉庫
    { name: '輸送帶', news: 'belt', e: 1, d: .78, plus: 5, zone: [{ k: 'belt', x: 85, y: 300, w: 30, h: 120, a: -90 }, { k: 'belt', x: 315, y: 300, w: 30, h: 120, a: 90 }], put: 'rack/200/372 rack/200/228', map: '200/545:o1 200/55:o2 60/500:n+ 340/500:n+ 200/455:n+ 135/428:g+ 200/300:c1 85/300:n+' },
    { name: '快遞到了', news: 'gift', e: 1, d: .56, gift: { p: 15, n: 14 }, put: 'pallet/130/365+ cone/330/250+', map: '200/545:o1 200/55:o2 200/300:n1! 60/490:n 340/110:o2=16 340/490:n+ 200/430:g+ 60/300:n 340/300:n 290/400:c+' },
    { name: '貨架走道', e: 2, d: .72, plus: 2, zone: [{ k: 'belt', x: 200, y: 300, w: 28, h: 100, a: 90 }], put: 'rack/128/300/36/210 rack/272/300/36/210', map: '200/545:o1 60/65:o2 340/65:o3 60/480:n 340/480:n 200/455:n 50/300:n 350/300:n 130/455:c 270/455:c 200/160:g1 130/150:n 270/150:n 200/60:n' },
    { name: '先搶十箱', news: 'count', e: 2, d: .74, plus: 3, goal: { k: 'count', n: 10 }, gift: { p: 15, n: 12 }, put: 'drum/200/365 drum/200/235', map: '200/545:o1 60/65:o2 340/65:o3 90/300:n! 310/300:n! 200/300:f1 60/480:n 340/480:n 200/440:n 60/390:c 340/390:c 130/210:n 270/210:n 60/190:n 340/190:n 200/150:g 200/60:n' },
    { name: '倒著走', e: 1, d: .83, plus: 10, zone: [{ k: 'belt', x: 200, y: 335, w: 110, h: 45, a: 90 }], hole: [[50, 420, 50, 190]], put: 'forklift/335/335 cone/55/335', map: '200/545:o1 200/60:o2 60/495:n 340/495:n 200/445:n 130/430:n 280/430:g 130/240:n 270/240:g 200/200:n 340/210:c 60/120:n 340/110:n' },
    { name: '夜班機器人', e: 2, d: .6, robo: [{ p: [[36, 372], [364, 372]], v: 90 }, { p: [[36, 228], [364, 228]], v: 90, at: 1 }], put: 'pallet/60/300 pallet/340/300', map: '200/545:o1 60/65:o2 340/65:o3 60/490:n 340/490:n 200/450:n 125/425:g 275/425:n 135/300:n 265/300:n 200/300:c1 100/170:n 300/170:n 200/170:g 200/60:n' },
    { name: '守住貨車', e: 3, d: .88, plus: 12, par: 7, goal: { k: 'guard', t: 90 }, zone: [{ k: 'belt', x: 110, y: 290, w: 28, h: 90, a: 90 }, { k: 'belt', x: 290, y: 290, w: 28, h: 90, a: 90 }], gift: { p: 18, n: 12 }, put: 'rack/200/300 drum/60/400 drum/340/400', map: '200/510:o1f1*=34 200/420:n! 90/480:n 310/480:n 60/65:o2 200/60:o3 340/65:o4 110/160:o2=14 290/160:o4=14 200/200:o3=14 50/250:n 350/250:n 130/556:n 270/556:n' },
    { name: '倉庫歸我', e: 2, d: .92, plus: 16, goal: { k: 'boss' }, zone: [{ k: 'belt', x: 70, y: 330, w: 28, h: 100, a: -90 }, { k: 'belt', x: 330, y: 330, w: 28, h: 100, a: 90 }], gift: { p: 18, n: 8 }, put: 'rack/200/215/80/40 forklift/200/400', map: '200/545:o1 90/530:c 310/530:n 75/75:o2f1*=50 325/75:o3f1*=50 200/70:n1 70/170:o2g=20 330/170:o3g=20 200/300:n1! 135/330:n 265/330:n 130/250:g 270/250:g 130/455:n 270/455:n' },
    // 院子
    { name: '灑水器', news: 'spray', e: 1, d: .54, spray: [{ x: 200, y: 300, r: 72, p: 9, on: 2.5 }], put: 'hedge/70/355+ shroom/335/405+', map: '200/545:o1 200/55:o2 60/480:n 340/120:o2=16 340/480:n+ 200/440:n+ 120/400:g+ 270/420:c+ 200/300:n1=26' },
    { name: '池塘小橋', e: 1, d: .57, spray: [{ x: 200, y: 300, r: 46, p: 9, on: 2.2 }], put: 'pond/72/300/144/100 pond/328/300/144/100', map: '200/545:o1 200/55:o2 60/490:n 340/110:o2=16 340/490:n+ 200/460:g+ 120/420:n+ 280/420:n+ 330/552:c+' },
    { name: '輪流灑水', e: 2, d: .74, plus: 2, spray: [{ x: 110, y: 300, r: 74, p: 10, on: 4 }, { x: 290, y: 300, r: 74, p: 10, on: 4, at: 5 }], put: 'can/200/360 can/200/240', map: '200/545:o1 60/65:o2 340/65:o3 60/480:n 340/480:n 200/440:n 110/300:n1 290/300:n1 60/410:c 340/410:c 130/170:n 270/170:n 200/170:g 200/60:n' },
    { name: '天黑以前', news: 'rush', e: 1, d: .8, plus: 8, goal: { k: 'rush', t: 180 }, put: 'hedge/110/360 hedge/290/360 doghouse/200/250', map: '200/545:o1 60/530:o1 200/60:o2=20 60/75:o2=16 340/75:o2=16 200/420:n 60/440:n 340/440:n 340/530:n 100/290:g 300/290:g 60/200:n 340/200:n 200/160:f' },
    { name: '樹籬迷宮', e: 1, d: .93, plus: 16, spray: [{ x: 200, y: 300, r: 50, p: 8, on: 3 }], put: 'hedge/132/220/30/250 hedge/268/380/30/250', map: '200/545:o1 200/55:o2 60/500:n+ 335/540:c+ 60/390:n+ 60/280:g+ 200/420:n+ 335/440:n+ 200/300:f1' },
    { name: '中間開花', e: 3, d: .8, plus: 8, goal: { k: 'count', n: 10 }, spray: [{ x: 200, y: 430, r: 60, p: 10, on: 3 }, { x: 200, y: 170, r: 60, p: 10, on: 3, at: 5 }], put: 'shroom/120/300 shroom/280/300', map: '200/300:o1n1=26 200/60:o2 60/540:o3 340/540:o4 200/430:n1 200/170:n1 60/230:n 340/230:n 60/370:n 340/370:n 125/225:n 275/225:n 125/375:n 275/375:n 60/130:c 340/130:c 60/455:g 340/455:g 200/550:n' },
    { name: '風吹水花', e: 2, d: .66, goal: { k: 'hill', t: 50 }, wind: { f: .5, p: 9, a: [90, -90] }, spray: [{ x: 200, y: 280, r: 80, p: 10, on: 3 }], put: 'can/60/350 can/340/350', map: '200/550:o1 60/70:o2 340/70:o3 200/280:n1*=28 70/490:n 330/490:n 200/430:n 110/400:c 290/400:c 60/250:n 340/250:n 120/170:n 280/170:n 200/110:g' },
    { name: '院子歸我', e: 3, d: .77, plus: 5, hole: [[60, 300, 340, 300]], spray: [{ x: 200, y: 400, r: 62, p: 10, on: 3 }, { x: 200, y: 200, r: 62, p: 10, on: 3, at: 5 }], put: 'pond/200/300/90/60', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/400:n1 200/200:n1 60/420:n+ 340/420:n+ 120/345:g+ 280/345:n+ 200/500:n+ 125/450:c+' },
    // 巷子
    { name: '停電了', news: 'dark', e: 1, d: .58, dark: 1, put: 'stall/110/370+ lantern/310/370+', map: '200/545:o1 200/55:o2 60/480:n 340/120:o2=16 340/480:n+ 200/440:n+ 60/300:n 340/300:n 200/300:c1 270/420:g+' },
    { name: '攤位之間', e: 2, d: .72, plus: 2, dark: 1, put: 'stall/75/300/120/50 stall/200/300/90/50 stall/325/300/120/50', hole: [[60, 385, 60, 215], [340, 385, 340, 215]], map: '200/545:o1 60/70:o2 340/70:o3 60/480:n 340/480:n 200/450:n 130/390:g 270/390:n 200/375:n 200/225:g 130/210:n 270/210:n 200/140:n 60/145:c' },
    { name: '收攤以前', e: 1, d: .92, plus: 16, goal: { k: 'rush', t: 150 }, gift: { p: 15, n: 12 }, put: 'stall/110/380 stall/290/380 gas/200/240', map: '200/545:o1 200/60:o2 60/500:n 340/500:n 200/450:n 200/320:n! 60/300:n 340/300:n 120/280:g 280/280:g 60/190:n 340/190:n 130/140:c 270/140:n' },
    { name: '搶宵夜攤', e: 3, d: .74, plus: 3, goal: { k: 'hill', t: 45 }, dark: 1, robo: [{ p: LOOP(200, 300, 78, 70), v: 80, loop: 1 }], put: 'lantern/50/300 lantern/350/300', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/300:f1*=28 200/420:n+ 60/420:n+ 340/420:n+ 200/545:c+ 125/455:g+ 275/455:n+' },
    { name: '兩條密道', e: 2, d: .74, plus: 2, hole: [[60, 400, 340, 60], [340, 400, 60, 60]], put: 'stall/85/330/170/46 stall/315/330/170/46', map: '200/550:o1 130/70:o2 270/70:o3 60/480:n 340/480:n 130/420:n 270/420:n 200/440:g 200/330:f1 60/250:n 340/250:n 200/240:c 130/190:n 270/190:n 200/145:n' },
    { name: '兩邊都要守', e: 2, d: 1, plus: 28, par: 7, goal: { k: 'guard', t: 80 }, gift: { p: 16, n: 12 }, put: 'scooter/200/400 scooter/200/200', map: '95/300:o1f1*=28 305/300:o1f1*=28 200/300:n1! 200/60:o2 200/540:o3 60/65:n 340/65:n 60/535:n 340/535:n 60/180:o2=14 340/420:o3=14 340/180:n 60/420:n 130/130:g 270/470:g' },
    { name: '巷口大王', e: 3, d: .68, goal: { k: 'boss' }, dark: 1, put: 'stall/200/215 scooter/60/330 scooter/340/330', map: '200/545:o1n1=24 90/530:c 310/530:n 200/65:o2f1*=45 60/90:o3n1*=36 340/90:o4n1*=36 125/150:n 275/150:n 60/215:g 340/215:g 130/300:n 270/300:n 200/320:g1 70/430:n 330/430:n 200/430:n' },
    { name: '整條巷子', e: 3, d: .77, plus: 5, wind: { f: .4, p: 12, a: [-90, 0, 90, 180] }, gift: { p: 15, n: 14 }, zone: [{ k: 'belt', x: 60, y: 300, w: 24, h: 60, a: -90 }, { k: 'belt', x: 340, y: 300, w: 24, h: 60, a: 90 }], robo: [{ p: LOOP(200, 300, 62, 62), v: 80, loop: 1 }], spray: [{ x: 200, y: 460, r: 48, p: 10, on: 3 }, { x: 200, y: 140, r: 48, p: 10, on: 3, at: 5 }], put: 'stall/200/400/80/40 stall/200/200/80/40', map: '70/535:o1 330/66:o2 70/66:o3 330/535:o4 200/300:n1!=30 200/475:g+ 55/420:n+ 345/420:n+ 120/440:n+ 280/440:n+ 200/550:c+ 105/350:n+' },
  ];
  // 由 sim.js 試玩調出來的難度，每關 [對手多聰明, 對手開局多幾隻, 三星秒數或箱子數]
  const TUNE = [
    [.12, 0, 55], [.15, 0, 60], [.19, 0, 90], [.22, 0, 80], [.26, 0, 95], [.3, 0, 145], [.33, 0, 100], [.37, 0, 105],
    [.57, 0, 145], [.44, 2, 220], [.55, 1, 115], [.49, 2, 225], [.51, 0, 160], [.89, 13, 140], [.55, 4, 295], [.63, 2, 130],
    [.75, 7, 280], [.75, 7, 150], [.51, 0, 155], [.86, 12, 150], [.86, 12, 145], [.86, 12, 150], [.92, 14, 120], [.87, 17, 165],
    [.75, 7, 175], [.51, 0, 105], [.81, 12, 180], [.83, 10, 240], [.86, 12, 120], [.78, 8, 130], [.72, 6, 145], [.92, 14, 120],
    [.83, 10, 105], [.98, 17, 8], [.83, 10, 160], [.69, 4, 250], [.98, 17, 95], [.75, 7, 110], [.75, 7, 125], [1, 26, 270],
    [.78, 8, 150], [.75, 7, 105], [.63, 2, 200], [1, 26, 7], [.86, 12, 85], [.75, 7, 115], [1, 26, 220], [.81, 12, 130],
    [.75, 7, 190], [.51, 0, 75], [.86, 12, 110], [.98, 17, 85], [.75, 7, 175], [.86, 12, 155], [1, 26, 7], [.51, 0, 185],
    [.78, 8, 185], [.75, 7, 210], [.98, 17, 160], [.51, 0, 120], [.51, 0, 80], [.87, 14, 75], [.92, 14, 105], [.78, 8, 145],
    [.75, 7, 165], [.8, 9, 90], [.75, 7, 70], [.75, 7, 105], [.8, 9, 70], [.86, 12, 7], [.51, 0, 125], [.75, 7, 155],
  ];
  const tune = k => TUNE[k - 1] ? { d: TUNE[k - 1][0], plus: TUNE[k - 1][1], par: TUNE[k - 1][2] } : {};
  const LEVELS = NAMES.map((name, i) => { const k = i + 1, e = [1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 3, 2, 3][i], mix = ['nest', 'nest', 'gun'].slice(k < 3 ? 0 : 2, 3).filter(q => k >= 3 || q === 'nest').concat(k >= 5 ? ['can'] : [], k >= 7 ? ['fort'] : []);
    return { k, name, room: Math.floor(i / 8), e, n: Math.min(15, [4, 5, 6, 7, 7, 8, 8, 9][i] || 8 + Math.floor(k / 5) + e), o: k < 3 ? 0 : k < 6 ? 2 : 3 + (k % 3), d: Math.min(1, .05 + k * .042 - (e - 1) * .05), mix, seed: SEEDS[i], par: PARS[i], ...TWEAK[k], ...tune(k) }; })
    .concat(MORE.map((l, i) => ({ k: 25 + i, room: 3 + Math.floor(i / 8), seed: 5000 + i, par: 100, ...l, ...tune(25 + i) })));
  /* ---------- 黑森林：每國一塊腹地，四周是走不過去的樹，只有一個隘口 ---------- */
  // 每國：老家、兩座以上的箱子、一座隘口（厚紙堡）。隘口在誰手上，誰的貓才過得去
  // 種類寫 ? 的是中間沒人要的箱子，每一局隨機；整張地圖也會隨機左右翻面
  const FOREST = [
    { name: '兩國對峙', say: '一個對手，一人半邊森林，每國 6 座', e: 1, d: [.43, .65, .77], par: 270,
      map: '200/540:o1n1 70/520:o1n 330/520:o1n 135/450:o1n 265/450:o1n 95/378:o1f1#=24 200/60:o2n1 330/80:o2n 70/80:o2n 265/150:o2n 135/150:o2n 305/222:o2f1#=24 45/300:?+ 122/300:?+ 200/300:c1',
      put: 'wood/123/222/286/30 wood/394/222/100/30 wood/277/378/286/30 wood/6/378/100/30' },
    { name: '三國林道', say: '兩個對手，三塊腹地，每國 4 座', e: 2, d: [.5, .72, .82], par: 320,
      map: '200/545:o1n1 148/466:o1n 252/466:o1n 200/385:o1f1#=24 91/62:o2n1 45/143:o2n 137/143:o2n 91/222:o2f1#=24 309/62:o3n1 355/143:o3n 263/143:o3n 309/222:o3f1#=24 40/300:? 360/300:? 200/300:c1 40/380:? 360/380:?',
      put: 'wood/200/-31/44/536 wood/16/222/72/30 wood/200/222/140/30 wood/384/222/72/30 wood/38/662/132/474 wood/362/662/132/474 wood/90/410/28/90 wood/310/410/28/90 wood/132/385/58/30 wood/268/385/58/30' },
    { name: '四國黑森林', say: '三個對手，四塊腹地，每國 4 座', e: 3, d: [.54, .76, .86], par: 360,
      map: '91/538:o1n1 45/457:o1n 137/457:o1n 91/378:o1f1#=24 91/62:o2n1 45/143:o2n 137/143:o2n 91/222:o2f1#=24 309/62:o3n1 355/143:o3n 263/143:o3n 309/222:o3f1#=24 309/538:o4n1 355/457:o4n 263/457:o4n 309/378:o4f1#=24 40/300:?+ 200/300:c1',
      put: 'wood/200/-31/44/536 wood/16/222/72/30 wood/200/222/140/30 wood/384/222/72/30 wood/200/631/44/536 wood/16/378/72/30 wood/200/378/140/30 wood/384/378/72/30 wood/120/300/28/26 wood/280/300/28/26' },
  ];
  // 三種難度：[名字, 開局多幾隻]，對手多聰明寫在每張地圖的 d。只有一個對手時牠會專心打你，降一點；三個對手會互打，加一點
  const HARD = [['輕鬆', 0], ['普通', 4], ['兇猛', 6]];
  function forest(i, seed, flip, hard = 1) { // 做出一局的關卡資料，存檔時整份跟著存
    const f = FOREST[i]; let q = seed >>> 0; const R = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296; R(); flip = flip ?? (R() < .5 ? 1 : 0);
    const turn = x => x.replace(/(^| )(\d+)\//g, (_, a, n) => a + (W - n) + '/'), kinds = ['n', 'n', 'g', 'n1', 'c'];
    const map = f.map.replace(/\?/g, () => kinds[Math.floor(R() * kinds.length)]);
    return { k: 98, wood: i + 1, flip, name: f.name + '・' + HARD[hard][0], room: 9, e: f.e, hard, d: f.d[hard], plus: HARD[hard][1], par: f.par, seed: seed | 0, news: 'gate', map: flip ? turn(map) : map, put: flip ? f.put.replace(/(^| )wood\/(\d+)\//g, (_, a, n) => a + 'wood/' + (W - n) + '/') : f.put };
  }

  // 第一次遇到新東西時的說明；1 到 8 關照關卡編號，其他照關卡的 news
  const NEWS = {
    1: ['第一個紙箱', '按住橘色紙箱，拖到另一個再放開，貓就會衝過去。對方數字歸零，箱子就是你的。'],
    2: ['紙箱可以疊高', '點一下自己的箱子，再按「升級」。會用掉幾隻貓，但之後生得更快，也更難被攻下。'],
    3: ['小心水槍塔', '貓怕水。走進敵方水槍的圈圈就會被噴回家，先繞開，或一次衝多一點。'],
    4: ['紙箱可以改建', '點自己的箱子，花 10 隻貓改成水槍塔，擺在路口最好用。'],
    5: ['罐頭站', '每有一個罐頭站，全幫的力氣都會變大，放在後方慢慢吃。'],
    6: ['家具會擋路', '貓會自己繞過去，拖曳時的虛線就是牠們要走的路。'],
    7: ['厚紙堡', '紙板加厚，攻它要多帶一倍的貓。自己守要道也很好用。'],
    8: ['兩個貓幫', '牠們也會互相搶。等牠們打累了再出手。'],
    hole: ['貓洞', '兩個洞是通的。從一邊鑽進去，馬上從另一邊出來，比較近的時候貓會自己鑽。'],
    hill: ['搶金箱', '不用攻下全部的箱子。佔住金箱，先集滿秒數的貓幫就贏，被搶走也不會歸零。'],
    wet: ['地上積水', '貓怕水，走過水窪只剩一半速度。能繞就繞，也別在水裡被水槍噴到。'],
    wind: ['起風了', '順風跑得快，逆風跑得慢。看左上角的箭頭，等風向對了再出兵。'],
    robo: ['掃地機器人', '它沿著虛線來回走，碰到誰就把誰掃走。等它走遠了再過去。'],
    boss: ['擒賊先擒王', '攻下所有戴王冠的箱子就過關，其他箱子不用管。'],
    soap: ['肥皂泡泡', '地板滑滑的，貓跑起來快將近一倍。對手也一樣快。'],
    belt: ['輸送帶', '順著箭頭走快很多，逆著走就慢吞吞。看清楚方向再出兵。'],
    gift: ['快遞到了', '有快遞標記的箱子，每隔一陣子就會送一批貓來，誰佔住就送給誰。'],
    count: ['先搶先贏', '不用全部攻下。先同時佔滿指定數量的箱子就贏，對手也在搶。'],
    spray: ['灑水器', '時間到就噴水，圈圈裡的貓全部跑光，不分敵我。水停了再過去。'],
    rush: ['限時收工', '時間歸零以前，把箱子全部攻下來。動作要快。'],
    dark: ['停電了', '看不清楚遠處的箱子有幾隻貓。佔住附近的箱子，周圍就會亮起來。'],
    clash: ['路上會打起來', '不同幫的貓在路上碰到會一隻換一隻，互相抵消。罐頭站和貓草加的力氣也算。'],
jobs: ['讓箱子自己做事', '點自己的箱子，上排會換成巡邏、守線、騷擾、補給。派好就會一直做，直到你按停止。右上角可以切到「停」，慢慢想再下令。'],
    gate: ['先破隘口', '腹地四周都是走不過去的森林，只有隘口能進出。隘口在誰手上，誰的貓才過得去，先攻下隘口才打得到裡面。'],
    guard: ['守到時間到', '戴王冠的箱子是你的。撐到時間歸零就過關，被搶走就輸了。'],
  };
  return { W, H, STEP, CAP, CALM, PERK, KIND, ROBO, mend, roboAt, windAt, UPCOST, SWAP, OPEN, PROPS, ROOMS, LEVELS, NEWS, AIMED, rank, CROWD, JOBS, KEEP, SLOW, slowed, job, canJob, endJob, jobOf, jobSize, slots, post, sprayAt, create, step, send, can, work, skill, think, route, at, danger, power, dist, bar, barOn, reach, stuck, map, FOREST, HARD, forest };
})();
if (typeof module !== 'undefined') module.exports = Cats;
