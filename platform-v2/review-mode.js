/* Local interface inspection. Navigation overrides and sample state never enter student storage. */
(function (global) {
  'use strict';
  const active = new URLSearchParams(location.search).get('review') === '1' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const memory = new Map();
  const storage = {
    getItem: key => memory.get(String(key)) ?? null,
    setItem: (key, value) => memory.set(String(key), String(value)),
    removeItem: key => memory.delete(String(key))
  };
  const chapters = [
    {name:'卷一 · 五洲观澜',steps:[['brief','序 · 任务书'],['gate','资质门槛'],['draw','摇签领命'],['translate','一 · 译云'],['normalize','二 · 归一'],['meditate','三 · 打坐静思'],['puzzle','四 · 散云拼图'],['submit','五 · 个人呈卷'],['scroll','终 · 回顾长卷']]},
    {name:'卷二 · 守望归途',steps:[['brief','入章 · 接令'],['qual','资质测试'],['evidence','一 · 四类取证'],['puzzle','二 · 兼听拼图'],['meditate','三 · 独立首判'],['matrix','四 · 三维析因'],['submit','五 · 对策与呈卷']]},
    {name:'卷三 · 智行合一',steps:[['brief','序 · 任务书'],['gate','一 · 资质门槛'],['upload','二 · 思维导图呈卷'],['end','终 · 回顾长卷']]},
    {name:'卷四 · 把脉通衢',steps:[['brief','入章 · 四诊令'],['qualify','一 · 资质测试'],['diagnosis','二 · 四诊台'],['prescription','三 · 开处方']]},
    {name:'卷五 · 鉴往知来',steps:[['gate','序 · 资质门槛'],['1','一 · 案前预判'],['2','二 · 21图逐验'],['3','三 · 线索串联'],['4','四 · 表13拨雾'],['5','五 · 撕封定案'],['6','终 · 结局预览']]},
    {name:'卷六 · 审患护安',steps:[['brief','入章 · 审计令'],['qual','资质测试'],['meditate','一 · 打坐首判'],['evidence','二 · 四色取证'],['standards','三 · 查规核验'],['hearing','四 · 三方听证'],['verdict','五 · 四档裁决'],['soul','终 · 铸安魂（肃穆30秒）'],['receipt','已完成页面预览']]}
  ];
  function unlock() {
    if (!active || !global.D || !global.state) return;
    global.D.chapters.forEach(ch => { ch.status='unlocked'; ch.access='已解锁'; ch.statusLabel='演示检阅'; ch.lockReason=''; });
    global.state.noAiActive=false;
    global.state.noAiMode='jinzifa';
  }
  let root;
  function mount() {
    if (!active || root) return;
    root=document.createElement('aside');root.className='review-console';root.setAttribute('aria-label','演示检阅导航');
    root.innerHTML='<button type="button" class="review-toggle" aria-expanded="true" aria-controls="reviewPanel">演示检阅 · 任意切换 <span>收起</span></button><div id="reviewPanel"><strong>六关自由检阅</strong><p>无需前置任务。演示操作仅在本页暂存，刷新重置，不计入学生记录。</p><label>选择关卡<select id="reviewChapter"></select></label><label>选择任务<select id="reviewTask"></select></label><div class="review-actions"><button type="button" id="reviewOpen">进入所选任务 →</button><button type="button" id="reviewMap">六境地图</button><a href="student.html">退出演示</a></div></div>';
    document.body.append(root);
    const chapterSelect=root.querySelector('#reviewChapter'),taskSelect=root.querySelector('#reviewTask');
    chapters.forEach((ch,i)=>chapterSelect.add(new Option(ch.name,String(i+1))));
    function tasks() {taskSelect.replaceChildren(...chapters[Number(chapterSelect.value)-1].steps.map(([id,label])=>new Option(label,id)));}
    chapterSelect.addEventListener('change',tasks);tasks();
    root.querySelector('.review-toggle').addEventListener('click',e=>{const toggle=e.currentTarget,open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));root.querySelector('#reviewPanel').hidden=!open;toggle.querySelector('span').textContent=open?'收起':'展开';});
    root.querySelector('#reviewOpen').addEventListener('click',()=>{
      const id=Number(chapterSelect.value),step=taskSelect.value;
      unlock();global.DaoanChapterPack?.closeTool();global.DaoanChapterPack?.setCurtain(false);
      global.openProject(id,step==='receipt'?'soul':step);
      if(step==='receipt')global.DaoanCh6.inspectCompletion();
      const url=new URL(location.href);url.searchParams.set('chapter',String(id));url.searchParams.set('task',step);history.replaceState(null,'',url);
    });
    root.querySelector('#reviewMap').addEventListener('click',()=>{unlock();global.openView('home');});
    const params=new URLSearchParams(location.search),id=Number(params.get('chapter'));
    if(chapters[id-1]){chapterSelect.value=String(id);tasks();if(chapters[id-1].steps.some(([key])=>key===params.get('task')))taskSelect.value=params.get('task');}
  }
  global.DaoanReview={active,storage,unlock,mount,chapters};
})(window);
