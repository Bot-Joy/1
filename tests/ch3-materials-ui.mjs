/* Focused follow-up: readable material text, independent scroll and settled tool evidence. */
import { driver } from './ch3-browser-ui.mjs';

export async function verifyMaterials(page, options) {
  const d=await driver(page,options),{read,wait,click,fill,shot,assert}=d;
  const stage="document.querySelector('#zhixingStage').contentWindow";
  await wait(stage+'.ZhixingStage');
  assert(await read('DaoanCh3.isPreview()'),'Material review must use the isolated teacher preview');
  const before=await read(stage+'.ZhixingStage.snapshot()');
  if(before.scene===0)await click('[data-action="claim"]');
  if(await read(stage+'.ZhixingStage.snapshot().scene===1')){
    for(const [i,value] of ['1','0','0'].entries())await click(`[data-quiz="${i}"][value="${value}"]`);
    await click('[data-action="quiz"]');
  }
  if(await read(stage+'.ZhixingStage.snapshot().scene!==2'))await click('.dcp-jade-node[data-step="2"]');
  const settleScroll=async()=>{
    let previous='',stable=0;
    for(let i=0;i<100;i++){
      const current=await read(`JSON.stringify([${stage}.scrollY,${stage}.document.querySelector('.scroll.reading').scrollTop])`);
      stable=current===previous?stable+1:0;previous=current;
      if(stable===4)return;
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    throw new Error('Wheel scrolling did not settle before the position comparison');
  };
  const top=async()=>{
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:options.width-10,y:200});
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:options.width-10,y:200,deltaX:0,deltaY:-6000});
    await wait(stage+'.scrollY===0');
    await settleScroll();
  };
  const wheelReader=async(deltaY)=>{
    const r=await read(`(() => {const f=document.querySelector('#zhixingStage'),r=f.contentDocument.querySelector('.scroll.reading').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+f.getBoundingClientRect().y+Math.min(r.height/2,180)};})()`);
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y});
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseWheel',x:r.x,y:r.y,deltaX:0,deltaY});
  };
  const state=()=>read(`(() => {const w=${stage},el=w.document.querySelector('.scroll.reading'),m=w.ZHIXING_CONTENT.materials.find(m=>m.id===w.ZhixingStage.snapshot().material);return {id:m.id,title:m.title,fullTextPresent:el.textContent.includes(m.text),textLength:m.text.length,height:el.clientHeight,scrollHeight:el.scrollHeight,scrollTop:el.scrollTop,stageScroll:w.scrollY,overscroll:getComputedStyle(el).overscrollBehaviorY};})()`);
  const results=[];
  for(const id of ['promo','test','manual']){
    await click(`[data-material="${id}"]`);await click('[data-action="light"]');await top();
    const initial=await state();assert(initial.fullTextPresent,'Original material text missing: '+id);
    await shot(`ch3-${options.width}-material-${id}`);
    let scrolled=null;
    if(initial.scrollHeight>initial.height+2){
      await wheelReader(150);await wait(stage+".document.querySelector('.scroll.reading').scrollTop>0");
      await settleScroll();
      scrolled=await state();assert(scrolled.stageScroll===initial.stageScroll,'Reader wheel moved the stage: '+id);
      await shot(`ch3-${options.width}-material-${id}-scroll`);
    }
    results.push({initial,scrolled});
    const collected=await read(stage+'.ZhixingStage.snapshot().evidence.includes('+JSON.stringify(id)+')');
    if(!collected)await click('[data-action="quote"]');
  }
  await top();
  const readerAfterCollection=await state();
  if(readerAfterCollection.scrollHeight>readerAfterCollection.height+2){await wheelReader(150);await wait(stage+".document.querySelector('.scroll.reading').scrollTop>0");await settleScroll();}
  const draftBefore=await read(stage+'.ZhixingStage.snapshot().reasons[2]');
  if(!draftBefore&&!await read(stage+'.ZhixingStage.snapshot().mirrorAt'))await fill('[data-field="reasons.2"]','浮层复核：保留本人理由与卷内阅读位置。');
  await click('[data-field="reasons.2"]');await settleScroll();
  const frozenBefore=await read(`({stageY:${stage}.scrollY,readerY:${stage}.document.querySelector('.scroll.reading').scrollTop,draft:${stage}.ZhixingStage.snapshot().reasons[2]})`);
  await click('.dcp-pouch');await click('[data-tool="cailiao"]');
  await wait('DaoanChapterPack.getState().activeTool==="cailiao"');
  await wait(`(() => {const b=document.querySelector('.dcp-drawer-body'),p=b.querySelector('p'),r=p?.getBoundingClientRect(),v=b.getBoundingClientRect();return p?.textContent.includes('三份虚构材料')&&r.top>=v.top&&r.bottom<=v.bottom;})()`);
  await shot(`ch3-${options.width}-pack`);
  const opened=await read(`(() => {const b=document.querySelector('.dcp-drawer-body'),p=b.querySelector('p');return {activeTool:DaoanChapterPack.getState().activeTool,opacity:getComputedStyle(document.querySelector('.dcp-drawer')).opacity,bodyScroll:b.scrollTop,bodyHeight:b.clientHeight,bodyScrollHeight:b.scrollHeight,paragraph:p.textContent,paragraphRect:p.getBoundingClientRect().toJSON(),stageFrozen:document.querySelector('#zhixingStage').inert};})()`);
  assert(opened.stageFrozen&&opened.bodyScroll===0,'Tool did not open independently of stage scroll');
  await click('.dcp-return');
  const closing=await read(`({activeTool:DaoanChapterPack.getState().activeTool,opacity:getComputedStyle(document.querySelector('.dcp-drawer')).opacity,bodyChildren:document.querySelector('.dcp-drawer-body').childElementCount})`);
  // This shot deliberately follows close immediately; shot() must wait for the fade-out.
  await shot(`ch3-${options.width}-close-restored`);
  const restored=await read(`({stageY:${stage}.scrollY,readerY:${stage}.document.querySelector('.scroll.reading').scrollTop,draft:${stage}.ZhixingStage.snapshot().reasons[2],opacity:getComputedStyle(document.querySelector('.dcp-drawer')).opacity,stageFrozen:document.querySelector('#zhixingStage').inert})`);
  assert(restored.opacity==='0'&&!restored.stageFrozen,'Closing shell was not fully hidden');
  assert(restored.stageY===frozenBefore.stageY&&restored.readerY===frozenBefore.readerY&&restored.draft===frozenBefore.draft,'Closing discarded scroll or draft: '+JSON.stringify({frozenBefore,restored}));
  await click('[data-material="test"]');await click('[data-action="light"]');await top();
  if(options.width<=600){
    await click('[data-action="light"]');
    await shot(`ch3-${options.width}-mirror`);
  }else await shot(`ch3-${options.width}-mirror`);
  const saved=await read(stage+'.ZhixingStage.snapshot()');
  await page.reload();
  await page.cdp('Emulation.setDeviceMetricsOverride',{width:options.width,height:options.height,deviceScaleFactor:1,mobile:false});
  await wait(stage+'.ZhixingStage?.snapshot().scene===2');
  const refreshed=await state();
  assert(refreshed.id===saved.material&&refreshed.fullTextPresent,'Reload did not restore the selected original material');
  assert(saved.reasons[2]===await read(stage+'.ZhixingStage.snapshot().reasons[2]'),'Reload lost the draft');
  await click('.dcp-home');await click('#homeHero .brush-gold-cta');await wait(stage+'.ZhixingStage?.snapshot().scene===2');
  const reentered=await state();assert(reentered.id===saved.material&&reentered.fullTextPresent,'Home re-entry lost selected material');
  await top();
  await shot(`ch3-${options.width}-reading-reentered`);
  return {viewport:[options.width,options.height],materials:results,opened,closing,frozenBefore,restored,refreshed,reentered};
}
