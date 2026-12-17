import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const root='platform-v2/ch5-jianwang/',g={crypto:globalThis.crypto};g.window=g;g.globalThis=g;vm.createContext(g);
for(const f of ['real-data','five-data','five-core','table13-full','five-views'])vm.runInContext(fs.readFileSync(root+f+'.js','utf8'),g);
const C=g.JW5,D=g.JW5Data,s=C.fresh(731);s.prediction.causes=['汽车事故最多'];s.prediction.text='本人预判';C.seal(s);C.stamp(s,'13',{coverage:'快报',scope:'总量'});[130,46,199,854523].forEach((v,i)=>C.calc(s,D.yoy[i].metric,v));
const html=g.JW5Views({state:()=>s,data:()=>D,C}).xChart();
assert.deepEqual([...html.matchAll(/<text x="340"[^>]*>([^<]+)<\/text>/g)].map(m=>m[1]),['受伤人数 +20.1%','事故次数 +14.62%','死亡人数 +8.7%','财产损失 -36.68%']);
const leaders=[...html.matchAll(/<path d="M300 ([\d.]+)L325 ([\d.]+)H330"/g)].map(m=>[Number(m[1]),Number(m[2])]);
assert.equal(leaders.length,4);for(let i=1;i<leaders.length;i++){assert(leaders[i][0]>leaders[i-1][0]);assert(leaders[i][1]>leaders[i-1][1]);}
assert(html.includes('<td>130起</td>')&&html.includes('<td>854,523元</td>'));
const play=fs.readFileSync(root+'five-play.js','utf8');assert(!play.includes('${t.range}'));assert(play.includes("四指标合计：${t.total.join(' / ')}"));assert(play.includes('${t.period} · ${t.release}'));
console.log('PASS: upper summary has period/original header/totals only; descending 2025 labels and strictly ordered leader endpoints eliminate crossings; true bases unchanged.');
