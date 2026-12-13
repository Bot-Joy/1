/* Account-owned chapter-three adapter. Content and art load only when its stage mounts. */
(function(global){
  'use strict';
  let frame, latest, lastStored, memory, conflict=false, lastDone;
  const auth=()=>global.__DAOAN_AUTH__;
  const isPreview=()=>auth()?.mode==='teacher_preview';
  function key(){const identity=isPreview()?'preview:'+auth().teacherSession.account:auth()?.studentSession?.account;if(!identity)throw new Error('Course session required');return 'daoan.zhixing.platform.v1:'+encodeURIComponent(identity);}
  function owner(){return {name:isPreview()?'备课预览':auth().studentSession.name,account:isPreview()?auth().teacherSession.account:auth().studentSession.account};}
  function read(stage=false){try{const raw=localStorage.getItem(key());if(stage){lastStored=raw;conflict=false;}return memory||JSON.parse(raw)||{};}catch(_){return memory||{};}}
  function persist(saved){
    try{if(conflict||lastStored!==localStorage.getItem(key())){conflict=true;return false;}const raw=JSON.stringify(saved);localStorage.setItem(key(),raw);lastStored=raw;memory=null;syncProgress(saved);return true;}catch(_){memory=null;return false;}
  }
  function syncProgress(saved=read()){
    if(!global.D||!global.state)return;
    const ch=global.D.chapters.find(c=>c.id===3),next=global.D.chapters.find(c=>c.id===4);
    const done=!!saved.submission, available=isPreview()||global.D.chapters.find(c=>c.id===2).status==='completed'||!!saved.claimed;
    ch.status=done?'completed':available?'in_progress':'locked';ch.access=available?'已解锁':'未解锁';ch.statusLabel=done?'已呈卷 · 成绩待评':available?'照妖可玩':'待卷二呈卷';ch.lockReason='卷二个人完整成果提交后启程；教师可从书院独立预览。';
    ch.gameStatus='七幕照妖辨伪（教学演示）';ch.rootLit=done;ch.shrineBlossom=done;ch.quizRecorded=!!saved.quizAt;ch.qualPassed=!!saved.qualEligible;ch.noAiPassed=!!saved.quietSealed;ch.doneMeditations=saved.quietSealed?1:0;ch.requiredMeditations=1;ch.submittedAt=saved.submission?.at||null;
    ch.score={self:null,selfLocked:done,selfSubmitted:done,dualTeacherLead:null,dualTeacherIndustry:null,dualTeacher:null,ai:null,total:null,state:'成绩待评',rubricPending:true};
    if(lastDone!==done){next.status=done?'unlocked':'locked';next.statusLabel=done?'已解锁 · 未开始':'待卷三呈卷';next.access=done?'已解锁':'未解锁';next.lockReason='卷三个人完整成果提交后启程。';lastDone=done;}
    const state=global.state, locked=!!(saved.quietAt&&!saved.quietSealed);
    if(locked){state.noAiActive=true;state.noAiMode='ch3_meditate';}
    else if(state.noAiMode==='ch3_meditate'){state.noAiActive=false;state.noAiMode='jinzifa';}
    global.DaoanChapterPack?.setNoAiLock(!!state.noAiActive);
  }
  function receive(saved){latest={title:'卷三 · 智行合一',sceneLabel:saved.label,steps:saved.steps,currentStep:saved.currentStep};syncProgress(saved);if(global.state.view==='project'&&global.state.activeChapterId===3){global.state.projTab=saved.currentStep;global.DaoanChapterPack.update(latest);}}
  function renderProject(){
    document.body.classList.add('has-zhixing-stage');
    const url=new URL(location.href);url.searchParams.set('chapter','3');history.replaceState(null,'',url);
    const body=document.getElementById('projBody');
    if(!frame){frame=document.createElement('iframe');frame.id='zhixingStage';frame.title='卷三 · 智行合一 · 照妖辨伪七幕舞台';frame.src='ch3-zhixing/index.html';frame.addEventListener('load',()=>{const p=global.DaoanChapterPack.getState();pause(!p.active||p.curtainOpen||!!p.activeTool);});}
    if(frame.parentElement!==body)body.replaceChildren(frame);
    syncProgress();global.DaoanChapterPack.setActive(true);pause(false);
    global.DaoanChapterPack.update(latest||{title:'卷三 · 智行合一',steps:[],currentStep:'0',sceneLabel:'序 · 雨夜受命'});
  }
  function pause(value){if(!frame?.isConnected)return;frame.inert=!!value;frame.contentWindow?.ZhixingStage?.pause(value);}
  function nextChapter(){if(read().submission){syncProgress();global.openProject(4);}}
  function safeTools(id,container){
    if(!['faqi','cailiao','zhuangbei','yingshentu'].includes(id))return false;
    const titles={faqi:'DeepSeek · 当前演示为离线探究',cailiao:'C07 · 个人教学材料',zhuangbei:'核验尺 · 来源与版本',yingshentu:'雨夜照妖 · 案卷索引'};
    const text={faqi:'本章未接入联网 AI。前测初答与静思均由你独立完成；角色问签只提供预置资料索引，不代写结论。',cailiao:'三份虚构材料：宣传卷、试验卷、手册卷。请合卷回到照妖镜台阅读原文与摘录，材料版本 C07-demo-2026-12-13。真实车企宣传、手册与 ODD 实测包待客户补齐。',zhuangbei:'先记录材料名称、版本、页码或时间码与获取日期。本章没有接入经核验的标准原文，不提供拟制条文或官方阈值。',yingshentu:'本案是暴雨夜静止锥桶情境的教学练习，不对应真实事故。保留个人判断和待查事项，正式呈卷后统一展开参考对照。'};
    const article=document.createElement('article');article.style.cssText='max-width:700px;margin:50px auto;line-height:2;font-size:18px;';
    const h=document.createElement('h2');h.textContent=titles[id];const p=document.createElement('p');p.textContent=text[id];article.append(h,p);container.append(article);return true;
  }
  global.DaoanCh3={storageKey:key,owner,isPreview,loadForStage:()=>read(true),getState:()=>read(),persist,receive,syncProgress,renderProject,pause,nextChapter,getHeader:()=>latest,goStep:id=>frame?.contentWindow?.ZhixingStage?.go(id),safeTools,home:()=>global.openView('home')};
  global.addEventListener('storage',event=>{if(!auth()||event.key!==key()||event.newValue===lastStored)return;conflict=true;memory=null;syncProgress();global.updateChrome?.();if(global.state.view==='home')global.renderHome();});
})(window);
