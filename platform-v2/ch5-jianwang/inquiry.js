/* Deterministic rules, independent of dialogue. */
(() => {
 const D=window.JianwangData,clone=v=>structuredClone(v),keys=Object.keys(D.metrics);
 const filled=v=>typeof v==='string'&&!!v.trim(),number=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))?Number(v):null,exact=(v,n)=>number(v)!==null&&number(v)===n;
 const check=(id,points,pass,label)=>({id,points,pass:!!pass,label}),result=checks=>({checks,score:checks.reduce((n,c)=>n+(c.pass?c.points:0),0),passed:checks.every(c=>c.pass)});
 function identity(t,a={}){return result([check('coverage',.25,a.coverage===t.meta.coverage,'快报/全项'),check('scope',.25,a.scope===t.meta.scope,'总量/子集'),check('audit',.5,a.problem===String(t.audit.problem)&&a.kind===t.audit.kind&&a.basis===t.audit.basis,'待审记录判断、类型与依据位置')]);}
 function baseCheck(current,rate,answer,unit,expectedUnit){
  if(current===null||rate===null)return{pass:false,status:'缺失数据'};
  if(rate===-100)return{pass:false,status:'同比反算未定义'};
  if(current===0)return{pass:false,status:'零基数同比无定义，须核查原始基数记录'};
  const base=current/(1+rate/100),n=number(answer);
  if(!Number.isFinite(base)||base<0)return{pass:false,status:'基数无定义'};
  return {pass:n!==null&&n>=0&&unit===expectedUnit&&(base===0?n===0:Math.abs(n-base)/Math.abs(base)<=.005+1e-12),status:base===0?'零基数；同比不能由零基期定义':'相对基数误差≤0.5%',base};
 }
 function numericRead(s){
  const r=s.reading||{},checks=keys.map(m=>check('raw-'+m,2,D.readingRows.every(x=>exact(r[x.row+'-'+m],D.cell(x.table,x.row,m)))&&r['unit-'+m]===D.metrics[m].unit,D.metrics[m].label+'原始整数与单位'));
  for(const d of D.derived)checks.push(check(d.id,1,exact(r[d.id],d.value)&&r[d.id+'-unit']===d.unit,d.label+'（保留两位小数）'));
  checks.push(check('denominators',1,D.derived.every(d=>r[d.id+'-den']===d.denominator),'六项分母'));return checks;
 }
 function csv(text){
  const lines=String(text).replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(Boolean);
  if(lines.shift()!=='table,row,metric,value,unit,year,version')throw Error('CSV表头须为 table,row,metric,value,unit,year,version');
  return lines.map(line=>{const c=line.split(',').map(v=>v.trim().replace(/^"(.*)"$/,'$1'));if(c.length!==7)throw Error('CSV每行须有7列，不接受嵌套逗号');return{table:/^\d{1,2}$/.test(c[0])?c[0].padStart(2,'0'):c[0],row:c[1],metric:c[2],value:c[3],unit:c[4],year:c[5],version:c[6]};});
 }
 const sourceOK=(s,id)=>s.rounds?.identity?.accepted?.[id]?.passed===true;
 function mapping(s,c){
  const rows=c?.data||[];
  return !!c&&rows.length>=2&&rows.every(r=>sourceOK(s,r.table)&&r.table===c.table&&r.version===D.version&&String(r.year)==='2025'&&keys.includes(r.metric)&&r.unit===D.metrics[r.metric].unit&&exact(r.value,D.cell(r.table,r.row,r.metric)))&&new Set(rows.map(r=>r.row+'|'+r.metric)).size===rows.length;
 }
 function chart(s,c){
  const mapped=mapping(s,c),points=c?.points||[];
  const manual=!!c&&['range','title','axes','legend','units','points'].every(k=>c.manual?.[k])&&points.length===2&&new Set(points.map(p=>p.index)).size===2&&points.every(p=>c.data?.[p.index]&&exact(p.value,Number(c.data[p.index].value)));
  const record=!!c&&filled(c.title)&&filled(c.purpose)&&!!c.work?.dataUrl&&!!c.independent&&c.version===D.version;
  return {mapped,manual,record,passed:mapped&&manual&&record};
 }
 function eligibleCharts(s){return(s.charts||[]).filter(c=>c.qualified&&chart(s,c).passed);}
 function read(s){
  const checks=numericRead(s);for(let i=0;i<2;i++){const c=s.charts?.[i],v=chart(s,c);checks.push(check('chart-map-'+i,3,v.mapped&&v.record,'图表'+(i+1)+'来源数据与实际作品'),check('chart-manual-'+i,2,v.manual,'图表'+(i+1)+'人工核对与两个数据点'));}return result(checks);
 }
 function comparable(a,b,mode){
  if(!a||!b||a.id===b.id)return false;const x=a.meta,y=b.meta;
  if(mode!=='并列边际分布'||[x,y].some(m=>!m.year||!m.region||!m.coverage||!m.scope||!m.population||!m.version||!m.comparability))return false;
  return x.year===y.year&&x.region===y.region&&x.coverage===y.coverage&&x.scope===y.scope&&x.population===y.population&&x.version===y.version&&x.comparability===y.comparability;
 }
 function citation(s,r={}){
  const t=D.table(r.table),c=eligibleCharts(s).find(c=>c.id===r.chart);
  return !!t&&sourceOK(s,r.table)&&!!c&&c.table===r.table&&c.data.some(v=>v.row===r.row&&v.metric===r.metric&&exact(v.value,number(r.value)))&&exact(r.value,D.cell(r.table,r.row,r.metric))&&r.unit===D.metrics[r.metric]?.unit&&r.denominator==='原始数量，无分母'&&r.year==='2025'&&r.version===D.version;
 }
 function chain(s){
  const c=s.chain||{},refs=c.refs||[],two=refs.length===2&&new Set(refs.map(r=>r.table)).size===2;
  const qual=two&&refs.every(r=>sourceOK(s,r.table)&&eligibleCharts(s).some(c=>c.id===r.chart&&c.table===r.table));
  const comp=two&&comparable(D.table(refs[0].table),D.table(refs[1].table),c.mode);
  const checks=[check('sources',8,qual&&comp,'不同原表、合格图表与已知可比口径'),check('values',6,refs.length===2&&refs.every(r=>citation(s,r)),'证据数值、单位、分母、年份与版本'),check('structure',6,['phenomenon','evidence','mechanism','needed'].every(k=>filled(c[k])),'现象→证据→机理→待验证数据')];
  for(const y of D.yoy)checks.push(check('base-'+y.metric,2,baseCheck(y.current,y.rate,s.yoy?.[y.metric],s.yoy?.[y.metric+'-unit'],D.metrics[y.metric].unit).pass,D.metrics[y.metric].label+'基数'));
  checks.push(check('direction',2,s.yoy?.direction==='财损降，事故与伤亡升','背离方向'));
  const r=result(checks);r.chainPassed=checks.slice(0,3).every(c=>c.pass);
  r.yoyRecorded=D.yoy.every(y=>number(s.yoy?.[y.metric])!==null&&filled(s.yoy?.[y.metric+'-unit']))&&['formula','explanation','needed'].every(k=>filled(s.yoy?.[k]))&&filled(s.yoy?.direction);return r;
 }
 function decision(s){
  const a=s.decision||{},refs=a.refs||[];
  return result([check('references',6,refs.length>0&&refs.every(id=>eligibleCharts(s).some(c=>c.id===id))&&s.rounds?.chain?.accepted?.sources?.pass&&s.rounds?.chain?.accepted?.values?.pass,'合格证据与已核准证据链关联'),check('knowledge',3,filled(a.finding)&&filled(a.knowledge)&&filled(a.mechanism),'发现、课堂知识与机理记录'),check('advice',4,['problem','measure','target','verify'].every(k=>filled(a[k])),'建议的问题、措施、对象、验证办法'),check('limit',2,filled(a.limits),'适用范围与局限')]);
 }
 function reflection(s){const r=s.reflection||{};return result([check('reflection',2,['choice','comparison','reason','unresolved'].every(k=>filled(r[k])),'初判对照与反思'),check('ref',2,eligibleCharts(s).some(c=>c.id===r.chart),'关联合格证据'),check('self',1,filled(r.self)&&r.confirm===true,'自评核对与正式呈卷')]);}
 function attempt(s,name,items,answers,maxScore){
  const old=s.rounds[name]||{attempts:[],accepted:{},highest:0};
  if(old.attempts.length>=3)return{ok:false,error:'已用尽首次及两次集中重试；未合格材料保留，须课堂补救。'};
  const accepted=clone(old.accepted);
  for(const[id,value]of Object.entries(items))if(!accepted[id]?.pass&&!accepted[id]?.passed)accepted[id]=clone(value);
  const score=Object.values(accepted).reduce((n,x)=>n+(x.score??(x.pass?x.points:0)),0)*(name==='identity'?20/21:1);
  const next={attempts:[...old.attempts,{at:Date.now(),answers:clone(answers),items:clone(items),score}],accepted,highest:Math.max(old.highest,Math.min(maxScore,score))};
  s.rounds[name]=next;return{ok:true,round:next};
 }
 const checksToItems=checks=>Object.fromEntries(checks.map(c=>[c.id,c]));
 function missing(s){
  const m=[];if(!s.initialSeal)m.push('封存独立预判');
  if(Object.keys(s.rounds?.identity?.accepted||{}).length!==21)m.push('21图最终核验记录');
  const charts=eligibleCharts(s);if(charts.length<2||!keys.every(k=>charts.some(c=>c.data.some(r=>r.metric===k))))m.push('至少2张合格图表并覆盖四项指标');
  if(!s.readQualified)m.push('四项辨读与派生任务合格记录');
  if(!s.chainQualified||!chain(s).chainPassed)m.push('不同原表的合格四段证据链');
  if(!chain(s).yoyRecorded)m.push('表13四项反算、方向、公式、解释与待验证数据记录');
  if(!decision(s).passed)m.push('有合格证据的定案与四项建议');
  if(!reflection(s).passed)m.push('初判对照、合格证据、自评与确认');return m;
 }
 function score(s){return Math.round(((s.initialSeal?5:0)+['identity','read','chain','decision'].reduce((n,k)=>n+(s.rounds?.[k]?.highest||0),0)+(s.submission?reflection(s).score:0))*100)/100;}
 window.JianwangInquiry={filled,number,exact,identity,baseCheck,numericRead,csv,sourceOK,mapping,chart,eligibleCharts,read,comparable,citation,chain,decision,reflection,attempt,checksToItems,missing,score,clone};
})();
