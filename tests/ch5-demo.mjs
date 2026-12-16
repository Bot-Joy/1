/* Namespace boundaries, current-stage editability and immutable legacy archives. */
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const source=async name=>fs.readFile(new URL('../platform-v2/'+name,import.meta.url),'utf8');
const adapter=await source('ch5-jianwang.js');
const modules=await Promise.all(['data','inquiry','charts','demo'].map(n=>source('ch5-jianwang/'+n+'.js')));
const records=new Map([['daoan.jianwang.platform.v2:preview%3AT%3Atrial%3Aold','{"initialSeal":{"at":1},"submission":{"score":100},"rounds":{"read":{"highest":25}}}'],['daoan.jianwang.platform.v1:old','untouched archive']]);
const baseline=JSON.stringify([...records]);
function host(mode='teacher_preview',query='?trial=old&demo=panel'){
 const location={href:'http://local/student.html'+query+'&legacy=1',search:query+'&legacy=1'};
 const app={__DAOAN_AUTH__:{mode,teacherSession:{account:'T'},studentSession:{account:'Learner'}},addEventListener(){}};
 const ctx={window:app,URL,URLSearchParams,location,crypto:{randomUUID},history:{replaceState(a,b,url){location.href=String(url);location.search=new URL(url).search;}},localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}};
 vm.runInNewContext(adapter,ctx);return app.DaoanCh5;
}
const H=host();assert.equal(H.getState().submission.score,100);assert(H.demo.start());
const key=H.storageKey();assert(key.startsWith('daoan.jianwang.teacher-demo.v3:'));
H.loadForStage();assert(H.persist({schemaVersion:2,demo:{label:'sample'},initialSeal:{at:2},rounds:{}}));
const H2=host();assert(H2.demo.start());assert.notEqual(H2.storageKey(),key);
H2.loadForStage();assert(H2.persist({schemaVersion:2,marker:'second tab'}));
const secondKey=H2.storageKey(),secondValue=records.get(secondKey);
assert(H.demo.select(3));assert.equal(records.get(key),undefined);assert.equal(records.get(secondKey),secondValue);
assert(H.demo.exit());assert.equal(H.storageKey(),'daoan.jianwang.platform.v2:preview%3AT%3Atrial%3Aold');
assert.equal(JSON.stringify([...records].filter(([k])=>!k.startsWith('daoan.jianwang.teacher-demo.'))),baseline);
const student=host('student','?trial=old&demo=panel');assert(!student.demo.start());assert(!student.demo.select(7));assert(!student.isDemo());assert.equal(student.storageKey(),'daoan.jianwang.platform.v2:Learner');
const ctx={window:{},parent:{DaoanCh5:{isPreview:()=>true,isDemo:()=>true}},structuredClone,TextEncoder,encodeURIComponent,Date};
vm.createContext(ctx);
for(const [i,code] of modules.entries()){
 vm.runInContext(code,ctx);
 if(i===0)ctx.JianwangData=ctx.window.JianwangData;
 if(i===1)ctx.JianwangInquiry=ctx.window.JianwangInquiry;
 if(i===2)ctx.JianwangCharts=ctx.window.JianwangCharts;
}
const R=ctx.JianwangInquiry,D=ctx.JianwangData,T=ctx.window.JianwangDemo;
const fresh=()=>({initial:{},identities:{},reading:{},independent:[],charts:[],chain:{refs:[{},{}]},yoy:{},decision:{refs:[]},reflection:{},rounds:{}});
for(let step=1;step<=7;step++){
 const s=T.prepare(fresh(),step);assert.equal(s.step,step);
 if(step<7)assert(!s.submission);
 if(step===1)assert(!s.initialSeal);
 if(step===2){assert.equal(Object.keys(s.identities).length,21);assert(!s.rounds.identity);s.identities['01'].coverage='快报';assert(!R.identity(D.table('01'),s.identities['01']).passed);}
 if(step===3){assert(!s.readQualified);assert(!s.rounds.read);assert(R.read(s).passed);assert(s.charts.every(c=>!c.qualified));s.charts[0].points[0].value='0';assert(!R.read(s).passed);}
 if(step===4){assert(s.readQualified);assert(!s.rounds.chain);assert(R.chain(s).passed);s.chain.refs[0].value='0';assert(!R.chain(s).chainPassed);}
 if(step===5){assert(s.chainQualified);assert(!s.rounds.decision);assert(R.decision(s).passed);s.decision.refs=['missing'];assert(!R.decision(s).passed);}
 if(step===6){assert(s.decisionQualified);assert(!s.reflection.confirm);assert(R.missing(s).includes('初判对照、合格证据、自评与确认'));s.reflection.confirm=true;assert.equal(R.missing(s).length,0);}
 if(step===7)assert(s.submission);
 assert(!/"(?:score|highest)":/.test(JSON.stringify(s)));
}
const s=T.prepare(fresh(),1);s.initial.claim='my edited sample';s.initialSeal={answers:structuredClone(s.initial)};T.prefillNext(s,2);assert.equal(s.initialSeal.answers.claim,'my edited sample');assert.equal(Object.keys(s.identities).length,21);
const legacy={rounds:{read:{highest:25,attempts:[{score:12,answers:{first:true}}],accepted:{x:{pass:true,points:5}}}}};
const oldAttempt=JSON.stringify(legacy.rounds.read.attempts[0]);R.attempt(legacy,'read',{x:{pass:false},y:{pass:false}},{second:true});
assert.equal(legacy.rounds.read.highest,25);assert.equal(JSON.stringify(legacy.rounds.read.attempts[0]),oldAttempt);assert(legacy.rounds.read.accepted.x.pass);assert(!('score' in legacy.rounds.read.attempts[1]));
assert(!/"(?:score|highest|points)":\d/.test(JSON.stringify(R.taskFacts(legacy))));assert.equal(R.taskFacts({points:[{index:'0',value:'100'}]}).points.length,1);
ctx.parent.DaoanCh5.isDemo=()=>false;assert.throws(()=>T.prepare(fresh(),4));
console.log('PASS: six editable demos, qualified prerequisites, wrong-answer rejection, unique namespaces, reset/exit isolation, student denial, legacy archive preservation, no new game scores.');
