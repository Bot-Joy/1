/* Comprehensive real-Chromium QA driver for Chapter 3 v3 (Dual-path A/B + 4 viewports + Ch1 regression). */
export async function runAll(page, { baseUrl, artifactDir }) {
  const fs = await import('node:fs/promises');
  await fs.mkdir(artifactDir, { recursive: true });

  const W = "document.querySelector('#zhixingStage').contentWindow";
  const D = "document.querySelector('#zhixingStage').contentDocument";

  async function evalVal(expression) {
    const r = await page.cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('Eval error: ' + JSON.stringify(r.exceptionDetails) + '\nExpr: ' + expression);
    return r.result?.value;
  }

  async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function waitFor(expr, timeout = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        if (await evalVal(`Boolean(${expr})`)) return;
      } catch (_) {}
      await sleep(80);
    }
    throw new Error('Timed out waiting for: ' + expr);
  }

  async function setViewport(width, height = 863) {
    await page.cdp('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: width <= 420,
      screenWidth: width, screenHeight: height
    });
    await page.cdp('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    await sleep(180);
  }

  async function shot(name) {
    await sleep(180);
    const res = await page.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const fullPath = `${artifactDir}/${name}.png`;
    await fs.writeFile(fullPath, Buffer.from(res.data, 'base64'));
    return fullPath;
  }

  async function audit(label) {
    const res = await evalVal(`(() => {
      const frame = document.querySelector('#zhixingStage');
      const doc = frame?.contentDocument;
      const win = frame?.contentWindow;
      const hostW = window.innerWidth;
      const frameW = win ? win.innerWidth : 0;
      const hostOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const stageOverflow = doc ? doc.documentElement.scrollWidth > win.innerWidth + 1 : false;
      const imgs = [...document.querySelectorAll('img'), ...(doc ? doc.querySelectorAll('img') : [])];
      const broken = imgs.filter(img => {
        const s = getComputedStyle(img);
        return s.display !== 'none' && s.visibility !== 'hidden' && img.getClientRects().length > 0 && (!img.complete || img.naturalWidth === 0);
      }).map(i => i.getAttribute('src'));
      const stageText = doc ? doc.body.innerText : '';
      const hostText = document.body.innerText;
      const forbiddenNoAiInCh3 = frame ? (/打坐静思中|禁字诀/.test(stageText) || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-topbar')?.innerText || '') || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-notice.is-visible')?.innerText || '')) : false;
      const hasC07 = /\\bC07\\b/.test(stageText);
      const beads = document.querySelectorAll('.dcp-jade-node').length;
      const referenceShown = /参考答案与解析|照妖底片与参考解析/.test(stageText);
      return { hostW, frameW, hostOverflow, stageOverflow, broken, forbiddenNoAiInCh3, hasC07, beads, referenceShown };
    })()`);
    if (res.hostOverflow || res.stageOverflow) throw new Error(`Overflow at ${label}: ${JSON.stringify(res)}`);
    if (label.endsWith('@340') && (res.hostW > 345 || res.frameW > 345)) {
      const offenders = await evalVal(`(() => {
        const list = [];
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width > 345 || r.right > 345) list.push({ where: 'host', tag: el.tagName, cls: String(el.className).slice(0,40), id: el.id, w: Math.round(r.width), r: Math.round(r.right) });
        }
        return list.slice(0, 12);
      })()`);
      throw new Error(`340px layout expanded at ${label}: ${JSON.stringify(res)} offenders=${JSON.stringify(offenders)}`);
    }
    if (res.broken.length) throw new Error(`Broken images at ${label}: ${JSON.stringify(res.broken)}`);
    if (res.forbiddenNoAiInCh3) throw new Error(`Forbidden meditation/jinzifa wording in Ch3 at ${label}`);
    if (res.hasC07) throw new Error(`Internal ID C07 visible at ${label}`);
    return { label, ...res };
  }

  async function centerOf(selector, inFrame = true) {
    const pt = await evalVal(`(() => {
      const frame = document.querySelector('#zhixingStage');
      const doc = ${inFrame} ? frame.contentDocument : document;
      const el = doc.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      const fr = ${inFrame} ? frame.getBoundingClientRect() : { left: 0, top: 0 };
      return { x: fr.left + r.left + r.width / 2, y: fr.top + r.top + r.height / 2, w: r.width, h: r.height };
    })()`);
    if (!pt || pt.w === 0 || pt.h === 0) throw new Error('Element not visible: ' + selector);
    return pt;
  }

  async function cdpClick(selector, inFrame = true) {
    const pt = await centerOf(selector, inFrame);
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    await page.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
    await sleep(160);
  }

  async function cdpFill(selector, value, inFrame = true) {
    await cdpClick(selector, inFrame);
    await evalVal(`(() => {
      const doc = ${inFrame} ? document.querySelector('#zhixingStage').contentDocument : document;
      const el = doc.querySelector(${JSON.stringify(selector)});
      el.focus();
      el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await page.cdp('Input.insertText', { text: value });
    await sleep(120);
  }

  const audits = [];
  const capture4 = async (baseName) => {
    for (const width of [1500, 1920, 1305, 340]) {
      await setViewport(width, 863);
      await evalVal(`${W}?.scrollTo?.({ top: 0, behavior: 'instant' })`);
      await shot(`${width}-${baseName}`);
      audits.push(await audit(`${baseName}@${width}`));
    }
    await setViewport(1500, 863);
  };

  /* ---- 0. Teacher preview login ---- */
  await page.cdp('Network.enable', {});
  await page.cdp('Network.setCacheDisabled', { cacheDisabled: true });
  await setViewport(1500, 863);
  await page.goto(`${baseUrl}/platform-v2/teacher-login.html`);
  await waitFor("document.querySelector('#teacherAccount') && document.querySelector('#loginSubmitBtn')");
  await evalVal(`(() => {
    const acc = document.querySelector('#teacherAccount');
    const pwd = document.querySelector('#teacherPassword');
    acc.value = 'T202601'; acc.dispatchEvent(new Event('input', { bubbles: true }));
    pwd.value = 'shuyuan2026'; pwd.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#loginSubmitBtn').click();
  })()`);
  await sleep(600);

  await page.goto(`${baseUrl}/platform-v2/student.html?preview=teacher&chapter=3`);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  // Reset only Ch3 preview key for clean Path A start
  await evalVal(`localStorage.removeItem(DaoanCh3.storageKey())`);
  await page.reload();
  await setViewport(1500, 863);
  await waitFor(`${W} && ${W}.ZhixingStage`);

  /* ==================== PATH A: Threshold FAILED (0/4) ==================== */
  const pathA = {};
  const initAudit = await audit('pathA-scene0');
  if (initAudit.beads !== 5) throw new Error('Expected 5 jade beads, got ' + initAudit.beads);
  pathA.beads = initAudit.beads;

  // Test locked Pack Faqi & locked Floating Old Monkey on Scene 0
  await cdpClick('.dcp-pouch', false);
  await cdpClick('[data-tool="faqi"]', false);
  const packLockedState = await evalVal(`({
    gateLocked: DaoanChapterPack.getState().gateLocked,
    activeTool: DaoanChapterPack.getState().activeTool,
    notice: document.querySelector('.dcp-notice')?.innerText || ''
  })`);
  if (!packLockedState.gateLocked || packLockedState.activeTool !== null || !packLockedState.notice.includes('门槛资质')) {
    throw new Error('Pack faqi should be gate-locked on scene 0: ' + JSON.stringify(packLockedState));
  }
  await shot('1500-00-gate-locked');
  await cdpClick('.dcp-collapse', false);

  await cdpClick('[data-monkey="toggle"]', true);
  const monkeyLockedNotice = await evalVal(`${D}.querySelector('#notice')?.innerText || ''`);
  if (!monkeyLockedNotice.includes('门槛资质')) throw new Error('Floating monkey lock notice mismatch: ' + monkeyLockedNotice);
  pathA.scene0Locked = { packLockedState, monkeyLockedNotice };

  // Enter Scene 1 and fail threshold intentionally (pick 1, 0, 0, 1 -> 0/4)
  await cdpClick('[data-action="open-order"]', true);
  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);
  for (const [i, val] of ['1', '0', '0', '1'].entries()) {
    await cdpClick(`input[data-quiz="${i}"][value="${val}"]`, true);
  }
  await cdpClick('[data-action="submit-quiz"]', true);
  await sleep(200);
  const failSnap = await evalVal(`${W}.ZhixingStage.snapshot()`);
  if (failSnap.qualPassed !== false || !failSnap.quizAt) throw new Error('Path A should fail threshold');
  const failAudit = await audit('pathA-scene1-fail');
  if (failAudit.referenceShown) throw new Error('Reference leaked after failed threshold');
  await shot('1500-01-threshold-fail');

  // Verify both AI entries still locked after fail
  await cdpClick('[data-monkey="toggle"]', true);
  const failMonkeyOpen = await evalVal(`${D}.querySelector('.monkey-drawer.is-open') !== null`);
  if (failMonkeyOpen) throw new Error('Floating monkey should remain locked on Path A');
  const failPackLocked = await evalVal(`DaoanChapterPack.getState().gateLocked`);
  if (!failPackLocked) throw new Error('Pack faqi should remain locked on Path A');

  // Complete Path A without AI all the way to Scene 4 & Ch4 unlock
  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);
  const claimIds = ['aeb', 'noa', 'demo', 'dms'];
  const sealsA = ['依据不足', '夸大边界', '基本属实', '偷换分级']; // deliberately varied
  for (let i = 0; i < claimIds.length; i++) {
    if (i === 0) await cdpClick(`[data-open-claim="${claimIds[i]}"]`, true);
    await waitFor(`${D}.querySelector('#xrayStage')`);
    await cdpClick('[data-action="pin-xray"]', true);
    await cdpFill('[data-claim-field="step1"]', '路径A独立追依据：需补查完整原始试验记录与参数。', true);
    await cdpClick('[data-claim-step="2"]', true);
    await cdpFill('[data-claim-field="step2"]', '路径A独立追边界：暴雨夜与静止锥桶存在 ODD 局限。', true);
    await cdpClick('[data-claim-step="3"]', true);
    await cdpClick(`[data-pick-seal="${sealsA[i]}"]`, true);
    await cdpClick('[data-action="finish-claim"]', true);
    await sleep(160);
  }
  await cdpClick('[data-action="go-graph"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);
  const branchOrder = ['boundary', 'claim', 'inquiry', 'evidence'];
  for (let i = 0; i < claimIds.length; i++) {
    await cdpClick(`[data-pool-card="card-${claimIds[i]}"]`, true);
    await cdpClick(`[data-branch-target="${branchOrder[i]}"]`, true);
  }
  await cdpFill('[data-field="conclusion"]', '路径A独立核查结论：未启封AI仍可凭借青铜照妖鉴与典籍完成四条宣传语核查。', true);
  await cdpFill('[data-field="reflection"]', '路径A自评反思：后续需补强 ADAS 概念基础，继续坚持实证习惯。', true);
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);
  const pathAEndAudit = await audit('pathA-scene4-end');
  if (!pathAEndAudit.referenceShown) throw new Error('Path A end scene must reveal references');
  pathA.completedWithoutAi = true;
  pathA.ch4Unlocked = await evalVal(`D.chapters.find(c => c.id === 4).status === 'unlocked'`);

  // Reset preview cleanly via twice-click preview-reset
  await cdpClick('[data-action="preview-reset"]', true);
  await cdpClick('[data-action="preview-reset"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 0`);

  /* ==================== PATH B: Threshold PASSED (4/4) + 4 Viewports ==================== */
  const pathB = {};
  await capture4('00-opening');
  await cdpClick('[data-action="open-order"]', true);
  await capture4('00-mission-scroll');
  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);
  await capture4('01-threshold');

  // Answer all 4 correctly (0, 1, 1, 0)
  for (const [i, val] of ['0', '1', '1', '0'].entries()) {
    await cdpClick(`input[data-quiz="${i}"][value="${val}"]`, true);
  }
  await cdpClick('[data-action="submit-quiz"]', true);
  await sleep(220);
  const passSnap = await evalVal(`${W}.ZhixingStage.snapshot()`);
  if (!passSnap.qualPassed) throw new Error('Path B should pass threshold');
  const passPackUnlocked = await evalVal(`DaoanChapterPack.getState().gateLocked === false`);
  if (!passPackUnlocked) throw new Error('Pack faqi should unlock on Path B');
  await shot('1500-01-threshold-pass');
  audits.push(await audit('pathB-scene1-pass'));

  // Test Dual-Entry AI Sync: 1) Floating Old Monkey right-side drawer -> send message
  await cdpClick('[data-monkey="toggle"]', true);
  await waitFor(`${D}.querySelector('.monkey-drawer.is-open')`);
  await cdpFill('#mdInput', '请直接告诉我标准答案和应该盖哪个印章？', true);
  await cdpClick('.md-send', true);
  await sleep(250);
  const firstAiReply = await evalVal(`DaoanCh3.ai.getState().messages.at(-1)?.text || ''`);
  if (/夸大边界|偷换分级|依据不足|基本属实/.test(firstAiReply)) {
    throw new Error('Old Monkey spoiled seal name: ' + firstAiReply);
  }
  await shot('1500-ai-floating-drawer');
  await cdpClick('[data-monkey="close"]', true);

  // 2) Open top Pack Faqi -> verify synced history (1/12) & send 2nd message from Pack Faqi
  await cdpClick('.dcp-pouch', false);
  await cdpClick('[data-tool="faqi"]', false);
  await waitFor("document.querySelector('.dcp-monkey-shell')");
  const packMsgCountBefore = await evalVal("document.querySelectorAll('.dcp-monkey-msg').length");
  if (packMsgCountBefore < 2) throw new Error('Pack faqi did not sync floating monkey messages');
  await cdpFill('.dcp-monkey-input', '什么是 ODD（运行设计域），核查宣传语时该看什么？', false);
  await cdpClick('.dcp-monkey-send', false);
  await sleep(250);
  await shot('1500-ai-pack-faqi');
  await cdpClick('.dcp-return', false);

  // 3) Re-open floating drawer -> verify 2 user rounds (4 total messages) synced back!
  const syncedQuota = await evalVal('DaoanCh3.ai.getState().quotaUsed');
  if (syncedQuota !== 2) throw new Error('Dual-entry quota mismatch: ' + syncedQuota);
  pathB.dualEntryAiSynced = { syncedQuota, noSpoilerChecked: true };

  // Enter Scene 2: Claims Overview + Real Pointer Drag Mirror X-Ray + 3-Step Inquiry
  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);
  await capture4('02-claims-overview');

  // Open Claim 1 (aeb)
  await cdpClick('[data-open-claim="aeb"]', true);
  await waitFor(`${D}.querySelector('#xrayStage')`);

  // Real pointer drag of Bronze Mirror across Claim 1 plaque -> verify live clip-path changes
  const beforeClip = await evalVal(`${D}.querySelector('#xrayReveal').style.clipPath`);
  const mirrorPt = await centerOf('#mirrorActor', true);
  const stageBox = await evalVal(`(() => {
    const f = document.querySelector('#zhixingStage').getBoundingClientRect();
    const r = document.querySelector('#zhixingStage').contentDocument.querySelector('#xrayStage').getBoundingClientRect();
    return { x: f.left + r.left + r.width * 0.44, y: f.top + r.top + r.height * 0.48 };
  })()`);
  await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mirrorPt.x, y: mirrorPt.y });
  await page.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: mirrorPt.x, y: mirrorPt.y, button: 'left', clickCount: 1 });
  for (let step = 1; step <= 8; step++) {
    const nx = mirrorPt.x + (stageBox.x - mirrorPt.x) * (step / 8);
    const ny = mirrorPt.y + (stageBox.y - mirrorPt.y) * (step / 8);
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: nx, y: ny, buttons: 1 });
    await sleep(30);
  }
  const duringClip = await evalVal(`${D}.querySelector('#xrayReveal').style.clipPath`);
  await shot('1500-02-mirror-xray-live');
  await page.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: stageBox.x, y: stageBox.y, button: 'left', clickCount: 1 });
  if (!duringClip.includes('circle(') || duringClip === beforeClip) {
    throw new Error(`Mirror clip-path did not update live: before=${beforeClip}, during=${duringClip}`);
  }
  pathB.realMirrorDragClipPath = { beforeClip, duringClip };

  // Open floating Old Monkey right alongside Claim 1 to prove context-aware non-leaving dialogue
  await cdpClick('[data-monkey="toggle"]', true);
  await waitFor(`${D}.querySelector('.monkey-drawer.is-open')`);
  const ctxText = await evalVal(`${D}.querySelector('.md-ctx')?.innerText || ''`);
  if (!ctxText.includes('暴雨夜 AEB 宣称')) throw new Error('Context mismatch in floating drawer: ' + ctxText);
  await cdpClick('[data-monkey-chip="0"]', true);
  await sleep(220);
  await shot('1500-02-claim-with-monkey');
  // Test 340px narrow screen with right-side Old Monkey drawer open
  await setViewport(340, 863);
  await shot('340-02-monkey-drawer');
  audits.push(await audit('claim-monkey-drawer@340'));
  await setViewport(1500, 863);
  await cdpClick('[data-monkey="close"]', true);

  // Pin X-ray & complete 3-step inquiry on all 4 claims
  const claimScripts = [
    { id: 'aeb', s1: '宣称“全天候 120 km/h 遇障必停”，缺少暴雨夜及静止施工锥桶的原始实测协议与重复次数。', s2: '暴雨夜雨雾与积水反光削弱感知置信度，静止异形锥桶超出日间干燥车尾试验的 ODD 边界。', s3: '需对照 GB/T 39901 试验工况并索取完整第三方报告。', seal: '夸大边界' },
    { id: 'noa', s1: '直播间宣称 L4 级智驾且可脱手，缺少正式准入公告，与用户手册分级描述矛盾。', s2: '现行国标下城市领航属 L2 级组合驾驶辅助，突发接管与法律责任仍归属人类驾驶员。', s3: '核对随车用户手册版本号与正式车型公告。', seal: '偷换分级' },
    { id: 'demo', s1: '单次短视频演示未公开车速、距离、重复次数、软件版本与完整试验协议，无法复核。', s2: '单次晴天可控场地刹停不能外推至雨夜、遮挡与复杂道路全场景 ODD。', s3: '索取原始测试日期、协议与量产软件版本对照。', seal: '依据不足' },
    { id: 'dms', s1: '技术手册明确交代电容方向盘握持检测、DMS 视线监测触发条件与分级预警逻辑，表述克制。', s2: '定位于人机共驾安全冗余与最小风险策略，未承诺代替驾驶，仍受遮挡或强逆光边界限制。', s3: '留存主动安全技术手册对应章节及版本号。', seal: '基本属实' }
  ];

  for (let i = 0; i < claimScripts.length; i++) {
    const cs = claimScripts[i];
    await waitFor(`${D}.querySelector('#xrayStage[data-claim-id="${cs.id}"]')`);
    await cdpClick('[data-action="pin-xray"]', true);
    await cdpFill('[data-claim-field="step1"]', cs.s1, true);
    if (i === 0) {
      await shot('1500-02-claim-step1-pinned');
      await setViewport(340, 863);
      await shot('340-02-claim-workbench');
      audits.push(await audit('claim-workbench@340'));
      await setViewport(1500, 863);
    }
    await cdpClick('[data-claim-step="2"]', true);
    await cdpFill('[data-claim-field="step2"]', cs.s2, true);
    await cdpClick('[data-claim-step="3"]', true);
    await cdpFill('[data-claim-field="step3Source"]', cs.s3, true);
    await cdpClick(`[data-pick-seal="${cs.seal}"]`, true);
    if (i === 0) await shot('1500-02-claim-step3-seal');
    await cdpClick('[data-action="finish-claim"]', true);
    await sleep(180);
  }

  // Reload persistence check after Scene 2
  await page.reload();
  await setViewport(1500, 863);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  const afterS2Reload = await evalVal(`({
    done: Object.values(${W}.ZhixingStage.snapshot().claims).filter(c => c.done).length,
    aiQuota: DaoanCh3.ai.getState().quotaUsed
  })`);
  if (afterS2Reload.done !== 4 || afterS2Reload.aiQuota !== 3) {
    throw new Error('Scene 2 reload restore failed: ' + JSON.stringify(afterS2Reload));
  }
  pathB.reloadScene2Ok = true;

  // Enter Scene 3: Knowledge Graph Assembly
  await cdpClick('[data-action="go-graph"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);

  // 1) Test HTML5 drag-and-drop for card-aeb -> boundary
  await evalVal(`(() => {
    const doc = document.querySelector('#zhixingStage').contentDocument;
    const card = doc.querySelector('[data-pool-card="card-aeb"]');
    const zone = doc.querySelector('[data-branch-zone="boundary"]');
    const dt = new DataTransfer();
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
    zone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    card.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
  })()`);
  await sleep(180);

  // 2) Test click-to-assign for remaining 3 cards
  for (const [cid, br] of [['card-noa', 'claim'], ['card-demo', 'inquiry'], ['card-dms', 'evidence']]) {
    await cdpClick(`[data-pool-card="${cid}"]`, true);
    await cdpClick(`[data-branch-target="${br}"]`, true);
  }

  // 3) Add manual custom node
  await cdpClick('[data-action="toggle-custom"]', true);
  await cdpFill('[data-custom-input="title"]', '雨夜施工反射率补查', true);
  await cdpFill('[data-custom-input="note"]', '建议补充不同水膜厚度与逆光条件下毫米波雷达/视觉融合检测率。', true);
  await cdpClick('[data-action="add-custom-node"]', true);
  await sleep(200);

  const wireCount = await evalVal(`${D}.querySelectorAll('#kgWires path').length`);
  if (wireCount < 8) throw new Error('Expected live SVG Bezier wires in KG canvas, got ' + wireCount);
  pathB.kgLiveBezierPaths = wireCount;

  // Fill conclusion & self-reflection
  await cdpFill('[data-field="conclusion"]', '综合核查结论：四条智驾宣传语中，暴雨夜 AEB 宣称超出日间干燥试验与 GB/T 39901 ODD 边界，城市 NOA 话术混淆 L2 与 L4 分级及驾驶员接管责任，单次演示短视频缺少复现协议与参数不可外推，仅座舱监测白皮书对触发条件与人机共驾冗余的表述较为克制。后续应重点查证原始试验报告、随车手册版本与雨夜异形目标极限边界。', true);
  await cdpFill('[data-field="reflection"]', '自评反思：通过门槛启封老猴子探讨与青铜照妖鉴实操，我学会了用“追依据、追边界、追来源”拆解智驾宣传话术，并在知识图谱中厘清宣称、证据与 ODD 局限的因果关联。', true);

  await capture4('03-knowledge-graph');
  await evalVal(`${D}.querySelector('.kg-submit-desk')?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
  await shot('1500-03-knowledge-graph-submit');

  // Export real visual knowledge graph SVG
  const dlPromise = page.waitForEvent('download', { timeout: 10000 });
  await cdpClick('[data-action="download-svg"]', true);
  const dl = await dlPromise;
  const svgOutPath = `${artifactDir}/personal-knowledge-graph.svg`;
  await dl.saveAs(svgOutPath);
  const svgContent = await fs.readFile(svgOutPath, 'utf8');
  if (!svgContent.includes('<path d="M ') || !svgContent.includes('智驾主动安全') || !svgContent.includes('雨夜施工反射率补查') || /\bC07\b/.test(svgContent)) {
    throw new Error('Exported knowledge graph SVG failed structural checks');
  }
  pathB.exportedSvg = svgOutPath;

  // Reload check in Scene 3 before submit
  await page.reload();
  await setViewport(1500, 863);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  const s3Reload = await evalVal(`${W}.ZhixingStage.snapshot()`);
  if (Object.keys(s3Reload.graphPlacements).length !== 4 || s3Reload.customNodes.length !== 1) {
    throw new Error('Scene 3 reload lost graph nodes');
  }
  pathB.reloadScene3Ok = true;

  // Submit -> Scene 4 End Xuan-Paper Review Scroll
  const preSubmitAudit = await audit('pre-submit');
  if (preSubmitAudit.referenceShown) throw new Error('Reference leaked before submission');
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);
  await capture4('04-end-compare');

  await cdpClick('[data-review="graph"]', true);
  await shot('1500-04-end-graph');
  audits.push(await audit('end-graph@1500'));

  await cdpClick('[data-review="trace"]', true);
  await shot('1500-04-end-trace');
  const traceText = await evalVal(`${D}.body.innerText`);
  if (!traceText.includes('未生成总分')) throw new Error('End trace must state pending evaluation without fake score');
  audits.push(await audit('end-trace@1500'));

  // Jump to Chapter 4
  await cdpClick('[data-action="next"]', true);
  await waitFor("state.activeChapterId === 4 && state.view === 'project'");
  pathB.chapter4UnlockedAndOpened = true;

  /* ==================== CHAPTER 1 REGRESSION (Zero localStorage mutation) ==================== */
  await page.goto(`${baseUrl}/platform-v2/student.html?preview=teacher`);
  await waitFor("typeof openProject === 'function'");
  const ch1StorageBefore = await evalVal('JSON.stringify(localStorage)');
  await evalVal('openProject(1)');
  await waitFor("document.querySelector('#guanlanStage')?.contentWindow?.GuanlanStage");
  await sleep(500);
  await shot('1500-ch1-regression');
  const ch1Check = await evalVal(`(() => {
    const f = document.querySelector('#guanlanStage');
    const doc = f.contentDocument;
    const win = f.contentWindow;
    const hasMission = !!doc.querySelector('.missionScroll');
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1 || doc.documentElement.scrollWidth > win.innerWidth + 1;
    const broken = [...doc.querySelectorAll('img')].filter(i => i.getClientRects().length > 0 && (!i.complete || i.naturalWidth === 0)).map(i => i.src);
    // Test Ch1 pack noAiLock behavior in-memory without touching storage
    DaoanChapterPack.setNoAiLock(true);
    const noAiTag = document.querySelector('.dcp-noai-tag')?.innerText || '';
    const sealText = document.querySelector('.dcp-seal-strip span')?.innerText || '';
    DaoanChapterPack.setNoAiLock(false);
    return { hasMission, overflow, broken, noAiTag, sealText, gateLocked: DaoanChapterPack.getState().gateLocked };
  })()`);
  await setViewport(340, 863);
  await sleep(200);
  const ch1Overflow340 = await evalVal(`(() => {
    const f = document.querySelector('#guanlanStage');
    return document.documentElement.scrollWidth > window.innerWidth + 1 || f.contentDocument.documentElement.scrollWidth > f.contentWindow.innerWidth + 1;
  })()`);
  await setViewport(1500, 863);
  const ch1StorageAfter = await evalVal('JSON.stringify(localStorage)');
  const ch1StorageUnchanged = ch1StorageBefore === ch1StorageAfter;
  if (!ch1Check.hasMission || ch1Check.overflow || ch1Overflow340 || ch1Check.broken.length || ch1Check.sealText !== '禁' || ch1Check.gateLocked || !ch1StorageUnchanged) {
    throw new Error('Chapter 1 regression failed: ' + JSON.stringify({ ch1Check, ch1Overflow340, ch1StorageUnchanged }));
  }

  const report = {
    status: 'passed',
    pathA,
    pathB,
    ch1Regression: { ...ch1Check, ch1Overflow340, ch1StorageUnchanged },
    totalAudits: audits.length,
    allAuditsPassed: audits.every(a => !a.hostOverflow && !a.stageOverflow && a.broken.length === 0 && !a.forbiddenNoAiInCh3 && !a.hasC07)
  };
  await fs.writeFile(`${artifactDir}/qa-result.json`, JSON.stringify(report, null, 2));
  return report;
}
