/* Rendering compatibility and artifact immutability, separate from gameplay rules. */
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const context={window:{},TextDecoder,Uint8Array,atob};
for(const name of ['data','charts'])vm.runInNewContext(await fs.readFile(new URL('../platform-v2/ch5-jianwang/'+name+'.js',import.meta.url),'utf8'),context);
const renderer=context.window.JianwangCharts;
const saved=JSON.parse(await fs.readFile(new URL('../docs/design/chapter-five/six-stage-real-submission.json',import.meta.url),'utf8'));
const before=JSON.stringify(saved);
for(const c of saved.submission.snapshot.charts){
 const view=renderer.display(c);
 assert(view.program&&view.redrawn,'Recognize exact legacy program artifact');
 const svg=decodeURIComponent(view.url.slice(view.url.indexOf(',')+1));
 assert(svg.includes('data-jianwang-layout="2"'));
 assert.equal((svg.match(/data-jianwang-panel=/g)||[]).length,4);
 assert.equal((svg.match(/data-role="value"/g)||[]).length,c.data.length);
 for(const r of c.data)assert(svg.includes('>'+r.value+'</text>'));
 const current={...c,work:{dataUrl:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}};
 assert.equal(renderer.display(current).redrawn,false);
 assert.equal(renderer.display(current).program,true);
 await fs.writeFile(new URL('../docs/design/evidence/ch5/layout-fix-chart-'+c.table+'.svg',import.meta.url),svg);
}
assert.equal(JSON.stringify(saved),before,'Renderer must not modify saved artifacts or snapshot');
const c=saved.charts[0];
for(const dataUrl of ['data:image/png;base64,cG5n','data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><text>学生独立作品</text></svg>')]){
 const own={...c,work:{dataUrl}};
 assert.equal(renderer.display(own).url,dataUrl);
 assert.equal(renderer.display(own).program,false);
}
if(process.argv[2]){
 const html=await fs.readFile(process.argv[2],'utf8');
 const urls=[...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(urls.length,2);
 urls.forEach((url,i)=>assert.equal(decodeURIComponent(url.slice(url.indexOf(',')+1)),renderer.svg(saved.submission.snapshot.charts[i])));
}
console.log('PASS: legacy/current local SVG compatibility, unchanged quantities, original uploads and sealed snapshot preserved.');
