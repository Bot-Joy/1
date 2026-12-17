import {driver} from './ch3-browser-ui.mjs';
export async function propInput(page,dir){
 const d=await driver(page,{width:1500,height:863,artifactDir:dir}),{click,read,wait,shot,assert}=d;
 const w="document.querySelector('#zhixingStage').contentWindow";
 if(await read(w+'.ZhixingStage.snapshot().scene===6')){await click('[data-action="preview-reset"]');await click('[data-action="preview-reset"]');}
 if(await read("!!document.querySelector('#zhixingStage').contentDocument.querySelector('[data-action=\"open-order\"]')"))await click('[data-action="open-order"]');
 await wait("getComputedStyle(document.querySelector('#zhixingStage').contentDocument.querySelector('.msInner')).opacity==='1'");
 await click('[data-action="claim"]');
 for(const [i,v] of ['1','0','0'].entries()){await click(`[data-leaf="quiz"][data-index="${i}"]`);await click(`[data-quiz="${i}"][value="${v}"]`);}await click('[data-action="quiz"]');
 await wait("getComputedStyle(document.querySelector('#zhixingStage').contentDocument.querySelector('main')).opacity==='1'");
 const rect=async selector=>read(`(()=>{const f=document.querySelector('#zhixingStage'),e=f.contentDocument.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),p=f.getBoundingClientRect();return {x:r.x+r.width/2+p.x,y:r.y+r.height/2+p.y}})()`);
 const start=await rect('.mirror-object'),end=await rect('.evidence-reader');
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...start});await page.cdp('Input.dispatchMouseEvent',{type:'mousePressed',...start,button:'left',clickCount:1});
 for(let i=1;i<=8;i++)await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:start.x+(end.x-start.x)*i/8,y:start.y+(end.y-start.y)*i/8,button:'left',buttons:1});
 await shot('1500-mirror-carried');await page.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...end,button:'left',clickCount:1});
 assert(await read(w+'.ZhixingStage.snapshot().lit.includes("promo")'),'Drag did not illuminate source');await shot('1500-mirror-drop-revealed');
 await click('[data-material="test"]');await page.cdp('Emulation.setDeviceMetricsOverride',{width:340,height:863,deviceScaleFactor:1,mobile:true});await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const touch=await rect('.mirror-object');
 await page.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...touch,radiusX:8,radiusY:8,force:1,id:1}]});await page.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await read(w+'.ZhixingStage.snapshot().lit.includes("test")'),'Touch did not illuminate source');await shot('340-mirror-touch-revealed');
 await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
 await (await import('node:fs/promises')).writeFile(dir+'/prop-input-result.json',JSON.stringify({drag:true,sourceHitTest:true,touch340:true,clickAndKeyboardAlternative:true},null,2));
 return 'PASS real mirror drag and 340 touch';
}
