import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const destination=path.join(root,'dist-demo');
const roots=new Set(['platform-v2','wukong-ui-refs','assets','vendor']);
const extensions=new Set(['.html','.htm','.css','.js','.mjs','.json','.png','.jpg','.jpeg','.webp','.gif','.svg','.ico','.woff','.woff2','.ttf','.mp3','.wav','.ogg','.mp4','.webm','.pdf','.docx','.pptx','.xlsx','.xls','.csv']);
// Explicitly enumerate version-controlled browser files; never publish local output or credentials.
const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:16*1024*1024}).toString('utf8').split('\0').filter(Boolean);
for (const relative of ['docs/requirements/assessment-rubric-v3.docx', 'platform-v2/assets/jtg-b05-2015.pdf', 'platform-v2/yingshentu.js', 'platform-v2/yingshentu.css', ...['assessment-data.js','assessment-core.js','assessment-store.js','assessment-ui.js','assessment.css'].map(f=>'platform-v2/'+f)]) {
  if (!tracked.includes(relative)) tracked.push(relative);
}
const files=tracked.filter(p=>(roots.has(p.split('/')[0])||p==='docs/requirements/assessment-rubric-v3.docx')&&extensions.has(path.extname(p).toLowerCase())&&!p.split('/').some(s=>s.startsWith('.')));
fs.mkdirSync(destination,{recursive:true});
let bytes=0;
for(const relative of files){
  const source=path.join(root,relative),target=path.join(destination,relative);
  if(!fs.statSync(source).isFile())throw new Error(`Missing browser asset: ${relative}`);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(source,target);
  bytes+=fs.statSync(source).size;
}
const reviewFile=path.join(destination,'platform-v2/review-mode.js');
const localGuard="['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)";
const review=fs.readFileSync(reviewFile,'utf8');
if(review.split(localGuard).length!==2)throw new Error('Review mode guard changed; check public demo isolation.');
fs.writeFileSync(reviewFile,review.replace(localGuard,'true /* public static demo artifact only */'));
const entry='platform-v2/student.html?review=1';
fs.writeFileSync(path.join(destination,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=${entry}"><title>道安天命人 · 演示</title><a href="${entry}">进入六关演示</a></html>`);
fs.writeFileSync(path.join(destination,'robots.txt'),'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(destination,'.nojekyll'),'');
fs.writeFileSync(path.join(destination,'CNAME'),'demo.773769.xyz\n');
fs.writeFileSync(path.join(destination,'demo-ai-status.json'),JSON.stringify({ok:true,configured:false,provider:'deepseek',demo:true}));
fs.writeFileSync(path.join(destination,'demo-version.json'),JSON.stringify({
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim(),
  builtAt:new Date().toISOString(),
  mode:'customer-demo'
}));
fs.writeFileSync(path.join(destination,'_headers'),'/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n');
console.log(`Static customer demo: ${files.length} browser assets, ${(bytes/1024/1024).toFixed(1)} MiB -> dist-demo/`);
