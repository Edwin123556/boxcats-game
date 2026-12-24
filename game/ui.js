{
const $ = i => document.getElementById(i), C = Cats, A = Art, app = $('app'), cv = $('c'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { KIND } = C, KINDS = Object.keys(KIND);

/* ---------- 存檔 ---------- */
const KEY = 'boxcats.v1', RUN = 'boxcats.run';
let save = { stars: [], fish: 0, up: { rate: 0, atk: 0, speed: 0, start: 0 }, mute: false, pct: 1 };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.stars)) save = { ...save, ...o, up: { ...save.up, ...o.up } }; } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const stash = () => { try { if (s && !s.over && s.t > 3) localStorage.setItem(RUN, JSON.stringify({ ...s, ev: [] })); } catch (e) {} };
const wipe = () => { try { localStorage.removeItem(RUN); } catch (e) {} };
const stashed = () => { try { const o = JSON.parse(localStorage.getItem(RUN)); return o && o.lv && Array.isArray(o.nodes) && Array.isArray(o.cats) && !o.over ? o : null; } catch (e) { return null; } };
const reached = () => { let n = 1; while (n < 24 && save.stars[n - 1] > 0) n++; return n; };

/* ---------- 聲音：全部即時合成 ---------- */
let ac = null, out = null, noise = null, beat = 0, nextT = 0, tune = [];
function wake() { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) {} ac?.resume?.(); }
function tone(f, t, len, vol, type = 'triangle', to) { if (!ac || save.mute) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function hiss(t, len, vol, hz) { if (!ac || save.mute) return; const b = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); b.buffer = noise; f.type = 'bandpass'; f.frequency.value = hz; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); b.connect(f).connect(g).connect(out); b.start(t); b.stop(t + len); }
function meow(t, p = 1, v = .1) { if (!ac || save.mute) return; const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3; o.frequency.setValueAtTime(520 * p, t); o.frequency.linearRampToValueAtTime(760 * p, t + .1); o.frequency.linearRampToValueAtTime(430 * p, t + .34); f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1700, t + .13); f.frequency.linearRampToValueAtTime(800, t + .34); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .36); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .4); }
const MAJ = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659], quiet = {};
function sfx(k) {
  if (!ac || save.mute) return; const t = ac.currentTime; if (t < (quiet[k] || 0)) return; quiet[k] = t + ({ squirt: .08, hit: .06, poof: .08, send: .12 }[k] || .05); const run = (a, d, l, v, m = 1, y) => a.forEach((n, i) => tone(MAJ[n] * m, t + i * d, l, v, y));
  if (k === 'send') meow(t, .9 + Math.random() * .4, .13); if (k === 'squirt') hiss(t, .1, .07, 2600); if (k === 'hit') hiss(t, .04, .09, 700); if (k === 'poof') tone(500, t, .1, .05, 'sine', 900); if (k === 'take') { run([4, 7, 9], .07, .25, .15); } if (k === 'loss') { run([5, 3, 1], .08, .25, .15, .5); }
  if (k === 'work') { hiss(t, .18, .16, 1400); tone(160, t + .1, .12, .16, 'triangle', 110); } if (k === 'skill') run([2, 4, 6, 8], .045, .4, .12, 1, 'sine'); if (k === 'splash') { hiss(t, .3, .22, 800); tone(300, t, .2, .14, 'sine', 90); } if (k === 'win') { run([0, 2, 4, 7, 9], .11, .6, .18); meow(t + .6, 1.1, .16); } if (k === 'lose') { run([4, 3, 2, 0], .2, .6, .16, .5); meow(t + .7, .7, .14); } if (k === 'tap') tone(620, t, .05, .07, 'sine'); if (k === 'no') tone(180, t, .12, .1, 'square', 130);
}
function music() { // 三拍子撥弦，旋律隨機長出來
  if (!ac || save.mute || document.hidden) return; const t = ac.currentTime, q = .25; if (nextT < t) nextT = t + .05;
  while (nextT < t + .4) { const i = beat % 6, b = Math.floor(beat / 6); if (i === 0 && b % 4 === 0) { let p = 4; tune = Array.from({ length: 12 }, () => { p = Math.max(0, Math.min(9, p + Math.floor(Math.random() * 5) - 2)); return Math.random() < .36 ? -1 : p; }); } const root = [131, 110, 87.3, 98][b % 4]; if (i === 0) tone(root, nextT, .3, .1); if (i === 2 || i === 4) { tone(root * 2, nextT, .1, .035); tone(root * 2.52, nextT, .1, .03); } const n = tune[beat % 12]; if (n >= 0) tone(MAJ[n], nextT, .16, .045, 'triangle'); beat++; nextT += q; }
}
setInterval(music, 150); addEventListener('pointerdown', wake, true);

