// 檢查對手會不會佔地盤，改過 engine.js 就跑一次 node test.js：玩家不動，看沒人要的箱子剩幾個。對手沒在搶就 exit 1
const C=require(process.argv[2]||'./engine.js'),show=process.argv.includes('-v'),T=[20,40,60,90];let bad=0;
for(const lv of C.LEVELS){if(lv.k<3)continue;const sum=T.map(()=>0),N=3;let n0=0,hit=0;for(let i=1;i<=N;i++){const s=C.create(lv);s.rs=i*7919;n0+=s.nodes.filter(n=>!n.o).length/N;let j=0;while(j<T.length){if(!s.over)C.step(s,1/30);s.t<T[j]&&!s.over||(sum[j]+=s.nodes.filter(n=>!n.o).length/N,j++);s.ev.length=0;if(s.nodes[0].o!==1&&s.t<39&&lv.goal?.k!=='guard')hit=1}}
 const took=n0-sum[1],fail=took<(lv.d<.2?.9:Math.min(2,n0*.2))||hit;if(fail)bad++;if(show||fail)console.log(fail?'FAIL':'ok',lv.k,lv.name,'一開始',n0.toFixed(0),'→',T.map((t,j)=>t+'秒 '+sum[j].toFixed(1)).join('、'),hit?'（40 秒內打了老家）':'')}
console.log(bad?bad+' 關的對手沒有好好佔地盤':'每一關的對手都會佔地盤');process.exitCode=bad?1:0;
// 騷擾只會讓對方生貓變慢：不能停住、不能佔領，自己的貓會變少
{
  const s = C.create({ k: 99, room: 0, e: 1, d: .5, seed: 1, par: 100, map: '60/540:o1n2=900 200/540:o1n2=900 340/540:o1n2=900 200/60:o2n0=20 340/60:o2n0=20 60/300:n=5' }), run = t => { for (let i = 0; i < t * 60; i++) { s.think = [9, 9, 9, 9, 9]; C.step(s, 1 / 60); s.ev.length = 0; } };
  for (const a of [0, 1, 2]) C.job(s, 'bug', a, 3); run(20); const [x, y] = [s.nodes[3], s.nodes[4]], x0 = x.n, y0 = y.n, all = () => s.cats.reduce((q, c) => q + c.m, 0), slow = x.bug; run(20);
  const up = x.n - x0, free = y.n - y0, ok = up > 0 && up < free && slow > .3 && slow <= C.SLOW && x.o === 2 && C.slowed(1e6, 0) <= C.SLOW && C.SLOW < 1;
  console.log(ok ? '騷擾只會變慢，不會停住' : '騷擾不對', '三個箱子一起騷擾，慢 ' + Math.round(slow * 100) + '%，20 秒多 ' + up.toFixed(1) + ' 隻，沒被騷擾的多 ' + free.toFixed(1) + ' 隻'); if (!ok) process.exitCode = 1;
}
// 黑森林：隘口沒破進不去，破了才進得去
for (const i of [0, 1, 2]) {
  const s = C.create(C.forest(i, 5, 0)), N = s.nodes, m = C.map(s), at = c => m.lab[Math.floor(c.y / 10) * 40 + Math.floor(c.x / 10)], g = N.findIndex(n => n.gate && n.nat === 2), h = N.findIndex(n => n.o === 2), yard = at(N[h]); let inside = 0;
  const run = t => { for (let j = 0; j < t * 60; j++) { s.think = [9, 9, 9, 9, 9]; C.step(s, 1 / 60); s.ev.length = 0; for (const c of s.cats) if (c.o === 1 && at(c) === yard) inside++; } };
  N[0].n = 300; N[g].n = 5000; C.send(s, 0, h, 1); run(25); const shut = !inside && N[g].o === 2 && C.bar(s, 1, 0, h) === g; N[g].n = 5; N[0].n = 300; C.send(s, 0, h, 1); run(25); const open = N[g].o === 1 && C.bar(s, 1, 0, h) < 0; N[g].n = 200; C.send(s, g, h, 1); run(12);
  const ok = shut && open && inside > 0 && N[h].o === 1; console.log(ok ? C.FOREST[i].name + '：隘口沒破進不去，破了進得去' : C.FOREST[i].name + ' 的隘口不對'); if (!ok) process.exitCode = 1;
}
