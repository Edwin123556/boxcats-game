// 紙箱貓幫：所有圖都用程式畫，沒有外部圖檔
const Art = (() => {
  const INK = '#2a2a45', GANG = ['#8f8576', '#ff7d1f', '#2f73e0', '#c23a8f', '#1f9a6b'], FUR = [null, ['#ff9f47', '#d96a1a', '#fff0d8'], ['#7f9cc6', '#4d6a99', '#e9f0f8'], ['#4a4258', '#2c2638', '#8d83a0'], ['#fffaf0', '#dccfb8', '#ffffff']];
  const K = '#d9a869', KD = '#b9834a', KL = '#ecc48c', TAPE = '#f6e3bd';
  const el = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const line = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const curve = (g, a, b, c, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); };
  const at = (g, x, y, m, fn, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(m, m); fn(g); g.restore(); };

  /* ---------- 行軍的小貓，面向右，原點在腳底 ---------- */
  function cat(g, o, f = 0) {
    const [c, d, l] = FUR[o], s = Math.sin(f * 1.571), hop = Math.abs(s) * 1.1;
    for (const [x, m] of [[-4, s], [-2, -s], [3, -s], [5, s]]) line(g, [[x, -3 - hop], [x + m * 2, 0]], x < 0 === m > 0 ? c : d, 2);
    curve(g, [-5.6, -6 - hop], [-10, -7 - hop], [-9.6 + s, -13 - hop], c, 2.2); el(g, 0, -5.4 - hop, 6.8, 3.8, c); el(g, 1, -3.6 - hop, 4, 1.7, l);
    if (o < 3) for (const x of [-3.4, -.6, 2.2]) line(g, [[x, -9 - hop], [x + .3, -6.8 - hop]], d, 1.2);
    poly(g, [[3, -12 - hop], [3.6, -16.4 - hop], [6.4, -13.4 - hop]], c); poly(g, [[7.4, -13.6 - hop], [10.4, -16 - hop], [10.4, -11.6 - hop]], c); el(g, 6.8, -10 - hop, 4.6, 4.2, c); el(g, 8.6, -8.6 - hop, 2.4, 1.7, l);
    el(g, 6.2, -10.6 - hop, .85, 1.1, o === 3 ? '#ffe27a' : INK); el(g, 9.4, -10.6 - hop, .85, 1.1, o === 3 ? '#ffe27a' : INK); el(g, 8.7, -9.2 - hop, .6, .45, '#e8607a');
    line(g, [[3.2, -6.6 - hop], [7, -5.6 - hop]], GANG[o], 2.4); poly(g, [[3.4, -6 - hop], [-.6, -4.6 - hop + s], [1.4, -7.4 - hop]], GANG[o]);
  }
  function outlined(g, w, h, m, fn, t = .8) { // 先畫剪影再描一圈
    const c = document.createElement('canvas'); c.width = Math.ceil(w * m); c.height = Math.ceil(h * m); const q = c.getContext('2d'); q.scale(m, m); q.translate(w / 2, h - 3); fn(q); const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const z = d.getContext('2d'); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = INK; z.fillRect(0, 0, d.width, d.height);
    for (let i = 0; i < 10; i++) g.drawImage(d, -w / 2 + Math.cos(i * .628) * t, -h + 3 + Math.sin(i * .628) * t, w, h); g.drawImage(c, -w / 2, -h + 3, w, h);
  }
  // 從箱子探頭的貓臉，原點在下巴
  function face(g, o, m = 1, nap = false) {
    const [c, d, l] = FUR[o]; g.save(); g.scale(m, m); for (const q of [-1, 1]) { poly(g, [[q * 9.4, -7], [q * 8.6, -18], [q * 1.8, -12.6]], c); poly(g, [[q * 8, -9], [q * 7.6, -15], [q * 3.6, -11.6]], '#ff9db0'); }
    el(g, 0, -7, 10.6, 8.4, c); if (o < 3) { for (const x of [-2.6, 0, 2.6]) line(g, [[x, -15], [x * .8, -12]], d, 1.3); for (const q of [-1, 1]) line(g, [[q * 10, -7], [q * 7.4, -6.6]], d, 1.2); } el(g, -2.3, -3.6, 3, 2.3, l); el(g, 2.3, -3.6, 3, 2.3, l);
    for (const x of [-4.6, 4.6]) if (nap) curve(g, [x - 1.8, -7.6], [x, -5.8], [x + 1.8, -7.6], o === 3 ? '#ffe27a' : INK, 1.3); else { el(g, x, -7.8, 2, 2.4, o === 3 ? '#ffe27a' : INK); el(g, x + .6, -8.7, .7, .8, o === 3 ? INK : '#fff'); }
    poly(g, [[-1.3, -5.4], [1.3, -5.4], [0, -4]], '#e8607a'); curve(g, [0, -4], [-1.2, -2.2], [-2.6, -3], INK, .9); curve(g, [0, -4], [1.2, -2.2], [2.6, -3], INK, .9); for (const q of [-1, 1]) for (const y of [-4.6, -3]) line(g, [[q * 6, y], [q * 11.6, y - 1 + (y + 4) * .8]], '#2a2a4588', .6); g.restore();
  }
  // 一個紙箱：正面 + 打開的箱蓋；y 是箱底
  function carton(g, x, y, w, h, o, flaps = true) {
    if (flaps) { poly(g, [[x - w / 2, y - h], [x - w / 2 - 6, y - h - 5], [x - w / 2 + 3, y - h - 8], [x - w / 2 + 8, y - h]], KL); poly(g, [[x + w / 2, y - h], [x + w / 2 + 6, y - h - 5], [x + w / 2 - 3, y - h - 8], [x + w / 2 - 8, y - h]], KL); box(g, x - w / 2 + 2, y - h - 3.4, w - 4, 6, 1, '#8a5a2e'); }
    box(g, x - w / 2, y - h, w, h, 2.4, K); g.fillStyle = KL; g.fillRect(x - w / 2 + 1, y - h, w - 2, 2); g.fillStyle = KD; g.fillRect(x + w / 2 - w * .16, y - h + 2, w * .16 - 1, h - 3); g.fillStyle = GANG[o]; g.fillRect(x - w / 2, y - 5.4, w, 3.6);
  }
  const flag = (g, x, y, o) => { line(g, [[x, y], [x, y - 17]], '#7a4c24', 1.8); poly(g, [[x + .6, y - 17], [x + 13, y - 13.4], [x + .6, y - 9]], GANG[o]); };
  const tin = (g, x, y) => { box(g, x - 5, y - 8, 10, 8, 1.5, '#d5dce6'); box(g, x - 5, y - 6.4, 10, 4.6, .6, '#e8483b'); el(g, x - .8, y - 4.1, 2.4, 1.3, '#fff6e0'); poly(g, [[x + 1, y - 4.1], [x + 3.4, y - 5.6], [x + 3.4, y - 2.6]], '#fff6e0'); el(g, x, y - 8, 5, 1.5, '#f2f5f9'); };

  /* ---------- 四種據點，原點在中心，箱底約 +16 ---------- */
  function base(g, k, lv, o, nap = false) {
    el(g, 1, 17, 25 + lv * 2, 6.4, '#2a2a4540');
    if (k === 'nest') {
      if (lv > 1) { carton(g, -18, 16, 17, 16, o); carton(g, 18, 16, 17, 16, o); } const top = 16 - 25; carton(g, 0, 16, 38, 25, o, lv < 1); const y2 = top - (lv ? 16 : 0); if (lv) carton(g, 0, top + 1, 27, 17, o);
      if (o) { g.save(); g.beginPath(); g.rect(-30, -60, 60, 60 + y2 + 1); g.clip(); face(g.canvas ? (g.translate(0, y2 + 3), g) : g, o, .82, nap); g.restore(); for (const x of [-6, 6]) el(g, x, y2 + .6, 2.7, 2, FUR[o][0]); }
      g.fillStyle = '#5c3718'; g.beginPath(); g.moveTo(-7, 10.4); g.lineTo(-7, 3); g.arc(0, 3, 7, Math.PI, 0); g.lineTo(7, 10.4); g.fill(); if (o) for (const x of [-2.6, 2.6]) el(g, x, 4.6, 1.2, 1.5, '#ffe27a'); if (lv > 1 && o) flag(g, 21, 0, o);
    }
    if (k === 'gun') { if (lv > 1) { carton(g, -17, 16, 14, 13, o, false); carton(g, 17, 16, 14, 13, o, false); } carton(g, 0, 16, 32, 20 + lv * 4, o, false); const y = 16 - 20 - lv * 4; box(g, -18, y - 3, 36, 5, 1.6, KL); el(g, 0, 5 - lv, 6.4, 6.4, '#fffdf7'); el(g, 0, 5 - lv, 4.4, 4.4, '#49b8e8'); poly(g, [[-2.4, 6 - lv], [0, .8 - lv], [2.4, 6 - lv]], '#fffdf7'); el(g, 0, 6 - lv, 2.4, 2.2, '#fffdf7'); }
    if (k === 'can') { carton(g, 0, 16, 40, 17, o, false); box(g, -22, -3.4, 44, 4.6, 1.6, KL); for (const [x, y] of [[-11, -3], [0, -3], [11, -3], [-5.5, -11], [5.5, -11], [0, -19]].slice(0, [3, 5, 6][lv])) tin(g, x, y); el(g, 0, 6, 5.6, 3.2, '#fffdf7'); poly(g, [[4, 6], [9, 2.8], [9, 9.2]], '#fffdf7'); el(g, -2.8, 5.4, .8, .8, INK); if (o) flag(g, 18, -3, o); }
    if (k === 'fort') { const w = 44 + lv * 3, h = 22 + lv * 2, y = 16 - h; carton(g, 0, 16, w, h, o, false); for (let i = 0; i < 5; i++) box(g, -w / 2 + i * (w - 8) / 4, y - 6, 8, 8, 1.2, i % 2 ? KL : K); if (lv) for (const q of [-1, 1]) { box(g, q * (w / 2 - 3) - 6, y - 12, 12, h + 10, 1.6, K); box(g, q * (w / 2 - 3) - 7.4, y - 15, 14.8, 5, 1.2, KL); } line(g, [[-w / 2 + 5, y + 4], [w / 2 - 5, 9]], TAPE, 4); line(g, [[w / 2 - 5, y + 4], [-w / 2 + 5, 9]], TAPE, 4); if (lv > 1) { carton(g, 0, y - 4, 18, 12, o, false); } if (o) flag(g, 0, y - (lv > 1 ? 15 : 5), o); }
  }
  // 水槍本體：另外畫，才能轉向；原點在塔頂
  function gun(g, a, lv, kick = 0) { g.save(); g.rotate(a); if (Math.abs(a) > 1.571) g.scale(1, -1); g.translate(-kick * 3, 0); box(g, -8, -4, 17, 7, 2.4, '#2fb3d8'); box(g, 8, -2.6, 8 + lv * 2, 4, 1.2, '#ffd23f'); box(g, -5, 1, 5, 7, 1.6, '#1f86a8'); el(g, -1, -6, 5 + lv, 3.6 + lv * .5, '#ff6f61'); el(g, -2.4, -7, 1.8, 1, '#ffffff99'); g.restore(); }
  const GUNY = lv => -11 - lv * 4;

  /* ---------- 家具，畫在 w x h 的框裡 ---------- */
  function prop(g, k, w, h) {
    const X = w / 2, Y = h / 2; el(g, 2, Y - 1, X + 2, Math.min(9, h * .2), '#2a2a4533');
    if (k === 'sofa') { box(g, -X, -Y, w, h * .62, 9, '#1d7f86'); box(g, -X + 9, -Y + 12, w / 2 - 10, h * .52, 6, '#36a5a6'); box(g, 1, -Y + 12, w / 2 - 10, h * .52, 6, '#36a5a6'); box(g, -X, -Y + 9, 12, h - 11, 6, '#176a70'); box(g, X - 12, -Y + 9, 12, h - 11, 6, '#176a70'); box(g, -X + 9, Y - 13, w - 18, 10, 3, '#176a70'); at(g, -X + 25, -2, 1, q => { box(q, -8, -8, 16, 15, 4, '#ffd23f'); line(q, [[-5, -5], [5, 4]], '#e0a918', 1.4); }, -.25); }
    if (k === 'table') { for (const x of [-X + 7, X - 7]) box(g, x - 3, 0, 6, Y - 1, 2, '#6b4322'); box(g, -X, -Y + 4, w, h * .62, 7, '#8a5a2e'); box(g, -X, -Y, w, h * .6, 7, '#b77b43'); line(g, [[-X + 10, -Y + 8], [X - 22, -Y + 8]], '#cf9559', 1.6); el(g, 4, -5, 17, 8.6, '#e9e2d2'); el(g, 0, -8, 6.6, 5, '#7a3b2a'); box(g, 5, -9, 6, 3, 1.4, '#7a3b2a'); el(g, 0, -12, 2, 1.4, '#5c2a1c'); el(g, 13, -4, 3, 2.2, '#fffdf7'); el(g, -8, -3, 3, 2.2, '#fffdf7'); }
    if (k === 'books') { [['#e8483b', 0], ['#2b4fd0', -7], ['#ffd23f', -14], ['#1f9a6b', -21]].forEach(([c, y], i) => { const o = [-1, 2, -2, 1][i]; box(g, -X + 2 + o, Y - 9 + y, w - 4, 7.4, 1.6, c); box(g, X - 9 + o, Y - 7.8 + y, 6, 5, .6, '#fffdf7'); }); }
    if (k === 'slipper') for (const q of [-1, 1]) at(g, q * w * .24, 0, 1, z => { box(z, -7, -Y + 1, 14, h - 3, 7, '#fffdf7'); box(z, -5.4, -Y + 3, 10.8, h - 7, 5.4, '#dfe8f6'); line(z, [[-6, 1], [0, -8], [6, 1]], '#2b6fd6', 4.2); }, q * .1);
    if (k === 'plant') { poly(g, [[-11, 1], [11, 1], [8, Y - 1], [-8, Y - 1]], '#e06a4a'); box(g, -13, -2, 26, 6, 2, '#f08a68'); for (let i = 0; i < 7; i++) at(g, 0, -2, 1, q => { el(q, 0, -10, 4.4, 11, i % 2 ? '#3f9a5a' : '#2c7d48'); line(q, [[0, -2], [0, -17]], '#7cc48a', .9); }, (i - 3) * .42); }
    if (k === 'yarn') { el(g, 0, 0, X - 1, Y - 1, '#e8577a'); for (const [a, r] of [[0, .3], [.8, .2], [1.9, .25], [2.6, .35]]) { g.strokeStyle = '#b8355a'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, X - 2, (Y - 2) * r, a, 0, 7); g.stroke(); } curve(g, [X - 4, 6], [X + 8, Y + 2], [X + 14, 3], '#e8577a', 2); }
    if (k === 'counter') { box(g, -X, -Y + 8, w, h - 9, 4, '#4f8f7c'); for (let i = 0; i < 3; i++) { box(g, -X + 5 + i * (w - 6) / 3, 1, w / 3 - 8, Y - 5, 2, '#6fb09b'); el(g, -X + 10 + i * (w - 6) / 3, 7, 1.6, 1.6, '#fffdf7'); } box(g, -X - 2, -Y, w + 4, 18, 4, '#f3efe4'); box(g, -X + 12, -Y + 3, 38, 11, 4, '#b9c6cf'); box(g, -X + 15, -Y + 5, 32, 8, 3, '#8ea0ac'); line(g, [[-X + 31, -Y + 2], [-X + 31, -Y - 5], [-X + 37, -Y - 5]], '#8ea0ac', 2.6); el(g, X - 24, -Y + 8, 12, 5.6, INK); el(g, X - 24, -Y + 7.4, 7, 3, '#4b8fe8'); }
    if (k === 'stool') { for (const x of [-9, 9]) line(g, [[x * .8, 0], [x * 1.2, Y - 3]], '#a3221a', 4); el(g, 0, -1, X - 1, 9, '#c22f24'); el(g, 0, -4, X - 1, 9, '#ef5a48'); el(g, 0, -4, 3, 2, '#c22f24'); }
    if (k === 'pot') { box(g, -X + 5, -4, w - 10, Y + 1, 6, '#b9c6cf'); box(g, -X + 8, 0, 5, 11, 2, '#e7eef2'); for (const q of [-1, 1]) box(g, q * (X - 4) - 4, 0, 8, 4, 2, INK); el(g, 0, -5, X - 5, 6.6, '#dbe4ea'); el(g, 0, -7, X - 9, 5, '#eef3f6'); el(g, 0, -12, 3.4, 2.6, INK); }
    if (k === 'basket') { for (const [x, c] of [[-11, '#5fb85a'], [-2, '#ff8a3c'], [8, '#7c4bb0']]) el(g, x, -6, 8, 9, c); line(g, [[8, -14], [8, -18]], '#3f8a4c', 2.4); box(g, -X, -3, w, Y + 2, 6, '#c98a4b'); for (let i = 0; i < 6; i++) line(g, [[-X + 5 + i * (w - 10) / 5, 0], [-X + 5 + i * (w - 10) / 5, Y - 4]], '#a56a32', 2); box(g, -X - 1, -5, w + 2, 5, 2.4, '#dca264'); }
    if (k === 'bottle') { box(g, -8, -6, 16, Y + 4, 3.4, '#5b2b1c'); box(g, -8, 0, 16, 9, .6, '#fff0c9'); el(g, 0, 4.5, 3, 3, '#e8483b'); box(g, -3.4, -Y, 6.8, 11, 1.6, '#5b2b1c'); box(g, -4.2, -Y - 1, 8.4, 5, 1.6, '#e8483b'); }
    if (k === 'bench') { for (const x of [-X + 12, X - 12]) box(g, x - 3, 0, 6, Y - 2, 1.6, '#5e4a3a'); for (let i = 0; i < 3; i++) box(g, -X, -Y + i * 8, w, 6.4, 2.4, ['#d79a5a', '#c98a4b', '#b87a3d'][i]); }
    if (k === 'bucket') { poly(g, [[-14, -8], [14, -8], [11, Y - 1], [-11, Y - 1]], '#2b6fd6'); poly(g, [[-10, -6], [-5, -6], [-5, Y - 3], [-8.4, Y - 3]], '#5b95ec'); el(g, 0, -8, 14, 5, '#1c54ab'); el(g, 0, -7.4, 11.6, 3.6, '#8fdcf0'); g.strokeStyle = '#8a97a8'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, -8, 14, 3.4, 6); g.stroke(); }
    if (k === 'crate') { box(g, -X, -Y, w, h - 1, 3, '#d7452f'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(g, -X + 5 + i * (w - 6) / 3, -Y + 6 + j * 11, (w - 6) / 3 - 4, 7, 1.6, '#8e2417'); box(g, -X - 1, -Y - 2, w + 2, 6, 2, '#ef6a50'); }
    if (k === 'fan') { box(g, -11, Y - 6, 22, 5, 2.4, '#4a90a4'); box(g, -2, 4, 4, Y - 7, 1, '#4a90a4'); el(g, 0, -5, 16, 16, '#e7eef2'); for (let i = 0; i < 4; i++) at(g, 0, -5, 1, q => el(q, 0, -7, 4.4, 6.6, '#7cc6d8', .4), i * 1.571); g.strokeStyle = '#8ea0ac'; g.lineWidth = 1.2; for (const r of [16, 11, 6]) { g.beginPath(); g.arc(0, -5, r, 0, 7); g.stroke(); } el(g, 0, -5, 3, 3, '#e8483b'); }
  }

  /* ---------- 地板 ---------- */
  function floor(g, room, x0, y0, x1, y1, seed = 7) {
    let r = seed * 131 + 9; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, w = x1 - x0, h = y1 - y0;
    if (room === 0) { g.fillStyle = '#efe7d6'; g.fillRect(x0, y0, w, h); g.globalAlpha = .5; const n = w * h / 150; for (let i = 0; i < n; i++) { const x = x0 + R() * w, y = y0 + R() * h, q = 1.4 + R() * 3.4, a = R() * 6; g.fillStyle = ['#d9c9ad', '#c7b596', '#a9b8ae', '#e2a98a', '#8ea6ab', '#fffaf0', '#cdbfa8'][Math.floor(R() * 7)]; g.beginPath(); for (let j = 0; j < 5; j++) { const b = a + j * 1.257, z = q * (.6 + R() * .5); g.lineTo(x + Math.cos(b) * z, y + Math.sin(b) * z); } g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#d8bd80'; g.lineWidth = 1.4; g.beginPath(); for (let x = Math.ceil(x0 / 100) * 100; x < x1; x += 100) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = Math.ceil(y0 / 100) * 100; y < y1; y += 100) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); }
    if (room === 1) for (let y = Math.floor(y0 / 40); y * 40 < y1; y++) for (let x = Math.floor(x0 / 40); x * 40 < x1; x++) { const on = (x + y) & 1; g.fillStyle = on ? '#bfe0d2' : '#f6f2e6'; g.fillRect(x * 40, y * 40, 40, 40); g.strokeStyle = on ? '#aed4c4' : '#e6dfcc'; g.lineWidth = 1.2; g.strokeRect(x * 40 + .6, y * 40 + .6, 38.8, 38.8); if (!on) at(g, x * 40 + 20, y * 40 + 20, 1, q => { for (let i = 0; i < 4; i++) el(q, 0, -5, 2.2, 4, '#e3d9be', 0), q.rotate(1.571); el(q, 0, 0, 1.8, 1.8, '#efc67a'); }); }
    if (room === 2) { g.fillStyle = '#c3d1dc'; g.fillRect(x0, y0, w, h); for (let y = Math.floor(y0 / 20); y * 20 < y1; y++) for (let x = Math.floor(x0 / 20); x * 20 < x1; x++) { g.fillStyle = ['#d6e1e9', '#dfe8ee', '#cfdce6', '#e6edf2'][Math.floor(R() * 4)]; if (R() < .05) g.fillStyle = '#f3e2bd'; box(g, x * 20 + 1, y * 20 + 1, 18, 18, 3, g.fillStyle); } }
  }
  function scene(g, s, w, h, map, inv) { // 地板、陽光、家具，畫一次就好
    g.save(); map(g); const [x0, y0, x1, y1] = inv; floor(g, s.lv.room, x0, y0, x1, y1, s.lv.seed % 97 + 3);
    g.save(); g.transform(1, .34, -.42, 1, 150, -60); g.fillStyle = '#fff3b8'; g.globalAlpha = s.lv.room === 2 ? .4 : .34; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(i * 88, j * 120 + 60, 78, 110); g.restore();
    for (const b of s.obs) at(g, b.x, b.y, 1, q => prop(q, b.k, b.w, b.h)); g.restore();
  }
  return { INK, GANG, FUR, el, box, line, poly, curve, at, cat, outlined, face, carton, base, gun, GUNY, prop, floor, scene };
})();