/* ---------- 版面與圖塊 ---------- */
let sat = 0, dpr = 1, k = 1, ox = 0, oy = 0, S = 1, cw = 0, ch = 0, bg = null; const cache = new Map(), pics = new Map();
function fit() {
  cw = app.clientWidth; ch = app.clientHeight; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const top = $('hud').hidden ? 60 + sat : $('hud').offsetHeight + 2, bot = $('dock').hidden ? 150 : $('dock').offsetHeight; k = Math.min(cw / C.W, (ch - top - bot) / C.H); ox = (cw - C.W * k) / 2; oy = top + (ch - top - bot - C.H * k) / 2; S = k * dpr; cache.clear(); bg = null; $('toast').style.bottom = bot + 12 + 'px';
}
function spr(key, l, t, w, h, fn) { let c = cache.get(key); if (c) return c; c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const g = c.getContext('2d'); g.scale(S, S); g.translate(-l, -t); fn(g); c.b = [l, t, w, h]; cache.set(key, c); return c; }
const put = (c, x, y, m = 1) => ctx.drawImage(c, x + c.b[0] * m, y + c.b[1] * m, c.b[2] * m, c.b[3] * m), field = () => ctx.setTransform(S, 0, 0, S, ox * dpr, oy * dpr);
function pic(key, fn) { let u = pics.get(key); if (u) return u; const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.translate(100, 100); fn(g); u = c.toDataURL(); pics.set(key, u); return u; }
const boxPic = (q, lv, o) => pic('b' + q + lv + o, g => { g.scale(3.1, 3.1); g.translate(0, 8 + lv * 3); A.base(g, q, lv, o); if (q === 'gun') { g.translate(0, A.GUNY(lv)); A.gun(g, -.5, lv); } });
const catPic = o => pic('c' + o, g => { g.scale(5.6, 5.6); g.translate(-.6, 8); A.outlined(g, 26, 24, 7, q => A.cat(q, o, 1), .7); });

const ICON = {
  call: ['集合', '每個箱子 +10', '<path d="M5 13l1-8 5 4h2l5-4 1 8a7 7 0 0 1-14 0z" fill="#ff9f47"/><circle cx="9.5" cy="13" r="1.3" fill="#2a2a45"/><circle cx="14.5" cy="13" r="1.3" fill="#2a2a45"/><path d="M19 17v6M16 20h6" stroke="#1f9a6b" stroke-width="3" stroke-linecap="round"/>', '你的每個箱子立刻多 10 隻貓，最多加到 150'],
  nap: ['午睡', '對手睡著 6 秒', '<circle cx="11" cy="14" r="8" fill="#9db2cd"/><path d="M6.5 13q1.5 2 3 0M12.5 13q1.5 2 3 0" stroke="#2a2a45" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M15 2h6l-6 6h6" stroke="#2b4fd0" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', '所有對手睡 6 秒，不生貓、不出兵，水槍也停'],
  nip: ['貓草', '衝刺 8 秒', '<path d="M12 22V9" stroke="#2c7d48" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13C5 13 3 9 3 5c6 0 9 3 9 8zM12 11c0-5 3-8 9-8 0 5-3 8-9 8zM12 19c4 0 7-1 8-5-5-1-8 1-8 5z" fill="#3f9a5a"/>', '8 秒內跑得快將近一倍，力氣多一半'],
  dome: ['紙箱罩', '打不動 6 秒', '<path d="M3 10l9-5 9 5v9H3z" fill="#d9a869"/><path d="M3 10h18" stroke="#a8733d" stroke-width="2"/><path d="M12 6v13" stroke="#f6e3bd" stroke-width="3"/>', '6 秒內對手攻不下你的箱子'],
  ball: ['水球', '點一下要丟的地方', '<path d="M12 5c6 0 8 5 8 9a8 8 0 0 1-16 0c0-4 2-9 8-9z" fill="#49b8e8"/><path d="M10 5l2-3 2 3z" fill="#2f73e0"/><ellipse cx="9" cy="11" rx="2" ry="3" fill="#fff" opacity=".7"/>', '丟到哪，那一圈的敵貓全跑光，箱子再少 15 隻'],
  fish: ['小魚乾', '點一個箱子收買', '<path d="M2 12c4-7 11-7 15-1l5-4v10l-5-4c-4 6-11 6-15-1z" fill="#ff7d1f"/><circle cx="7" cy="11" r="1.4" fill="#fff"/>', '點任何一個箱子，直接變成你的'],
};
$('sk').innerHTML = Object.entries(ICON).map(([i, [n, , g]]) => `<button class="sk" id="sk-${i}"><svg viewBox="0 0 24 24">${g}</svg>${n}</button>`).join('');

