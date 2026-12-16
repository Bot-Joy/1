import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code=fs.readFileSync(new URL('../platform-v2/ch5-jianwang.js',import.meta.url),'utf8');
const oldKey='daoan.jianwang.platform.v2:preview%3AT%3Atrial%3Aold';
const firstKey='daoan.jianwang.platform.v3:preview%3AT%3Atrial%3Aold';
const records=new Map([[oldKey,'{"initialSeal":{"at":1},"submission":{"score":100}}'],[firstKey,'{"schemaVersion":3,"initialSeal":{"at":2},"submission":{"at":3}}'],['daoan.jianwang.platform.v1:student','legacy untouched']]);
const before=JSON.stringify([...records]);
function host(mode='teacher_preview',query='?trial=old&demo=panel'){
 const location={href:'http://local/student.html'+query,search:query};
 const app={__DAOAN_AUTH__:{mode,teacherSession:{account:'T'},studentSession:{account:'L'}},state:{noAiActive:false,noAiMode:'jinzifa'},DaoanChapterPack:{setNoAiLock(){}},addEventListener(){}};
 const ctx={window:app,URL,URLSearchParams,location,crypto:globalThis.crypto,history:{replaceState(a,b,url){location.href=String(url);location.search=new URL(url).search}},localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}};
 vm.runInNewContext(code,ctx);return {H:app.DaoanCh5,app};
}
const {H,app}=host();assert.equal(H.storageKey(),'daoan.jianwang.platform.v5:preview%3AT%3Atrial%3Aold');
H.syncLock();assert(!app.state.noAiActive,'unopened ch5 must never lock another chapter');
H.loadForStage();assert(H.persist({schemaVersion:5,claimed:true}));H.syncLock();assert(app.state.noAiActive);assert.equal(app.state.noAiMode,'ch5_meditate');
assert(H.persist({schemaVersion:5,claimed:true,initialSeal:{at:2}}));H.syncLock();assert(!app.state.noAiActive);
app.DaoanCh1={getState:()=>({started:true,sealed:false})};H.syncLock();assert(app.state.noAiActive);assert.equal(app.state.noAiMode,'ch1_meditate');
app.DaoanCh1={getState:()=>({started:true,sealed:true})};H.syncLock();assert(!app.state.noAiActive);
assert(H.demo.start());const k1=H.storageKey();assert(k1.startsWith('daoan.jianwang.teacher-demo.v3:'));
H.loadForStage();assert(H.persist({schemaVersion:5,marker:'sample one'}));const saved=records.get(k1);
const h2=host().H;assert(h2.demo.start());assert.notEqual(h2.storageKey(),k1);assert(h2.demo.select(6));assert(!h2.demo.select(7));assert.equal(records.get(k1),saved);
assert(H.demo.exit());assert(H.storageKey().startsWith('daoan.jianwang.platform.v5:'));
const student=host('student','?preview=teacher&demo=panel&trial=ignore').H;assert(!student.demo.start());assert(!student.demo.select(5));assert(!student.isDemo());assert.equal(student.storageKey(),'daoan.jianwang.platform.v5:L');
const legacy=host('teacher_preview','?trial=old&legacy=1').H;assert.equal(legacy.storageKey(),oldKey);assert.equal(legacy.getState().submission.score,100);legacy.loadForStage();assert(!legacy.persist(legacy.getState()));assert.equal(JSON.stringify([...records].filter(([k])=>k.includes('platform.v1:')||k.includes('platform.v2:')||k.includes('platform.v3:'))),before);
assert(legacy.demo.start());assert(legacy.storageKey().startsWith('daoan.jianwang.teacher-demo.v3:'));assert(legacy.demo.select(5));assert(!legacy.demo.select(7));assert(legacy.demo.exit());assert.equal(legacy.storageKey(),oldKey);assert.equal(records.get(oldKey),JSON.parse(before)[0][1]);
const first=host('teacher_preview','?trial=old&archive=3').H;assert.equal(first.storageKey(),firstKey);first.loadForStage();assert(!first.persist(first.getState()));assert(first.demo.start());assert(first.storageKey().startsWith('daoan.jianwang.teacher-demo.v3:'));assert(first.demo.exit());assert.equal(first.storageKey(),firstKey);assert.equal(records.get(firstKey),JSON.parse(before)[1][1]);
console.log('PASS host: v5 isolation, v3/v2 archives reject writes, teacher sample v3 restores archive, student denial and existing ch1 lock preserved.');
