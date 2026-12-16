/* Use with an authenticated ego-browser Page. All progress is produced by input. */
export async function ui(page, root) {
  const fs = await import('node:fs/promises');
  let width = 1500, height = 863;
  const ev = async expression => {
    const r = await page.cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const delay = ms => new Promise(r => setTimeout(r, ms));
  async function viewport(w = width, h = height) {
    width = w; height = h;
    await page.cdp('Emulation.setDeviceMetricsOverride', { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile: width < 500 });
    await page.cdp('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    await delay(180);
  }
  async function click(selector, frame = true) {
    await viewport();
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 10, y: 80 });
    await delay(220);
    const pt = await ev(`(()=>{const f=document.querySelector('#jianwangStage'),d=${frame}?f.contentDocument:document,e=d.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing control');if(e.disabled)throw Error('Disabled control');e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect(),p=${frame}?f.getBoundingClientRect():{left:0,top:0};return{x:r.x+r.width/2+p.left,y:r.y+r.height/2+p.top}})()`);
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...pt });
    await page.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...pt, button: 'left', clickCount: 1 });
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...pt, button: 'left', clickCount: 1 });
    await delay(180);
  }
  async function fill(selector, text) { await page.fill(selector, text); await viewport(); }
  async function select(selector, value) { await page.selectOption(selector, value); await viewport(); }
  async function capture(name) {
    await page.waitForFunction(() => !document.querySelector('#jianwangStage')?.contentDocument?.querySelector('#notice.visible'), undefined, { timeout: 6500 });
    await viewport();
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 10, y: 80 });
    await delay(220);
    const shot = await page.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await fs.writeFile(root + '/docs/design/evidence/ch5/' + name + '.png', Buffer.from(shot.data, 'base64'));
    const audit = await ev(`(()=>{const f=document.querySelector('#jianwangStage'),d=f.contentDocument,w=f.contentWindow,p=d.querySelector('.action-row .primary,.submit-form>.primary,[data-action=seal],[data-action=mission],[data-action=claim]'),r=p?.getBoundingClientRect(),a=d.querySelector('.monkey-fab')?.getBoundingClientRect(),footer=d.querySelector('footer').getBoundingClientRect();return{width:innerWidth,height:innerHeight,frameHeight:w.innerHeight,step:DaoanCh5.getState().step,hostOverflow:document.documentElement.scrollWidth>innerWidth+1,stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,scrollHeight:d.documentElement.scrollHeight,primary:r?{top:r.top,bottom:r.bottom,inside:r.bottom<=footer.top+1,overlap:!!a&&!(r.right<a.left||r.left>a.right||r.bottom<a.top||r.top>a.bottom)}:null,referenceLoaded:w.performance.getEntriesByType('resource').some(r=>r.name.endsWith('reference.json')),noAi:state.noAiActive,broken:[...d.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)}})()`);
    const path = root + '/docs/design/chapter-five/browser-audits.json';
    let existing = {}; try { existing = JSON.parse(await fs.readFile(path, 'utf8')); } catch (_) {}
    existing[name] = audit; await fs.writeFile(path, JSON.stringify(existing, null, 2));
    return audit;
  }
  return { ev, viewport, click, fill, select, capture };
}
