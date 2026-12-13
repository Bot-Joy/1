/* Visual inspection fixtures only; these are NOT evidence of a completed player flow.
 * All persistence is intercepted in memory and the original storage is compared afterward. */
export async function captureBaseline(page,dir){
 const fs=await import('node:fs/promises');
 const read=async expression=>(await page.cdp('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 await page.cdp('Emulation.setDeviceMetricsOverride',{width:1500,height:863,deviceScaleFactor:1,mobile:false});
 const original=await read('JSON.stringify(localStorage)');
 const capture=async name=>{
  for(let i=0;i<100;i++){if(await read("!document.querySelector('#guanlanStage').contentDocument.querySelector('main').getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity)"))break;await new Promise(r=>setTimeout(r,40));}
  const r=await page.cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(dir+'/'+name+'.png',Buffer.from(r.data,'base64'));
 };
 await capture('ch1-1500-00-real-mission');
 await page.cdp('Runtime.evaluate',{expression:'DaoanCh1.persist=()=>true'});
 const fixture="s={...fresh(),id:'br',proof:{br:{0:{i:0,text:'2023'},1:{i:1,text:'33,890 deaths'},2:{i:2,text:'within 30 days'},3:{i:3,text:'216,400,000 residents'}}},metric:'pop',den:'pop',weighings:[{metric:'pop',den:'pop',value:15.66,at:Date.now()}],prediction:'br',sealed:Date.now(),cleared:['br'],revealed:true,notes:{what:'摩托车暴露与混行冲突',why:'仍需核查暴露量与统计口径',reason:'以统一口径继续核验',analysis:'视觉检查夹具，仅用于检查原卷排版与器物层级。',reflection:'视觉检查夹具，不代表真实学习成果。'}};";
 await page.cdp('Runtime.evaluate',{expression:'document.querySelector("#guanlanStage").contentWindow.eval('+JSON.stringify(fixture)+')'});
 for(const name of ['draw','proof','scale','sit','atlas','report','end']){
  const code=`s.scene=${JSON.stringify(name)};s.done=${name==='end'?'Date.now()':'null'};paint();`;
  const r=await page.cdp('Runtime.evaluate',{expression:'document.querySelector("#guanlanStage").contentWindow.eval('+JSON.stringify(code)+')',returnByValue:true});
  if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
  await capture('ch1-1500-fixture-'+name);
 }
 if(original!==await read('JSON.stringify(localStorage)'))throw Error('Baseline fixture changed persistent storage');
 await fs.writeFile(dir+'/ch1-visual-scope.json',JSON.stringify({realMission:true,otherViews:'isolated in-memory visual fixtures using original stage paint()',flowCompletion:false,storageUnchanged:true},null,2));
 await page.reload();
 return 'Original chapter visual views captured; storage unchanged';
}
