/* Shared gate layout extracted from chapter one's physical scroll. Chapter adapters own answers and qualification rules. */
(function(global){
  'use strict';
  const clean=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render({questions:qs=[],passed=false,gate:g={},index:gateIdx=0,returnScene='',returnLabel='',hasTask=false,
    attempted=false,bypassed=false,unfurl=false,reviewOpen:gateReviewOpen=false,reviewAllowed=true,allowBypass=true,
    threshold=3,vol='卷一',chapterTitle='五洲观澜',monkeyImage='ch1-guanlan/assets/old-monkey-avatar.jpg',
    continueLabel='启程摇签 · 领取本局国别（43 国）',
    passNote='提醒：老猴子可辅助阅读与分析；进入打坐禁字诀时仍将严格封缄，出定恢复。',
    decorate=html=>html}={}) {
    const answers=g.answers||{},wrongSet=new Set(g.wrongIndices||[]);
    const act=(action,label,cls='',disabled=false,attrs='')=>`<button type="button" class="${cls}" data-a="${action}" ${disabled?'disabled':''} ${attrs}>${label}</button>`;
    const wrap=options=>decorate(global.DaoanRitual.gateScroll(options));
  if (passed) {
    const passInner = `
      <header class="gsHead gateCardHead">
        <div class="gsHeadLeft">
          <span class="gsTitleSeal" aria-hidden="true">验讫</span>
          <div class="gsTitleGroup">
            <div class="gsEyebrow kicker">${clean(vol)} · ${clean(chapterTitle)} · 资质试炼</div>
            <h2 class="gsHeading gateHeading">资质已核 · 老猴子法器已启</h2>
          </div>
        </div>
        <span class="gsPassStamp gateStatusSeal isUnlocked" aria-label="准予启法">准予启法</span>
      </header>

      <div class="gsUnlockHero gateUnlockHero">
        <div class="gsMonkeyMirror gateMonkeyGlow">
          <img src="${clean(monkeyImage)}" alt="老猴子已唤醒" />
        </div>
        <div class="gsUnlockCopy gateUnlockCopy">
          <p class="gsUnlockLead gateUnlockLead">${g.demoBypass
            ? '已通过教师演示快捷通道启用本关资质，三端「老猴子 · DeepSeek」对话权限已同步启封。'
            : g.legacyCompat
              ? '已平滑兼容你的既有进度存档，三端「老猴子 · DeepSeek」对话权限保持启封状态。'
              : `本次答对 ${g.lastScore ?? qs.length} / ${qs.length} 题，已达到 ${threshold} 题通过要求。顶栏与随身行囊「老猴子 · DeepSeek」权限已同步解锁。`}</p>
          <p class="gsUnlockSub gateUnlockSub">${returnScene
            ? `你先前的领国与「${clean(returnLabel)}」已填笔记均完整保留，点击下方按钮即可无缝返回继续；进入第三幕「三 · 打坐五分」开启禁字诀时 AI 仍将严格封缄。`
            : passNote}</p>
        </div>
      </div>

      <div class="gsPassActions gatePassActions">
        ${returnScene
          ? act('gateReturnPrev', `<span class="gsBtnSeal" aria-hidden="true">返</span><span>返回刚才环节继续（${clean(returnLabel)}）</span><span class="gsBtnArrow" aria-hidden="true">→</span>`, 'gsPrimaryBtn gatePrimaryBtn', false, 'id="gateReturnAfterPassBtn"')
          : act('gateToDraw', `<span class="gsBtnSeal" aria-hidden="true">启</span><span>${hasTask ? continueLabel : continueLabel}</span><span class="gsBtnArrow" aria-hidden="true">→</span>`, 'gsPrimaryBtn gatePrimaryBtn', false, 'id="gateToDrawBtn"')}
        ${act('gateOpenMonkey', '先唤醒老猴子聊聊', 'gsSecondaryBtn gateSecBtn')}
        ${reviewAllowed && qs.length ? act('toggleGateReview', gateReviewOpen ? '收起 5 题原解析 ▴' : '查看 5 题原解析复盘 ▾', 'gsReviewToggle gateReviewToggle') : ''}
      </div>

      ${reviewAllowed && gateReviewOpen && qs.length ? `
        <div class="gsReviewList gateReviewList" role="region" aria-label="${clean(vol)}门槛五题标准解析复盘">
          ${qs.map(q => `<div class="gsReviewItem gateReviewItem">
            <div class="gsReviewTop gateReviewTop">
              <b>第 ${q.index} 题 · ${clean(q.stem)}</b>
              <span class="gsReviewAns gateReviewAns">标准答案：${clean(q.answer)}</span>
            </div>
            <p class="gsReviewExp gateReviewExp">解析：${clean(q.explanation)}</p>
          </div>`).join('')}
        </div>
      ` : ''}
    `;
    return wrap({
      content: passInner,
      passed: true,
      unfurl: unfurl,
      stageClass: 'gateStage',
      cardClass: 'gateCard',
      ariaLabel: vol+'资质已核 · 老猴子法器已启',
      role: 'status'
    });
  }

  if (!qs.length) {
    return wrap({
      content: '<h2 class="gsHeading gateHeading">题库加载中…</h2>',
      stageClass: 'gateStage',
      cardClass: 'gateCard',
      ariaLabel: '序 · 资质门槛'
    });
  }

  if (gateIdx < 0 || gateIdx >= qs.length) gateIdx = 0;
  const q = qs[gateIdx];
  const picked = answers[gateIdx] || '';
  const answeredCount = qs.filter((_, i) => !!answers[i]).length;
  const allAnswered = answeredCount === qs.length;
  const isWrongHere = wrongSet.has(gateIdx);
  const wrongList = (g.wrongIndices || []).slice().sort((a, b) => a - b);
  const hasAttempted = attempted;
  const isRetestReturn = !!returnScene;
  const showDualActions = allowBypass && (hasAttempted || isRetestReturn || bypassed);
  const zhCaps = ['壹', '贰', '叁', '肆', '伍'];

  const quizInner = `
    <header class="gsHead gateCardHead">
      <div class="gsHeadLeft">
        <span class="gsTitleSeal" aria-hidden="true">启法</span>
        <div class="gsTitleGroup">
          <div class="gsEyebrow kicker">${clean(vol)} · ${clean(chapterTitle)} · 资质试炼${isRetestReturn ? ` · 补考通道（来自 ${clean(returnLabel)}）` : ''}</div>
          <h2 class="gsHeading gateHeading">五题启法 · 唤醒老猴子</h2>
        </div>
      </div>
      <nav class="gsSteps gateStepBar" role="tablist" aria-label="五道资质门槛题进度">
        ${qs.map((_, i) => {
          const isCur = i === gateIdx;
          const isAns = !!answers[i];
          const isRev = wrongSet.has(i);
          const cls = ['gsStepNode', 'gateStepNode', isCur ? 'isCurrent' : '', isAns ? 'isAnswered' : '', isRev ? 'isNeedsReview' : ''].filter(Boolean).join(' ');
          return `<button type="button" class="${cls}" data-a="gateJump-${i}" role="tab" aria-selected="${isCur}" aria-label="第 ${i + 1} 题${isRev ? '（待重审）' : isAns ? '（已择）' : '（待答）'}">
            <span class="gsStepNum gateStepIdx">${zhCaps[i] || (i + 1)}</span>
            <span class="gsStepMark gateStepState">${isRev ? '待重审' : isAns ? `已择 ${clean(answers[i])}` : '待答'}</span>
          </button>`;
        }).join('')}
      </nav>
    </header>

    ${g.resultNote ? `<div class="gsAnnotation qualification-result" role="status">${clean(g.resultNote)}</div>` : ''}
    ${wrongList.length > 0 ? `
      <div class="gsAnnotation gateRetryBanner" role="status" aria-live="polite">
        <div class="gsAnnotationText gateRetryTitle">朱批笺注 · 尚有 <strong>${wrongList.length}</strong> 题需再细审（零剧透、零扣分）：修改重验即刻解锁老猴子，亦可${isRetestReturn ? `先返回「${clean(returnLabel)}」继续` : '暂不解锁 AI 直接入关'}。</div>
        <div class="gsRetryChips gateRetryChips">
          ${wrongList.map(idx => `<button type="button" class="gsRetryChip gateRetryChip ${idx === gateIdx ? 'isActive' : ''}" data-a="gateJump-${idx}">重审第 ${idx + 1} 题 →</button>`).join('')}
        </div>
      </div>
    ` : (isRetestReturn ? `
      <div class="gsAnnotation isRetest gateRetestBanner" role="status" aria-live="polite">
        <div class="gsAnnotationText">正在从「<strong>${clean(returnLabel)}</strong>」补考资质门槛 · 已有国别与笔记完整保留，答对至少3题即刻解锁三端老猴子。</div>
      </div>
    ` : '')}

    <div class="gsQuestionBody gateQuestionBox">
      <h3 class="gsStem gateStem" id="gateStem"><span class="gsStemNum gateStemNum">${q.index}.</span>${clean(q.stem)}</h3>
      ${isWrongHere ? `
        <div class="gsHint gateHintBox" role="note">
          <span class="gsHintTag gateHintTag">朱批方向提示</span>
          <span>${clean(q.hint)}</span>
        </div>
      ` : ''}
      <div class="gsOptions gateOptions" role="radiogroup" aria-labelledby="gateStem">
        ${q.options.map((opt, optIdx) => {
          const isPicked = picked === opt.key;
          return `<button type="button" class="gsOption gateOption ${isPicked ? 'isPicked' : ''}" data-a="gatePick-${gateIdx}_${opt.key}" id="gateOpt-${optIdx}" role="radio" aria-checked="${isPicked}">
            <span class="gsOptKey gateOptKey">${clean(opt.key)}</span>
            <span class="gsOptText gateOptText">${clean(opt.text)}</span>
            <span class="gsOptPickedSeal" aria-hidden="true">已择</span>
          </button>`;
        }).join('')}
      </div>
    </div>

    <footer class="gsFoot gateFoot">
      <button type="button" class="gsSecondaryBtn gateSecBtn" data-a="gatePrev" ${gateIdx === 0 ? 'disabled' : ''}>← 上一题</button>
      <span class="gsProgressNote gateProgressNote">已答 ${answeredCount} / ${qs.length} 题<span class="gsProgressSub">${showDualActions ? '不靠 AI 亦可独立完成全卷' : `答对 ${threshold} 题即启法`}</span></span>
      <div class="gsFootRight gateFootRight">
        ${gateIdx < qs.length - 1 ? `<button type="button" class="${(allAnswered || showDualActions) ? 'gsSecondaryBtn gateSecBtn' : 'gsPrimaryBtn gateNextBtn'}" data-a="gateNext" ${!picked && !allAnswered ? 'disabled' : ''}><span>下一题</span><span class="gsBtnArrow" aria-hidden="true">→</span></button>` : ''}
        ${(!showDualActions && (gateIdx === qs.length - 1 || allAnswered)) ? `<button type="button" id="gateSubmitBtn" class="gsPrimaryBtn gateSubmitBtn ${allAnswered ? 'armed' : 'dormant'}" data-a="gateSubmit" ${allAnswered ? '' : 'disabled'}><span class="gsBtnSeal" aria-hidden="true">呈</span><span>${g.resultNote ? '重新呈验 · 核验资质' : '呈验五题 · 唤醒老猴子'}</span><span class="gsBtnArrow" aria-hidden="true">→</span></button>` : ''}
      </div>
    </footer>

    ${showDualActions ? `
      <div class="gsDualBar gateDualBar" role="group" aria-label="资质未过双路径操作">
        <div class="gsDualButtons gateDualButtons">
          <button type="button" id="gateSubmitBtn" class="gsPrimaryBtn gateSubmitBtn ${allAnswered ? 'armed' : 'dormant'}" data-a="gateRetryOrSubmit">
            <span class="gsBtnSeal" aria-hidden="true">验</span>
            <span>重新作答 · 解锁老猴子</span>
            <span class="gsBtnArrow" aria-hidden="true">→</span>
          </button>
          ${isRetestReturn
            ? `<button type="button" id="gateReturnPrevBtn" class="gsSecondaryBtn gsBypassBtn gateBypassBtn" data-a="gateReturnPrev">返回刚才环节继续（${clean(returnLabel)}）</button>`
            : `<button type="button" id="gateBypassBtn" class="gsSecondaryBtn gsBypassBtn gateBypassBtn" data-a="gateBypassEnter">暂不解锁 AI，直接入关</button>`}
        </div>
        <p class="gsDualNote gateDualNote">${isRetestReturn
          ? '修改待重审题目后点主钮即刻复验解锁；暂不解锁亦可随时返回原环节，进度零丢失。'
          : '不靠老猴子亦可完成全卷；入关后随时可点右下角铜锁头像、顶栏「法器」或门槛节点补考解锁。'}</p>
      </div>
    ` : ''}
  `;

  return wrap({
    content: quizInner,
    passed: false,
    unfurl: unfurl,
    stageClass: 'gateStage',
    cardClass: 'gateCard',
    ariaLabel: '序 · 资质门槛：5 题唤醒老猴子法器',
    role: 'group',
    labelledBy: 'gateStem'
  });

  }
  global.DaoanGateScrollView={render};
})(window);
