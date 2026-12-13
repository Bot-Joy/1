/* Run inside ego-browser's existing Chromium task space. Uses real CDP input;
 * no progress/answer state is injected. Pass an absolute artifactDir at runtime. */
export async function driver(page, {width, height, artifactDir}) {
  const fs = await import('node:fs/promises');
  await page.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const read = async expression => {
    const result = await page.cdp('Runtime.evaluate',{expression,returnByValue:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const assert = (value,message)=>{if(!value)throw new Error(message);};
  const wait = async expression => {
    for(let i=0;i<100;i++){if(await read(expression))return;await new Promise(r=>setTimeout(r,40));}
    throw new Error('UI condition timed out: '+expression);
  };
  const position = async selector => read(`(() => {
    const selector=${JSON.stringify(selector)};
    let frame=null,el=document.querySelector(selector);
    if(!el || !el.getClientRects().length){for(const candidate of document.querySelectorAll('iframe')){const found=candidate.contentDocument?.querySelector(selector);if(found){el=found;frame=candidate;break;}}}
    if(!el)throw new Error('Missing UI target '+selector);
    el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    const r=el.getBoundingClientRect(),f=frame?.getBoundingClientRect();
    const panel=el.closest('.dcp-curtain,.dcp-drawer');
    return {x:r.x+r.width/2+(f?.x||0),y:r.y+r.height/2+(f?.y||0),disabled:el.disabled,ready:!panel||getComputedStyle(panel).opacity==='1'};
  })()`);
  const click = async selector => {
    let r=await position(selector);
    for(let i=0;!r.ready&&i<100;i++){await new Promise(resolve=>setTimeout(resolve,20));r=await position(selector);}
    assert(r.ready,'Target transition did not settle '+selector);assert(!r.disabled,'Disabled target '+selector);
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y});
    await page.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
  };
  const fill = async(selector,value)=>{await click(selector);await page.cdp('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'a',code:'KeyA',modifiers:4,windowsVirtualKeyCode:65});await page.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:4,windowsVirtualKeyCode:65});await page.cdp('Input.insertText',{text:value});};
  const shot=async name=>{
    await wait(`(() => {
      const pack=window.DaoanChapterPack?.getState();
      if(pack){
        const drawer=document.querySelector('.dcp-drawer'),backdrop=document.querySelector('.dcp-backdrop'),curtain=document.querySelector('.dcp-curtain');
        const style=getComputedStyle(drawer);
        // closeTool clears its body immediately, while the shell fades for 220ms.
        // Never capture that empty closing shell as evidence of the stage.
        if(style.opacity!==(pack.activeTool?'1':'0')||getComputedStyle(backdrop).opacity!==(pack.activeTool?'1':'0'))return false;
        if(pack.activeTool&&(Math.abs(new DOMMatrixReadOnly(style.transform).m41)>.01||!drawer.querySelector('.dcp-drawer-body').childElementCount))return false;
        if(getComputedStyle(curtain).opacity!==(pack.curtainOpen?'1':'0'))return false;
      }
      const frame=document.querySelector('#zhixingStage');if(!frame||frame.inert||!frame.getClientRects().length)return true;
      const stage=frame.contentDocument?.querySelector('main');return !stage||(getComputedStyle(stage).opacity==='1'&&!stage.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity));
    })()`);
    const capture=await page.cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.mkdir(artifactDir,{recursive:true});await fs.writeFile(artifactDir+'/'+name+'.png',Buffer.from(capture.data,'base64'));
  };
  const audit=async()=>read(`(() => {const frame=document.querySelector('#zhixingStage'),doc=frame?.contentDocument;return {viewport:[innerWidth,innerHeight],stage:doc&&[frame.contentWindow.innerWidth,frame.contentWindow.innerHeight],overflow:document.documentElement.scrollWidth>innerWidth,stageOverflow:!!doc&&doc.documentElement.scrollWidth>frame.clientWidth,broken:[...document.images,...(doc?.images||[])].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),referenceShown:!!doc?.querySelector('.review-row'),scene:frame?.contentWindow.ZhixingStage?.snapshot().scene};})()`);
  return {read,wait,click,fill,shot,audit,assert};
}

export async function completeChapter(page, options) {
  const d=await driver(page,options),{read,wait,click,fill,shot,audit,assert}=d;
  const stage="document.querySelector('#zhixingStage').contentWindow";
  await wait(stage+'.ZhixingStage');
  const scene=await read(stage+'.ZhixingStage.snapshot().scene');
  if(scene===0)await click('[data-action="claim"]');
  await wait(stage+'.ZhixingStage.snapshot().scene===1');
  /* Deliberately choose unsupported answers, so continuation cannot depend on correctness. */
  for(const [i,value] of ['1','0','0'].entries())await click(`[data-quiz="${i}"][value="${value}"]`);
  await click('[data-action="quiz"]');
  await wait(stage+'.ZhixingStage.snapshot().scene===2');
  assert(!(await audit()).referenceShown,'Reference leaked before submission');
  for(const id of ['promo','test','manual']){await click(`[data-material="${id}"]`);await click('[data-action="light"]');await click('[data-action="quote"]');}
  for(let i=0;i<3;i++){await click(`[data-judgment="${i}"][data-value="证据支持"]`);await fill(`[data-field="reasons.${i}"]`,`原始判断 ${options.width} / ${i+1}：我先保留这一观点，同时请求完整原始资料。`);}
  const beforeTool=await read(stage+'.ZhixingStage.snapshot().reasons[0]');
  const beforeScroll=await read(stage+'.scrollY');
  await click('.dcp-pouch');await click('[data-tool="cailiao"]');
  await wait('DaoanChapterPack.getState().activeTool==="cailiao"');
  assert(await read('document.querySelector("#zhixingStage").inert'),'Tool did not freeze iframe');
  await shot('ch3-'+options.width+'-pack');
  await click('.dcp-return');
  assert(beforeTool===await read(stage+'.ZhixingStage.snapshot().reasons[0]'),'Tool discarded draft');
  assert(beforeScroll===await read(stage+'.scrollY'),'Tool changed stage scroll');
  await shot('ch3-'+options.width+'-mirror');
  /* A real reload must retain the same raw answers and evidence. */
  await page.reload();
  await page.cdp('Emulation.setDeviceMetricsOverride',{width:options.width,height:options.height,deviceScaleFactor:1,mobile:false});
  await wait(stage+'.ZhixingStage?.snapshot().scene===2');
  assert(await read(stage+'.ZhixingStage.snapshot().evidence.length===3'),'Evidence lost on reload');
  await click('[data-action="mirror"]');await click('[data-action="start-quiet"]');
  await fill('[data-field="thought"]',`独立原答 ${options.width}：我会保留自己的判断，逐项区分宣称与材料，待查完整工况与版本。`);
  await options.onQuiet?.(d);
  /* Tool overlay must freeze the same iframe and preserve its textarea. */
  await click('.dcp-pouch');await click('[data-tool="faqi"]');
  assert(await read('DaoanChapterPack.getState().noAiLock && !DaoanChapterPack.getState().activeTool'),'No-AI tool seal failed');
  await wait('document.querySelector(".dcp-notice").textContent.includes("AI 暂退")');
  await shot('ch3-'+options.width+'-sealed');
  await click('.dcp-collapse');
  await click('[data-action="seal-quiet"]');
  await wait(stage+'.ZhixingStage.snapshot().scene===4');
  for(let i=0;i<3;i++){await fill(`[data-field="questions.${i}"]`,['请提供原始试验报告和完整记录。','请说明对应场景及功能适用条件。','请提供一手资料版本和页码。'][i]);await click(`[data-action="ask-${i}"]`);}
  await click('[data-action="questions"]');
  await wait(stage+'.ZhixingStage.snapshot().scene===5');
  for(let i=0;i<3;i++)await fill(`[data-field="branches.${i}"]`,['宣传宣称与试验摘页建立关联，原记录待补。','记录日间干燥条件，雨夜目标工况尚待核验。','手册版本与原始视频待补，保留页码或时间码。'][i]);
  await fill('[data-field="conclusion"]',('个人长文结论：我保留原始初答，也记录证据局限与下一步核验建议。不得从一份摘页推导所有工况。\n').repeat(24));
  await fill('[data-field="reflection"]','自评原答：我完成个人取证和追问，仍需正式资料支撑。量表未配置，等待正式评阅。');
  await click('[data-action="preview-diagram"]');
  assert(!(await audit()).referenceShown,'Reference leaked in report');
  await shot('ch3-'+options.width+'-report');
  const before=await read(stage+'.ZhixingStage.snapshot()');
  await click('[data-action="submit"]');
  await wait(stage+'.ZhixingStage.snapshot().scene===6');
  const after=await read(stage+'.ZhixingStage.snapshot()');
  assert(JSON.stringify(before.quiz)===JSON.stringify(after.submission.answers.quiz),'Raw quiz changed');
  assert(before.reasons[0]===after.submission.answers.reasons[0],'Judgment changed');
  assert(before.thought===after.submission.answers.thought,'Independent answer changed');
  assert(after.submission.answers.conclusion.length>1000,'Long content lost');
  assert((await audit()).referenceShown,'Reference not released after submission');
  assert(await read('D.chapters.find(c=>c.id===4).status==="unlocked"'),'Next chapter not unlocked');
  await shot('ch3-'+options.width+'-review');
  await click('[data-review="work"]');await shot('ch3-'+options.width+'-work');
  const final=await audit();assert(!final.overflow&&!final.stageOverflow&&!final.broken.length,'Layout or image failure');
  await click('[data-action="home"]');
  assert(await read('state.view==="home"'),'Home navigation failed');
  await click('#homeHero .brush-gold-cta');await wait(stage+'.ZhixingStage?.snapshot().scene===6');
  await click('[data-action="next"]');
  assert(await read('state.activeChapterId===4&&state.view==="project"'),'Next chapter navigation failed');
  return {viewport:final.viewport,flow:'seven scenes through real input',rawQuiz:after.submission.answers.quiz,originalRetained:true,referenceReleased:true,nextChapter:4,layout:final,submissionAt:after.submission.at};
}
