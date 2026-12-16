/* Loaded only by the teacher demo. Fixed local teaching material, never AI/Excel output. */
(() => {
 const H=parent.DaoanCh5;
 if(!H.isPreview()||!H.isDemo())return;
 const D=JianwangData,R=JianwangInquiry,K=Object.keys(D.metrics),label='教师演示样例';
 function prepare(s,step){
  if(!H.isDemo())throw Error('Teacher demo session required');
  s.demo={label:'教师演示·样例，不计入学生作答',material:'教学示例·待替换',generator:'local-fixed-teaching-sample'};
  s.initial={claim:label+'：先考察事故频数与伤亡严重度是否一致。',reason:label+'：频数不能直接代表单起事故后果，需核对四项指标及分母。'};
  s.step=step;s.reached=step;
  if(step===1)return s;
  s.initialSeal={at:Date.now(),answers:R.clone(s.initial)};
  for(const t of D.tables)s.identities[t.id]={coverage:t.meta.coverage,scope:t.meta.scope,problem:String(t.audit.problem),kind:t.audit.kind,basis:t.audit.basis,explanation:label+'：根据原表A—D注释核对。'};
  if(step===2)return s;
  R.attempt(s,'identity',Object.fromEntries(D.tables.map(t=>[t.id,R.identity(t,s.identities[t.id])])),s.identities);
  for(const x of D.readingRows)for(const m of K)s.reading[x.row+'-'+m]=String(D.cell(x.table,x.row,m));
  for(const m of K)s.reading['unit-'+m]=D.metrics[m].unit;
  for(const d of D.derived){s.reading[d.id]=String(d.value);s.reading[d.id+'-unit']=d.unit;s.reading[d.id+'-den']=d.denominator;}
  s.independent=[{at:Date.now(),answers:R.clone(s.reading),label}];
  s.charts=['03','01'].map((table,i)=>{
   const data=D.readingRows.filter(x=>x.table===table).flatMap(x=>K.map(metric=>({table,row:x.row,metric,value:String(D.cell(table,x.row,metric)),unit:D.metrics[metric].unit,year:'2025',version:D.version})));
   const c={id:'chart-'+(i+1),table,title:label+' · 图'+table+'四指标',purpose:label+'：分量纲并列比较，不能证明个案关联或因果。',data,version:D.version,independent:R.clone(s.independent[0]),manual:Object.fromEntries(['range','title','axes','legend','units','points'].map(k=>[k,true])),points:[{index:'0',value:data[0].value},{index:'1',value:data[1].value}],demoSample:true};
   c.csv={name:label+'-图'+table+'.csv',text:'table,row,metric,value,unit,year,version\n'+data.map(r=>Object.values(r).join(',')).join('\n')};
   const svg=JianwangCharts.svg(c);
   c.work={name:label+'-程序作品-非原生Excel.svg',type:'image/svg+xml',size:new TextEncoder().encode(svg).length,dataUrl:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),provenance:'本地程序教学样例；未经原生Excel或真实AI服务处理'};
   return c;
  });
  if(step===3)return s;
  if(!R.read(s).passed)throw Error('Invalid demo reading prerequisites');
  R.attempt(s,'read',R.checksToItems(R.read(s).checks),{reading:s.reading,charts:s.charts});
  s.charts.forEach(c=>{c.checked=true;c.qualified=R.chart(s,c).passed;});
  s.readQualified=R.numericRead(s).every(c=>c.pass)&&R.eligibleCharts(s).length>=2&&K.every(m=>R.eligibleCharts(s).some(c=>c.data.some(r=>r.metric===m)));
  s.chain={refs:s.charts.map(c=>{const r=c.data[0];return{chart:c.id,table:c.table,row:r.row,metric:r.metric,value:r.value,unit:r.unit,denominator:'原始数量，无分母',year:'2025',version:D.version};}),mode:'并列边际分布',phenomenon:label+'：侧面碰撞事故频数较大，坠车的单起死亡人数较高。',evidence:label+'：图03侧面碰撞41680起、死亡3004人，坠车410起、死亡394人；图01超速3140起、死亡569人。',mechanism:label+'：可讨论速度、碰撞能量和保护条件；边际表不足以证实机理。',needed:label+'：需个案配对记录、速度及道路暴露量，再分层核验。'};
  for(const y of D.yoy){s.yoy[y.metric]=String(y.base);s.yoy[y.metric+'-unit']=D.metrics[y.metric].unit;}
  Object.assign(s.yoy,{formula:label+'：基期＝现期÷（1＋同比率），如105÷1.05＝100起。',direction:'财损降，事故与伤亡升',explanation:label+'：可能与事故结构或财损记录口径有关，尚不能认定原因。',needed:label+'：需事故类型、伤亡与财损个案记录及可比口径说明。'});
  if(step===4)return s;
  const chain=R.chain(s);if(!chain.passed||!chain.yoyRecorded)throw Error('Invalid demo chain prerequisites');
  R.attempt(s,'chain',R.checksToItems(chain.checks),{chain:s.chain,yoy:s.yoy});s.chainQualified=chain.chainPassed;
  s.decision={refs:s.charts.map(c=>c.id),finding:label+'：事故频数和单起严重度应分别看待。',knowledge:label+'：区分原始量、构成比及单起死亡人数。',mechanism:label+'：速度和碰撞防护可能影响后果，需进一步验证。',limits:label+'：两张边际表没有个案配对，不能声称超速导致某种形态。',problem:label+'：高后果事故的风险识别仍需补证。',measure:label+'：选取试点开展速度管理与路侧防护排查。',target:label+'：经后续个案与暴露量核实的重点路段。',verify:label+'：收集前后期暴露量与个案数据，比较可比条件下的变化。'};
  if(step===5)return s;
  const decision=R.decision(s);if(!decision.passed)throw Error('Invalid demo decision prerequisites');
  R.attempt(s,'decision',R.checksToItems(decision.checks),s.decision);s.decisionQualified=decision.passed;
  s.reflection={choice:'部分修正',comparison:label+'：保留对严重后果的关注，修正只按频数排序的做法。',reason:label+'：图03中频数与单起死亡人数呈现不同排序。',chart:'chart-1',unresolved:label+'：缺少速度、暴露量及个案配对记录。',self:label+'：已区分技术核验与学术判断，下一步补充个案证据。',confirm:false};
  if(step===6)return s;
  s.reflection.confirm=true;
  if(R.missing(s).length)throw Error('Incomplete demo review prerequisites');
  s.step=6;s.reached=6;
  s.submission={at:Date.now(),schemaVersion:2,snapshot:R.clone(s),boundary:'教师演示样例；浏览器本地执行',dataLabel:D.label};s.step=7;s.reached=7;
  return s;
 }
 function prefillNext(s,step){
  const sample={initial:{},identities:{},reading:{},independent:[],charts:[],chain:{refs:[{},{}]},yoy:{},decision:{refs:[]},reflection:{},rounds:{}};
  prepare(sample,step);
  for(const key of ({2:['identities'],3:['reading','independent','charts'],4:['chain','yoy'],5:['decision'],6:['reflection']}[step]||[]))s[key]=sample[key];
 }
 window.JianwangDemo={prepare,prefillNext};
})();
