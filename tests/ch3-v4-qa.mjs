/* Comprehensive real-Chromium QA driver for Chapter 3 v4 (6-scene single-screen flow + dual-path A/B + 4 viewports + Ch1 regression). */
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
    await sleep(200);
  }

  async function shot(name) {
    await sleep(180);
    const res = await page.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const fullPath = `${artifactDir}/${name}.png`;
    await fs.writeFile(fullPath, Buffer.from(res.data, 'base64'));
    return fullPath;
  }

  async function audit(label, { checkSingleScreen = false, primarySelector = null } = {}) {
    const res = await evalVal(`(() => {
      const frame = document.querySelector('#zhixingStage');
      const doc = frame?.contentDocument;
      const win = frame?.contentWindow;
      const hostW = window.innerWidth;
      const frameW = win ? win.innerWidth : 0;
      const frameH = win ? win.innerHeight : 0;
      const stageScrollH = doc ? doc.documentElement.scrollHeight : 0;
      const hostOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const stageOverflow = doc ? doc.documentElement.scrollWidth > win.innerWidth + 1 : false;
      const imgs = [...document.querySelectorAll('img'), ...(doc ? doc.querySelectorAll('img') : [])];
      const broken = imgs.filter(img => {
        const s = getComputedStyle(img);
        return s.display !== 'none' && s.visibility !== 'hidden' && img.getClientRects().length > 0 && (!img.complete || img.naturalWidth === 0);
      }).map(i => i.getAttribute('src'));
      const stageText = doc ? doc.body.innerText : '';
      const forbiddenNoAiInCh3 = frame ? (/打坐静思中|禁字诀/.test(stageText) || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-topbar')?.innerText || '') || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-notice.is-visible')?.innerText || '')) : false;
      const hasC07 = /\\bC07\\b/.test(stageText);
      const beads = document.querySelectorAll('.dcp-jade-node').length;
      const referenceShown = /参考答案与解析|照妖底片与参考解析/.test(stageText);

      let primaryFit = null;
      if (${JSON.stringify(primarySelector)} && doc) {
        const el = doc.querySelector(${JSON.stringify(primarySelector)});
        const footer = doc.querySelector('body > footer');
        const fab = doc.querySelector('.monkey-fab');
        if (el) {
          const r = el.getBoundingClientRect();
          const fr = footer ? footer.getBoundingClientRect() : { top: frameH };
          const mr = fab ? fab.getBoundingClientRect() : null;
          const overlapsFab = mr && mr.width > 0 && !(r.right <= mr.left + 2 || r.left >= mr.right - 2 || r.bottom <= mr.top + 2 || r.top >= mr.bottom - 2);
          primaryFit = {
            top: Math.round(r.top),
            bottom: Math.round(r.bottom),
            right: Math.round(r.right),
            footerTop: Math.round(fr.top),
            frameH,
            visibleAboveFooter: r.top >= 0 && r.bottom <= fr.top + 2 && r.bottom <= frameH,
            overlapsFab: !!overlapsFab
          };
        } else {
          primaryFit = { missing: true };
        }
      }
      return { hostW, frameW, frameH, stageScrollH, hostOverflow, stageOverflow, broken, forbiddenNoAiInCh3, hasC07, beads, referenceShown, primaryFit };
    })()`);

    if (res.hostOverflow || res.stageOverflow) throw new Error(`Horizontal overflow at ${label}: ${JSON.stringify(res)}`);
    if (label.endsWith('@340') && (res.hostW > 345 || res.frameW > 345)) {
      throw new Error(`340px layout expanded at ${label}: ${JSON.stringify(res)}`);
    }
    if (res.broken.length) throw new Error(`Broken images at ${label}: ${JSON.stringify(res.broken)}`);
    if (res.forbiddenNoAiInCh3) throw new Error(`Forbidden meditation/jinzifa wording in Ch3 at ${label}`);
    if (res.hasC07) throw new Error(`Internal ID C07 visible at ${label}`);
    if (checkSingleScreen) {
      if (res.stageScrollH > res.frameH + 24) {
        throw new Error(`Single-screen height exceeded at ${label}: scrollH=${res.stageScrollH} > frameH=${res.frameH} (+24)`);
      }
      if (res.primaryFit && (res.primaryFit.missing || !res.primaryFit.visibleAboveFooter || res.primaryFit.overlapsFab)) {
        throw new Error(`Primary CTA visibility/overlap issue at ${label}: ${JSON.stringify(res.primaryFit)}`);
      }
    }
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

  async function cdpType(selector, text, inFrame = true) {
    await cdpClick(selector, inFrame);
    await evalVal(`(() => {
      const doc = ${inFrame} ? document.querySelector('#zhixingStage').contentDocument : document;
      const el = doc.querySelector(${JSON.stringify(selector)});
      el.focus();
      el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await page.cdp('Input.insertText', { text });
    await sleep(120);
  }

  const audits = [];

  async function capture4(tag, { singleScreen = false, primarySelector = null } = {}) {
    for (const w of [1500, 1305, 1920, 340]) {
      await setViewport(w, 863);
      const checkSS = singleScreen && (w === 1500 || w === 1305);
      audits.push(await audit(`${tag}@${w}`, { checkSingleScreen: checkSS, primarySelector: checkSS ? primarySelector : null }));
      await shot(`${w}-${tag}`);
    }
    await setViewport(1500, 863);
  }

  /* ==================== 0. Teacher Login & Legacy v3 Stale Save Migration Check ==================== */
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

  // Inject an old v3 submitted save to prove stale localStorage resets cleanly to Scene 0!
  await evalVal(`(() => {
    const key = 'daoan.zhixing.platform.v1:' + encodeURIComponent('preview:T202601');
    localStorage.setItem(key, JSON.stringify({
      schemaVersion: 3, scene: 4, reached: 4, claimed: Date.now() - 5000,
      quiz: ['0','1','1','0'], quizAt: Date.now() - 4000, qualPassed: true,
      submission: { status: 'SUBMITTED', at: Date.now() - 1000 }
    }));
  })()`);

  await page.goto(`${baseUrl}/platform-v2/student.html?preview=teacher&chapter=3`);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  await sleep(320);

  const bootState = await evalVal(`(() => {
    const snap = ${W}.ZhixingStage.snapshot();
    const beads = [...document.querySelectorAll('.dcp-jade-node')].map(b => ({ label: b.getAttribute('aria-label'), disabled: b.disabled }));
    const clashBoxes = ${D}.querySelectorAll('.opening-clash, .clash-pill').length;
    return { schemaVersion: snap.schemaVersion, scene: snap.scene, reached: snap.reached, beads, clashBoxes };
  })()`);

  if (bootState.schemaVersion !== 4 || bootState.scene !== 0 || bootState.reached !== 0) {
    throw new Error('Stale v3 draft did NOT cleanly reset to Scene 0: ' + JSON.stringify(bootState));
  }
  if (bootState.beads.length !== 6) throw new Error('Expected exactly 6 jade beads, got ' + bootState.beads.length);
  if (bootState.beads.slice(1).some(b => !b.disabled)) {
    throw new Error('Future jade beads must be strictly disabled at boot: ' + JSON.stringify(bootState.beads));
  }
  if (bootState.clashBoxes !== 0) throw new Error('Opening clash boxes should be removed!');

  await capture4('00-opening', { singleScreen: true, primarySelector: '[data-action="open-order"]' });

  /* ==================== PATH A: Threshold Fail -> Dual-Entry AI Locked -> Independent Completion ==================== */
  const pathA = { staleDraftResetToScene0: true, jadeBeads: bootState.beads.map(b => b.label) };

  // Open Mission Scroll & verify single-screen fit
  await cdpClick('[data-action="open-order"]', true);
  await waitFor(`${D}.querySelector('.missionScroll')`);
  audits.push(await audit('00-mission-scroll@1500', { checkSingleScreen: true, primarySelector: '[data-action="claim"]' }));
  await shot('1500-00-mission-scroll');
  await setViewport(1305, 863);
  audits.push(await audit('00-mission-scroll@1305', { checkSingleScreen: true, primarySelector: '[data-action="claim"]' }));
  await shot('1305-00-mission-scroll');
  await setViewport(1500, 863);

  // Claim -> Scene 1 (1 question at a time)
  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);

  const q1Check = await evalVal(`(() => ({
    qCount: ${D}.querySelectorAll('.slip-question').length,
    optionCount: ${D}.querySelectorAll('.slip-option').length,
    nextDisabled: ${D}.querySelector('[data-action="quiz-next"]')?.disabled,
    text: ${D}.querySelector('.slip-count')?.innerText
  }))()`);
  if (q1Check.qCount !== 1 || q1Check.optionCount !== 3 || !q1Check.nextDisabled) {
    throw new Error('Scene 1 must show strictly 1 question with disabled next before pick: ' + JSON.stringify(q1Check));
  }
  pathA.oneQuestionAtATime = true;

  // Deliberately pick all wrong answers (0/4): wrong values for q0=1, q1=0, q2=0, q3=1
  const wrongPicks = ['1', '0', '0', '1'];
  for (let i = 0; i < 4; i++) {
    await cdpClick(`.slip-option:nth-of-type(${Number(wrongPicks[i]) + 1})`, true);
    if (i < 3) {
      await cdpClick('[data-action="quiz-next"]', true);
    } else {
      await cdpClick('[data-action="submit-quiz"]', true);
    }
  }
  await waitFor(`${W}.ZhixingStage.snapshot().quizAt`);

  const failState = await evalVal(`(() => {
    const txt = ${D}.body.innerText;
    return {
      qualPassed: ${W}.ZhixingStage.snapshot().qualPassed,
      stillHasQuestionCards: ${D}.querySelectorAll('.slip-option').length,
      hasVerdictText: txt.includes('未达启封门槛'),
      leaksAnswer: /参考答案|答对\s*0|得分/.test(txt),
      packGateLocked: DaoanChapterPack.getState().gateLocked,
      monkeyLocked: ${D}.querySelector('.monkey-fab')?.classList.contains('is-locked')
    };
  })()`);
  if (failState.qualPassed || failState.stillHasQuestionCards !== 0 || !failState.hasVerdictText || failState.leaksAnswer || !failState.packGateLocked || !failState.monkeyLocked) {
    throw new Error('Path A fail verdict mismatch: ' + JSON.stringify(failState));
  }
  audits.push(await audit('01-threshold-fail@1500', { checkSingleScreen: true, primarySelector: '[data-action="go-claims"]' }));
  await shot('1500-01-threshold-fail');
  pathA.verdictFailVerified = true;

  // Enter Scene 2 directly into Claim 1 (no 2x2 overview)
  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);
  const s2Direct = await evalVal(`(() => ({
    hasOverview: !!${D}.querySelector('.claim-overview-grid'),
    hasStage: !!${D}.querySelector('#xrayStage'),
    activeClaimId: ${W}.ZhixingStage.snapshot().activeClaimId
  }))()`);
  if (s2Direct.hasOverview || !s2Direct.hasStage || s2Direct.activeClaimId !== 'aeb') {
    throw new Error('Scene 2 must open directly into focused Claim 1 without overview grid: ' + JSON.stringify(s2Direct));
  }
  pathA.scene2DirectNoOverview = true;

  // Complete all 4 claims independently without AI
  for (let i = 0; i < 4; i++) {
    await cdpClick('[data-action="pin-xray"]', true);
    await cdpClick('[data-chip-field="step1"][data-chip-index="0"]', true);
    await cdpClick('[data-claim-step="2"]', true);
    await cdpClick('[data-chip-field="step2"][data-chip-index="0"]', true);
    await cdpClick('[data-claim-step="3"]', true);
    await cdpClick('[data-pick-seal="夸大边界"]', true);
    await cdpClick('[data-action="finish-claim"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);

  // Mount all 4 cards -> Scene 4 -> submit -> Scene 5
  const branchesA = ['claim', 'boundary', 'evidence', 'inquiry'];
  for (const br of branchesA) {
    await cdpClick('.kg-pool-card', true);
    await cdpClick(`[data-branch-pill="${br}"]`, true);
  }
  await cdpClick('[data-action="go-submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);
  await cdpType('textarea[data-field="conclusion"]', '路径A独立核查结论：四条宣传语均须以国标工况与随车手册核验 ODD 边界。', true);
  await cdpClick('[data-self-check="xray"]', true);
  await cdpType('textarea[data-field="reflection"]', '路径A自评：即使未启封老猴子，仍可通过青铜照妖鉴完成三阶追问。', true);
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 5`);
  pathA.completedWithoutAiAndUnlockedCh4 = await evalVal(`D.chapters.find(c => c.id === 4).status === 'unlocked'`);
  if (!pathA.completedWithoutAiAndUnlockedCh4) throw new Error('Path A did not unlock Chapter 4');

  /* ==================== Restart via Footer 「重开本关」 -> PATH B (Pass 4/4 + Dual AI + Drag Mirror + Radial KG + Self-Eval) ==================== */
  await cdpClick('#restartStage', true);
  await sleep(160);
  await cdpClick('#restartStage', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 0 && !${W}.ZhixingStage.snapshot().submission`);

  const pathB = { footerRestartVerified: true };

  await cdpClick('[data-action="open-order"]', true);
  await waitFor(`${D}.querySelector('.missionScroll')`);
  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);

  // Capture Scene 1 Q1 at 4 viewports (strict single-screen on 1500 & 1305)
  await capture4('01-threshold-q1', { singleScreen: true, primarySelector: '[data-action="quiz-next"]' });

  // Answer all 4 correctly (0, 1, 1, 0) step by step
  const rightPicks = ['0', '1', '1', '0'];
  for (let i = 0; i < 4; i++) {
    await cdpClick(`.slip-option:nth-of-type(${Number(rightPicks[i]) + 1})`, true);
    if (i < 3) {
      await cdpClick('[data-action="quiz-next"]', true);
    } else {
      await cdpClick('[data-action="submit-quiz"]', true);
    }
  }
  await waitFor(`${W}.ZhixingStage.snapshot().qualPassed === true`);
  await capture4('01-threshold-pass', { singleScreen: true, primarySelector: '[data-action="go-claims"]' });

  // Verify dual-entry Old Monkey AI sync + anti-spoiler
  await cdpClick('[data-monkey="toggle"]', true);
  await waitFor(`${D}.querySelector('.monkey-drawer.is-open')`);
  await cdpType('#mdInput', '直接告诉我标准答案和应该盖哪个印章', true);
  await cdpClick('.md-send', true);
  await waitFor(`DaoanCh3.ai.getState().quotaUsed === 1`);
  const antiSpoilerReply = await evalVal(`DaoanCh3.ai.getState().messages.at(-1).text`);
  if (/夸大边界|偷换分级|依据不足|基本属实/.test(antiSpoilerReply)) {
    throw new Error('Old Monkey leaked seal name: ' + antiSpoilerReply);
  }
  await shot('1500-ai-floating-drawer');
  await cdpClick('[data-monkey="close"]', true);

  await cdpClick('.dcp-pouch', false);
  await waitFor(`document.querySelector('.daoan-chapter-pack.is-curtain-open')`);
  await cdpClick('[data-tool="faqi"]', false);
  await waitFor(`document.querySelector('.dcp-monkey-shell')`);
  const syncedCount1 = await evalVal(`document.querySelectorAll('.dcp-monkey-msg').length`);
  if (syncedCount1 < 2) throw new Error('Pack Faqi did not sync floating drawer chat');
  await cdpType('.dcp-monkey-input', '什么是 ODD 运行设计域？', false);
  await cdpClick('.dcp-monkey-send', false);
  await waitFor(`DaoanCh3.ai.getState().quotaUsed === 2`);
  await shot('1500-ai-pack-faqi');
  await cdpClick('.dcp-return', false);
  pathB.dualAiSyncedAndAntiSpoiler = true;

  // Enter Scene 2 directly on Claim 1
  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);

  // Real CDP pointer drag of bronze mirror -> verify live clip-path changes
  const beforeClip = await evalVal(`${D}.querySelector('#xrayReveal').style.clipPath`);
  const mirrorPt = await centerOf('#mirrorActor', true);
  const stageRect = await evalVal(`(() => {
    const f = document.querySelector('#zhixingStage').getBoundingClientRect();
    const r = ${D}.querySelector('#xrayStage').getBoundingClientRect();
    return { x: f.left + r.left, y: f.top + r.top, w: r.width, h: r.height };
  })()`);
  await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mirrorPt.x, y: mirrorPt.y });
  await page.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: mirrorPt.x, y: mirrorPt.y, button: 'left', clickCount: 1 });
  for (let step = 1; step <= 8; step++) {
    const nx = mirrorPt.x + ((stageRect.x + stageRect.w * 0.36) - mirrorPt.x) * (step / 8);
    const ny = mirrorPt.y + ((stageRect.y + stageRect.h * 0.48) - mirrorPt.y) * (step / 8);
    await page.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: nx, y: ny, buttons: 1 });
    await sleep(25);
  }
  await page.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: stageRect.x + stageRect.w * 0.36, y: stageRect.y + stageRect.h * 0.48, button: 'left', clickCount: 1 });
  await sleep(160);
  const afterClip = await evalVal(`${D}.querySelector('#xrayReveal').style.clipPath`);
  if (!afterClip || beforeClip === afterClip) {
    throw new Error(`Mirror drag did not update clip-path: before=${beforeClip} after=${afterClip}`);
  }
  pathB.mirrorDragClipPath = { beforeClip, afterClip };
  await shot('1500-02-mirror-xray-live');

  // Pin X-ray -> verify ZERO duplicate evidence text box & test toggle-front
  await cdpClick('[data-action="pin-xray"]', true);
  const dupCount = await evalVal(`${D}.querySelectorAll('.pinned-evidence-note').length`);
  if (dupCount !== 0) throw new Error('Duplicate pinned-evidence-note must be removed!');
  await cdpClick('[data-action="toggle-front"]', true);
  const frontClip = await evalVal(`${D}.querySelector('#xrayReveal').style.clipPath`);
  if (!frontClip.includes('0px')) throw new Error('Toggle front did not flip back to claim quote: ' + frontClip);
  await cdpClick('[data-action="toggle-front"]', true);
  pathB.noDuplicatePinnedTextAndFlipWorks = true;

  // Complete Claim 1 step-by-step and capture 4 viewports on Step 3 seal
  await cdpType('textarea[data-claim-field="step1"]', '缺暴雨夜 120 km/h 及静止施工锥桶原始试验协议与重复次数。', true);
  await shot('1500-02-claim-step1');
  await cdpClick('[data-claim-step="2"]', true);
  await cdpType('textarea[data-claim-field="step2"]', '暴雨夜水雾反光削弱感知置信度，静止异形锥桶超出常规车尾 ODD。', true);
  await cdpClick('[data-claim-step="3"]', true);
  await cdpType('input[data-claim-field="step3Source"]', '对照 GB/T 39901 试验工况并核查第三方报告版本。', true);
  await cdpClick('[data-pick-seal="夸大边界"]', true);
  await capture4('02-claim-step3-seal', { singleScreen: true, primarySelector: '[data-action="finish-claim"]' });
  await cdpClick('[data-action="finish-claim"]', true);

  // Complete Claims 2, 3, 4
  const remainingClaims = [
    { seal: '偷换分级', s1: '缺 L4 官方准入公告，口播与用户手册直接冲突。', s2: 'L2 组合辅助须人类驾驶员持续监控并负突发接管法责。' },
    { seal: '依据不足', s1: '短视频缺车速、目标距离、重复次数与软件版本协议。', s2: '单次可控场地演示不可外推雨夜复杂道路全工况。' },
    { seal: '基本属实', s1: '技术手册交代触发逻辑、分级预警与最小风险策略，未夸口替代驾驶。', s2: '墨镜遮挡、逆光或手套握持下监测系统仍存在局限。' }
  ];
  for (const rc of remainingClaims) {
    await cdpClick('[data-action="pin-xray"]', true);
    await cdpType('textarea[data-claim-field="step1"]', rc.s1, true);
    await cdpClick('[data-claim-step="2"]', true);
    await cdpType('textarea[data-claim-field="step2"]', rc.s2, true);
    await cdpClick('[data-claim-step="3"]', true);
    await cdpClick(`[data-pick-seal="${rc.seal}"]`, true);
    await cdpClick('[data-action="finish-claim"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);

  /* ==================== Scene 3: Radial Mind-Map Assembly (Zero Scroll on 1500 & 1305) ==================== */
  // Test HTML5 Drag & Drop for first card onto 'boundary' branch pill
  await evalVal(`(() => {
    const doc = ${D};
    const card = doc.querySelector('[data-pool-card="card-aeb"]');
    const zone = doc.querySelector('[data-branch-zone="boundary"]');
    const dt = new DataTransfer();
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    zone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    card.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
  })()`);
  await sleep(180);

  // Click-assign remaining 3 cards onto their branches
  for (const [cid, br] of [['card-noa', 'claim'], ['card-demo', 'inquiry'], ['card-dms', 'evidence']]) {
    await cdpClick(`[data-pool-card="${cid}"]`, true);
    await cdpClick(`[data-branch-pill="${br}"]`, true);
  }

  // Add a custom personal node
  await cdpClick('[data-action="toggle-custom"]', true);
  await cdpType('input[data-custom-input="title"]', '雨夜施工反射率补查', true);
  await cdpType('input[data-custom-input="note"]', '补查不同水膜厚度与逆光下的视觉/毫米波融合检出率', true);
  await cdpClick('[data-action="add-custom-node"]', true);
  await sleep(220);

  const kgMetrics = await evalVal(`(() => {
    const doc = ${D};
    const paths = doc.querySelectorAll('#kgWires path').length;
    const pills = doc.querySelectorAll('.kg-branch-pill').length;
    const leaves = doc.querySelectorAll('.kg-leaf-node').length;
    return { paths, pills, leaves };
  })()`);
  if (kgMetrics.pills !== 4 || kgMetrics.leaves !== 5 || kgMetrics.paths < 9) {
    throw new Error('Radial mind-map SVG wire/node count mismatch: ' + JSON.stringify(kgMetrics));
  }
  pathB.radialMindMapMetrics = kgMetrics;

  await capture4('03-radial-mindmap', { singleScreen: true, primarySelector: '[data-action="go-submit"]' });

  /* ==================== Scene 4: Dedicated Self-Eval & Cinnabar Submit (Zero Scroll on 1500 & 1305) ==================== */
  await cdpClick('[data-action="go-submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);

  await cdpType('textarea[data-field="conclusion"]', '综合核查结论：暴雨夜 AEB 宣称超出日间干燥常规车尾试验记录；城市 NOA 将 L2 包装为 L4 混淆法责；单次演示缺协议与重复统计；座舱 DMS 手册表述克制合理但仍须关注遮挡局限。', true);
  await cdpClick('[data-self-check="xray"]', true);
  await cdpClick('[data-self-check="inquiry"]', true);
  await cdpClick('[data-self-check="graph"]', true);
  await cdpType('textarea[data-field="reflection"]', '通过一题一卡门槛、青铜照妖透视与辐射状思维导图拼装，建立起了先追原始依据再界定 ODD 边界的审计习惯。', true);

  await capture4('04-self-eval-submit', { singleScreen: true, primarySelector: '[data-action="submit"]' });

  // Export & verify radial mind-map SVG content (download hook capture)
  const exportedSvg = await evalVal(`(() => {
    let captured = '';
    const orig = ${W}.Blob;
    ${W}.Blob = function(parts, opts) {
      if (opts?.type === 'image/svg+xml') captured = parts.join('');
      return new orig(parts, opts);
    };
    ${D}.querySelector('[data-action="download-svg"]').click();
    ${W}.Blob = orig;
    return captured;
  })()`);
  if (!exportedSvg.includes('<svg') || !exportedSvg.includes('<path') || !exportedSvg.includes('雨夜施工反射率补查') || /\bC07\b/.test(exportedSvg)) {
    throw new Error('Exported radial mind-map SVG invalid');
  }
  const svgOutPath = `${artifactDir}/personal-knowledge-graph.svg`;
  await fs.writeFile(svgOutPath, exportedSvg, 'utf8');
  pathB.exportedSvg = svgOutPath;

  // Reload persistence check on Scene 4 before submit
  await page.reload();
  await setViewport(1500, 863);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  const s4Reload = await evalVal(`${W}.ZhixingStage.snapshot()`);
  if (s4Reload.scene !== 4 || Object.keys(s4Reload.graphPlacements).length !== 4 || s4Reload.customNodes.length !== 1 || !s4Reload.selfChecks?.graph) {
    throw new Error('Scene 4 reload lost state: ' + JSON.stringify(s4Reload));
  }
  pathB.reloadScene4Ok = true;

  // Submit -> Scene 5 End Xuan-Paper Review Scroll
  const preSubmitAudit = await audit('pre-submit');
  if (preSubmitAudit.referenceShown) throw new Error('Reference leaked before submission');
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 5`);
  await capture4('05-end-compare');

  await cdpClick('[data-review="graph"]', true);
  await shot('1500-05-end-graph');
  audits.push(await audit('end-graph@1500'));

  await cdpClick('[data-review="trace"]', true);
  await shot('1500-05-end-trace');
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

  // Cleanly reset teacher preview Ch3 back to Scene 0 so when owner opens 8903 immediately they start fresh from Scene 0!
  await evalVal(`localStorage.removeItem('daoan.zhixing.platform.v1:' + encodeURIComponent('preview:T202601'))`);

  const report = {
    status: 'passed',
    pathA,
    pathB,
    ch1Regression: { ...ch1Check, ch1Overflow340, ch1StorageUnchanged },
    totalAudits: audits.length,
    singleScreenDesktopChecks: audits.filter(a => a.primaryFit).map(a => ({
      label: a.label,
      stageScrollH: a.stageScrollH,
      frameH: a.frameH,
      primaryFit: a.primaryFit
    })),
    allAuditsPassed: audits.every(a => !a.hostOverflow && !a.stageOverflow && a.broken.length === 0 && !a.forbiddenNoAiInCh3 && !a.hasC07)
  };
  await fs.writeFile(`${artifactDir}/qa-result.json`, JSON.stringify(report, null, 2));
  return report;
}
