import {driver} from './ch3-browser-ui.mjs';
export async function run(page,{artifactDir}) {
 const d=await driver(page,{width:1500,height:863,artifactDir}),{click,fill,read,wait,shot,assert,audit}=d;
 const w="document.querySelector('#zhixingStage').contentWindow";
 const results=[];
 const capture=async name=>{
  for(const width of [1500,1920,1305,340]){
   await page.cdp('Emulation.setDeviceMetricsOverride',{width,height:863,deviceScaleFactor:1,mobile:width===340});
   await page.cdp('Runtime.evaluate',{expression:w+'.scrollTo({top:0,behavior:"instant"})'});
   await shot(width+'-'+name);const r=await audit();assert(!r.overflow&&!r.stageOverflow&&!r.broken.length,'Layout '+name+' '+width);results.push(r);
  }
  await page.cdp('Emulation.setDeviceMetricsOverride',{width:1500,height:863,deviceScaleFactor:1,mobile:false});
 };
 await wait(w+'.ZhixingStage');
 if(await read(w+'.ZhixingStage.snapshot().scene===0')){
  await capture('00-rain-opening');await click('[data-action="open-order"]');await capture('00-mission-order');await click('[data-action="claim"]');
 }
 if(await read(w+'.ZhixingStage.snapshot().scene===1')){
  await capture('01-case-answer');
  for(const [i,v] of ['1','0','0'].entries()){await click(`[data-leaf="quiz"][data-index="${i}"]`);await click(`[data-quiz="${i}"][value="${v}"]`);}
  await click('[data-action="quiz"]');
 }
 await capture('02-mirror');
 for(const id of ['promo','test','manual']){await click(`[data-material="${id}"]`);await click('[data-action="light"]');if(!await read(w+`.ZhixingStage.snapshot().evidence.includes('${id}')`))await click('[data-action="quote"]');await shot('1500-material-'+id);}
 for(let i=0;i<3;i++){
  await click(`[data-leaf="claim"][data-index="${i}"]`);await click(`[data-judgment="${i}"][data-value="证据支持"]`);
  await fill(`[data-field="reasons.${i}"]`,'原始判断：我保留这一观点，同时请求对应版本的完整原始资料。');
 }
 const before=await read(w+'.ZhixingStage.snapshot()');assert(!(await audit()).referenceShown,'Premature reference');
 await page.reload();await page.cdp('Emulation.setDeviceMetricsOverride',{width:1500,height:863,deviceScaleFactor:1,mobile:false});await wait(w+'.ZhixingStage');
 assert(await read(w+'.ZhixingStage.snapshot().evidence.length===3'),'Reload evidence');
 assert(before.reasons[0]===await read(w+'.ZhixingStage.snapshot().reasons[0]'),'Reload raw answer');
 await click('.dcp-pouch');await click('[data-tool="cailiao"]');await shot('1500-pack-open');assert(await read('document.querySelector("#zhixingStage").inert'),'Freeze stage');await click('.dcp-return');
 await click('[data-action="mirror"]');await capture('03-quiet-before');
 await click('[data-action="start-quiet"]');await fill('[data-field="thought"]','独立辨析原答：宣传承诺与辅助功能应分别核查，缺少雨夜锥桶工况记录不能直接认定系统失效。');
 await page.reload();await page.cdp('Emulation.setDeviceMetricsOverride',{width:1500,height:863,deviceScaleFactor:1,mobile:false});await wait(w+'.ZhixingStage');
 assert(await read(w+'.ZhixingStage.snapshot().quietAt && !'+w+'.ZhixingStage.snapshot().quietSealed'),'Quiet reload');
 await click('.dcp-pouch');await click('[data-tool="faqi"]');assert(await read('DaoanChapterPack.getState().noAiLock&&!DaoanChapterPack.getState().activeTool'),'No AI seal');await shot('1500-no-ai-seal');await click('.dcp-collapse');await capture('03-independent-sealed');
 await click('[data-action="seal-quiet"]');await capture('04-question-slips');
 for(let i=0;i<3;i++){await click(`[data-leaf="question"][data-index="${i}"]`);await fill(`[data-field="questions.${i}"]`,['请提供完整原始试验记录与版本。','请说明雨夜静止锥桶工况和职责边界。','请提供手册版本、获取日期与页码。'][i]);await click(`[data-action="ask-${i}"]`);}
 await click('[data-action="questions"]');await capture('05-weave-report');
 for(let i=0;i<3;i++){await click(`[data-leaf="report"][data-index="${i}"]`);await fill(`[data-field="branches.${i}"]`,['将宣传宣称与试验摘页关联，原始记录待补。','已记录日间干燥条件，雨夜目标工况尚待核验。','完整手册和版本待补，需保留页码与获取日期。'][i]);}
 await fill('[data-field="conclusion"]',('个人结论：我保留初答，以原文摘录为依据，对未覆盖工况提出追问，不把缺证当成失效。\n').repeat(30));
 await fill('[data-field="reflection"]','自评：我能区分叙事情境与材料证据，仍需一手资料完善判断。');
 await click('[data-action="preview-diagram"]');await shot('1500-map-preview');
 const dl=page.waitForEvent('download',{timeout:10000});await click('[data-action="download-svg"]');await (await dl).saveAs(artifactDir+'/personal-map.svg');
 const original=await read(w+'.ZhixingStage.snapshot()');assert(!(await audit()).referenceShown,'Premature report reference');
 await click('[data-action="submit"]');await wait(w+'.ZhixingStage.snapshot().scene===6');
 const submitted=await read(w+'.ZhixingStage.snapshot()');
 for(const key of ['quiz','reasons','thought','questions','branches','conclusion','reflection'])assert(JSON.stringify(original[key])===JSON.stringify(submitted.submission.answers[key]),'Original changed '+key);
 assert((await audit()).referenceShown,'No post-submit reference');await capture('06-review-scroll');
 await click('[data-review="work"]');await shot('1500-sealed-personal-work');
 await click('[data-action="home"]');await click('#homeHero .brush-gold-cta');await wait(w+'.ZhixingStage.snapshot().scene===6');
 await click('[data-action="next"]');assert(await read('state.activeChapterId===4&&state.view==="project"'),'Chapter 4');
 const result={status:'passed',input:'CDP real mouse and keyboard',results,rawAnswersRetained:true,refreshRestore:true,noAiRefresh:true,download:'personal-map.svg',referenceAfterSubmission:true,chapter4:true};
 await (await import('node:fs/promises')).writeFile(artifactDir+'/flow-result.json',JSON.stringify(result,null,2));return result;
}
