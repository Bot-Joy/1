(function (global) {
  'use strict';
  const store=global.DaoanSubmissions, esc=store.escape;
  let records=[], selected=null, loading=true, error='', refreshToken=0;
  const roles=['机动车驾驶员','电动车骑乘者','行人','道路环境','调查者'];
  const dimensions=['生理','心理','行为'];
  const senses=['望','闻','问','切'];
  const active=()=>global.teacherSubmissionContext?.();
  async function refresh() {
    const token=++refreshToken;
    try { const all=await store.list(); if(token!==refreshToken)return; records=all;error=''; }
    catch {error='无法读取本地成果，请检查浏览器存储权限。';}
    loading=false;
    if(active()?.sec==='submissions') global.renderAll();
  }
  const filtered=()=>records.filter(r=>r.courseId===global.DAOAN_DATA.course.id&&r.classId===active()?.classId&&[2,4,6].includes(r.chapterId)).sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
  function ch6Process(p={}){
    const material=p.materialSnapshot;
    return `<details class="submission-process"><summary>展开个人审计与听证裁决过程</summary>${global.DaoanQualification.review(p.qualification)}${material?.source?`<h4>任务来源与资料边界</h4><p>${esc(material.source.name)} / ${esc(material.source.worksheet)} · ${esc(material.version)}</p><p>${esc(material.scope)}</p><p>核对记录：PPT ${esc(material.source.sha256)}；Word ${esc(material.source.worksheetSha256)}</p>${material.gaps.map(g=>`<p>待补充/核对 · ${esc(g.title)}：${esc(g.detail)}</p>`).join('')}`:'<p>历史演示资料包：保留原任务与原答，未套用新作业内容。</p>'}<h4>独立首判 · 卷一打坐引擎</h4><p>开始时间：${esc(p.meditation?.started?new Date(p.meditation.started).toLocaleString('zh-CN'):'未记录')}；封签时间：${esc(p.meditation?.sealed?new Date(p.meditation.sealed).toLocaleString('zh-CN'):'未记录')}</p><p>优先排查对象：${esc(p.meditation?.notes?.what)}</p><p>判断依据：${esc(p.meditation?.notes?.why)}</p><p>待核证据：${esc(p.meditation?.notes?.reason)}</p><h4>本人四色取证</h4>${Object.entries(p.evidence||{}).map(([id,e])=>`<article><strong>${esc(material?.packets?.find(p=>p.id===id)?.label||({red:'事故数据',blue:'匝道线形',green:'标志方案',yellow:'标线与被动安全'})[id]||id)}</strong><p>材料编号：${esc((e.cards||[]).join(' / '))}</p>${material?.packets?.find(p=>p.id===id)?.cards.filter(c=>(e.cards||[]).includes(c.id)).map(c=>`<p>${esc(c.id)} · ${esc(c.title)}：${esc(c.text)}</p><p>缺失：${esc(c.missing)}</p>`).join('')||''}<p>${esc(e.note)}</p></article>`).join('')}<h4>四层问题链个人原答</h4>${(material?.questionChains||[]).map(chain=>`<section><strong>${esc(chain.title)}</strong>${chain.questions.map(q=>`<article><p>${esc(q.id)} · ${esc(q.text)}</p><p>线索：${esc(q.source)}</p><p>学生原答：${esc(p.chainAnswers?.[q.id]||'未作答')}</p></article>`).join('')}</section>`).join('')||'<p>此历史提交未使用四层问题链工作单。</p>'}<h4>条款查证</h4>${(p.citations||[]).map(c=>`<article><strong>${esc(c.title)}</strong>${c.query?`<p>指令：${esc(c.query)}</p>`:''}${c.studyMode==='external-xuexitong'?'<p>学习通外部查询 · 学生本人确认；平台未读取或核验外部查询。</p>':''}<p>${esc(c.source)} · ${esc(c.version)} · ${esc(c.number)}</p><p>材料：${esc(c.text)}</p>${c.reason?`<p>历史关联与适用边界：${esc(c.reason)}</p>`:''}${c.agentAnswer?`<p>智能体查询答复：${esc(c.agentAnswer)}</p>`:''}${c.queryStatus?`<p>查询状态：${esc(({unavailable:'服务未接入，未生成AI答复','not-requested':'留存查询指令，未请求AI',success:'已收到查询答复'})[c.queryStatus]||c.queryStatus)}</p>`:''}<p>${c.isPlaceholder?'教学占位；不视为正式规范原文':''}</p></article>`).join('')}<h4>独立听证原答</h4>${(p.hearings||[]).map(h=>`<article><strong>${esc(h.role)} · ${esc(h.opening)}</strong><p>学生回应：${esc(h.claim)}</p><p>证据：${esc(h.evidence)}</p><p>条款：${esc(h.clause)}</p><p>离线脚本回应：${esc(h.reply)}</p></article>`).join('')}<h4>30秒肃穆</h4><p>${p.solemn?.completed?'已完成；不计入打坐次数':'未完成'}</p><h4>四档裁决</h4>${Object.entries(p.verdicts||{}).map(([id,v])=>`<p>${esc(id)} · ${esc(material?.auditElements?.find(a=>a.id===v.category)?.title)} · ${esc(v.band)}：${esc(v.reason)}</p>`).join('')}<h4>个人生命判决书</h4><p>${esc(p.soul)}</p><h4>操作留痕</h4>${(p.history||[]).map(h=>`<p>${esc(h.time)} · ${esc(h.kind)} · ${esc(typeof h.detail==='string'?h.detail:JSON.stringify(h.detail))}</p>`).join('')}</details>`;
  }
  function ch4Process(p={}){
    const q=[
      ['资料边界与规范核验','遇到当前资料未提供的道路尺寸或相位数据时，诊断记录应如何处理？','区分图中可见现象与未知量，将缺少的数据标明待现场补测','示意图不是测绘成果；现场几何、流量和信号数据应以调查记录为准。'],
      ['规范条款引用','引用评价规范时，怎样保证诊单中的条款引用可复核？','记录规范名称、版本和适用条款，并核对条文原文','规范引用需能定位到正式版本与原文；缺少文本时注明待补，不猜测条款编号。']
    ];
    const details=(p.findings||{});
    return `<details class="submission-process"><summary>展开四诊过程与前测记录</summary>${global.DaoanQualification.review(p.qualification)}${p.requirementsVersion?`<h4>项目作业四 · 选点与规范</h4><p>具体位置：${esc(p.site?.location)}</p><p>参考国家标准：${esc(p.site?.standards)}</p><p>${p.diagnosisMode==='integrated-analysis'?'安全隐患、课程知识点、规范条款与事故诱发机理分析':'历史调查时间、方向与资料来源'}：${esc(p.site?.survey)}</p>${p.site?.imageSource?`<p>历史图像来源及图号：${esc(p.site.imageSource)}</p>`:''}<p>要求版本：${esc(p.requirementsVersion)} · ${esc(p.requirementsSource?.name)}</p>`:''}<h4>本人领取任务</h4><p>${esc(p.variant?.title)} · ${esc(p.variant?.focus)}</p><p>规范导读：${p.readGuide?'已确认阅读':'未记录'} · 门槛权限：${p.qualPassed?'已通过':'未通过（仍可独立完成）'}</p><h4>规范前测原答</h4>${(p.qualification?[]:q).map(([title,question,answer,why],i)=>`<article class="ch4-review-finding"><strong>${esc(title)}</strong><p>${esc(question)}</p><p>学生原答：${esc((p.quiz?.['Q'+(i+1)]??-1)>=0?[['按示意图比例估值','区别可见事实与缺失数据','借用其他路口数值'],['记录规范、版本与适用条款','仅写符合规范','根据经验编造条款']][i][p.quiz['Q'+(i+1)]]:'未记录')}</p><p>参考答案与解析：${esc(answer)}。${esc(why)}</p></article>`).join('')}${senses.map((name,index)=>`<h4>${name} · 原始观察与诊单</h4>${Object.entries(details).filter(([,f])=>f.mode===['look','hear','ask','cut'][index]).map(([pin,f])=>`<article class="ch4-review-finding"><strong>${esc(pin)} · ${esc(f.label)}</strong><p>隐患观察：${esc(f.hazard)}</p><p>知识点：${esc(f.knowledge)}</p><p>规范条款：${esc(f.clause)}</p><p>测量 / 调查数据：${esc(f.measurement)}</p>${p.requirementsVersion?`<p>诊断方面：${esc(global.DAOAN_CH4_REQUIREMENTS?.topics.find(t=>t.id===f.topic)?.label||f.topic)}</p><p>规范基准与适用条件：${esc(f.reference)}</p><p>量化差距与安全缺陷：${esc(f.comparison)}</p><p>事故诱发机理：${esc(f.mechanism)}</p>`:''}</article>`).join('')||'<p>本类尚无已封存诊单。</p>'}`).join('')}${p.diagnosisMode==='integrated-analysis'?'':`<h4>历史禁字诀 · 独立判断</h4><p>优先改善的隐患：${esc(p.meditationAnswers?.hazard)}</p><p>判断依据：${esc(p.meditationAnswers?.evidence)}</p><p>待核信息与边界：${esc(p.meditationAnswers?.limits)}</p>`}<h4>修改留痕</h4>${(p.history||[]).map((f,i)=>`<article class="ch4-review-finding"><strong>${esc(f.id)} · 第 ${i+1} 版 · ${esc(new Date(f.savedAt).toLocaleString('zh-CN'))}</strong><p>隐患：${esc(f.hazard)}；知识点：${esc(f.knowledge)}；规范：${esc(f.clause)}；调查：${esc(f.measurement)}${p.requirementsVersion?`；规范基准：${esc(f.reference)}；量化差距：${esc(f.comparison)}；事故诱发机理：${esc(f.mechanism)}`:''}</p></article>`).join('')||'<p>未追加修改。</p>'}<h4>整改处方</h4><p>整改建议：${esc(p.prescription?.measures)}</p>${p.prescription?.gaps?'<p>历史资料缺口：'+esc(p.prescription.gaps)+'</p>':''}${p.prescription?.summary?'<p>历史报告摘要：'+esc(p.prescription.summary)+'</p>':''}${p.selfReflection?'<p>历史自评反思：'+esc(p.selfReflection)+'</p>':''}</details>`;
  }
  function processView(p={}) {
    return `<details class="submission-process"><summary>展开取证与分析过程</summary>${global.DaoanQualification.review(p.qualification)}
      <h4>四类线索辨析</h4><p>${Object.entries(p.decisions||{}).map(([id,value])=>esc(id)+'：'+esc(({fact:'可核事实',verify:'待核线索',exclude:'排除材料'})[value]||value)).join(' · ')}</p>
      <h4>五方证据关联</h4>${roles.map((role,i)=>`<p>${role}：${esc((p.assignments?.[i]||[]).join(' / '))||'未记录'}</p>`).join('')}
      <h4>经过链与待核链</h4><p>${esc(p.chain?.event)}</p><p>${esc(p.chain?.gap)}</p>
      <h4>独立首判</h4><p>${esc(p.judgment)}</p><p>依据：${esc(p.rationale)}</p>${p.boundary?`<p>历史待核与边界：${esc(p.boundary)}</p>`:''}
      <h4>三维人因综合分析</h4>${roles.slice(0,3).map((role,i)=>`<strong>${role}</strong>${Object.prototype.hasOwnProperty.call(p.personAnalysis||{},i)?`<p style="white-space:pre-wrap">${esc(p.personAnalysis[i])}</p>`:dimensions.map((dim,j)=>`<p>${dim}：${esc(p.matrix?.[i+'-'+j])}</p>`).join('')}`).join('')}
      <h4>改善对策</h4>${p.strategyInAttachments?'<p>人、车、路、管改善对策已整理在学生上传的 PPT 与音频讲解中，请查看原文件。</p>':['人','车','路','管'].some((_,i)=>p.plans?.[i])?['人','车','路','管'].map((label,i)=>`<p>${label}：${esc(p.plans?.[i])}</p>`).join(''):'<p>请查看学生上传的成果附件。</p>'}
      <h4>辨伪尝试记录</h4>${(p.attempts||[]).map(a=>`<p>${esc(new Date(a.time).toLocaleString('zh-CN'))} · ${esc(a.id)} · ${esc(a.value)} · ${a.correct?'核验一致':'已记录修正机会'}</p>`).join('')}</details>`;
  }
  function render() {
    const rows=filtered();
    const chosen=rows.find(r=>r.id===selected);
    return `<div class="submission-toolbar"><p class="note">卷二、卷四与卷六个人成果在此保留原文件；新四方评价请前往教师评阅工作台。此处读取同一浏览器、同一地址下保存的原文件，尚未接入跨设备收件服务。</p><button class="btn-outline" onclick="DaoanTeacherSubmissions.refresh()">刷新成果列表</button></div>
      ${loading?'<p class="note">正在打开成果匣…</p>':error?`<p role="alert">${esc(error)}</p>`:!rows.length?'<p class="note">本班尚未收到成果。学生完成关卡后，过程记录或附件会出现在这里。</p>':`<div class="submission-table"><table><thead><tr><th>学生 / 学号</th><th>卷次 / 提交时间</th><th>附件</th><th>状态</th><th>操作</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${esc(r.studentName)}</strong><div class="note">${esc(r.studentNo)}</div></td><td>${esc(r.chapterTitle)}<div class="note">${esc(new Date(r.submittedAt).toLocaleString('zh-CN'))}</div></td><td>${r.files.map(f=>esc(f.name)).join('<br>')||(r.chapterId===6?'个人审计裁决记录':'诊单与处方记录')}</td><td>${r.viewedAt?'已查看':'待查看'}</td><td><button class="btn-outline" onclick="DaoanTeacherSubmissions.select('${esc(r.id)}')">查看成果</button></td></tr>`).join('')}</tbody></table></div>`}
      ${chosen?`<article class="submission-detail"><div class="card-title"><span>${esc(chosen.studentName)} · ${esc(chosen.chapterTitle||'个人成果')}</span><span class="pill jade">${chosen.viewedAt?'已查看':'待查看'}</span></div><p class="note">保留学生原文件与过程原答；评价在四方工作台按量表版本另行归档。</p>${chosen.files.map((f,i)=>`<div class="submission-file"><div><strong>${esc(f.name)}</strong><p class="note">${f.kind==='slides'?'改善对策 PPT':f.kind==='audio'?'音频讲解':f.kind==='image'?'现场调查图片':'诊断报告'} · ${store.size(f.size)}</p></div><button class="btn-outline" onclick="DaoanTeacherSubmissions.download(${i})">下载原文件</button>${f.kind==='audio'?`<button class="btn-outline" onclick="DaoanTeacherSubmissions.listen(${i})">播放讲解</button>`:''}</div>`).join('')}<div id="submissionAudio"></div>${chosen.chapterId===6?ch6Process(chosen.process):chosen.chapterId===4?ch4Process(chosen.process):processView(chosen.process)}</article>`:''}`;
  }
  const urls=new Set();
  function getFile(i) { return filtered().find(r=>r.id===selected)?.files[i]; }
  function urlFor(blob) { const url=URL.createObjectURL(blob);urls.add(url);return url; }
  global.DaoanTeacherSubmissions={refresh,render,
    async select(id){selected=id;try{await store.markViewed(id);}catch{global.notify('成果可查看，但查看状态保存失败。');}await refresh();},
    download(i){const f=getFile(i);if(!f?.blob)return;const url=urlFor(f.blob);const a=document.createElement('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url);},60000);},
    listen(i){const f=getFile(i);const target=document.getElementById('submissionAudio');if(!f?.blob||!target)return;const audio=document.createElement('audio');audio.controls=true;audio.src=urlFor(f.blob);audio.setAttribute('aria-label',f.name);target.replaceChildren(audio);audio.play().catch(()=>global.notify('请点击播放器播放；若浏览器不支持此格式，可下载后收听。'));}
  };
  store.subscribe(refresh);
  global.addEventListener('focus',refresh);
  global.addEventListener('pagehide',()=>urls.forEach(url=>URL.revokeObjectURL(url)));
  document.addEventListener('DOMContentLoaded',refresh);
})(window);