/* ---------- 流程 ---------- */
let s = null, held = true, rate = 1, fx = [], sel = [], tap = [], ptr = null, hot = -1, drag = null, armed = null, clock = 0, last = 0, acc = 0, shown = 0, toastT = 0, actKey = '';
const ALL = ['home', 'map', 'ups', 'book', 'rnd', 'veil', 'hud', 'dock'], show = (...id) => { for (const n of ALL) $(n).hidden = !id.includes(n); $('toast').hidden = true; fit(); };
function toast(t, ms = 2000) { $('toast').textContent = t; $('toast').hidden = false; toastT = performance.now() + ms; }
const title = l => l.k > 90 ? l.name : `第 ${l.k} 關　${l.name}`;
function home() { s = null; held = true; show('home'); const n = reached(), st = save.stars.reduce((a, b) => a + (b || 0), 0), o = stashed(); $('go').textContent = st ? title(C.LEVELS[n - 1]) : '出發'; $('cont').hidden = !o; if (o) $('cont').textContent = '接著玩：' + title(o.lv); $('prog').textContent = st ? `星星 ${st} / 72` : ''; $('snd').textContent = '聲音：' + (save.mute ? '關' : '開'); }
function begin(state) { s = state; fx = []; sel = []; tap = []; drag = null; armed = null; acc = 0; held = false; actKey = ''; show('hud', 'dock'); hud(); }
function start(lv) { wipe(); begin(C.create(lv, save.up)); const n = C.NEWS[lv.k]; if (n && !save.stars[lv.k - 1]) news(lv.k, n); }
function card(h) { held = true; $('card').innerHTML = h; $('veil').hidden = false; }
const shut = () => { $('veil').hidden = true; held = false; };
function news(n, [a, b]) { const p = { 1: boxPic('nest', 0, 1), 2: boxPic('nest', 1, 1), 3: boxPic('gun', 0, 2), 4: boxPic('gun', 0, 1), 5: boxPic('can', 1, 1), 6: pic('sofa', g => { g.scale(1.6, 1.6); A.prop(g, 'sofa', 112, 46); }), 7: boxPic('fort', 1, 1), 8: catPic(3) }[n]; card(`<img class="art" alt="" src="${p}"><h2>${a}</h2><p>${b}</p><button class="big" id="ok">知道了</button>`); $('ok').onclick = () => { sfx('tap'); shut(); }; }
function pauseBox() { if (!s || s.over || held) return; stash(); drag = null; sel = []; armed = null; card(`<h2>打個哈欠</h2><button class="big" id="p1">繼續</button><div class="row"><button class="alt" id="p2">重來</button><button class="alt" id="p3">離開</button></div><button class="alt" id="p4">聲音：${save.mute ? '關' : '開'}</button>`); $('p1').onclick = shut; $('p2').onclick = () => start(s.lv); $('p3').onclick = home; $('p4').onclick = e => { save.mute = !save.mute; keep(); e.target.textContent = '聲音：' + (save.mute ? '關' : '開'); }; }
function finish() {
  const win = s.over === 1, l = s.lv, t = Math.round(s.t), camp = l.k < 90, par = l.par; let st = 0, got = 3, note = '先搶中間的箱子，再升級貓窩，會輕鬆很多。'; wipe();
  if (win) { st = t <= par ? 3 : t <= par * 1.6 ? 2 : 1; got = 8 + (camp ? 0 : l.r * 6); if (camp) { const old = save.stars[l.k - 1] | 0; got += Math.max(0, st - old) * 12; for (let i = 0; i < l.k; i++) save.stars[i] = save.stars[i] | 0; save.stars[l.k - 1] = Math.max(old, st); } note = st === 3 ? `用時 ${t} 秒` : `用時 ${t} 秒，${par} 秒內可拿三顆星`; }
  save.fish += got; keep(); sfx(win ? 'win' : 'lose'); const next = win && camp && l.k < 24, paw = y => `<svg viewBox="0 0 40 40" width="60" height="60" fill="${y ? '#ff7d1f' : '#e6dac0'}"><ellipse cx="20" cy="27" rx="10.5" ry="8.5"/><ellipse cx="7" cy="17" rx="4" ry="5.5"/><ellipse cx="15" cy="9" rx="4" ry="5.8"/><ellipse cx="25" cy="9" rx="4" ry="5.8"/><ellipse cx="33" cy="17" rx="4" ry="5.5"/></svg>`;
  card(`${win ? `<div class="stars" role="img" aria-label="${st} 顆星">${[1, 2, 3].map(i => paw(i <= st)).join('')}</div>` : `<img class="art" alt="" src="${catPic(2)}">`}<h2>${win ? (l.k === 24 ? '整棟的紙箱都是你的了' : '箱子全到手') : '箱子被搶光了'}</h2><p>${note}</p><div class="fishy">+${got}</div><button class="big" id="e1">${next ? '下一關' : win ? (camp ? '回首頁' : '再來一場') : '再試一次'}</button><div class="row">${win && camp ? '<button class="alt" id="e2">重玩</button>' : ''}<button class="alt" id="e3">強化</button><button class="alt" id="e4">${camp ? '選關' : '首頁'}</button></div>`);
  $('e1').onclick = () => next ? start(C.LEVELS[l.k]) : win ? (camp ? home() : battle(l.r)) : start(l); if ($('e2')) $('e2').onclick = () => start(l); $('e3').onclick = shop; $('e4').onclick = camp ? pickMap : home;
}
function pickMap() { s = null; held = true; const r = reached(); $('lvs').innerHTML = C.ROOMS.map((n, i) => `<h3>${n}</h3><div class="lvs">${C.LEVELS.slice(i * 8, i * 8 + 8).map(l => { const st = save.stars[l.k - 1] | 0; return `<button class="lv ${l.k === r ? 'now' : ''}" data-k="${l.k}" ${l.k > r ? 'disabled' : ''} aria-label="第 ${l.k} 關 ${l.name}，${st} 顆星">${l.k}<small>${l.name.slice(0, 5)}</small><span class="st">${[1, 2, 3].map(j => `<i class="${j <= st ? 'y' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div>`).join(''); show('map'); $('lvs').querySelector('.now')?.scrollIntoView({ block: 'center' }); }
$('lvs').onclick = e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) { sfx('tap'); start(C.LEVELS[b.dataset.k - 1]); } };
const UPS = { rate: ['多生幾隻', n => `貓生得快 ${n * 6}%`], atk: ['力氣', n => `攻擊強 ${n * 5}%`], speed: ['腳程', n => `跑得快 ${n * 5}%`], start: ['開局', n => `開局多 ${n * 2} 隻貓`] }, price = n => 10 + n * 8;
function shop() { s = null; held = true; $('rep').textContent = save.fish; $('upl').innerHTML = Object.entries(UPS).map(([i, [a, f]]) => { const n = save.up[i] | 0, c = price(n); return `<div class="up1"><b>${a}</b><p>${n ? '' : '下一級：'}${f(n || 1)}</p><div class="lvl">${Array.from({ length: 10 }, (_, j) => `<i class="${j < n ? 'y' : ''}"></i>`).join('')}</div><button id="buy-${i}" data-u="${i}" ${n > 9 || save.fish < c ? 'disabled' : ''}>${n > 9 ? '滿級' : `<span class="fishy">${c}</span>`}</button></div>`; }).join(''); show('ups'); }
$('upl').onclick = e => { const b = e.target.closest('[data-u]'); if (!b || b.disabled) return; const i = b.dataset.u, c = price(save.up[i]); if (save.fish < c || save.up[i] > 9) return; save.fish -= c; save.up[i]++; keep(); sfx('work'); shop(); };
function book() { $('bk').innerHTML = `<h3>紙箱</h3><div class="li">${KINDS.map(q => `<div class="al"><img alt="" src="${boxPic(q, 1, 1)}"><div><b>${KIND[q].name}</b><p>${KIND[q].say}</p></div></div>`).join('')}</div><h3>道具技能（不限次數）</h3><div class="li">${Object.values(ICON).map(([n, , g, d]) => `<div class="al"><svg viewBox="0 0 24 24">${g}</svg><div><b>${n}</b><p>${d}</p></div></div>`).join('')}</div>`; show('book'); $('bk').scrollTop = 0; }
const RND = [['悠閒', '一個對手，慢慢來', .3, 1], ['較勁', '兩個對手，會升級也會蓋水槍', .62, 2], ['大亂鬥', '三個貓幫搶同一個房間', .88, 3]];
$('rnds').innerHTML = RND.map(([a, b], i) => `<button class="al" id="rnd-${i}" data-r="${i}"><img alt="" src="${catPic(i + 2)}"><div><b>${a}</b><p>${b}</p></div></button>`).join('');
function battle(r) { const [n, , d, e] = RND[r]; start({ k: 99, r, name: '隨機・' + n, room: Math.floor(Math.random() * 3), n: 9 + e + Math.floor(Math.random() * 3), e, d, o: 2 + Math.floor(Math.random() * 4), mix: ['gun', 'can', 'fort'], seed: Math.random() * 1e9 | 0, par: 80 + e * 20 }); }
$('rnds').onclick = e => { const b = e.target.closest('[data-r]'); if (b) battle(+b.dataset.r); };
$('go').onclick = () => { sfx('tap'); start(C.LEVELS[reached() - 1]); }; $('cont').onclick = () => { const o = stashed(); if (o) { begin(o); pauseBox(); } }; $('toMap').onclick = pickMap; $('toUp').onclick = shop; $('toBook').onclick = book; $('toRnd').onclick = () => show('rnd'); $('snd').onclick = () => { save.mute = !save.mute; keep(); home(); sfx('tap'); };
document.querySelectorAll('[data-home]').forEach(b => b.onclick = home); $('pause').onclick = pauseBox; $('fast').onclick = () => { rate = rate % 3 + 1; $('fast').textContent = rate + '×'; };
const setPct = v => { save.pct = v; for (const b of $('pct').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.p === v); }; $('pct').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { setPct(+b.dataset.p); keep(); sfx('tap'); } }; setPct(save.pct);
document.addEventListener('visibilitychange', () => { if (document.hidden) { stash(); pauseBox(); ac?.suspend?.(); } else ac?.resume?.(); });
addEventListener('keydown', e => { if (e.key === ' ' && e.target.closest?.('button')) return; if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); pauseBox(); } });
for (const i in ICON) $('sk-' + i).onclick = () => { if (!s || held || s.over) return; if (C.AIMED[i]) { armed = armed === i ? null : i; tap = []; if (armed) toast(ICON[i][1]); hud(); } else { armed = null; C.skill(s, i); hud(); } };

