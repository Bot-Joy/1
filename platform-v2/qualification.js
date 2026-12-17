/* Shared five-question qualification. Records use their own student/course/class draft keys. */
(function(global){
  'use strict';
  const data=global.DAOAN_QUALIFICATION_DATA,store=global.DaoanSubmissions,esc=store.escape;
  const ids=[2,4,6],records={},queues={};
  let loaded=false;
  const fresh=()=>({version:data.version,answers:{},attempts:[],passed:false});
  const inspecting=id=>id===6&&global.DaoanCh6?.isInspecting();
  const questions=id=>data.chapters[id].questions;
  const score=(id,answers)=>questions(id).filter(q=>answers[q.id]===q.answer).length;
  const complete=(id,answers)=>questions(id).every(q=>Number.isInteger(answers[q.id])&&answers[q.id]>=0&&answers[q.id]<q.options.length);
  const passed=id=>loaded&&records[id]?.version===data.version&&records[id].attempts.some(a=>complete(id,a.answers)&&score(id,a.answers)>=3);
  const sync=id=>{if(!ids.includes(id))return;const ch=global.getChapter?.(id);if(ch){ch.noQualRequired=false;ch.qualPassed=!!passed(id);}};
  const snapshot=id=>structuredClone({...records[id],source:data.source,sourceSha256:data.sha256,questions:questions(id),passed:!!passed(id)});
  async function init(){
    await Promise.all(ids.map(async id=>{
      records[id]=fresh();
      try{const saved=await store.getDraft('qualification-'+id);if(saved?.data?.version===data.version)records[id]={...fresh(),...saved.data,busy:false};}
      catch{records[id].error='测试记录暂时无法读取，请检查浏览器存储后刷新。';}
    }));
    loaded=true;ids.forEach(sync);
  }
  function refresh(id){
    sync(id);
    if(global.state?.view==='project'&&global.state.activeChapterId===id)global.renderProject();
    global.updateChrome?.();
    global.DaoanMonkeyAgent?.notifyLockChange?.();
  }
  function remember(id){
    if(inspecting(id))return Promise.resolve();
    const value=structuredClone(records[id]);
    const write=(queues[id]||Promise.resolve()).catch(()=>{}).then(()=>store.putDraft(value,'qualification-'+id));
    queues[id]=write;
    return write;
  }
  function enter(id){global.openProject(id,id===4?'qualify':'qual');}
  function guard(id){
    if(!ids.includes(id)||passed(id))return true;
    global.toast('门槛资质尚未通过','请完成本关5道题，答对至少3题后开放AI协同。');
    enter(id);return false;
  }
  function render(id){
    const r=records[id],ok=passed(id),last=r?.retrying?null:r?.attempts.at(-1);
    if(!loaded)return '<p class="ch2-note">正在读取门槛测试…</p>';
    return `<section class="qualification" data-qualification="${id}" aria-label="卷${id}门槛资质测试"><div class="ch2-kicker">门槛资质 · ${esc(data.chapters[id].title)}</div><h2>先过五问，再启协同</h2><p class="ch2-note">本关共5道单选题，全部作答后提交；答对3题及以上即可获得本关AI协同资格。打坐期间AI仍会封缄。</p>${r.error?`<p role="alert">${esc(r.error)}</p>`:''}${last?`<p class="qualification-result" role="status">本次答对 ${last.score}/5 题 · ${ok?'已通过 · AI协同资格已开启':'未通过 · 可重新作答'}</p>`:''}${questions(id).map((q,i)=>`<fieldset class="qualification-question"><legend>${i+1}. ${esc(q.title)}</legend>${q.options.map((option,j)=>`<label class="qualification-option"><input type="radio" name="qualification-${id}-${q.id}" value="${j}" ${r.answers[q.id]===j?'checked':''} ${ok||r.busy||last?'disabled':''} onchange="DaoanQualification.choose(${id},'${q.id}',${j})"><span>${'ABCD'[j]}. ${esc(option)}</span></label>`).join('')}</fieldset>`).join('')}<div class="ch2-actions">${ok?`<button type="button" class="brush-gold-cta" onclick="DaoanQualification.next(${id})">资质已通 · 继续本关</button>`:last?`<button type="button" class="brush-gold-cta" onclick="DaoanQualification.retry(${id})">重新作答</button>`:`<button type="button" class="brush-gold-cta" data-qualification-submit="${id}" onclick="DaoanQualification.submit(${id})" ${!complete(id,r.answers)||r.busy||r.error?'disabled':''}>${r.busy?'正在保存…':'提交测试 · 核验资质'}</button>`}</div><p class="ch2-note">提交仅显示本次答对题数与资质结果；题目答案及解析在本关完成后的回顾中查看。</p></section>`;
  }
  async function submit(id){
    const r=records[id];
    if(!loaded||r.busy||r.error||passed(id)||r.attempts.at(-1)&&!r.retrying||!complete(id,r.answers))return;
    const attempt={answers:structuredClone(r.answers),score:score(id,r.answers),submittedAt:new Date().toISOString()};
    r.busy=true;refresh(id);
    // Do not open AI until the pass is durably saved.
    const next={...structuredClone(r),busy:false,passed:attempt.score>=3,attempts:[...r.attempts,attempt],retrying:false};
    try{
      if(!inspecting(id))await (queues[id]||Promise.resolve()).catch(()=>{});
      if(!inspecting(id))await store.putDraft(next,'qualification-'+id);
      records[id]=next;global.playSfx?.('playSeal');
    }catch{r.busy=false;global.toast('测试结果未保存','本次答案仍保留，请检查浏览器存储后再次提交。');}
    refresh(id);
  }
  function review(value){
    if(!value?.questions)return '';
    const attempt=value.attempts?.at(-1);
    return `<h4>门槛资质测试 · ${attempt?.score??0}/5 · ${value.passed?'已通过':'未通过'}</h4>${value.questions.map(q=>`<article><p>${esc(q.title)}</p><p>学生原答：${esc(q.options[attempt?.answers?.[q.id]]||'未作答')}</p><p>参考答案：${'ABCD'[q.answer]}. ${esc(q.options[q.answer])}</p><p>解析：${esc(q.why)}</p></article>`).join('')}`;
  }
  global.DaoanQualification={init,passed,sync,snapshot,questions,render,review,guard,enter,
    choose(id,key,value){const r=records[id];if(!loaded||r.error||r.busy||passed(id)||r.attempts.length&&!r.retrying||!questions(id).some(q=>q.id===key&&Number.isInteger(value)&&value>=0&&value<q.options.length))return;r.answers[key]=value;remember(id).catch(()=>global.toast('答案草稿未保存','请检查浏览器存储后重试。'));const button=document.querySelector(`[data-qualification-submit="${id}"]`);if(button)button.disabled=!complete(id,r.answers);},
    retry(id){const r=records[id];if(!loaded||r.busy||r.error||passed(id))return;r.answers={};r.retrying=true;remember(id).catch(()=>{});refresh(id);},
    submit,
    next(id){if(!guard(id))return;if(id===2)global.DaoanCh2.accept();else if(id===4)global.DaoanCh4.go('diagnosis');else global.DaoanCh6.accept();}
  };
})(window);
