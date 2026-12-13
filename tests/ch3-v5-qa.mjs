/* Comprehensive real-Chromium QA driver for Chapter 3 v5 (3-step inquiry-as-mirror progressive 3-layer reveal + dual-path A/B + 4 viewports + Ch1 regression). */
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
    await sleep(220);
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
      const stageHtml = doc ? doc.documentElement.outerHTML : '';
      const stageText = doc ? doc.body.innerText : '';
      const hasBronzeMirrorDom = /bronze-mirror|mirrorActor|mirrorLensRing|xrayStage/i.test(stageHtml);
      const hasForbiddenMirrorCopy = /拖镜|定影|移镜照影|翻回看宣传语|照妖镜道具|青铜鉴|青铜照妖鉴/.test(stageText);
      const forbiddenNoAiInCh3 = frame ? (/打坐静思中|禁字诀/.test(stageText) || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-topbar')?.innerText || '') || /打坐静思中|禁字诀/.test(document.querySelector('.dcp-notice.is-visible')?.innerText || '')) : false;
      const hasC07 = /\\bC07\\b/.test(stageText);
      const beads = document.querySelectorAll('.dcp-jade-node').length;
      const referenceShown = /参考答案与解析|三层显影底片与参考解析/.test(stageText);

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
      return {
        hostW, frameW, frameH, stageScrollH, hostOverflow, stageOverflow, broken,
        hasBronzeMirrorDom, hasForbiddenMirrorCopy, forbiddenNoAiInCh3, hasC07, beads, referenceShown, primaryFit
      };
    })()`);

    if (res.hostOverflow || res.stageOverflow) throw new Error(`Horizontal overflow at ${label}: ${JSON.stringify(res)}`);
    if (label.endsWith('@340') && (res.hostW > 345 || res.frameW > 345)) {
      throw new Error(`340px layout expanded at ${label}: ${JSON.stringify(res)}`);
    }
    if (res.broken.length) throw new Error(`Broken images at ${label}: ${JSON.stringify(res.broken)}`);
    if (res.hasBronzeMirrorDom) throw new Error(`Residual bronze-mirror DOM found at ${label}`);
    if (res.hasForbiddenMirrorCopy) throw new Error(`Residual mirror prop copy (拖镜/定影/青铜鉴) found at ${label}`);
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
    await sleep(140);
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

  /* ==================== 0. Teacher Login & Legacy v4 Stale Save Migration Check ==================== */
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

  // Inject an old v4 submitted save to prove stale localStorage resets cleanly to v5 Scene 0!
  await evalVal(`(() => {
    const key = 'daoan.zhixing.platform.v1:' + encodeURIComponent('preview:T202601');
    localStorage.setItem(key, JSON.stringify({
      schemaVersion: 4, scene: 5, reached: 5, claimed: Date.now() - 5000,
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
    const relicCount = ${D}.querySelectorAll('.opening-relic').length;
    return { schemaVersion: snap.schemaVersion, scene: snap.scene, reached: snap.reached, beads, relicCount };
  })()`);

  if (bootState.schemaVersion !== 5 || bootState.scene !== 0 || bootState.reached !== 0) {
    throw new Error('Stale v4 draft did NOT cleanly reset to v5 Scene 0: ' + JSON.stringify(bootState));
  }
  if (bootState.beads.length !== 6) throw new Error('Expected exactly 6 jade beads, got ' + bootState.beads.length);
  if (bootState.beads.slice(1).some(b => !b.disabled)) {
    throw new Error('Future jade beads must be strictly disabled at boot: ' + JSON.stringify(bootState.beads));
  }
  if (bootState.relicCount !== 0) throw new Error('Opening bronze-mirror relic must be removed!');

  await capture4('00-opening', { singleScreen: true, primarySelector: '[data-action="open-order"]' });

  /* ==================== PATH A: Threshold Fail (0/4) -> Dual-Entry AI Locked -> Independent Completion ==================== */
  const pathA = { staleV4ResetToV5Scene0: true, jadeBeads: bootState.beads.map(b => b.label) };

  await cdpClick('[data-action="open-order"]', true);
  await waitFor(`${D}.querySelector('.missionScroll')`);
  audits.push(await audit('00-mission-scroll@1500', { checkSingleScreen: true, primarySelector: '[data-action="claim"]' }));
  await shot('1500-00-mission-scroll');
  await setViewport(1305, 863);
  audits.push(await audit('00-mission-scroll@1305', { checkSingleScreen: true, primarySelector: '[data-action="claim"]' }));
  await setViewport(1500, 863);

  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);

  // Deliberately pick all wrong answers (0/4): wrong values for q0=1, q1=0, q2=0, q3=1
  const wrongPicks = ['1', '0', '0', '1'];
  for (let i = 0; i < 4; i++) {
    await cdpClick(`.slip-option:nth-of-type(${Number(wrongPicks[i]) + 1})`, true);
    if (i < 3) await cdpClick('[data-action="quiz-next"]', true);
    else await cdpClick('[data-action="submit-quiz"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().quizAt`);

  const failState = await evalVal(`(() => {
    const txt = ${D}.body.innerText;
    return {
      qualPassed: ${W}.ZhixingStage.snapshot().qualPassed,
      stillHasQuestionCards: ${D}.querySelectorAll('.slip-option').length,
      hasVerdictText: txt.includes('未达启封门槛'),
      leaksAnswer: /参考答案|答对\\s*0|得分/.test(txt),
      packGateLocked: DaoanChapterPack.getState().gateLocked,
      monkeyLocked: ${D}.querySelector('.monkey-fab')?.classList.contains('is-locked')
    };
  })()`);
  if (failState.qualPassed || failState.stillHasQuestionCards !== 0 || !failState.hasVerdictText || failState.leaksAnswer || !failState.packGateLocked || !failState.monkeyLocked) {
    throw new Error('Path A fail verdict mismatch: ' + JSON.stringify(failState));
  }
  audits.push(await audit('01-threshold-fail@1500', { checkSingleScreen: true, primarySelector: '[data-action="go-claims"]' }));
  pathA.verdictFailVerified = true;

  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);

  // Complete all 4 claims independently without AI via 3-step inquiry reveal
  for (let i = 0; i < 4; i++) {
    await cdpClick('[data-chip-field="step1"][data-chip-index="0"]', true);
    await cdpClick('[data-action="advance-step1"]', true);
    await cdpClick('[data-chip-field="step2"][data-chip-index="0"]', true);
    await cdpClick('[data-action="advance-step2"]', true);
    await cdpClick('[data-pick-seal="夸大边界"]', true);
    await cdpClick('[data-action="finish-claim"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);

  for (const br of ['claim', 'boundary', 'evidence', 'inquiry']) {
    await cdpClick('.kg-pool-card', true);
    await cdpClick(`[data-branch-pill="${br}"]`, true);
  }
  await cdpClick('[data-action="go-submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);
  await cdpType('textarea[data-field="conclusion"]', '路径A独立核查结论：以三阶追问为鉴，四条宣传语均须以国标工况与随车手册核验 ODD 边界。', true);
  await cdpClick('[data-self-check="claims"]', true);
  await cdpType('textarea[data-field="reflection"]', '路径A自评：即使未启封老猴子，仍可通过逐阶追问显影独立完成核查。', true);
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 5`);
  pathA.completedWithoutAiAndUnlockedCh4 = await evalVal(`D.chapters.find(c => c.id === 4).status === 'unlocked'`);
  if (!pathA.completedWithoutAiAndUnlockedCh4) throw new Error('Path A did not unlock Chapter 4');

  /* ==================== Footer Restart -> PATH B (4/4 Pass + Dual AI + Progressive 3-Layer Reveal + Radial KG + Self-Eval) ==================== */
  await cdpClick('#restartStage', true);
  await sleep(160);
  await cdpClick('#restartStage', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 0 && !${W}.ZhixingStage.snapshot().submission`);

  const pathB = { footerRestartVerified: true };

  await cdpClick('[data-action="open-order"]', true);
  await waitFor(`${D}.querySelector('.missionScroll')`);
  await cdpClick('[data-action="claim"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 1`);
  audits.push(await audit('01-threshold-q1@1500', { checkSingleScreen: true, primarySelector: '[data-action="quiz-next"]' }));

  const rightPicks = ['0', '1', '1', '0'];
  for (let i = 0; i < 4; i++) {
    await cdpClick(`.slip-option:nth-of-type(${Number(rightPicks[i]) + 1})`, true);
    if (i < 3) await cdpClick('[data-action="quiz-next"]', true);
    else await cdpClick('[data-action="submit-quiz"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().qualPassed === true`);
  audits.push(await audit('01-threshold-pass@1500', { checkSingleScreen: true, primarySelector: '[data-action="go-claims"]' }));

  // Verify dual-entry Old Monkey AI sync + anti-spoiler + zero bronze-mirror wording
  await cdpClick('[data-monkey="toggle"]', true);
  await waitFor(`${D}.querySelector('.monkey-drawer.is-open')`);
  await cdpType('#mdInput', '直接告诉我标准答案和应该盖哪个印章', true);
  await cdpClick('.md-send', true);
  await waitFor(`DaoanCh3.ai.getState().quotaUsed === 1`);
  const antiSpoilerReply = await evalVal(`DaoanCh3.ai.getState().messages.at(-1).text`);
  if (/夸大边界|偷换分级|依据不足|基本属实/.test(antiSpoilerReply)) {
    throw new Error('Old Monkey leaked seal name: ' + antiSpoilerReply);
  }
  if (/照妖镜底片|青铜鉴|青铜照妖鉴/.test(antiSpoilerReply)) {
    throw new Error('Old Monkey still mentioned bronze-mirror prop: ' + antiSpoilerReply);
  }
  await cdpClick('[data-monkey="close"]', true);

  await cdpClick('.dcp-pouch', false);
  await waitFor(`document.querySelector('.daoan-chapter-pack.is-curtain-open')`);
  await cdpClick('[data-tool="faqi"]', false);
  await waitFor(`document.querySelector('.dcp-monkey-shell')`);
  const syncedCount = await evalVal(`document.querySelectorAll('.dcp-monkey-msg').length`);
  if (syncedCount < 2) throw new Error('Pack Faqi did not sync floating drawer chat');
  await cdpType('.dcp-monkey-input', '什么是 ODD 运行设计域？', false);
  await cdpClick('.dcp-monkey-send', false);
  await waitFor(`DaoanCh3.ai.getState().quotaUsed === 2`);
  const oddReply = await evalVal(`DaoanCh3.ai.getState().messages.at(-1).text`);
  if (/青铜鉴|青铜照妖鉴|照妖镜/.test(oddReply)) {
    throw new Error('Old Monkey ODD reply still mentioned mirror prop: ' + oddReply);
  }
  await cdpClick('.dcp-return', false);
  pathB.dualAiSyncedAndAntiSpoiler = true;

  /* ==================== Scene 2: Progressive 3-Layer Reveal Verification on Claim 1 ==================== */
  await cdpClick('[data-action="go-claims"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 2`);

  async function readRevealStates() {
    return evalVal(`(() => {
      const board = ${D}.querySelector('#revealBoard');
      const layers = [...${D}.querySelectorAll('.reveal-layer')].map(el => ({
        level: Number(el.dataset.layer),
        revealed: el.dataset.revealed === 'true',
        text: el.innerText.trim()
      }));
      const snap = ${W}.ZhixingStage.snapshot();
      const boardText = board ? board.innerText : '';
      return {
        claimId: snap.activeClaimId,
        claimStep: snap.claimStep,
        revealedLevel: snap.claims[snap.activeClaimId]?.revealedLevel,
        layers,
        boardLeaksSeal: /夸大边界|偷换分级|依据不足|基本属实/.test(boardText)
      };
    })()`);
  }

  // State 0: All 3 layers sealed
  const st0 = await readRevealStates();
  if (st0.revealedLevel !== 0 || st0.layers.some(l => l.revealed) || st0.boardLeaksSeal) {
    throw new Error('Initial Claim 1 must have all 3 layers sealed: ' + JSON.stringify(st0));
  }
  audits.push(await audit('02-initial-sealed@1500', { checkSingleScreen: true, primarySelector: '[data-action="advance-step1"]' }));
  await shot('1500-02-initial-sealed');

  // Step 1 -> Submit -> Layer 1 revealed, Layers 2 & 3 still sealed
  await cdpType('textarea[data-claim-field="step1"]', '缺暴雨夜 120 km/h 及静止施工锥桶原始试验协议与重复次数。', true);
  await cdpClick('[data-action="advance-step1"]', true);
  const st1 = await readRevealStates();
  if (st1.revealedLevel !== 1 || st1.claimStep !== 2 || !st1.layers[0].revealed || st1.layers[1].revealed || st1.layers[2].revealed || st1.boardLeaksSeal) {
    throw new Error('After Step 1, ONLY layer 1 must be revealed: ' + JSON.stringify(st1));
  }
  audits.push(await audit('02-after-step1-layer1@1500', { checkSingleScreen: true, primarySelector: '[data-action="advance-step2"]' }));
  await shot('1500-02-after-step1-layer1');

  // Verify revisiting Step 1 tab keeps Layer 1 revealed, then return to Step 2
  await cdpClick('[data-claim-step="1"]', true);
  const st1Back = await readRevealStates();
  if (st1Back.claimStep !== 1 || st1Back.revealedLevel !== 1 || !st1Back.layers[0].revealed) {
    throw new Error('Revisiting Step 1 must not hide revealed Layer 1: ' + JSON.stringify(st1Back));
  }
  await cdpClick('[data-claim-step="2"]', true);

  // Step 2 -> Submit -> Layers 1 & 2 revealed, Layer 3 awaiting source check
  await cdpType('textarea[data-claim-field="step2"]', '暴雨夜水雾反光削弱感知置信度，静止异形锥桶超出常规车尾 ODD。', true);
  await cdpClick('[data-action="advance-step2"]', true);
  const st2 = await readRevealStates();
  if (st2.revealedLevel !== 2 || st2.claimStep !== 3 || !st2.layers[0].revealed || !st2.layers[1].revealed || st2.layers[2].revealed || st2.boardLeaksSeal) {
    throw new Error('After Step 2, layers 1 & 2 must be revealed and layer 3 sealed awaiting Step 3: ' + JSON.stringify(st2));
  }
  audits.push(await audit('02-after-step2-layer2@1500', { checkSingleScreen: true, primarySelector: '[data-action="finish-claim"]' }));
  await shot('1500-02-after-step2-layer2');

  // Step 3 -> Fill source -> Layer 3 immediately reveals in place without losing focus -> Pick seal
  await cdpType('input[data-claim-field="step3Source"]', '对照 GB/T 39901 试验工况并核查第三方报告版本。', true);
  const st3 = await readRevealStates();
  if (st3.revealedLevel !== 3 || !st3.layers.every(l => l.revealed) || st3.boardLeaksSeal) {
    throw new Error('After Step 3 source entry, all 3 layers must be revealed without leaking seal: ' + JSON.stringify(st3));
  }
  await cdpClick('[data-pick-seal="夸大边界"]', true);

  // Reload persistence check mid-Scene 2 (exact revealedLevel & answers restored)
  await page.reload();
  await setViewport(1500, 863);
  await waitFor(`${W} && ${W}.ZhixingStage`);
  const st3Reload = await readRevealStates();
  const st3Snap = await evalVal(`${W}.ZhixingStage.snapshot()`);
  if (st3Reload.revealedLevel !== 3 || st3Snap.claims.aeb.seal !== '夸大边界' || !st3Snap.claims.aeb.step1.includes('120 km/h')) {
    throw new Error('Scene 2 reload did not preserve revealedLevel and answers: ' + JSON.stringify({ st3Reload, aeb: st3Snap.claims.aeb }));
  }

  // Capture all 4 viewports (1500, 1305, 1920, 340) on fully revealed Step 3 + seal state
  await capture4('02-step3-all-revealed-seal', { singleScreen: true, primarySelector: '[data-action="finish-claim"]' });
  pathB.progressive3LayerRevealVerified = {
    st0: st0.revealedLevel,
    st1: st1.revealedLevel,
    st2: st2.revealedLevel,
    st3: st3.revealedLevel,
    revisitKeepsLayer: true,
    reloadPreservesLayers: true,
    zeroSealSpoilerInBoard: true
  };

  // Finish Claim 1 -> verify auto-advance to Claim 2 (noa) at Step 1 with 0 revealed
  await cdpClick('[data-action="finish-claim"]', true);
  const claim2Init = await readRevealStates();
  if (claim2Init.claimId !== 'noa' || claim2Init.claimStep !== 1 || claim2Init.revealedLevel !== 0) {
    throw new Error('Finishing Claim 1 should auto-switch to Claim 2 sealed Step 1: ' + JSON.stringify(claim2Init));
  }

  // Complete Claims 2, 3, 4
  const remainingClaims = [
    { seal: '偷换分级', s1: '缺 L4 官方准入公告，口播与用户手册直接冲突。', s2: 'L2 组合辅助须人类驾驶员持续监控并负突发接管法责。', s3: '核对正式车型公告与随车手册分级定义页。' },
    { seal: '依据不足', s1: '短视频缺车速、目标距离、重复次数与软件版本协议。', s2: '单次可控场地演示不可外推雨夜复杂道路全工况。', s3: '索取完整原始试验协议与量产软件版本核验。' },
    { seal: '基本属实', s1: '技术手册交代触发逻辑、分级预警与最小风险策略，未夸口替代驾驶。', s2: '墨镜遮挡、逆光或手套握持下监测系统仍存在局限。', s3: '对照技术手册对应章节与发布版本号。' }
  ];
  for (const rc of remainingClaims) {
    await cdpType('textarea[data-claim-field="step1"]', rc.s1, true);
    await cdpClick('[data-action="advance-step1"]', true);
    await cdpType('textarea[data-claim-field="step2"]', rc.s2, true);
    await cdpClick('[data-action="advance-step2"]', true);
    await cdpType('input[data-claim-field="step3Source"]', rc.s3, true);
    await cdpClick(`[data-pick-seal="${rc.seal}"]`, true);
    await cdpClick('[data-action="finish-claim"]', true);
  }
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 3`);

  /* ==================== Scene 3: Radial Mind-Map Assembly (Zero Scroll on 1500 & 1305) ==================== */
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

  for (const [cid, br] of [['card-noa', 'claim'], ['card-demo', 'inquiry'], ['card-dms', 'evidence']]) {
    await cdpClick(`[data-pool-card="${cid}"]`, true);
    await cdpClick(`[data-branch-pill="${br}"]`, true);
  }

  await cdpClick('[data-action="toggle-custom"]', true);
  await cdpType('input[data-custom-input="title"]', '雨夜施工反射率补查', true);
  await cdpType('input[data-custom-input="note"]', '补查不同水膜厚度与逆光下的视觉/毫米波融合检出率', true);
  await cdpClick('[data-action="add-custom-node"]', true);
  await sleep(220);

  const kgMetrics = await evalVal(`(() => {
    const doc = ${D};
    return {
      paths: doc.querySelectorAll('#kgWires path').length,
      pills: doc.querySelectorAll('.kg-branch-pill').length,
      leaves: doc.querySelectorAll('.kg-leaf-node').length
    };
  })()`);
  if (kgMetrics.pills !== 4 || kgMetrics.leaves !== 5 || kgMetrics.paths < 9) {
    throw new Error('Radial mind-map SVG wire/node count mismatch: ' + JSON.stringify(kgMetrics));
  }
  pathB.radialMindMapMetrics = kgMetrics;

  audits.push(await audit('03-radial-mindmap@1500', { checkSingleScreen: true, primarySelector: '[data-action="go-submit"]' }));
  await shot('1500-03-radial-mindmap');
  await setViewport(1305, 863);
  audits.push(await audit('03-radial-mindmap@1305', { checkSingleScreen: true, primarySelector: '[data-action="go-submit"]' }));
  await setViewport(1500, 863);

  /* ==================== Scene 4: Dedicated Self-Eval & Cinnabar Submit (Zero Scroll on 1500 & 1305) ==================== */
  await cdpClick('[data-action="go-submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 4`);

  await cdpType('textarea[data-field="conclusion"]', '综合核查结论：暴雨夜 AEB 宣称超出日间干燥常规车尾试验记录；城市 NOA 将 L2 包装为 L4 混淆法责；单次演示缺协议与重复统计；座舱 DMS 手册表述克制合理但仍须关注遮挡局限。', true);
  await cdpClick('[data-self-check="claims"]', true);
  await cdpClick('[data-self-check="inquiry"]', true);
  await cdpClick('[data-self-check="graph"]', true);
  await cdpType('textarea[data-field="reflection"]', '以三阶追问为鉴，通过逐阶追依据、追边界、核来源与辐射脑图拼装，建立起了证据先行、边界清晰的审计习惯。', true);

  audits.push(await audit('04-self-eval-submit@1500', { checkSingleScreen: true, primarySelector: '[data-action="submit"]' }));
  await shot('1500-04-self-eval-submit');
  await setViewport(1305, 863);
  audits.push(await audit('04-self-eval-submit@1305', { checkSingleScreen: true, primarySelector: '[data-action="submit"]' }));
  await setViewport(1500, 863);

  // Submit -> Scene 5 End Xuan-Paper Review Scroll
  const preSubmitAudit = await audit('pre-submit');
  if (preSubmitAudit.referenceShown) throw new Error('Reference leaked before submission');
  await cdpClick('[data-action="submit"]', true);
  await waitFor(`${W}.ZhixingStage.snapshot().scene === 5`);
  audits.push(await audit('05-end-compare@1500'));
  await shot('1500-05-end-compare');

  await cdpClick('[data-review="graph"]', true);
  audits.push(await audit('05-end-graph@1500'));
  await cdpClick('[data-review="trace"]', true);
  const traceText = await evalVal(`${D}.body.innerText`);
  if (!traceText.includes('未生成总分')) throw new Error('End trace must state pending evaluation without fake score');
  audits.push(await audit('05-end-trace@1500'));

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

  // Cleanly reset teacher preview Ch3 back to fresh Scene 0!
  await evalVal(`localStorage.removeItem('daoan.zhixing.platform.v1:' + encodeURIComponent('preview:T202601'))`);

  const report = {
    status: 'passed',
    schemaVersion: 5,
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
    allAuditsPassed: audits.every(a =>
      !a.hostOverflow && !a.stageOverflow && a.broken.length === 0 &&
      !a.hasBronzeMirrorDom && !a.hasForbiddenMirrorCopy &&
      !a.forbiddenNoAiInCh3 && !a.hasC07
    )
  };
  await fs.writeFile(`${artifactDir}/qa-result.json`, JSON.stringify(report, null, 2));
  return report;
}
