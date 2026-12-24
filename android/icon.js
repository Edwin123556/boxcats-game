// 圖示：橘貓從紙箱探頭，用遊戲自己的畫筆畫
const { chromium } = require('playwright'), fs = require('fs'), D = __dirname + '/../game/';
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage(); await p.setContent('<body></body>'); await p.addScriptTag({ content: fs.readFileSync(D + 'art.js', 'utf8') + ';window.A=Art' });
  const r = await p.evaluate(() => {
    const url = c => c.toDataURL('image/png').split(',')[1], mk = (px, fn) => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / 108, px / 108); fn(g); return url(c); };
    const bg = g => { g.fillStyle = '#ffc93c'; g.fillRect(0, 0, 108, 108); g.save(); g.transform(1, .3, -.35, 1, 70, 14); g.fillStyle = '#ffe28f'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 17, j * 19, 15, 17); g.restore(); };
    const fg = g => { A.poly(g, [[28, 66], [14, 58], [27, 53], [38, 65]], '#ecc48c'); A.poly(g, [[80, 66], [94, 58], [81, 53], [70, 65]], '#ecc48c'); A.box(g, 29, 61, 50, 10, 1.5, '#8a5a2e'); A.at(g, 54, 71, 2.35, h => A.face(h, 1)); A.box(g, 27, 67, 54, 41, 2.5, '#d9a869'); g.fillStyle = '#b9834a'; g.fillRect(73, 69, 8, 39); g.fillStyle = '#ecc48c'; g.fillRect(27.5, 67, 53, 2); A.box(g, 50, 67, 8, 13, .6, '#f6e3bd'); for (const q of [-1, 1]) { A.el(g, 54 + q * 15, 68, 6.4, 4.6, '#ff9f47'); for (const z of [-2, 0, 2]) A.line(g, [[54 + q * 15 + z, 70.6], [54 + q * 15 + z, 72]], '#d96a1a', .8); } };
    const old = px => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.beginPath(); g.roundRect(0, 0, px, px, px * .24); g.clip(); g.scale(px / 76, px / 76); g.translate(-16, -16); bg(g); fg(g); return url(c); };
    return { bg: mk(432, bg), fg: mk(432, fg), x3: old(192), x2: old(144), big: old(512) };
  });
  const w = (f, d) => fs.writeFileSync(f, Buffer.from(d, 'base64')); w('res/drawable-xxxhdpi/icon_bg.png', r.bg); w('res/drawable-xxxhdpi/icon_fg.png', r.fg); w('res/mipmap-xxxhdpi/icon.png', r.x3); w('res/mipmap-xxhdpi/icon.png', r.x2); w('icon_preview.png', r.big); await b.close();
})();
