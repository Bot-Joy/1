/* Six-stage chapter. Shared shell, scroll, drawer, save adapter remain host-owned. */
(() => {
 'use strict';
 const H=parent.DaoanCh5,namespace=H.storageKey(),D=JianwangData,R=JianwangInquiry,$=q=>document.querySelector(q),K=Object.keys(D.metrics);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const names=['暮馆受命','打坐预判','验明身份','四项辨读与Excel','跨表串联与表13','学生定案建议','初判对照与呈卷','只读回顾'];
 let raw=H.loadForStage(),s=raw.schemaVersion===2?raw:{schemaVersion:2,claimed:Date.now(),revision:0,step:0,reached:0,initial:{},identities:{},reading:{},independent:[],charts:[],chain:{refs:[{},{}]},yoy:{},decision:{refs:[]},reflection:{},rounds:{},aiChat:[],log:[]};
 if(raw.dataSnapshot)Object.assign(D,R.clone(raw.dataSnapshot));
 s.dataSnapshot||=R.clone({label:D.label,version:D.version,metrics:D.metrics,total:D.total,tables:D.tables,readingRows:D.readingRows,derived:D.derived,yoy:D.yoy});
 s.owner||=R.clone(H.owner());
 if(H.isDemo()&&raw.schemaVersion!==2)JianwangDemo.prepare(s,H.demo.step());
 let active='01',tab=s.submission?'original':'raw',chainTab='chain',chartIndex=0,reviewChart=0,paused=false,stale=false,mission=false,sealPreview=false;
 const locked=()=>!!s.submission, exhausted=n=>(s.rounds[n]?.attempts.length||0)>=3;
 const viewActions=['closeDialog','export','exportJson','newPreview','expandTable','expandReview','expandWork','reviewOriginal','reviewReference','reviewAttempts','rawTab','derivedTab','chartsTab','chart0','chart1','chainTab','yoyTab','startDemo','demo1','demo2','demo3','demo4','demo5','demo6','demo7','resetDemo','exitDemo'];
 const b=(action,text,disabled=false,cls='')=>'<button type="button" data-action="'+action+'" class="'+cls+'" '+(disabled||(locked()&&!viewActions.includes(action))?'disabled':'')+'>'+text+'</button>';
 function get(path){return path.split('.').reduce((o,k)=>o?.[k],s);}
 function put(path,value){const parts=path.split('.');let o=s;for(const k of parts.slice(0,-1))o=o[k]??={};o[parts.at(-1)]=value;}
 function input(path,label,type='text',disabled=false){return '<label>'+label+'<input aria-label="'+esc(label)+'" data-path="'+path+'" type="'+type+'" value="'+esc(get(path))+'" '+(locked()||disabled?'disabled':'')+' '+(type==='number'?'step="any"':'maxlength="500"')+'></label>';}
 function field(path,label,disabled=false){return '<label>'+label+'<textarea aria-label="'+esc(label)+'" data-path="'+path+'" rows="3" maxlength="7000" '+(locked()||disabled?'readonly':'')+'>'+esc(get(path))+'</textarea></label>';}
 function select(path,label,items,disabled=false){return '<label>'+label+'<select aria-label="'+esc(label)+'" data-path="'+path+'" '+(locked()||disabled?'disabled':'')+'><option value="">请选择</option>'+items.map(x=>{const[v,t]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(v)+'" '+(String(get(path))===String(v)?'selected':'')+'>'+esc(t)+'</option>';}).join('')+'</select></label>';}
 function checkbox(path,label,disabled=false){return '<label class="tick"><input type="checkbox" data-path="'+path+'" aria-label="'+esc(label)+'" '+(get(path)?'checked':'')+' '+(locked()||disabled?'disabled':'')+'>'+label+'</label>';}
 function note(msg){$('#notice').textContent=msg;$('#notice').classList.add('visible');clearTimeout(note.timer);note.timer=setTimeout(()=>$('#notice').classList.remove('visible'),4500);}
 function save(){
  if(stale||namespace!==H.storageKey())return false;s.revision++;s.savedAt=Date.now();
  const ok=H.persist(s);$('#saveStatus').textContent=ok?'草稿已存 · v'+s.revision:'保存失败或其他标签已更新 · 请导出后刷新';
  if(!ok){stale=true;note('本地存储失败或版本冲突；请导出当前作品并刷新，不计学业重试。');}
  return ok;
 }
 function go(n){if(n<0||n>s.reached||(!s.initialSeal&&n>1))return;s.step=n;if(!locked())save();render();scrollTo(0,0);}
 function advance(n){const previous=R.clone(s);if(H.isDemo())JianwangDemo.prefillNext(s,n);s.reached=Math.max(s.reached,n);s.step=n;if(save()){render();scrollTo(0,0);}else{s=previous;render();}}
 function status(name){
  const r=s.rounds[name];return '<p class="program">【程序核验】'+(r?'已核验 '+r.attempts.length+'/3 次'+(exhausted(name)?' · 确定性核验已锁定；未合格须课堂补救':' · 已通过项保留，未通过项集中重试'):'草稿自由编辑 · 必填提示不计重试')+'</p>';
 }
 function checks(name){
  const r=s.rounds[name];if(!r)return '';
  return '<details class="feedback"><summary>程序核验记录与未通过项</summary>'+Object.entries(r.accepted).map(([id,x])=>name==='identity'?'<p>图'+id+' · '+(x.passed?'已获来源资格':'未合格 · 暂无来源资格')+'<small>'+x.checks.filter(c=>!c.pass).map(c=>c.label).join('、')+'</small></p>':'<p>'+esc(x.label)+' · '+(x.pass?'核验通过':'尚未通过')+'</p>').join('')+'</details>';
 }
 function table(t){
  return '<div class="table-scroll"><table><caption>图'+t.id+' · '+esc(t.title)+'<span>'+D.label+' · '+D.version+'</span></caption><thead><tr><th>对象</th>'+K.map(m=>'<th>'+D.metrics[m].label+'<small>（'+D.metrics[m].unit+'）</small></th>').join('')+'</tr></thead><tbody>'+t.rows.map(r=>'<tr><th>'+r.name+'</th>'+K.map(m=>'<td>'+r.values[m]+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="source"><p>A · 出处：'+t.meta.source+'；2025年；'+t.meta.region+'；'+t.meta.coverage+'统计；版本 '+t.meta.version+'</p><p>B · 范围：'+t.meta.object+'；'+t.meta.scope+'（相对于'+t.meta.parentPopulation+'）；'+t.meta.grain+'</p><p>C · 数值注释：构成比小数0.22；'+(t.id==='13'?'本表是独立小样本，无大样本分母。':'大样本总体100000起／10000死亡人数／150000受伤人数／100000万元；各指标分别作分母。')+'</p><p>D · 对照注释：同年快报90起、全项100起，非前后年份；机动车事故80起属于全部道路事故子集。</p></div>';
 }
 function intro(){
  if(mission)return DaoanRitual.mission({label:'第五关勘数委托书',left:'<p class="eyebrow">第五回 · 身本忧</p><h2>鉴往知来</h2><p>二十一图，皆藏案情。侦探，请开场。</p><p>道安天命人，从独立预判出发，以原表、亲手图表与证据链形成自己的调查卷。</p><p class="demo">'+D.label+' · 待正式原表替换</p>',right:'<h3>本卷六环节</h3><ol><li>打坐预判，核对封存后开放追问</li><li>21图验明身份与辨错</li><li>四项辨读，Excel双图与人工核对</li><li>不同原表串联，表13同比反算</li><li>独立定案与改善建议</li><li>对照初判，自评呈卷与只读回顾</li></ol><p>程序核验任务事实、来源与图表资格；课程正式评价保持待评。本地预设追问尚未连接真实AI。</p>'+b('begin','领命 · 独立落笔 →',false,'primary')});
  return '<section class="opening"><p class="eyebrow">第五回 · 根器「身本忧」</p><h1>鉴往知来</h1><h2>影神图侦探</h2><p>二十一图，皆藏案情。侦探，请开场。</p><p class="small">'+D.label+' · 个人独立调查 · 六环节循证</p>'+b('mission','展开勘数委托书 →',false,'primary')+'</section>';
 }
 function initial(){
  const a=s.initialSeal?.answers||s.initial;
  return '<section class="quiet"><header class="sitHeader"><div class="sitCountryTag">一 · 打坐预判</div><h2 class="sitTitle">先留一笔初判</h2><p>道安天命人，先独立写下你预判的事故主因，以及此刻的判断依据。</p></header><p class="program">'+(s.initialSeal?'【程序】初判已封存，原稿保留。':'独立预判中 · 老猴子暂不介入')+'</p><div class="sitForm">'+(s.initialSeal?'<div class="readonly-copy"><h3>预判主因</h3><p>'+esc(a.claim)+'</p><h3>目前依据</h3><p>'+esc(a.reason)+'</p></div>':field('initial.claim','预判主因')+field('initial.reason','目前依据'))+(sealPreview&&!s.initialSeal?'<section class="seal-preview"><h3>核对待封存原文</h3><p>'+esc(a.claim)+'</p><p>'+esc(a.reason)+'</p>'+b('seal','确认封存原文 · 开卷验图 →',false,'primary')+b('editInitial','继续编辑')+'</section>':s.initialSeal?b('identity','初判已封 · 开卷验图 →',false,'primary'):b('previewSeal','核对原文并封存 →',false,'primary'))+'<p class="small">封存前自由编辑，不计重试；本环节不设独立倒计时。</p></div></section>';
 }
 function identity(){
  const t=D.table(active),a=s.identities[active]||{},r=s.rounds.identity?.accepted?.[active],done=r?.passed,disabled=done||exhausted('identity');
  return '<div class="identity-grid"><nav class="cabinet" aria-label="21图目录">'+D.tables.map(t=>'<button data-table="'+t.id+'" class="'+(active===t.id?'active':'')+'">图'+t.id+' '+t.title+'<small>'+(s.rounds.identity?.accepted?.[t.id]?.passed?'来源合格':s.rounds.identity?.accepted?.[t.id]?'未合格 · 有记录':s.identities[t.id]?.basis?'草稿已填':'待核验')+'</small></button>').join('')+'</nav><article class="reading">'+table(t)+b('expandTable','放大当前原表')+'</article><aside class="verify"><h3>当前核验 · 图'+active+'</h3><p class="small">身份来自原表注释；待审批注可正确也可有错，原始数据始终保留。</p>'+select('identities.'+active+'.coverage','统计口径',['快报','全项'],disabled)+select('identities.'+active+'.scope','总体范围',['总量','子集'],disabled)+'<p class="audit-text">'+esc(t.audit.text)+'</p>'+select('identities.'+active+'.problem','待审记录有无问题',[['false','无问题'],['true','有问题']],disabled)+select('identities.'+active+'.kind','记录类型',['无误','百分数换算','统计口径混用','子集冒充总体'],disabled)+select('identities.'+active+'.basis','原表依据位置',[['A','A · 出处与表头'],['B','B · 范围与总体'],['C','C · 数值与分母注释'],['D','D · 对照口径注释']],disabled)+field('identities.'+active+'.explanation','自写依据说明（留档，不按关键词判分）',disabled)+'<p class="program">'+(done?'【程序】身份与口径核验通过 · 已获来源资格。':r?'【程序】尚未通过，暂无来源资格。':'草稿待核验')+'</p>'+b('nextTable',active==='21'?'已填写 · 回到集中核验':'保留草稿 · 下一图 →',false,'accent-btn')+'</aside></div>'+status('identity')+checks('identity')+'<div class="action-row"><span>覆盖 '+Object.keys(s.rounds.identity?.accepted||{}).length+'/21 · 合格 '+D.tables.filter(t=>R.sourceOK(s,t.id)).length+'/21</span>'+b('checkIdentity','集中核验21图（首次＋两次重试）',exhausted('identity'),'primary')+(Object.keys(s.rounds.identity?.accepted||{}).length===21?b('toRead','记录留档 · 进入四项辨读 →',false,'primary'):'')+'</div>';
 }
 function readings(){
  const frozen=exhausted('read')||s.readQualified;
  const r=s.reading;
  return '<div class="read-grid"><article>'+D.readingRows.filter((v,i,a)=>a.findIndex(x=>x.table===v.table)===i).map(v=>table(D.table(v.table))).join('')+'</article><section><p class="small">先独立填写；此时图表辅助关闭。每行出处固定在题目旁，单位须自己选择。</p>'+D.readingRows.map(x=>'<fieldset><legend>图'+x.table+' / '+D.table(x.table).rows.find(v=>v.id===x.row).name+' / 2025</legend><div class="form-grid">'+K.map(m=>input('reading.'+x.row+'-'+m,D.metrics[m].label+' · '+x.row,'number',frozen||s.rounds.read?.accepted?.['raw-'+m]?.pass)).join('')+'</div></fieldset>').join('')+'<div class="form-grid">'+K.map(m=>select('reading.unit-'+m,D.metrics[m].label+'读数单位',['起','人','万元'],frozen||s.rounds.read?.accepted?.['raw-'+m]?.pass)).join('')+'</div>'+b('independent','提交本题独立读数 · 开放制图辅助',frozen,'primary')+'<p class="program">独立记录 '+s.independent.length+' 版；保留首次原答，读数提交不消耗集中核验次数。</p></section></div>';
 }
 function derived(){
  const frozen=exhausted('read')||s.readQualified;
  return '<p>分别写出派生数、单位与分母。百分数及人/起均保留两位小数；原始整数不可套用±0.5%容差。</p><div class="derived-grid">'+D.derived.map(d=>'<fieldset><legend>'+d.label+'</legend>'+input('reading.'+d.id,'数值 · '+d.label,'number',frozen||s.rounds.read?.accepted?.[d.id]?.pass)+select('reading.'+d.id+'-unit','单位 · '+d.label,['%','人/起','起','人'],frozen||s.rounds.read?.accepted?.[d.id]?.pass)+select('reading.'+d.id+'-den','分母 · '+d.label,['100000起','10000人','150000人','100000万元','410起'],frozen||s.rounds.read?.accepted?.denominators?.pass)+'</fieldset>').join('')+'</div>';
 }
 function initChart(i){s.charts[i]||={id:'chart-'+(i+1),table:'',title:'',purpose:'',data:[],manual:{},points:[{index:'',value:''},{index:'',value:''}],version:D.version};return s.charts[i];}
 const chartSvg=c=>JianwangCharts.svg(c);
 function workImage(c,alt,css='student-work'){
  const view=JianwangCharts.display(c);
  return (c.demoSample?'<p class="demo">教师演示样例 · 本地程序作品，非原生Excel；教学示例·待替换。</p>':'')+(view.program?'<p class="small">本地程序草图 · 布局v2；原始作品文件保留于快照。</p>':'')+'<img class="'+css+'" alt="'+esc(alt)+'" src="'+esc(view.url)+'">';
 }
 function charts(){
  const c=initChart(chartIndex),v=R.chart(s,c),frozen=c.qualified||exhausted('read'),open=s.independent.length>0;
  if(!open)return '<p class="program">本题尚未提交独立读数，制图辅助与数据导出均关闭。</p>'+b('rawTab','返回独立辨数',false,'primary');
  return '<div class="row">'+[0,1].map(i=>b('chart'+i,'作品'+(i+1)+(s.charts[i]?.qualified?' · 合格':''),false,chartIndex===i?'active':'')).join('')+'</div><div class="chart-work-grid"><section>'+select('charts.'+chartIndex+'.table','图表原表来源',D.tables.filter(t=>R.sourceOK(s,t.id)&&['01','03'].includes(t.id)).map(t=>[t.id,'图'+t.id+' '+t.title]),frozen)+input('charts.'+chartIndex+'.title','学生图题','text',frozen)+field('charts.'+chartIndex+'.purpose','比较目的（自己填写）',frozen)+'<p class="small">1. 下载本人已提交读数CSV，在Excel中打开、整理并制图。2. 将实际作图范围另存为同列CSV并导入。3. 导入Excel图表导出的PNG/SVG作品；原工作簿可附存。截图仅作为作品留痕，不代表自动专业评审。</p><div class="mini-actions">'+b('csv','下载本人读数 CSV',!c.table||frozen)+b('draftSvg','下载程序制图草图 SVG',!c.data.length||frozen)+b('chartQuestion','请教制图参数',frozen)+'</div><p class="small">程序草图仅使用已提交/导入的学生数值，不生成图注、观察或结论；量纲不同分图独立坐标。</p><label>导入实际绘图数据 CSV<input type="file" data-upload="csv" accept=".csv" '+(frozen?'disabled':'')+'></label><label>导入实际图表作品 PNG/SVG<input type="file" data-upload="work" accept=".png,.svg,.jpg,.jpeg" '+(frozen?'disabled':'')+'></label><label>附存Excel工作簿（可选；不自动解析）<input type="file" data-upload="workbook" accept=".xlsx,.xls" '+(frozen?'disabled':'')+'></label><p class="program">已导入 '+c.data.length+' 个数据点 · 作品 '+esc(c.work?.name||'未导入')+' · 工作簿 '+esc(c.workbook?.name||'未附存')+'</p><details><summary>当前映射与来源</summary><pre>'+esc(JSON.stringify(c.data,null,2))+'</pre></details></section><section><h3>人工核对</h3>'+Object.entries({range:'数据范围与Excel范围一致',title:'标题与比较目的对应',axes:'坐标及不同量纲分图',legend:'图例与对象对应',units:'单位与分母清楚',points:'至少两点回到原表逐格核对'}).map(([k,t])=>checkbox('charts.'+chartIndex+'.manual.'+k,t,frozen)).join('')+c.points.map((p,i)=>'<div class="form-grid">'+select('charts.'+chartIndex+'.points.'+i+'.index','核对点'+(i+1),c.data.map((r,j)=>[String(j),'图'+r.table+'/'+r.row+'/'+r.metric]),frozen)+input('charts.'+chartIndex+'.points.'+i+'.value','核对点'+(i+1)+'人工读值','number',frozen)+'</div>').join('')+'<p class="program">【程序】数值映射 '+(c.checked?(v.mapped?'已核验':'未通过'):'待集中核验')+' ／ 人工核对 '+(c.checked?(v.manual?'已记录':'未齐'):'待集中核验')+' ／ 证据资格 '+(c.qualified?'合格':'未授予')+'</p>'+(c.work?workImage(c,'学生图表作品 · '+D.label)+b('expandWork','放大作品'):'<p class="small">导入作品后显示原图；本页不自动填入观察或解释。</p>')+'</section></div>';
 }
 function readView(){return '<nav class="local-tabs">'+b('rawTab','独立辨数',false,tab==='raw'?'active':'')+b('derivedTab','比例与分母',false,tab==='derived'?'active':'')+b('chartsTab','Excel双图与人工核对',false,tab==='charts'?'active':'')+'</nav>'+(tab==='raw'?readings():tab==='derived'?derived():charts())+status('read')+checks('read')+'<div class="action-row"><span>至少2张合格图表，合计覆盖四指标。</span>'+b('checkRead','集中核验辨读与双图',exhausted('read')||s.readQualified,'primary')+(s.readQualified?b('toChain','作品入卷 · 进入串联 →',false,'primary'):'')+'</div>';}
 function evidenceCatalog(){
  return '<details class="evidence-reuse"><summary>引用已有图表与证据链（无需重复填写）</summary>'+R.eligibleCharts(s).map(c=>'<article><strong>'+esc(c.id+' / '+c.title)+' · 图'+c.table+'</strong><p>'+c.data.map(r=>esc(r.row+' / '+D.metrics[r.metric].label+' '+r.value+r.unit)).join('；')+'</p><small>2025 / '+D.version+' / '+D.label+'</small></article>').join('')+(s.chainQualified?'<p>已合格证据链：'+esc(s.chain.phenomenon)+'；机理为学生解释，尚待验证。</p>':'')+'</details>';
 }
 function refs(){
  return [0,1].map(i=>{
   const p='chain.refs.'+i, r=s.chain.refs[i],c=s.charts.find(c=>c.id===r.chart),frozen=s.chainQualified||exhausted('chain');
   return '<fieldset><legend>证据'+(i+1)+' · 图号与原表</legend>'+select(p+'.chart','引用图表'+(i+1),R.eligibleCharts(s).map(c=>[c.id,c.id+' / 图'+c.table+' '+c.title]),frozen)+select(p+'.table','原表图号'+(i+1),D.tables.map(t=>[t.id,'图'+t.id+' '+t.title]),frozen)+select(p+'.row','对象行'+(i+1),(D.table(r.table)?.rows||[]).map(r=>[r.id,r.name]),frozen)+select(p+'.metric','指标'+(i+1),K.map(m=>[m,D.metrics[m].label]),frozen)+input(p+'.value','引用数值'+(i+1),'number',frozen)+select(p+'.unit','引用单位'+(i+1),['起','人','万元','%','人/起'],frozen)+select(p+'.denominator','引用分母'+(i+1),['原始数量，无分母','100000起','10000人','未知'],frozen)+select(p+'.year','引用年份'+(i+1),['2025','2024','未知'],frozen)+select(p+'.version','引用版本'+(i+1),[D.version,'未知'],frozen)+'</fieldset>';
  }).join('');
 }
 function chainView(){
  const frozen=exhausted('chain'),lockRefs=s.chainQualified||frozen;
  return '<nav class="local-tabs">'+b('chainTab','跨表四段证据链',false,chainTab==='chain'?'active':'')+b('yoyTab','表13 · 独立小样本',false,chainTab==='yoy'?'active':'')+'</nav>'+evidenceCatalog()+(chainTab==='chain'?'<p class="small">只并列可比的边际分布。没有成对个案，不生成相关系数，不认定因果；百分数与人/起不可直接相减。</p><div class="two-col">'+refs()+'</div>'+select('chain.mode','比较方式',['并列边际分布','个案关联','相关系数','因果证明','未知口径'],lockRefs)+'<div class="two-col">'+field('chain.phenomenon','现象')+field('chain.evidence','证据（图号、数值等）')+field('chain.mechanism','课堂知识与可能机理（学生原文）')+field('chain.needed','待验证数据与检验步骤')+'</div>':'<p class="program">'+D.label+' · 表13为独立小样本，不得与读图大样本混算。</p><p>现期值＝基期值×（1＋同比率）；反算2024基数，相对标准基数误差≤0.5%。零基数、−100%同比和缺失数据不能强算。</p><div class="derived-grid">'+D.yoy.map(y=>'<fieldset><legend>'+D.metrics[y.metric].label+'</legend><p>2025：'+y.current+D.metrics[y.metric].unit+'；同比 '+(y.rate>0?'+':'')+y.rate+'%</p>'+input('yoy.'+y.metric,'2024基数 · '+D.metrics[y.metric].label,'number',frozen||s.rounds.chain?.accepted?.['base-'+y.metric]?.pass)+select('yoy.'+y.metric+'-unit','2024单位 · '+D.metrics[y.metric].label,['起','人','万元'],frozen||s.rounds.chain?.accepted?.['base-'+y.metric]?.pass)+'</fieldset>').join('')+'</div>'+field('yoy.formula','反算公式与计算过程')+select('yoy.direction','变化方向',['财损降，事故与伤亡升','财损升，事故与伤亡降','四项均升','四项均降','暂不能判定'],frozen||s.rounds.chain?.accepted?.direction?.pass)+field('yoy.explanation','背离原因解释（学生提出）')+field('yoy.needed','还需什么数据验证解释'))+status('chain')+checks('chain')+'<div class="action-row">'+b('checkChain','集中核验跨表链与表13',frozen,'primary')+(s.chainQualified&&R.chain(s).yoyRecorded?b('toDecision','串联留档 · 进入定案 →',false,'primary'):'')+'</div>';
 }
 function decisionView(){
  return evidenceCatalog()+'<p class="small">既有证据链与图表直接入卷；你负责判断与建议，程序只检查结构和引用。</p><div class="two-col"><section>'+field('decision.finding','主要发现')+'<fieldset><legend>支持证据（直接引用已有图表与合格链）</legend>'+R.eligibleCharts(s).map(c=>'<label class="tick"><input type="checkbox" data-decision-ref="'+c.id+'" '+(s.decision.refs.includes(c.id)?'checked':'')+' '+(locked()?'disabled':'')+'>'+esc(c.id+' / '+c.title)+'</label>').join('')+'</fieldset>'+field('decision.knowledge','课堂知识')+field('decision.mechanism','可能机理')+field('decision.limits','适用范围、局限或待验证项')+'</section><section><h3>至少一条改善建议</h3>'+field('decision.problem','针对问题')+field('decision.measure','改善措施')+field('decision.target','作用对象')+field('decision.verify','验证办法')+'</section></div>'+status('decision')+checks('decision')+'<div class="action-row">'+b('checkDecision','程序核验并保存定案稿',exhausted('decision'),'primary')+(s.decisionQualified?b('toReflection','定案稿已存 · 对照初判 →',false,'primary'):'')+'</div>';
 }
 function finalView(){
  const a=s.initialSeal.answers;
  return '<div class="two-col comparison"><article><h3>不可改初判</h3><p>'+esc(a.claim)+'</p><p>'+esc(a.reason)+'</p></article><article><h3>当前定案稿 · 只读对照</h3><p>'+esc(s.decision.finding)+'</p><p>'+esc(s.decision.mechanism)+'</p><p>'+esc(s.decision.measure)+'</p></article></div>'+evidenceCatalog()+'<div class="two-col"><section>'+select('reflection.choice','与初判相比',['保留','部分修正','重新判断','暂不能确定'])+field('reflection.comparison','相合或相左之处')+field('reflection.reason','变化或保留的依据')+select('reflection.chart','关联关键合格证据',R.eligibleCharts(s).map(c=>[c.id,c.id+' / '+c.title]))+'</section><section>'+field('reflection.unresolved','尚未解决的问题')+field('reflection.self','自评与继续查证的问题')+checkbox('reflection.confirm','已核对成果清单，确认按本人原文原图呈卷')+'</section></div><details id="completeness"><summary>呈卷成果清单（缺项检查不消耗重试）</summary>'+(R.missing(s).length?R.missing(s).map(x=>'<p>待齐：'+x+'</p>').join(''):'<p>规定成果已齐备。</p>')+'</details><p class="small">不另设报告上传门槛；正式呈卷按本人原文原图汇编，一次封存后只读。</p><div class="action-row">'+b('checkFinal','检查完整性',false)+b('submit','正式呈卷并封存 →',false,'primary')+'</div>';
 }
 function review(){
  const p=s.submission.snapshot,charts=p.charts,c=charts[reviewChart]||charts[0];
  return '<p class="program">【程序】案卷已封存 · 初判、原答与最终成果均已留档。</p><h2>鉴往知来，规律已现。</h2><p class="demo">'+D.label+' · 规定任务已完成 · 课程正式评价待评</p><nav class="local-tabs">'+b('reviewOriginal','个人原稿',false,tab==='original'?'active':'')+b('reviewReference','程序口径与计算参考',false,tab==='reference'?'active':'')+b('reviewAttempts','首次／最终作答',false,tab==='attempts'?'active':'')+'</nav>'+(tab==='reference'?reference():tab==='attempts'?'<div class="review-text">'+['identity','read','chain','decision'].map(k=>'<details><summary>'+({identity:'身份核验',read:'四项辨读',chain:'跨表与同比',decision:'学生定案'}[k])+'</summary><h3>首次作答</h3><pre>'+esc(JSON.stringify(R.taskFacts(p.rounds[k]?.attempts[0]||{}),null,2))+'</pre><h3>最终核验作答</h3><pre>'+esc(JSON.stringify(R.taskFacts(p.rounds[k]?.attempts.at(-1)||{}),null,2))+'</pre></details>').join('')+'</div>':'<div class="two-col"><section><h3>封存初判</h3><p>'+esc(p.initialSeal.answers.claim)+'</p><p>'+esc(p.initialSeal.answers.reason)+'</p><h3>学生定案与建议</h3>'+Object.entries(p.decision).filter(([k])=>k!=='refs').map(([k,v])=>'<p><strong>'+esc({finding:'发现',knowledge:'课堂知识',mechanism:'机理',limits:'局限',problem:'针对问题',measure:'措施',target:'对象',verify:'验证'}[k])+'：</strong>'+esc(v)+'</p>').join('')+'<h3>对照反思与自评</h3>'+Object.entries(p.reflection).map(([k,v])=>'<p>'+esc(v)+'</p>').join('')+'</section><section><label>只读切换已有图表<select id="reviewChart">'+charts.map((c,i)=>'<option value="'+i+'" '+(reviewChart===i?'selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label>'+(c?.work?workImage(c,D.label+' · 封存学生图表')+b('expandReview','放大封存作品'):'')+'<h3>四段证据链</h3>'+['phenomenon','evidence','mechanism','needed'].map(k=>'<p>'+esc(p.chain[k])+'</p>').join('')+'<h3>表13原答</h3><pre>'+esc(JSON.stringify(p.yoy,null,2))+'</pre></section></div>')+'<div class="action-row">'+b('export','导出个人调查卷 HTML',false,'primary')+b('exportJson','导出完整快照 JSON')+(H.isPreview()?b('newPreview','另开新鲜教师试玩'):'')+'</div>';
 }
 function reference(){
  return '<div class="review-text"><p>'+D.label+' · 程序预设参考仅在呈卷后开放。开放性机理、结论、建议没有自动标准答案。</p><h3>21图身份与待审记录依据</h3>'+D.tables.map(t=>'<p>图'+t.id+' '+t.title+'：'+t.meta.coverage+' / '+t.meta.scope+'；记录'+(t.audit.problem?'有问题':'无误')+' / '+t.audit.kind+'；依据 '+t.audit.basis+'</p>').join('')+'<h3>读图计算</h3>'+D.derived.map(d=>'<p>'+d.label+'：'+d.value.toFixed(2)+d.unit+'；分母 '+d.denominator+'</p>').join('')+'<p>侧面碰撞41680÷100000；3004÷10000；坠车410÷100000与394÷410；超速3140÷100000与569÷10000。比例转换乘100%。不同分类不能相加，两张边际表不证明个案关联、相关系数或因果。</p><h3>表13独立小样本反算</h3>'+D.yoy.map(y=>'<p>'+D.metrics[y.metric].label+'：'+y.current+' ÷ (1 '+(y.rate>=0?'+':'−')+' '+Math.abs(y.rate/100)+') = '+y.base+D.metrics[y.metric].unit+'</p>').join('')+'<p>财损降，事故与伤亡升。相对误差＝|作答−标准基数|÷|标准基数|≤0.005；零基数同比无定义，须核查原始记录；缺失或−100%同比无法唯一反算。解释由学生提出，须补数据验证。</p></div>';
 }
 function renderMonkey(){
  const ai=H.ai.getState();$('#monkeyDock').innerHTML='<button id="monkeyFab" class="monkey-fab" aria-label="老猴子 · '+(ai.unlocked?'本地追问':'暂不介入')+'" '+(!ai.unlocked?'disabled':'')+'><img src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子"><span>'+(ai.unlocked?'请教取证':'暂不介入')+'</span></button>';
  $('#monkeyFab').onclick=()=>{if(H.ai.getState().unlocked)parent.DaoanChapterPack.openTool('faqi');};
 }
 function render(){
  document.body.dataset.step=s.step;$('#scene').style.backgroundImage='url("'+(s.step===1?'../ch1-guanlan/assets/snow.jpg':'assets/archive-dusk.png')+'")';
  let body=s.step===0?intro():s.step===1?initial():s.step===2?identity():s.step===3?readView():s.step===4?chainView():s.step===5?decisionView():s.step===6?finalView():review();
  $('main').innerHTML=demoPanel()+(s.step<=1?body:'<section class="chapter"><header><p class="eyebrow">卷五 · '+(s.step===7?'只读回顾':s.step+'/6')+' · '+D.label+'</p><h2>'+names[s.step]+'</h2><p class="small">'+({2:'逐图查验身份与待审记录，完整填写21图后集中核验。',3:'学生先读数、后制图，程序数值核验与人工核对分别记录。',4:'现象→证据→机理→待验证数据；表13为独立小样本。',5:'依据自己的合格作品形成判断，写清建议与验证办法。',6:'对照固定初判与定案原文，完成反思、自评并正式呈卷。',7:'已封存 · 回看、切图、导出均不改写原稿。'}[s.step]||'')+'</p></header>'+body+'</section>');
  $('#workMenuWrap').innerHTML='<details class="work-menu"><summary>作品与导出 ▴</summary>'+b('export','导出当前调查卷 HTML')+b('exportJson','导出当前存档 JSON')+'</details>';
  $('#saveStatus').textContent=stale?'保存失败或其他标签已更新 · 当前未保存，请导出后刷新':locked()?'已呈卷封存 · 只读快照':'草稿已存 · v'+s.revision;
  H.receive({step:s.step,label:names[s.step],steps:names.map((label,i)=>({id:String(i),label,disabled:i>s.reached,done:i<s.reached}))});renderMonkey();
 }
 function demoPanel(){
  if(!H.isPreview())return '';
  if(!H.isDemo())return '<section class="teacher-entry"><div><strong>正常学习试玩</strong><p>六环节循证学习；教师可另开样例，直接查看每一节效果。</p></div>'+b('startDemo','教师演示',false,'primary')+'</section>';
  return '<section class="teacher-demo" aria-label="教师演示面板"><strong>教师演示·样例，不计入学生作答</strong><p>本地固定教学样例 · 教学示例·待替换。当前环节可编辑、核验；切换环节会重载样例。</p><nav aria-label="演示环节">'+['打坐预判','身份核验','读图与Excel','串联与表13','定案建议','反思呈卷','查看最终回顾'].map((t,i)=>b('demo'+(i+1),t,false,s.step===i+1?'active':'')).join('')+'</nav><div class="demo-actions">'+b('demoNext','演示下一步',locked(),'primary')+b('resetDemo','重置演示')+b('exitDemo','退出演示')+'</div><details><summary>样例与权限说明</summary><p>先按当前规则核验再推进；前置样例由真实规则核准。程序作品及正文均为教师演示样例，未经原生Excel或真实AI服务处理。每次进入使用独立浏览器存档；退出返回原试玩，重置只清当前演示键。教师会话检查仅在静态前端执行，尚无服务端鉴权。</p></details></section>';
 }
 function completeIdentity(){return D.tables.every(t=>['coverage','scope','problem','kind','basis'].every(k=>R.filled(s.identities[t.id]?.[k])));}
 function completeRead(){return D.readingRows.every(x=>K.every(m=>R.number(s.reading[x.row+'-'+m])!==null))&&K.every(m=>R.filled(s.reading['unit-'+m]))&&D.derived.every(d=>R.number(s.reading[d.id])!==null&&R.filled(s.reading[d.id+'-unit'])&&R.filled(s.reading[d.id+'-den']))&&s.charts.length>=2&&s.charts.slice(0,2).every(c=>c?.data.length&&c?.work&&R.filled(c.title)&&R.filled(c.purpose)&&['range','title','axes','legend','units','points'].every(k=>c.manual?.[k])&&c.points.every(p=>R.filled(p.index)&&R.number(p.value)!==null));}
 function run(name,res,answers){
  const saved=R.clone(s.rounds),r=R.attempt(s,name,res,answers);
  if(!r.ok){note(r.error);return false;}
  if(!save()){s.rounds=saved;return false;}return true;
 }
 function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function csvData(c){
  const read=s.independent.at(-1)?.answers||{};
  return D.readingRows.filter(x=>x.table===c.table).flatMap(x=>K.map(m=>({table:x.table,row:x.row,metric:m,value:read[x.row+'-'+m],unit:read['unit-'+m],year:'2025',version:D.version})));
 }
 function exportHtml(){
  const p=locked()?s.submission.snapshot:s;
  const html='<!doctype html><meta charset="utf-8"><title>第五关个人调查卷 · '+D.label+'</title><style>body{max-width:1100px;margin:35px auto;font:17px/1.8 sans-serif}img{max-width:100%}pre{white-space:pre-wrap;overflow-wrap:anywhere}article{border-bottom:1px solid #aaa;padding:20px 0}</style><h1>鉴往知来 · '+(H.isDemo()?'教师演示样例调查卷':'学生个人调查卷')+'</h1><p>'+ (H.isDemo()?'教师演示·样例，不计入学生作答 · 本地程序样例，非原生Excel或真实AI成果 · ':'')+D.label+' · 待正式原表替换 · '+(locked()?'已正式封存':'草稿')+'</p><h2>初判原文</h2><p>'+esc(p.initialSeal?.answers.claim||p.initial.claim)+'</p><p>'+esc(p.initialSeal?.answers.reason||p.initial.reason)+'</p><h2>学生图表原图与对应数据</h2>'+p.charts.map(c=>'<article><h3>'+esc(c.title)+'</h3><p>'+D.label+' / 图'+c.table+' / '+D.version+'</p><p>'+esc(c.purpose)+'</p>'+(c.work?workImage(c,'学生作品（已识别程序草图按布局v2显示）'):'')+'<pre>'+esc(JSON.stringify(c.data,null,2))+'</pre><p>数值已核验：'+R.chart(p,c).mapped+'；人工核对记录：'+R.chart(p,c).manual+'</p></article>').join('')+'<h2>四段证据链与表13原答</h2><pre>'+esc(JSON.stringify({chain:p.chain,yoy:p.yoy},null,2))+'</pre><h2>定案建议原文</h2><pre>'+esc(JSON.stringify(p.decision,null,2))+'</pre><h2>对照反思自评原文</h2><pre>'+esc(JSON.stringify(p.reflection,null,2))+'</pre><h2>首次与最终核验记录</h2><pre>'+esc(JSON.stringify(R.taskFacts(p.rounds),null,2))+'</pre>'+(locked()?'<h2>程序口径与计算参考</h2>'+reference():'');
  download('第五关-'+(locked()?'封存':'草稿')+'-'+D.label+'.html',html,'text/html;charset=utf-8');
 }
 function expand(html){$('#chartDialog').innerHTML=b('closeDialog','合卷')+html;$('#chartDialog').showModal();}
 async function upload(file,kind){
  if(locked()||exhausted('read'))return;
  const c=initChart(chartIndex);if(c.qualified)return;
  if(file.size>1.5*1024*1024)return note('每份作品请小于1.5MB，以免本地存储不足；不计重试。');
  try{
   if(kind==='csv'){c.data=R.csv(await file.text());c.csv={name:file.name,text:await file.text()};c.independent=R.clone(s.independent.at(-1));c.manual={};c.points=[{index:'',value:''},{index:'',value:''}];}
   else {if(kind==='work'&&!/\.(png|svg|jpe?g)$/i.test(file.name))throw Error('请导入PNG、JPEG或SVG图表作品。');const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());const sha256=[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');c[kind]={name:file.name,size:file.size,type:file.type,dataUrl,sha256};}
   if(!save()){render();return;}render();note(kind==='csv'?'实际绘图数据已导入，待集中核验。':'实际作品已留存；仍需人工核对与数值核验。');
  }catch(e){note(e.message||'文件未能读取，不计重试。');}
 }
 document.addEventListener('input',e=>{
  const path=e.target.dataset.path;if(!path||locked()||e.target.disabled||e.target.readOnly)return;
  put(path,e.target.type==='checkbox'?e.target.checked:e.target.value);
  if(path.startsWith('initial.'))sealPreview=false;
  if(path.startsWith('decision.'))s.decisionQualified=!!s.rounds.decision&&Object.values(s.rounds.decision.accepted).every(c=>c.pass)&&R.decision(s).passed;
  if(path.startsWith('chain.'))s.chainQualified=['sources','values','structure'].every(k=>s.rounds.chain?.accepted?.[k]?.pass)&&R.chain(s).chainPassed;
  save();
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='reviewChart'){reviewChart=Number(e.target.value);render();return;}
  if(locked())return;
  if(e.target.dataset.upload&&e.target.files[0])return upload(e.target.files[0],e.target.dataset.upload);
  if(e.target.dataset.decisionRef){const id=e.target.dataset.decisionRef;s.decision.refs=e.target.checked?[...new Set([...s.decision.refs,id])]:s.decision.refs.filter(x=>x!==id);s.decisionQualified=!!s.rounds.decision&&Object.values(s.rounds.decision.accepted).every(c=>c.pass)&&R.decision(s).passed;save();}
  if(e.target.matches('select[data-path]')){
   put(e.target.dataset.path,e.target.value);save();
   if(/chain.refs.\d+.table$/.test(e.target.dataset.path)||/^charts.\d+.table$/.test(e.target.dataset.path))render();
  }
 });
 document.addEventListener('click',e=>{
  const t=e.target.closest('[data-table]');if(t){active=t.dataset.table;render();return;}
  let action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
  if(action==='startDemo'){H.demo.start();return;}
  if(action==='exitDemo'){H.demo.exit();return;}
  if(action==='resetDemo'){H.demo.select(s.step);return;}
  if(/^demo[1-7]$/.test(action)){H.demo.select(Number(action.at(-1)));return;}
  if(action==='demoNext'){
   if(!H.isDemo()||locked())return;
   action=({1:sealPreview?'seal':'previewSeal',2:!s.rounds.identity?'checkIdentity':'toRead',3:s.readQualified?'toChain':'checkRead',4:s.chainQualified&&R.chain(s).yoyRecorded?'toDecision':'checkChain',5:s.decisionQualified?'toReflection':'checkDecision',6:'submit'})[s.step];
  }
  if(action==='closeDialog')return $('#chartDialog').close();
  if(action==='export')return exportHtml();
  if(action==='exportJson')return download('第五关-'+D.label+'.json',JSON.stringify(s,null,2),'application/json');
  if(action==='newPreview')return H.newPreview();
  if(action==='expandTable')return expand(table(D.table(active)));
  if(action==='expandReview')return expand('<p>'+D.label+'</p>'+workImage(s.submission.snapshot.charts[reviewChart],'封存作品'));
  if(action==='expandWork')return expand('<p>'+D.label+'</p>'+workImage(s.charts[chartIndex],'学生作品'));
  if(action==='reviewOriginal'||action==='reviewReference'||action==='reviewAttempts'){tab=action==='reviewOriginal'?'original':action==='reviewReference'?'reference':'attempts';render();return;}
  if(action==='rawTab'||action==='derivedTab'||action==='chartsTab'){tab=action==='rawTab'?'raw':action==='derivedTab'?'derived':'charts';render();return;}
  if(action==='chart0'||action==='chart1'){chartIndex=Number(action.at(-1));render();return;}
  if(action==='chainTab'||action==='yoyTab'){chainTab=action==='chainTab'?'chain':'yoy';render();return;}
  if(locked())return;
  if(action==='mission'){mission=true;render();}
  if(action==='begin')advance(1);
  if(action==='previewSeal'){if(!R.filled(s.initial.claim)||!R.filled(s.initial.reason))return note('【程序】尚缺预判／判断依据，请补齐后封存。');sealPreview=true;render();document.querySelector('[data-action=seal]')?.scrollIntoView({block:'center'});}
  if(action==='editInitial'){sealPreview=false;render();}
  if(action==='seal'&&sealPreview&&!s.initialSeal){s.initialSeal={at:Date.now(),answers:R.clone(s.initial)};advance(2);}
  if(action==='identity')advance(2);
  if(action==='nextTable'){const a=s.identities[active];if(!a||!['coverage','scope','problem','kind','basis'].every(k=>R.filled(a[k])))return note('草稿尚缺身份或待审记录字段；此提示不计重试。');active=String(Math.min(21,Number(active)+1)).padStart(2,'0');render();}
  if(action==='checkIdentity'){
   if(!completeIdentity())return note('请先填齐21图的五项核验字段；此提示不计重试。');
   const items=Object.fromEntries(D.tables.map(t=>[t.id,R.identity(t,s.identities[t.id])]));
   if(run('identity',items,s.identities)){render();note('【程序】21图记录已保存；来源合格与待核验分别显示。');}
  }
  if(action==='toRead'&&Object.keys(s.rounds.identity?.accepted||{}).length===21){if(!R.sourceOK(s,'01')||!R.sourceOK(s,'03'))return note('图01与03尚无来源资格，不能进行规定辨读与双图；重试耗尽须课堂补救。');advance(3);}
  if(action==='rawTab'||action==='derivedTab'||action==='chartsTab'){tab=action==='rawTab'?'raw':action==='derivedTab'?'derived':'charts';render();}
  if(action==='independent'){
   if(!D.readingRows.every(x=>K.every(m=>R.number(s.reading[x.row+'-'+m])!==null))||!K.every(m=>R.filled(s.reading['unit-'+m])))return note('请补齐本题12个原始读数与四项单位；不计重试。');
   s.independent.push({at:Date.now(),answers:R.clone(s.reading)});save();tab='derived';render();
  }
  if(action==='chart0'||action==='chart1'){chartIndex=Number(action.at(-1));initChart(chartIndex);render();}
  if(action==='csv'&&s.independent.length){const c=initChart(chartIndex);const data=csvData(c);download('图'+c.table+'-'+D.label+'-本人读数.csv','\uFEFFtable,row,metric,value,unit,year,version\n'+data.map(r=>Object.values(r).join(',')).join('\n'),'text/csv;charset=utf-8');}
  if(action==='draftSvg'&&s.independent.length){const c=s.charts[chartIndex];download('学生参数草图-'+D.label+'.svg',chartSvg(c),'image/svg+xml');}
  if(action==='chartQuestion'&&s.independent.length){H.ai.sendMessage('制图参数如何自己核对？');parent.DaoanChapterPack.openTool('faqi');}
  if(action==='checkRead'){
   if(!completeRead())return note('辨读、派生单位分母、两份实际CSV和图表作品尚未齐备；不计重试。');
   const chartRecords=s.charts.map(c=>({...c,work:c.work?{name:c.work.name,size:c.work.size,sha256:c.work.sha256}:null,workbook:c.workbook?{name:c.workbook.name,size:c.workbook.size,sha256:c.workbook.sha256}:null}));
   const v=R.read(s);if(run('read',R.checksToItems(v.checks),{reading:s.reading,charts:chartRecords,independent:s.independent})){
    s.charts.forEach(c=>{c.checked=true;c.qualified=R.chart(s,c).passed;});
    const accepted=s.rounds.read.accepted;s.readQualified=R.numericRead(s).every(c=>accepted[c.id]?.pass)&&R.eligibleCharts(s).length>=2&&K.every(m=>R.eligibleCharts(s).some(c=>c.data.some(r=>r.metric===m)));save();render();
   }
  }
  if(action==='toChain'&&s.readQualified)advance(4);
  if(action==='chainTab'||action==='yoyTab'){chainTab=action==='chainTab'?'chain':'yoy';render();}
  if(action==='checkChain'){
   const c=s.chain,y=R.chain(s);if(!['phenomenon','evidence','mechanism','needed','mode'].every(k=>R.filled(c[k]))||!c.refs.every(r=>['chart','table','row','metric','value','unit','denominator','year','version'].every(k=>String(r[k]??'').trim()))||!y.yoyRecorded)return note('请补齐两项结构化引用、四段链及表13全部记录；不计重试。');
   if(run('chain',R.checksToItems(y.checks),{chain:s.chain,yoy:s.yoy})){s.chainQualified=R.chain(s).chainPassed;save();render();}
  }
  if(action==='toDecision'&&s.chainQualified&&R.chain(s).yoyRecorded)advance(5);
  if(action==='checkDecision'){
   if(!['finding','knowledge','mechanism','limits','problem','measure','target','verify'].every(k=>R.filled(s.decision[k]))||!s.decision.refs.length)return note('请补齐发现、证据关联、课堂知识、局限与建议四项；不计重试。');
   const v=R.decision(s);if(run('decision',R.checksToItems(v.checks),s.decision)){s.decisionQualified=v.passed;save();render();}
  }
  if(action==='toReflection'&&s.decisionQualified)advance(6);
  if(action==='checkFinal'){note(R.missing(s).length?'【程序】尚缺：'+R.missing(s).join('、'):'【程序】规定成果齐备，可正式呈卷。');render();}
  if(action==='submit'){
   const missing=R.missing(s);if(missing.length)return note('【程序】本次未封存，尚缺：'+missing.join('、'));
   const snapshot=R.clone(s);s.submission={at:Date.now(),schemaVersion:2,snapshot,boundary:'浏览器本地执行；非服务端防篡改',dataLabel:D.label};s.step=7;s.reached=7;
   if(save()){tab='original';render();note('【程序】案卷已封存，原文原图只读留档。');}else{delete s.submission;s.step=6;s.reached=6;}
  }
 });
 window.JianwangStage={go,pause:value=>{paused=!!value;document.body.classList.toggle('low',paused||parent.state?.settings?.inkMotion===false);},syncAi:renderMonkey,conflict:()=>{stale=true;$('#saveStatus').textContent='其他标签已有更新 · 请刷新';},applyAi:messages=>{if(!s.initialSeal||locked())return false;s.aiChat=messages;return save();}};
 // Every editable action persists immediately; viewing/leaving existing archives is read-only.
 if(raw.schemaVersion!==2)save();render();
})();