/* ---------- 操作：拖曳、連選，或點選後再點目標 ---------- */
const where = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left - ox) / k, y: (e.clientY - b.top - oy) / k }; };
function pickAt(p) { let b = -1, bd = 40; s.nodes.forEach((n, i) => { const d = Math.hypot(n.x - p.x, n.y - 2 - p.y); if (d < bd) { bd = d; b = i; } }); return b; }
const own = i => i >= 0 && s.nodes[i].o === 1;
function go(from, to) { let any = false; for (const i of from) if (i !== to && own(i)) any = C.send(s, i, to, save.pct) || any; if (any) navigator.vibrate?.(8); }
let lastTap = 0, lastNode = -1;
cv.addEventListener('pointerdown', e => { if (!s || held || s.over || drag) return; e.preventDefault(); ptr = where(e); if (armed) { const ok = C.skill(s, armed, ptr.x, ptr.y); if (ok) armed = null; else { toast('點在箱子上才有用'); sfx('no'); } hud(); return; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} const h = pickAt(ptr); drag = { id: e.pointerId, moved: false, on: h }; sel = own(h) ? [h] : []; });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || !s) return; ptr = where(e); const h = pickAt(ptr); hot = h; if (h !== drag.on) { drag.on = h; drag.moved = true; if (sel.length && own(h) && !sel.includes(h)) sel.push(h); } });
cv.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; hot = -1; if (!s || held) { sel = []; return; } const h = pickAt(where(e));
  if (d.moved) { if (h >= 0 && sel.length) go(sel, h); tap = []; }
  else if (own(h) && lastNode === h && performance.now() - lastTap < 320) { tap = s.nodes.map((_, i) => i).filter(own); lastNode = -1; toast('全部選起來了，點一個目標'); }
  else { if (tap.length && h >= 0 && !tap.includes(h)) { go(tap, h); tap = []; } else { tap = own(h) && !(tap.length === 1 && tap[0] === h) ? [h] : []; if (h >= 0 && !own(h)) { const n = s.nodes[h]; toast(`${KIND[n.k].name}：${KIND[n.k].say}`, 2400); } } lastTap = performance.now(); lastNode = h; }
  sel = []; hud();
});
cv.addEventListener('pointercancel', () => { drag = null; sel = []; hot = -1; }); cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- 畫面 ---------- */
const spark = (x, y, c, n, v = 40) => { if (fx.length > 240) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.4 + Math.random()); fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, l: 1, c, z: 1.2 + Math.random() * 2 }); } }, word = (t, x, y, c = '#fff', z = 17, l = 1.2) => fx.push({ txt: t, x, y, vx: 0, vy: -18, l, c, z });
function hear() {
  for (const e of s.ev) {
    if (e.k === 'send' && e.o === 1) sfx('send'); if (e.k === 'squirt') { fx.push({ jet: 1, x: e.x, y: e.y, tx: e.tx, ty: e.ty, l: .5 }); spark(e.tx, e.ty - 5, '#8fdcf0', 5, 45); sfx('squirt'); } if (e.k === 'hit') { spark(e.x, e.y - 6, A.GANG[e.o], 2, 40); sfx('hit'); } if (e.k === 'poof') { spark(e.x, e.y - 5, '#ffffff', 4, 40); sfx('poof'); }
    if (e.k === 'take') { spark(e.x, e.y, A.GANG[e.o], 16, 95); fx.push({ ring: 1, x: e.x, y: e.y + 4, l: 1, c: A.GANG[e.o] }); if (e.o === 1) { sfx('take'); navigator.vibrate?.(18); } else if (e.was === 1) { sfx('loss'); word('被搶了！', e.x, e.y - 30, '#fff', 16); } }
    if (e.k === 'work') { spark(e.x, e.y, '#ecc48c', 14, 70); if (e.o === 1) sfx('work'); }
    if (e.k === 'skill') { if (e.id === 'ball') { sfx('splash'); spark(e.x, e.y, '#49b8e8', 30, 130); fx.push({ pool: 1, x: e.x, y: e.y, l: 1 }); } else sfx('skill'); fx = fx.filter(p => !p.tip); word({ ball: '嘩啦！', fish: '跳槽！' }[e.id] || ICON[e.id][1], e.x ?? 200, (e.y ?? 330) - 30, '#fff', e.x == null ? 24 : 18, 1.4); fx[fx.length - 1].tip = 1; if (e.id === 'call') s.nodes.forEach(n => n.o === 1 && spark(n.x, n.y, '#ff9f47', 9, 70)); navigator.vibrate?.(10); }
  }
  s.ev.length = 0;
}
function text(t, x, y, z, c, line = A.INK) { ctx.font = `600 ${z}px Fredoka,Huninn,"Noto Sans TC",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (line) { ctx.lineJoin = 'round'; ctx.strokeStyle = line; ctx.lineWidth = z * .26; ctx.strokeText(t, x, y); } ctx.fillStyle = c; ctx.fillText(t, x, y); }
function trail(a, b, col) { const p = C.route(s, a, b).pts; ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.setLineDash([1, 10]); ctx.lineDashOffset = calm ? 0 : -clock * 36; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); ctx.setLineDash([]); }
function drawNode(n) {
  const m = 1.14 + .14 * n.pop, nap = s.nap > 0 && n.o > 1; put(spr('n' + n.k + n.lv + n.o + (nap ? 'z' : ''), -42, -56, 84, 82, g => A.base(g, n.k, n.lv, n.o, nap)), n.x, n.y, m); if (n.k === 'gun') { ctx.save(); ctx.translate(n.x, n.y + A.GUNY(n.lv) * m); ctx.scale(1.14, 1.14); A.gun(ctx, n.a, n.lv, n.kick || 0); ctx.restore(); }
  if (n.busy > 0) { for (let i = 0; i < 3; i++) { const a = clock * 9 + i * 2.1; A.line(ctx, [[n.x + Math.cos(a) * 20, n.y - 6 + Math.sin(a) * 12], [n.x + Math.cos(a + .5) * 24, n.y - 6 + Math.sin(a + .5) * 14]], '#f6e3bd', 4); } }
  if (s.dome && n.o === 1) { ctx.globalAlpha = Math.min(.9, s.dome); put(spr('dome', -34, -40, 68, 66, g => { g.fillStyle = '#ffffff55'; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -6, 31, 30, 0, 0, 7); g.fill(); g.stroke(); A.curve(g, [-20, -20], [-14, -30], [-4, -32], '#ffffff', 3.4); }), n.x, n.y); ctx.globalAlpha = 1; }
  if (nap) { const t = calm ? .5 : clock * .6 % 1; ctx.globalAlpha = 1 - t * .7; text('Z', n.x + 16 + t * 6, n.y - 26 - t * 14, 12 + t * 6, '#fff', '#2b4fd0'); ctx.globalAlpha = 1; }
  const v = String(Math.floor(n.n)), w = 16 + v.length * 9, y = n.y + 28; A.box(ctx, n.x - w / 2, y - 9.5, w, 19, 9.5, '#fffdf7'); A.box(ctx, n.x - w / 2 + 1.8, y - 7.7, w - 3.6, 15.4, 7.7, A.GANG[n.o]); text(v, n.x, y + .8, 14.5, '#fff', null); for (let i = 0; i <= n.lv; i++) A.el(ctx, n.x + w / 2 + 5 + i * 6, y, 2.4, 2.4, A.GANG[n.o]);
}
const drawCat = c => { const f = s.nap > 0 && c.o > 1 ? 0 : calm ? 0 : Math.floor((clock * (c.o === 1 && s.nip ? 16 : 9) + c.ph * 4) % 4), l = c.dx < -.05; put(spr('c' + c.o + f + (l ? 'l' : ''), -14, -22, 28, 26, g => { A.el(g, 0, .6, 8, 2.2, '#2a2a4533'); if (l) g.scale(-1, 1); A.outlined(g, 26, 24, S, q => A.cat(q, c.o, f)); }), c.x, c.y + 3); };
function drawGame() {
  const N = s.nodes, t = clock, src = drag ? sel : tap, aim = drag && hot >= 0 ? hot : -1;
  for (const n of N) if (n.k === 'gun' && n.o) { const r = KIND.gun.range[n.lv]; ctx.fillStyle = A.GANG[n.o] + '1c'; ctx.strokeStyle = A.GANG[n.o] + '99'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
  for (const i of src) { const n = N[i]; ctx.strokeStyle = '#2b4fd0'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 33, 22, 0, 0, 7); ctx.stroke(); if (aim >= 0 && aim !== i) trail(i, aim, C.danger(s, i, aim, 1) > 1 ? '#e8213a' : '#2b4fd0'); else if (drag && drag.moved && ptr) { ctx.strokeStyle = '#2b4fd088'; ctx.lineWidth = 4; ctx.setLineDash([1, 10]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(ptr.x, ptr.y); ctx.stroke(); ctx.setLineDash([]); } }
  if (aim >= 0 && src.length && !(src.length === 1 && src[0] === aim)) { const n = N[aim]; ctx.strokeStyle = A.GANG[1]; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 36 + Math.sin(t * 8) * 2, 25, 0, 0, 7); ctx.stroke(); }
  if (s.nip) for (const c of s.cats) if (c.o === 1) A.line(ctx, [[c.x - c.dx * 10, c.y - 3 - c.dy * 10], [c.x - c.dx * 18, c.y - 3 - c.dy * 18]], '#3f9a5a88', 2);
  const all = [...N.map(n => [n.y + 14, drawNode, n]), ...s.cats.map(c => [c.y + 3, drawCat, c])].sort((a, b) => a[0] - b[0]); for (const [, f, o] of all) f(o);
  if (armed === 'fish') for (const n of N) if (n.o !== 1) { ctx.strokeStyle = '#ff7d1f'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.ellipse(n.x, n.y + 6, 36, 28, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  if (s.lv.k === 1 && !s.sent && !held && !drag) { const a = N[0], b = N.map((n, i) => i).filter(i => !N[i].o).sort((x, y) => C.dist(a, N[x]) - C.dist(a, N[y]))[0], q = Math.min(1, t % 2 / 1.3), n = N[b], x = a.x + (n.x - a.x) * q, y = a.y + (n.y - a.y) * q; trail(0, b, '#2b4fd0'); at(x, y); }
  function at(x, y) { A.el(ctx, x, y, 17, 17, '#ffffffcc'); A.el(ctx, x, y + 3, 6.4, 5.4, '#ff7d1f'); for (const [i, j] of [[-7, -2], [-2.6, -6.4], [2.6, -6.4], [7, -2]]) A.el(ctx, x + i, y + j, 2.3, 3, '#ff7d1f'); }
}
/* 首頁：一隻大橘貓從紙箱探頭 */
function drawHome() {
  const t = calm ? 0 : clock, g = ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const w = cw, h = ch, u = Math.min(w / 390, h / 780), fy = h * .56; g.fillStyle = '#ffc93c'; g.fillRect(0, 0, w, fy);
  if (!home.f || home.f.w !== w || home.f.h !== h) { const c = document.createElement('canvas'); c.width = w * dpr; c.height = Math.ceil(h - fy) * dpr; c.getContext('2d').scale(dpr, dpr); A.floor(c.getContext('2d'), 0, 0, 0, w, h - fy + 1, 5); home.f = { c, w, h }; } g.drawImage(home.f.c, 0, fy, w, Math.ceil(h - fy)); g.fillStyle = '#fffdf7'; g.fillRect(0, fy - 9 * u, w, 9 * u); g.fillStyle = '#e0a918'; g.fillRect(0, fy, w, 3 * u);
  g.save(); g.transform(1, .3, -.35, 1, w * .62, h * .24); g.fillStyle = '#fff3b8'; g.globalAlpha = .55; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 74 * u, j * 82 * u, 66 * u, 74 * u); g.restore();
  const cx = w / 2, by = h * .655, bob = Math.sin(t * 1.6) * 4 * u; A.el(g, cx + 8 * u, by, 142 * u, 20 * u, '#2a2a4533'); A.poly(g, [[cx - 118 * u, by - 118 * u], [cx - 168 * u, by - 146 * u], [cx - 116 * u, by - 164 * u], [cx - 78 * u, by - 120 * u]], '#ecc48c'); A.poly(g, [[cx + 118 * u, by - 118 * u], [cx + 168 * u, by - 146 * u], [cx + 116 * u, by - 164 * u], [cx + 78 * u, by - 120 * u]], '#ecc48c'); A.box(g, cx - 114 * u, by - 132 * u, 228 * u, 30 * u, 4, '#8a5a2e');
  g.save(); g.beginPath(); g.rect(0, 0, w, by - 106 * u); g.clip(); A.at(g, cx, by - 96 * u + bob, 8.4 * u, q => A.face(q, 1, 1, !calm && t % 5 > 4.8)); g.restore(); A.box(g, cx - 120 * u, by - 118 * u, 240 * u, 118 * u, 7 * u, '#d9a869'); g.fillStyle = '#b9834a'; g.fillRect(cx + 84 * u, by - 112 * u, 36 * u, 112 * u); g.fillStyle = '#ecc48c'; g.fillRect(cx - 118 * u, by - 118 * u, 236 * u, 6 * u); A.box(g, cx - 18 * u, by - 118 * u, 36 * u, 52 * u, 2, '#f6e3bd');
  for (const q of [-1, 1]) { A.el(g, cx + q * 62 * u, by - 114 * u + bob * .4, 25 * u, 18 * u, '#ff9f47'); for (const z of [-8, 0, 8]) A.line(g, [[cx + (q * 62 + z) * u, by - 104 * u + bob * .4], [cx + (q * 62 + z) * u, by - 98 * u + bob * .4]], '#d96a1a', 2.4 * u); }
  A.at(g, cx - 48 * u, by - 34 * u, 1.5 * u, q => { q.globalAlpha = .75; A.el(q, 0, 4, 10, 8, '#8a5a2e'); for (const [x, y] of [[-12, -5], [-4.6, -12], [4.6, -12], [12, -5]]) A.el(q, x, y, 3.6, 5, '#8a5a2e'); });
  [[2, .12, 28], [3, .5, 44], [4, .84, 26]].forEach(([o, x, y], i) => A.at(g, w * x + Math.sin(t * .7 + i) * 10 * u, by + y * u, 2.7 * u, q => { if (Math.cos(t * .7 + i) < 0) q.scale(-1, 1); A.cat(q, o, calm ? 0 : t * 7 % 4); }));
}
function acts() { // 點了自己的箱子：下排換成升級與改建
  const i = s && tap.length === 1 && own(tap[0]) ? tap[0] : -1, n = s?.nodes[i], lk = s?.lv.k, on = n && lk >= C.OPEN.up; $('act').hidden = !on; $('pct').hidden = !!on; if (!on) { actKey = ''; return; }
  const ks = KINDS.filter(q => q !== n.k), ok = [C.can(s, i, 'up'), ...ks.map(q => C.can(s, i, q))], key = [i, n.k, n.lv, ok, n.busy > 0].join(); if (key === actKey) return; actKey = key;
  $('act').innerHTML = `<button class="up" data-w="up" ${ok[0] ? '' : 'disabled'}><span>${n.busy > 0 ? '施工中' : n.lv > 1 ? '最高級' : '升級'}<small>${n.lv > 1 ? `裝 ${KIND[n.k].cap[2]} 隻` : `−${C.UPCOST[n.lv]} 隻`}</small></span></button>` + ks.map((q, j) => { const open = lk >= C.OPEN[q]; return `<button data-w="${q}" ${open && ok[j + 1] ? '' : 'disabled'}><img alt="" src="${boxPic(q, 0, 1)}"><span>${KIND[q].name}<small>${open ? `−${C.SWAP} 隻` : `第${C.OPEN[q]}關`}</small></span></button>`; }).join('');
}
$('act').onclick = e => { const b = e.target.closest('[data-w]'); if (!b || b.disabled || !s || held || !tap.length) return; if (C.work(s, tap[0], b.dataset.w)) { toast(b.dataset.w === 'up' ? '疊高了一層' : `改建成${KIND[b.dataset.w].name}：${KIND[b.dataset.w].say}`, 2400); actKey = ''; acts(); } };
function hud() {
  if (!s) return; tap = tap.filter(own); $('ln').textContent = title(s.lv); $('lt').textContent = `${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}`; const sum = [0, 0, 0, 0, 0]; s.nodes.forEach(n => sum[n.o] += n.o ? n.n : 0); s.cats.forEach(c => sum[c.o]++); const all = sum.reduce((a, b) => a + b, 0) || 1;
  [...$('bar').children].forEach((e, i) => { e.style.width = sum[i + 1] / all * 100 + '%'; e.style.background = A.GANG[i + 1]; }); for (const i in ICON) $('sk-' + i).classList.toggle('on', armed === i || (i === 'nap' && s.nap > 0) || (i === 'nip' && s.nip > 0) || (i === 'dome' && s.dome > 0)); acts(); if (performance.now() > toastT) $('toast').hidden = true;
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
  if (s && !held && !s.over) { acc += dt * rate; while (acc >= 1 / 60 && !s.over) { C.step(s, 1 / 60); acc -= 1 / 60; } hear(); if (s.over) { held = true; const me = s; setTimeout(() => { if (s === me) finish(); }, 800); } }
  if (s) {
    if (!bg || bg.s !== s) { bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; bg.s = s; A.scene(bg.getContext('2d'), s, cv.width, cv.height, g => { g.translate(ox * dpr, oy * dpr); g.scale(S, S); }, [-ox / k, -oy / k, (cw - ox) / k, (ch - oy) / k]); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); field(); fx = fx.filter(p => (p.l -= dt * (p.txt ? 1 : 2)) > 0);
    for (const p of fx) if (p.pool) { ctx.globalAlpha = p.l * .6; A.el(ctx, p.x, p.y, 66 * (1.1 - p.l * .3), 60 * (1.1 - p.l * .3), '#8fdcf0'); ctx.globalAlpha = 1; }
    drawGame();
    for (const p of fx) { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; ctx.globalAlpha = Math.min(1, p.l * 1.5); if (p.txt) text(p.txt, p.x, p.y, p.z, p.c); else if (p.ring) { ctx.strokeStyle = p.c; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(p.x, p.y, 28 + (1 - p.l) * 36, 21 + (1 - p.l) * 28, 0, 0, 7); ctx.stroke(); } else if (p.jet) A.curve(ctx, [p.x, p.y - 14], [(p.x + p.tx) / 2, Math.min(p.y, p.ty) - 26], [p.tx, p.ty - 5], '#49b8e8', 3.4); else if (!p.pool) A.el(ctx, p.x, p.y, p.z, p.z, p.c); } ctx.globalAlpha = 1;
    if (now - shown > 160) { shown = now; hud(); }
  } else if (!$('home').hidden) drawHome();
  requestAnimationFrame(frame);
}
const ro = new ResizeObserver(fit); ro.observe(app); home(); requestAnimationFrame(frame); document.fonts?.ready.then(() => fit());
// 給 App 外殼用：鏡頭孔高度、返回鍵
window.setTop = px => { sat = Math.max(0, Math.min(90, +px || 0)); document.documentElement.style.setProperty('--sat', sat + 'px'); fit(); };
window.goBack = () => { if (!$('veil').hidden) { ($('p1') || $('ok') || $('e4'))?.click(); return 'stay'; } if (s && !$('hud').hidden) { if (tap.length || armed) { tap = []; armed = null; hud(); } else pauseBox(); return 'stay'; } if ($('home').hidden) { home(); return 'stay'; } return 'exit'; };
if (location.hostname === '127.0.0.1') window.__t = { get s() { return s; }, start: n => start(C.LEVELS[n - 1]), hold: v => held = v, map: () => ({ k, ox, oy }), pic: boxPic };
}
