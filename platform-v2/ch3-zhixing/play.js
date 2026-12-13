/* Chapter 3 v4: 6-scene strictly-sequential single-screen flow + threshold-gated dual-entry Old Monkey AI + radial mind-map KG. */
(() => {
  'use strict';
  const C = window.ZHIXING_CONTENT;
  const host = parent.DaoanCh3;
  const main = document.querySelector('main');
  const monkeyDock = document.querySelector('#monkeyDock');
  const labels = [
    '序 · 雨夜受命',
    '一 · 门槛资质',
    '二 · 宣传语追问',
    '三 · 拼知识图谱',
    '四 · 自评呈卷',
    '终 · 辨伪归真'
  ];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function freshClaims() {
    return Object.fromEntries(C.claims.map(c => [c.id, {
      xrayPinned: false,
      step1: '',
      step2: '',
      step3Source: '',
      seal: '',
      done: false,
      doneAt: null
    }]));
  }

  function freshSelfChecks() {
    return Object.fromEntries(C.selfCheckItems.map(item => [item.id, false]));
  }

  function fresh() {
    return {
      schemaVersion: 4,
      version: C.version,
      scene: 0,
      reached: 0,
      claimed: null,
      quiz: ['', '', '', ''],
      quizAt: null,
      qualPassed: false,
      activeClaimId: C.claims[0].id,
      claimStep: 1,
      claims: freshClaims(),
      graphPlacements: {},
      customNodes: [],
      conclusion: '',
      selfChecks: freshSelfChecks(),
      reflection: '',
      aiChat: [],
      submission: null,
      log: []
    };
  }

  function hydrate(raw) {
    const base = fresh();
    if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) return base;
    if (raw.schemaVersion !== 4) {
      base.log.push({ event: '旧版残留草稿自动初始化为六幕新流程', at: Date.now() });
      return base;
    }
    const merged = { ...base, ...raw, schemaVersion: 4, version: C.version };
    merged.scene = Math.max(0, Math.min(5, Number(merged.scene) || 0));
    merged.reached = Math.max(merged.scene, Math.min(5, Number(merged.reached) || 0));
    if (!Array.isArray(merged.quiz) || merged.quiz.length !== 4) merged.quiz = ['', '', '', ''];
    merged.claims = freshClaims();
    if (raw.claims && typeof raw.claims === 'object') {
      for (const c of C.claims) {
        if (raw.claims[c.id]) merged.claims[c.id] = { ...merged.claims[c.id], ...raw.claims[c.id] };
      }
    }
    merged.selfChecks = { ...freshSelfChecks(), ...(raw.selfChecks && typeof raw.selfChecks === 'object' ? raw.selfChecks : {}) };
    if (!merged.graphPlacements || typeof merged.graphPlacements !== 'object') merged.graphPlacements = {};
    if (!Array.isArray(merged.customNodes)) merged.customNodes = [];
    if (!Array.isArray(merged.aiChat)) merged.aiChat = [];
    if (!Array.isArray(merged.log)) merged.log = [];
    if (!merged.activeClaimId || !C.claims.some(c => c.id === merged.activeClaimId)) {
      merged.activeClaimId = (C.claims.find(c => !merged.claims[c.id]?.done) || C.claims[0]).id;
    }
    merged.claimStep = [1, 2, 3].includes(Number(merged.claimStep)) ? Number(merged.claimStep) : 1;
    if (merged.submission) {
      merged.reached = 5;
      if (merged.scene !== 5) merged.scene = 5;
    } else if (merged.scene === 5) {
      merged.scene = Math.min(4, merged.reached);
    }
    return merged;
  }

  let s = hydrate(host.loadForStage());
  let paused = false;
  let statusTimer;
  let restartTimer;
  let orderOpen = false;
  let quizIdx = Math.max(0, s.quiz.findIndex(v => v === '') === -1 ? 0 : s.quiz.findIndex(v => v === ''));
  let claimFrontView = false;
  let reviewTab = 'compare';
  let restartPending = false;
  let selectedCardId = null;
  let draggingCardId = null;
  let customBranch = 'inquiry';
  let customTitle = '';
  let customNote = '';
  let customFormOpen = false;
  let monkeyOpen = false;
  let monkeyDraft = '';
  let mirrorPos = { x: 0.72, y: 0.50 };
  let mirrorDragging = false;
  let wireResizeObserver = null;
  let lastRenderedScene = -1;
  const scrolls = {};

  const btn = (action, text, cls = 'primary', extra = '') => `<button type="button" class="${cls}" data-action="${action}" ${extra}>${text}</button>`;

  function sound(method = 'playNavClick') { parent.DaoanSFX?.[method]?.(); }

  function notify(message) {
    const el = document.querySelector('#notice');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => el.classList.remove('visible'), 3200);
  }

  function completedClaimsCount() {
    return C.claims.filter(c => s.claims[c.id]?.done).length;
  }

  function getPoolCards() {
    return C.claims
      .filter(c => s.claims[c.id]?.done)
      .map(c => {
        const rec = s.claims[c.id];
        return {
          id: 'card-' + c.id,
          claimId: c.id,
          title: c.title,
          shortTitle: c.shortTitle,
          source: c.source,
          seal: rec.seal,
          xray: c.xrayText,
          step1: rec.step1,
          step2: rec.step2,
          step3Source: rec.step3Source,
          suggestedBranch: c.defaultBranch
        };
      });
  }

  function mountedNodesCount() {
    const validIds = new Set(getPoolCards().map(c => c.id));
    const placedCards = Object.entries(s.graphPlacements).filter(([id, b]) => validIds.has(id) && C.graphBranches.some(br => br.id === b)).length;
    return placedCards + s.customNodes.length;
  }

  function syncAiContext() {
    const activeClaim = s.scene === 2 && s.activeClaimId ? C.claims.find(c => c.id === s.activeClaimId) : null;
    host.ai?.setContext({
      scene: s.scene,
      sceneLabel: labels[s.scene],
      claimId: activeClaim?.id || null,
      claimTitle: activeClaim?.title || '',
      claimSource: activeClaim?.source || '',
      claimQuote: activeClaim?.quote || '',
      graphMountedCount: mountedNodesCount()
    });
  }

  function publish() {
    host.receive({
      ...s,
      label: labels[s.scene],
      steps: labels.map((label, id) => ({
        id: String(id),
        label,
        disabled: id === 5 ? !s.submission : id > s.reached,
        done: id < s.reached || (id === 5 && !!s.submission)
      })),
      currentStep: String(s.scene)
    });
  }

  function save(event) {
    if (event) s.log.push({ event, at: Date.now() });
    const ok = host.persist(s);
    const el = document.querySelector('#saveStatus');
    if (el) {
      el.textContent = ok ? (host.isPreview() ? '备课预览 · 独立存档' : '本机存档已保存') : '保存失败 · 请导出卷宗后刷新';
    }
    if (!ok) notify('本次未能保存，可能因存储空间不足或另一标签已更新，请先导出卷宗。');
    publish();
    return ok;
  }

  function go(index, advance = false) {
    if (index < 0 || index > 5) return;
    if (index === 5 && !s.submission) return;
    if (index > s.reached && !advance) return;
    clearTimeout(statusTimer);
    document.querySelector('#notice').classList.remove('visible');
    scrolls[s.scene] = { x: scrollX, y: scrollY };
    s.scene = index;
    s.reached = Math.max(s.reached, index);
    if (index === 2) {
      if (!s.activeClaimId || !C.claims.some(c => c.id === s.activeClaimId)) {
        s.activeClaimId = (C.claims.find(c => !s.claims[c.id]?.done) || C.claims[0]).id;
      }
      claimFrontView = false;
      mirrorPos = { x: 0.72, y: 0.50 };
    }
    if (index === 1 && !s.quizAt) {
      const firstEmpty = s.quiz.findIndex(v => v === '');
      quizIdx = firstEmpty === -1 ? 3 : firstEmpty;
    }
    save();
    render();
    scrollTo({ top: index === 5 ? (scrolls[index]?.y || 0) : 0, behavior: 'instant' });
  }

  function resetStage() {
    s = fresh();
    orderOpen = false;
    quizIdx = 0;
    claimFrontView = false;
    reviewTab = 'compare';
    restartPending = false;
    clearTimeout(restartTimer);
    selectedCardId = null;
    draggingCardId = null;
    customFormOpen = false;
    customTitle = '';
    customNote = '';
    monkeyOpen = false;
    monkeyDraft = '';
    mirrorPos = { x: 0.72, y: 0.50 };
    clearTimeout(statusTimer);
    document.querySelector('#notice')?.classList.remove('visible');
    updateRestartBtn();
    save('重开本关 · 从雨夜受命重新启程');
    render();
    scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateRestartBtn() {
    const el = document.querySelector('#restartStage');
    if (el) el.textContent = restartPending ? '确认重开?' : '重开本关';
  }

  /* ======== Scene 0: 序 · 雨夜受命 ======== */
  function renderOpening() {
    if (orderOpen) {
      return DaoanRitual.mission({
        label: '卷三审计令',
        left: `<div class="msEyebrowRow"><span class="msEyebrow">卷三 · 智行合一 · 鼻嗅爱</span><span class="msSealStamp">审计令</span></div>
          <h1 class="msTitle">照妖辨伪</h1>
          <blockquote class="msQuestion">「高光智驾宣称，能否经得起暴雨夜施工路段的实景检验？」</blockquote>
          <p class="msBrief">围绕汽车主动安全与智驾宣传的个人边界核查委托：先过 ADAS 门槛资质以启封老猴子法器，再执青铜鉴逐条穿透四则宣发语并完成三阶追问，终将沉淀的证据卡亲手拼成辐射状个人知识图谱并钤印呈卷。</p>
          <div class="msContract"><span class="msContractLine">个人成果：门槛记录 · 四则三阶追问与盖印 · 知识图谱 SVG · 总结与自评</span><span class="msDemoStamp">教学演示情境 · 虚构样本不作真实车型或法规依据</span></div>`,
        right: `<div class="msRightHead"><span class="msRightKicker">本关四步修习路线</span><span class="msRightRule"></span></div>
          <ol class="msRoadmap">
            <li class="msStep"><span class="msStepNode"><em>壹</em></span><div class="msStepBody"><b>门槛资质启封法器</b><p>逐题完成 4 道 ADAS 基础核验；达标即启封行囊「法器」与悬浮「老猴子」，未达标亦可独立核查。</p></div></li>
            <li class="msStep"><span class="msStepNode"><em>贰</em></span><div class="msStepBody"><b>宣传语照妖追问</b><p>移青铜鉴实时透视底层证据，逐条完成追依据、追边界、来源核对与实体盖印。</p></div></li>
            <li class="msStep"><span class="msStepNode"><em>叁</em></span><div class="msStepBody"><b>拼辐射状知识图谱</b><p>将沉淀的知识卡拖挂至四条主干分支自动连线成图，支持补充个人节点与导出 SVG。</p></div></li>
            <li class="msStep"><span class="msStepNode"><em>肆</em></span><div class="msStepBody"><b>自评反思与钤印呈卷</b><p>复核个人图谱，写下核查结论与 20% 自评后钤朱砂印呈卷，终幕展开原答对照。</p></div></li>
          </ol>
          <div class="msFooterAction">${btn('claim', s.claimed ? '<span class="orderSeal">令</span>领命继续 <span class="orderArrow">→</span>' : '<span class="orderSeal">令</span>领命 · 封入案卷 <span class="orderArrow">→</span>', 'btnScrollOrder')}</div>`
      });
    }
    return `<div class="opening-copy">
      <div class="eyebrow">第三回 · 鼻嗅爱</div>
      <h1>智行合一</h1>
      <p class="opening-sub">照妖辨伪</p>
      <p class="lead">暴雨夜施工锥桶前，高光智驾宣称真假难辨。<br>执青铜鉴透视底片，以三阶追问辨析边界。</p>
      <div class="action-row">${btn('open-order', '展开审计令 →', 'btnScrollOrder')}</div>
    </div>
    <div class="opening-relic">
      <img src="assets/bronze-mirror.png" alt="青铜照妖鉴">
    </div>`;
  }

  /* ======== Scene 1: 一 · 门槛资质 (Single Card, 1 Question at a Time) ======== */
  function renderThreshold() {
    const locked = !!s.quizAt;
    if (locked) {
      return `<section class="threshold-stage" aria-label="门槛资质验明结果">
        <article class="threshold-slip is-verdict" role="status">
          <div class="slip-top">
            <span class="slip-badge ${s.qualPassed ? 'is-passed' : 'is-locked'}">${s.qualPassed ? '门槛验明通过' : '未达启封门槛'}</span>
            <span class="slip-dim">一 · 门槛资质</span>
          </div>
          <h2 class="verdict-title">${s.qualPassed ? '法器与悬浮老猴子已启封' : '本关法器暂不可用 · 独立核查'}</h2>
          <p class="verdict-body">${s.qualPassed
            ? '顶部行囊「法器」与舞台右下悬浮「老猴子头像」已同步点亮并共享会话。你在追问与拼图谱时可随时请教思路；原答已忠实封存，呈卷后统一对照。'
            : '本关法器与老猴子暂不启封，但绝不阻断你的修习进度——请凭青铜照妖鉴与典籍独立完成核查。原答已忠实封存，呈卷后终幕统一对照解析。'}</p>
          <div class="verdict-actions">
            ${btn('go-claims', '前往二幕 · 宣传语追问 →', 'btnScrollOrder')}
            ${s.qualPassed ? btn('open-monkey', '先问老猴子 →', 'secondary') : ''}
          </div>
        </article>
      </section>`;
    }

    const q = C.thresholdQuestions[quizIdx];
    const picked = s.quiz[quizIdx];
    const allAnswered = s.quiz.every(v => v !== '');
    const letters = ['A', 'B', 'C'];

    return `<section class="threshold-stage" aria-label="ADAS 门槛资质逐题作答">
      <article class="threshold-slip" role="group" aria-labelledby="tq-stem">
        <header class="slip-top">
          <div class="slip-progress">
            <span class="slip-count">第 <strong>${quizIdx + 1}</strong> 题 / 共 ${C.thresholdQuestions.length} 题</span>
            <div class="slip-dots" aria-label="答题进度">
              ${C.thresholdQuestions.map((_, i) => {
                const isCur = i === quizIdx;
                const isAns = s.quiz[i] !== '';
                const canJump = i <= quizIdx || isAns || (i === quizIdx + 1 && picked !== '');
                return `<button type="button" class="slip-dot ${isCur ? 'is-current' : ''} ${isAns ? 'is-answered' : ''}" data-quiz-jump="${i}" ${canJump ? '' : 'disabled'} aria-label="第 ${i + 1} 题"></button>`;
              }).join('')}
            </div>
          </div>
          <span class="slip-dim">${esc(q.dim)}</span>
        </header>

        <h2 class="slip-question" id="tq-stem">${esc(q.title)}</h2>

        <div class="slip-options" role="radiogroup" aria-labelledby="tq-stem">
          ${q.options.map((opt, j) => {
            const isPicked = picked === String(j);
            return `<label class="slip-option ${isPicked ? 'is-picked' : ''}">
              <input type="radio" name="tq-active" data-quiz="${quizIdx}" value="${j}" ${isPicked ? 'checked' : ''}>
              <span class="slip-opt-key">${letters[j]}</span>
              <span class="slip-opt-text">${esc(opt)}</span>
            </label>`;
          }).join('')}
        </div>

        <div class="slip-foot">
          <button type="button" class="secondary slip-prev" data-action="quiz-prev" ${quizIdx === 0 ? 'disabled' : ''}>← 上一题</button>
          ${quizIdx < C.thresholdQuestions.length - 1
            ? `<button type="button" class="btnScrollOrder slip-next" data-action="quiz-next" ${picked === '' ? 'disabled' : ''}>下一题 →</button>`
            : `<button type="button" class="btnScrollOrder slip-submit" data-action="submit-quiz" ${allAnswered ? '' : 'disabled'}>封存初答 · 验明权限 →</button>`}
        </div>
      </article>
    </section>`;
  }

  /* ======== Scene 2: 二 · 宣传语追问 (Direct 2-Column Focused Stage, Zero Overview) ======== */
  function renderClaimsScene() {
    const claim = C.claims.find(c => c.id === s.activeClaimId) || C.claims[0];
    const rec = s.claims[claim.id];
    const locked = !!s.submission;
    const step = s.claimStep;
    const doneCount = completedClaimsCount();
    const otherUndone = C.claims.some(c => c.id !== claim.id && !s.claims[c.id].done);
    const finishLabel = !otherUndone
      ? '四证已齐 · 拼知识图谱 →'
      : (rec.done ? '更新结案 · 下一条 →' : '盖印结案 · 下一条 →');

    const stepBody = step === 1 ? `
      <div class="inquiry-panel">
        <p class="inquiry-prompt"><strong>一阶 · 追依据：</strong>这条宣称缺少或具备哪些可复核原始试验数据与协议？</p>
        <div class="angle-chips" aria-label="一阶启发角度">
          ${claim.step1Chips.slice(0, 2).map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step1" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <textarea class="inquiry-area" rows="4" data-claim-field="step1" placeholder="结合左侧底片，写下可复核原始依据或数据缺口…" ${locked ? 'readonly' : ''}>${esc(rec.step1)}</textarea>
        <div class="inquiry-nav">
          <span class="meta">${rec.xrayPinned ? '底片已显影，可对照作答' : '提示：拖移左侧青铜鉴并点「定影显证」'}</span>
          <button type="button" class="secondary inquiry-next-btn" data-claim-step="2">下一阶 · 追边界 →</button>
        </div>
      </div>`
      : step === 2 ? `
      <div class="inquiry-panel">
        <p class="inquiry-prompt"><strong>二阶 · 追边界：</strong>雨夜、静止异形目标或接管权责上，有哪些 ODD 局限？</p>
        <div class="angle-chips" aria-label="二阶启发角度">
          ${claim.step2Chips.slice(0, 2).map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step2" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <textarea class="inquiry-area" rows="4" data-claim-field="step2" placeholder="写清工况局限、传感器弱点或人机权责边界…" ${locked ? 'readonly' : ''}>${esc(rec.step2)}</textarea>
        <div class="inquiry-nav">
          <button type="button" class="secondary" data-claim-step="1">← 上一阶</button>
          <button type="button" class="secondary inquiry-next-btn" data-claim-step="3">下一阶 · 来源与盖印 →</button>
        </div>
      </div>`
      : `
      <div class="inquiry-panel">
        <p class="inquiry-prompt"><strong>三阶 · 来源与盖印：</strong>简记核对出处（选填），并亲手盖下你的辨伪印章。</p>
        <div class="angle-chips" aria-label="三阶出处参考">
          ${claim.step3Chips.slice(0, 2).map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step3Source" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <input type="text" class="inquiry-source-input" data-claim-field="step3Source" value="${esc(rec.step3Source)}" placeholder="选填：拟核对的手册版本、报告编号或试验协议…" ${locked ? 'readonly' : ''}>
        <div class="seal-picker-block">
          <div class="seal-grid" role="group" aria-label="辨伪实体印章">
            ${C.seals.map(sealName => `
              <button type="button" class="seal-stamp-btn ${rec.seal === sealName ? 'is-stamped' : ''}" data-pick-seal="${sealName}" aria-pressed="${rec.seal === sealName}" ${locked ? 'disabled' : ''}>
                <span class="seal-frame">${esc(sealName)}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="inquiry-nav">
          <button type="button" class="secondary" data-claim-step="2">← 上一阶</button>
          ${!locked ? btn('finish-claim', finishLabel, 'btnScrollOrder') : btn('go-graph', '查看知识图谱 →', 'btnScrollOrder')}
        </div>
      </div>`;

    const showingFilm = rec.xrayPinned && !claimFrontView;

    return `
      <div class="wb-topbar">
        <nav class="wb-switcher" aria-label="四条宣传语切换">
          ${C.claims.map((c, idx) => {
            const done = s.claims[c.id].done;
            const active = c.id === claim.id;
            return `<button type="button" class="wb-pill ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}" data-open-claim="${c.id}">
              <span class="wb-pill-idx">${['壹', '贰', '叁', '肆'][idx]}</span>
              <span class="wb-pill-name">${esc(c.shortTitle)}</span>
              <span class="wb-pill-state">${done ? '已结案 ✓' : '待查'}</span>
            </button>`;
          }).join('')}
        </nav>
        <div class="wb-counter">
          <span>已结案 <strong>${doneCount}/4</strong></span>
          ${doneCount === C.claims.length ? `<button type="button" class="wb-jump-graph" data-action="go-graph">拼知识图谱 →</button>` : ''}
        </div>
      </div>

      <div class="wb-grid">
        <section class="xray-column" aria-label="青铜照妖鉴透视展牌">
          <div class="xray-stage ${showingFilm ? 'is-pinned' : ''} ${rec.xrayPinned && claimFrontView ? 'is-front-view' : ''}" id="xrayStage" data-claim-id="${claim.id}">
            <div class="xray-surface">
              <div class="xray-surface-meta">
                <span class="claim-source">${esc(claim.source)}</span>
                <span class="xray-tag-hint">${rec.xrayPinned ? '已显影' : '拖镜照影'}</span>
              </div>
              <h3>${esc(claim.title)}</h3>
              <blockquote class="xray-quote">「${esc(claim.quote)}」</blockquote>
            </div>
            <div class="xray-reveal" id="xrayReveal" aria-hidden="${!showingFilm}">
              <div class="xray-reveal-inner">
                <div class="xray-reveal-eyebrow">${esc(claim.xrayTitle)}</div>
                <p class="xray-reveal-text">${esc(claim.xrayText)}</p>
                <div class="xray-reveal-tags">${claim.xrayTags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
              </div>
            </div>
            <div class="bronze-mirror-actor ${rec.xrayPinned ? 'is-parked' : ''}" id="mirrorActor" role="slider" tabindex="0" aria-label="拖动青铜照妖鉴透视底层证据" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(mirrorPos.x * 100)}">
              <img src="assets/bronze-mirror.png" alt="青铜照妖鉴" draggable="false">
            </div>
            <div class="mirror-lens-ring ${rec.xrayPinned ? 'is-hidden' : ''}" id="mirrorLensRing" aria-hidden="true"></div>
          </div>

          <div class="xray-controls">
            ${!rec.xrayPinned
              ? `<button type="button" class="secondary" data-action="sweep-mirror">移镜照影</button>
                 <button type="button" class="primary compact-primary" data-action="pin-xray">定影显证</button>`
              : `<span class="xray-pinned-badge">✓ 底片已显影</span>
                 <button type="button" class="secondary" data-action="toggle-front">${claimFrontView ? '切回看底片' : '翻回看宣传语'}</button>`}
          </div>
        </section>

        <section class="inquiry-column case-paper" aria-label="三阶追问宣纸卡">
          <div class="inquiry-head">
            <h3>${esc(claim.title)}${rec.done ? ` <span class="done-seal-chip">${esc(rec.seal)}</span>` : ''}</h3>
          </div>
          <div class="step-tabs" role="tablist" aria-label="三阶追问步骤">
            <button type="button" role="tab" class="tab" data-claim-step="1" aria-selected="${step === 1}">一阶 · 追依据 ${rec.step1.trim() ? '✓' : ''}</button>
            <button type="button" role="tab" class="tab" data-claim-step="2" aria-selected="${step === 2}">二阶 · 追边界 ${rec.step2.trim() ? '✓' : ''}</button>
            <button type="button" role="tab" class="tab" data-claim-step="3" aria-selected="${step === 3}">三阶 · 来源与盖印 ${rec.seal ? '✓' : ''}</button>
          </div>
          ${stepBody}
        </section>
      </div>`;
  }

  /* ======== Real-time Mirror Clip-Path Geometry Sync ======== */
  function updateMirrorLens() {
    const stage = main.querySelector('#xrayStage');
    const actor = main.querySelector('#mirrorActor');
    const reveal = main.querySelector('#xrayReveal');
    const ring = main.querySelector('#mirrorLensRing');
    if (!stage || !actor || !reveal || !ring) return;
    const claim = C.claims.find(c => c.id === stage.dataset.claimId);
    const pinned = !!s.claims[claim?.id]?.xrayPinned;

    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    if (!sw || !sh) return;

    const mirrorW = Math.min(238, Math.max(146, sw * 0.37));
    const mirrorH = mirrorW * (1312 / 1199);
    const offsetX = mirrorW * 0.432;
    const offsetY = mirrorH * 0.320;
    const glassR = mirrorW * 0.206;

    const gx = Math.max(glassR * 0.5, Math.min(sw - glassR * 0.5, mirrorPos.x * sw));
    const gy = Math.max(glassR * 0.5, Math.min(sh - glassR * 0.5, mirrorPos.y * sh));

    actor.style.width = mirrorW + 'px';
    actor.style.height = mirrorH + 'px';

    if (pinned) {
      actor.style.left = (sw - mirrorW * 0.46) + 'px';
      actor.style.top = (sh - mirrorH * 0.42) + 'px';
      const clip = claimFrontView ? 'circle(0px at 50% 50%)' : 'circle(150% at 50% 50%)';
      reveal.style.clipPath = clip;
      reveal.style.webkitClipPath = clip;
      ring.classList.add('is-hidden');
    } else {
      actor.style.left = (gx - offsetX) + 'px';
      actor.style.top = (gy - offsetY) + 'px';
      const clip = `circle(${Math.round(glassR)}px at ${Math.round(gx)}px ${Math.round(gy)}px)`;
      reveal.style.clipPath = clip;
      reveal.style.webkitClipPath = clip;
      ring.classList.remove('is-hidden');
      ring.style.width = (glassR * 2) + 'px';
      ring.style.height = (glassR * 2) + 'px';
      ring.style.left = (gx - glassR) + 'px';
      ring.style.top = (gy - glassR) + 'px';
    }
    actor.setAttribute('aria-valuenow', String(Math.round(mirrorPos.x * 100)));
  }

  /* ======== Radial Mind-Map SVG Generator (3-Tier Horizontal Radial Layout) ======== */
  function buildGraphSvg(data = s, { preview = false } = {}) {
    const cards = C.claims.filter(c => data.claims[c.id]?.done).map(c => {
      const rec = data.claims[c.id];
      return {
        id: 'card-' + c.id,
        title: c.title,
        badge: rec.seal || '已结案',
        sub: (rec.step1 || rec.step2 || c.xrayText || '').slice(0, 22)
      };
    });
    const byBranch = Object.fromEntries(C.graphBranches.map(b => [b.id, []]));
    for (const card of cards) {
      const b = data.graphPlacements?.[card.id];
      if (b && byBranch[b]) byBranch[b].push({ ...card, isCustom: false });
    }
    for (const cn of (data.customNodes || [])) {
      if (byBranch[cn.branchId]) {
        byBranch[cn.branchId].push({
          id: cn.id,
          title: cn.title,
          badge: '自建',
          sub: (cn.note || '个人补充观察').slice(0, 22),
          isCustom: true
        });
      }
    }

    const totalNodes = Object.values(byBranch).reduce((acc, arr) => acc + arr.length, 0);
    const leftTopCount = Math.max(1, byBranch.claim.length);
    const leftBotCount = Math.max(1, byBranch.boundary.length);
    const rightTopCount = Math.max(1, byBranch.evidence.length);
    const rightBotCount = Math.max(1, byBranch.inquiry.length);

    const leafH = 58;
    const leafGap = 14;
    const bandTopH = Math.max(preview ? 210 : 184, Math.max(leftTopCount, rightTopCount) * (leafH + leafGap) + 38);
    const bandBotH = Math.max(preview ? 210 : 184, Math.max(leftBotCount, rightBotCount) * (leafH + leafGap) + 38);

    const headerH = preview ? 46 : 86;
    const footerH = preview ? 22 : 98;
    const bodyTop = headerH + 16;
    const topCenterY = bodyTop + bandTopH / 2;
    const botCenterY = bodyTop + bandTopH + 24 + bandBotH / 2;
    const hubY = (topCenterY + botCenterY) / 2;
    const svgW = 1240;
    const hubX = svgW / 2;
    const svgH = Math.round(bodyTop + bandTopH + 24 + bandBotH + footerH);

    const branches = [
      { id: 'claim', x: 392, y: topCenterY, side: 'left', accent: '#e7c68c', label: '宣传宣称' },
      { id: 'boundary', x: 392, y: botCenterY, side: 'left', accent: '#df8c6c', label: '风险与 ODD 边界' },
      { id: 'evidence', x: 848, y: topCenterY, side: 'right', accent: '#7bc7b7', label: '实测与手册证据' },
      { id: 'inquiry', x: 848, y: botCenterY, side: 'right', accent: '#b8a5e0', label: '三阶追问与待查' }
    ];

    const hubW = 204;
    const hubH = 92;
    const pillW = 178;
    const pillH = 42;
    const leafW = 248;

    let wires = '';
    let nodes = '';

    for (const br of branches) {
      const isLeft = br.side === 'left';
      const hubAnchorX = isLeft ? hubX - hubW / 2 : hubX + hubW / 2;
      const pillInnerX = isLeft ? br.x + pillW / 2 : br.x - pillW / 2;
      const pillOuterX = isLeft ? br.x - pillW / 2 : br.x + pillW / 2;
      const midX = (hubAnchorX + pillInnerX) / 2;

      wires += `<path d="M ${hubAnchorX} ${hubY} C ${midX} ${hubY}, ${midX} ${br.y}, ${pillInnerX} ${br.y}" fill="none" stroke="${br.accent}" stroke-width="2.6" stroke-opacity="0.86"/>`;
      wires += `<circle cx="${hubAnchorX}" cy="${hubY}" r="4" fill="${br.accent}"/><circle cx="${pillInnerX}" cy="${br.y}" r="4.5" fill="${br.accent}"/>`;

      const px = br.x - pillW / 2;
      const py = br.y - pillH / 2;
      nodes += `<g>
        <rect x="${px}" y="${py}" width="${pillW}" height="${pillH}" rx="21" fill="#0d2428" stroke="${br.accent}" stroke-width="1.8"/>
        <circle cx="${px + 18}" cy="${br.y}" r="4.5" fill="${br.accent}"/>
        <text x="${br.x + 6}" y="${br.y + 6}" text-anchor="middle" fill="${br.accent}" font-size="16" font-weight="700">${esc(br.label)}</text>
      </g>`;

      const list = byBranch[br.id];
      if (!list.length) {
        const lx = isLeft ? 24 : svgW - 24 - leafW;
        const ly = br.y - 22;
        const leafAnchorX = isLeft ? lx + leafW : lx;
        const lmx = (pillOuterX + leafAnchorX) / 2;
        wires += `<path d="M ${pillOuterX} ${br.y} C ${lmx} ${br.y}, ${lmx} ${br.y}, ${leafAnchorX} ${br.y}" fill="none" stroke="${br.accent}" stroke-width="1.2" stroke-opacity="0.34" stroke-dasharray="4 4"/>`;
        nodes += `<rect x="${lx}" y="${ly}" width="${leafW}" height="44" rx="10" fill="#08181c" stroke="#475c5d" stroke-dasharray="4 4"/>
          <text x="${lx + leafW / 2}" y="${ly + 27}" text-anchor="middle" fill="#889993" font-size="13">暂未挂入节点</text>`;
      } else {
        const totalH = list.length * leafH + (list.length - 1) * leafGap;
        const startY = br.y - totalH / 2;
        list.forEach((item, idx) => {
          const lx = isLeft ? 24 : svgW - 24 - leafW;
          const ly = startY + idx * (leafH + leafGap);
          const leafMidY = ly + leafH / 2;
          const leafAnchorX = isLeft ? lx + leafW : lx;
          const lmx = (pillOuterX + leafAnchorX) / 2;

          wires += `<path d="M ${pillOuterX} ${br.y} C ${lmx} ${br.y}, ${lmx} ${leafMidY}, ${leafAnchorX} ${leafMidY}" fill="none" stroke="${br.accent}" stroke-width="1.6" stroke-opacity="0.68"/>`;
          wires += `<circle cx="${leafAnchorX}" cy="${leafMidY}" r="3.2" fill="${br.accent}"/>`;

          nodes += `<g>
            <rect x="${lx}" y="${ly}" width="${leafW}" height="${leafH}" rx="10" fill="${item.isCustom ? '#141a2b' : '#0b2024'}" stroke="${br.accent}" stroke-opacity="0.72" stroke-width="1.3"/>
            <rect x="${isLeft ? lx + leafW - 4 : lx}" y="${ly + 6}" width="4" height="${leafH - 12}" rx="2" fill="${br.accent}"/>
            <text x="${lx + 12}" y="${ly + 23}" fill="#ffedc3" font-size="14.5" font-weight="700">${esc(item.title.slice(0, 11))}</text>
            <rect x="${lx + leafW - 70}" y="${ly + 9}" width="58" height="19" rx="9" fill="#231912" stroke="${br.accent}" stroke-opacity="0.72"/>
            <text x="${lx + leafW - 41}" y="${ly + 22}" text-anchor="middle" fill="${br.accent}" font-size="10.5">${esc(item.badge)}</text>
            <text x="${lx + 12}" y="${ly + 45}" fill="#c8c5b4" font-size="11.5">${esc(item.sub.slice(0, 18))}</text>
          </g>`;
        });
      }
    }

    nodes += `<g>
      <rect x="${hubX - hubW / 2}" y="${hubY - hubH / 2}" width="${hubW}" height="${hubH}" rx="18" fill="url(#hubGrad)" stroke="#f0d295" stroke-width="2.2"/>
      <rect x="${hubX - hubW / 2 + 7}" y="${hubY - hubH / 2 + 7}" width="${hubW - 14}" height="${hubH - 14}" rx="12" fill="none" stroke="#c9a25e" stroke-opacity="0.4" stroke-dasharray="4 4"/>
      <text x="${hubX}" y="${hubY - 6}" text-anchor="middle" fill="#fff2d2" font-size="21" font-weight="700">智驾主动安全</text>
      <text x="${hubX}" y="${hubY + 22}" text-anchor="middle" fill="#e7c68c" font-size="17" font-weight="700">边界核查图谱</text>
    </g>`;

    const conclText = String(data.conclusion || '').trim();
    const footerBlock = preview ? '' : `<g>
      <rect x="44" y="${svgH - 82}" width="${svgW - 88}" height="52" rx="10" fill="#0b1d20" stroke="#c9a25e" stroke-opacity="0.45"/>
      <text x="64" y="${svgH - 51}" fill="#efe6d2" font-size="14.5">个人核查结论：${esc((conclText || '已完成四条宣传语照妖追问与个人图谱整理').slice(0, 74))}</text>
    </g>`;

    const headerBlock = preview
      ? `<text x="44" y="34" fill="#e7c68c" font-size="15" font-weight="700">辐射状个人知识图谱 · 已挂 ${totalNodes} 个节点</text>`
      : `<text x="44" y="54" fill="#ffedc3" font-size="26" font-weight="700">智行合一 · 个人辐射状知识图谱</text>
         <text x="44" y="80" fill="#b7b4a2" font-size="13.5">${esc(host.owner().name)} · 教学演示样本 · ${esc(C.version)}</text>
         <text x="${svgW - 44}" y="62" text-anchor="end" fill="#e7c68c" font-size="14">已挂节点：${totalNodes} 个</text>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="智行合一个人知识图谱">
      <defs>
        <radialGradient id="bgGlow" cx="50%" cy="48%" r="58%">
          <stop offset="0%" stop-color="#122e33"/>
          <stop offset="100%" stop-color="#061316"/>
        </radialGradient>
        <linearGradient id="hubGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#22383b"/>
          <stop offset="100%" stop-color="#0b1a1e"/>
        </linearGradient>
      </defs>
      <rect width="${svgW}" height="${svgH}" fill="url(#bgGlow)"/>
      <rect x="14" y="14" width="${svgW - 28}" height="${svgH - 28}" rx="12" fill="none" stroke="#c9a25e" stroke-opacity="0.34" stroke-width="1.2"/>
      <g font-family="Songti SC, Noto Serif SC, PingFang SC, serif">
        ${headerBlock}
        ${wires}
        ${nodes}
        ${footerBlock}
      </g>
    </svg>`;
  }

  /* ======== Scene 3: 三 · 拼知识图谱 (Light Radial Mind-Map + Compact Right Panel, Zero Scroll) ======== */
  function renderGraphScene() {
    const locked = !!s.submission;
    const poolCards = getPoolCards();
    const unplaced = poolCards.filter(c => !s.graphPlacements[c.id]);
    const totalMounted = mountedNodesCount();
    const readyNext = totalMounted >= 4;

    const byBranch = Object.fromEntries(C.graphBranches.map(b => [b.id, []]));
    for (const card of poolCards) {
      const b = s.graphPlacements[card.id];
      if (b && byBranch[b]) byBranch[b].push({ ...card, isCustom: false });
    }
    for (const cn of s.customNodes) {
      if (byBranch[cn.branchId]) byBranch[cn.branchId].push({ ...cn, isCustom: true });
    }

    const renderBranchRow = (br) => {
      const items = byBranch[br.id];
      const accepting = selectedCardId && !locked;
      const leavesHtml = items.length
        ? items.map(item => {
            const fullTip = item.isCustom
              ? `自建节点：${item.title}${item.note ? '｜' + item.note : ''}`
              : `${item.title}（${item.seal}）\n底片：${item.xray}\n追问：${item.step1 || item.step2}`;
            return `<div class="kg-leaf-node ${item.isCustom ? 'is-custom' : ''}" draggable="${!locked && !item.isCustom}" data-mounted-id="${esc(item.id)}" data-leaf-branch="${br.id}" title="${esc(fullTip)}">
              <div class="kg-leaf-top">
                <strong class="kg-leaf-title">${esc(item.title)}</strong>
                ${!locked ? `<button type="button" class="kg-leaf-remove" data-remove-node="${esc(item.id)}" data-remove-custom="${item.isCustom ? '1' : '0'}" aria-label="撤回 ${esc(item.title)}">×</button>` : ''}
              </div>
              <div class="kg-leaf-meta">
                <span class="kg-leaf-tag">${item.isCustom ? '自建节点' : esc(item.seal)}</span>
              </div>
              <div class="kg-leaf-popover" role="tooltip">
                <strong>${esc(item.title)}</strong>
                <p>${esc(item.isCustom ? (item.note || '个人补充节点') : item.xray)}</p>
                ${!item.isCustom && (item.step1 || item.step2) ? `<small>追问：${esc(item.step1 || item.step2)}</small>` : ''}
              </div>
            </div>`;
          }).join('')
        : `<div class="kg-leaf-ghost ${accepting ? 'is-accepting' : ''}" data-branch-target="${br.id}">${accepting ? '点此挂入 +' : '拖入或点选挂卡'}</div>`;

      const pillHtml = `<button type="button" class="kg-branch-pill ${accepting ? 'is-accepting' : ''}" data-branch-target="${br.id}" data-branch-pill="${br.id}" aria-label="${esc(br.label)}，已挂 ${items.length} 个节点">
        <span class="kg-pill-dot"></span>
        <span class="kg-pill-text">${esc(br.label)}</span>
        <span class="kg-pill-count">${items.length}</span>
      </button>`;

      return `<div class="kg-branch-row is-${br.side}" data-branch-zone="${br.id}" style="--branch-accent:${br.accent}">
        ${br.side === 'left'
          ? `<div class="kg-leaves">${leavesHtml}</div>${pillHtml}`
          : `${pillHtml}<div class="kg-leaves">${leavesHtml}</div>`}
      </div>`;
    };

    const brMap = Object.fromEntries(C.graphBranches.map(b => [b.id, b]));

    return `
      <div class="scene-head-bar">
        <div class="scene-head-left">
          <span class="eyebrow">三 · 拼知识图谱</span>
          <span class="head-sep">·</span>
          <span class="head-sub">拖卡或点选分支胶囊，将四证与个人补充连成辐射脑图</span>
        </div>
        <span class="head-stat ${readyNext ? 'is-ready' : ''}">已挂节点 <strong>${totalMounted}</strong> 个（需 ≥ 4）</span>
      </div>

      <div class="kg-workspace">
        <section class="kg-canvas" aria-label="辐射状思维导图画布">
          <div class="kg-board" id="kgBoard">
            <svg class="kg-wires" id="kgWires" aria-hidden="true"></svg>
            <div class="kg-wing kg-wing-left">
              ${renderBranchRow(brMap.claim)}
              ${renderBranchRow(brMap.boundary)}
            </div>
            <div class="kg-center">
              <div class="kg-hub" id="kgHub">
                <span class="kg-hub-kicker">核心主题</span>
                <h3>智驾主动安全<br>边界核查</h3>
              </div>
            </div>
            <div class="kg-wing kg-wing-right">
              ${renderBranchRow(brMap.evidence)}
              ${renderBranchRow(brMap.inquiry)}
            </div>
          </div>
        </section>

        <aside class="kg-side-panel" aria-label="待拼知识卡与导出操作">
          <div class="kg-side-pool">
            <div class="kg-side-head">
              <h3>待拼知识卡 <span>(${unplaced.length}/${poolCards.length})</span></h3>
              <p class="meta">${selectedCardId ? '已选中卡片 · 点左侧分支胶囊挂入' : '拖拽至左侧分支，或点选卡片挂入'}</p>
            </div>
            <div class="kg-pool-list">
              ${unplaced.length ? unplaced.map(card => `
                <article class="kg-pool-card ${selectedCardId === card.id ? 'is-selected' : ''}" draggable="${!locked}" data-pool-card="${card.id}" tabindex="0">
                  <div class="kg-pool-card-head">
                    <strong>${esc(card.title)}</strong>
                    <span class="kg-leaf-tag">${esc(card.seal)}</span>
                  </div>
                  <p class="kg-pool-summary">${esc(card.xray)}</p>
                  ${selectedCardId === card.id && !locked ? `<div class="kg-quick-assign">
                    ${C.graphBranches.map(b => `<button type="button" data-quick-branch="${b.id}" data-quick-card="${card.id}">${esc(b.label)}</button>`).join('')}
                  </div>` : ''}
                </article>`).join('') : `<div class="kg-pool-done">四张证据卡均已入图！可继续撤回换枝，或添加个人节点。</div>`}
            </div>
          </div>

          <div class="kg-side-custom">
            ${!locked ? `<button type="button" class="kg-add-toggle" data-action="toggle-custom">${customFormOpen ? '− 收起添加节点' : '+ 添加个人节点'}</button>` : ''}
            ${customFormOpen && !locked ? `
              <div class="custom-node-form">
                <div class="custom-row">
                  <select data-custom-input="branch" aria-label="挂入分支">
                    ${C.graphBranches.map(b => `<option value="${b.id}" ${customBranch === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                  </select>
                  <input type="text" data-custom-input="title" value="${esc(customTitle)}" placeholder="节点标题（如：雨夜雷达衰减）">
                </div>
                <div class="custom-row-2">
                  <input type="text" data-custom-input="note" value="${esc(customNote)}" placeholder="简短说明（选填）">
                  ${btn('add-custom-node', '添入', 'primary compact-primary')}
                </div>
              </div>` : ''}
          </div>

          <div class="kg-side-foot">
            ${btn('download-svg', '下载图谱 SVG', 'secondary kg-svg-btn')}
            ${btn('go-submit', readyNext ? '图谱已成 · 前往自评呈卷 →' : `尚缺 ${4 - totalMounted} 个节点`, 'btnScrollOrder kg-next-btn')}
          </div>
        </aside>
      </div>`;
  }

  function drawGraphWires() {
    const board = main.querySelector('#kgBoard');
    const svg = main.querySelector('#kgWires');
    const hub = main.querySelector('#kgHub');
    if (!board || !svg || !hub) return;

    const br = board.getBoundingClientRect();
    const w = board.clientWidth;
    const h = board.clientHeight;
    if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));

    const rel = el => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left - br.left,
        right: r.right - br.left,
        top: r.top - br.top,
        bottom: r.bottom - br.top,
        cx: r.left - br.left + r.width / 2,
        cy: r.top - br.top + r.height / 2
      };
    };

    const hc = rel(hub);
    let paths = '';

    board.querySelectorAll('.kg-branch-row').forEach(row => {
      const branchId = row.dataset.branchZone;
      const cfg = C.graphBranches.find(b => b.id === branchId);
      const accent = cfg?.accent || '#e7c68c';
      const pill = row.querySelector('.kg-branch-pill');
      if (!pill) return;
      const p = rel(pill);
      const isHorizontal = Math.abs(p.cx - hc.cx) > 70;

      if (isHorizontal) {
        const isLeft = p.cx < hc.cx;
        const x1 = isLeft ? hc.left : hc.right;
        const y1 = hc.cy;
        const x2 = isLeft ? p.right : p.left;
        const y2 = p.cy;
        const mx = (x1 + x2) / 2;
        paths += `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-opacity="0.82"/>`;
        paths += `<circle cx="${x1}" cy="${y1}" r="3.5" fill="${accent}"/><circle cx="${x2}" cy="${y2}" r="4" fill="${accent}"/>`;

        const leaves = row.querySelectorAll('.kg-leaf-node, .kg-leaf-ghost');
        leaves.forEach(leaf => {
          const lf = rel(leaf);
          const isGhost = leaf.classList.contains('kg-leaf-ghost');
          const sx = isLeft ? p.left : p.right;
          const sy = p.cy;
          const tx = isLeft ? lf.right : lf.left;
          const ty = lf.cy;
          const lmx = (sx + tx) / 2;
          paths += `<path d="M ${sx} ${sy} C ${lmx} ${sy}, ${lmx} ${ty}, ${tx} ${ty}" fill="none" stroke="${accent}" stroke-width="${isGhost ? 1.2 : 1.6}" stroke-opacity="${isGhost ? 0.32 : 0.66}" ${isGhost ? 'stroke-dasharray="4 4"' : ''}/>`;
          if (!isGhost) paths += `<circle cx="${tx}" cy="${ty}" r="2.8" fill="${accent}"/>`;
        });
      } else {
        const x1 = hc.cx;
        const y1 = p.cy < hc.cy ? hc.top : hc.bottom;
        const x2 = p.cx;
        const y2 = p.cy < hc.cy ? p.bottom : p.top;
        const my = (y1 + y2) / 2;
        paths += `<path d="M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}" fill="none" stroke="${accent}" stroke-width="1.8" stroke-opacity="0.62"/>`;
      }
    });

    svg.innerHTML = paths;
  }

  /* ======== Scene 4: 四 · 个人总结与自评呈卷 (Dedicated Single Screen, Zero Scroll) ======== */
  function renderSubmitScene() {
    const locked = !!s.submission;
    const totalMounted = mountedNodesCount();
    const svgPreview = buildGraphSvg(s, { preview: true });

    return `
      <div class="scene-head-bar">
        <div class="scene-head-left">
          <span class="eyebrow">四 · 个人总结与自评呈卷</span>
          <span class="head-sep">·</span>
          <span class="head-sub">复核个人知识图谱，填写核查结论与自评（20%）后钤印呈卷</span>
        </div>
        <span class="head-stat is-ready">已挂节点 <strong>${totalMounted}</strong> 个</span>
      </div>

      <div class="submit-grid">
        <section class="submit-preview-col" aria-label="个人知识图谱缩略预览">
          <div class="submit-preview-head">
            <h3>个人知识图谱</h3>
            <span class="meta">实时同步自三幕画布</span>
          </div>
          <div class="submit-svg-box">${svgPreview}</div>
          <div class="submit-preview-foot">
            <div class="submit-seals-row" aria-label="四条宣传语盖印一览">
              ${C.claims.map(c => {
                const seal = s.claims[c.id]?.seal || '未印';
                return `<span class="mini-seal-pill"><b>${esc(c.shortTitle)}</b><em>${esc(seal)}</em></span>`;
              }).join('')}
            </div>
            <div class="submit-preview-acts">
              ${!locked ? btn('back-graph', '← 返回微调图谱', 'secondary') : ''}
              ${btn('download-svg', '下载图谱 SVG', 'secondary')}
            </div>
          </div>
        </section>

        <section class="submit-desk-col" aria-label="个人总结、自评与钤印呈卷案台">
          <div class="desk-block">
            <div class="desk-block-head">
              <h3>1 · 个人核查结论</h3>
            </div>
            <textarea class="desk-area" rows="4" data-field="conclusion" placeholder="综合四条宣传语的照妖底片、ODD 边界局限与待查协议，写下你的审计结论…" ${locked ? 'readonly' : ''}>${esc(s.conclusion)}</textarea>
          </div>

          <div class="desk-block">
            <div class="desk-block-head">
              <h3>2 · 自评与反思</h3>
              <span class="self-eval-badge">自评 20% · 随呈卷锁定</span>
            </div>
            <div class="self-checks-row" role="group" aria-label="自评核对维度">
              ${C.selfCheckItems.map(item => `
                <label class="self-check-chip ${s.selfChecks[item.id] ? 'is-checked' : ''}">
                  <input type="checkbox" data-self-check="${item.id}" ${s.selfChecks[item.id] ? 'checked' : ''} ${locked ? 'disabled' : ''}>
                  <span>${esc(item.label)}</span>
                </label>`).join('')}
            </div>
            <textarea class="desk-area is-reflect" rows="3" data-field="reflection" placeholder="复盘你在照妖追问、边界辨析与图谱梳理中的收获与仍待补强之处…" ${locked ? 'readonly' : ''}>${esc(s.reflection)}</textarea>
          </div>

          <div class="desk-submit-block">
            ${btn('submit', locked ? '查看终幕回顾 →' : '钤印正式呈卷 →', 'btnScrollOrder report-submit-btn')}
            <p class="desk-note">双师 60% 与 AI 20% 呈卷后待评 · 只检完整性不以对错阻断</p>
          </div>
        </section>
      </div>`;
  }

  /* ======== Scene 5: 终 · 辨伪归真 ======== */
  function renderCompareTab() {
    const snap = s.submission?.answers;
    if (!snap) return '';
    const quizRows = C.thresholdQuestions.map((q, i) => {
      const pickedIdx = Number(snap.quiz[i]);
      const pickedText = q.options[pickedIdx] ?? '未作答';
      const refText = q.options[q.answer];
      const matched = pickedIdx === q.answer;
      return `<section class="review-row">
        <div>
          <h3>门槛第 ${i + 1} 题（${esc(q.dim)}）· 我的原答</h3>
          <p class="review-q">${esc(q.title)}</p>
          <div class="answer">${esc(pickedText)} <span class="match-tag ${matched ? 'is-ok' : 'is-diff'}">${matched ? '与参考一致' : '可对照参考复盘'}</span></div>
        </div>
        <div>
          <h3>参考答案与解析</h3>
          <p><strong>参考选项：</strong>${esc(refText)}</p>
          <p>${esc(q.refAnalysis)}</p>
        </div>
      </section>`;
    }).join('');

    const claimRows = C.claims.map((c, idx) => {
      const rec = snap.claims?.[c.id] || {};
      const matched = rec.seal === c.refSeal;
      return `<section class="review-row">
        <div>
          <h3>宣传语 ${['壹', '贰', '叁', '肆'][idx]} · ${esc(c.title)} · 我的原答</h3>
          <p class="review-q">「${esc(c.quote)}」</p>
          <div class="answer"><strong>我的盖印：</strong>${esc(rec.seal || '未盖印')} <span class="match-tag ${matched ? 'is-ok' : 'is-diff'}">${matched ? '与参考一致' : '多元视角复盘'}</span>
<strong>一阶追依据：</strong>${esc(rec.step1 || '—')}
<strong>二阶追边界：</strong>${esc(rec.step2 || '—')}${rec.step3Source ? `\n<strong>三阶出处记：</strong>${esc(rec.step3Source)}` : ''}</div>
        </div>
        <div>
          <h3>照妖底片与参考解析</h3>
          <p><strong>参考印章：</strong>${esc(c.refSeal)}</p>
          <p><strong>照妖底片：</strong>${esc(c.xrayText)}</p>
          <p>${esc(c.refAnalysis)}</p>
        </div>
      </section>`;
    }).join('');

    return `<div class="review-section-title">一 · ADAS 门槛资质（4 题原答 vs 参考解析）</div>${quizRows}
      <div class="review-section-title">二 · 四条宣传语三阶追问与盖印（原答 vs 参考解析）</div>${claimRows}`;
  }

  function renderEndScene() {
    if (!s.submission) return '';
    const snap = s.submission.answers;
    const aiRounds = (s.aiChat || []).filter(m => m.role === 'user').length;
    const checkedLabels = C.selfCheckItems.filter(it => snap.selfChecks?.[it.id]).map(it => it.label);

    const tabContent = reviewTab === 'compare'
      ? renderCompareTab()
      : reviewTab === 'graph'
        ? `<div class="end-graph-wrap">
            <div class="end-svg-frame">${s.submission.diagram}</div>
            <div class="end-graph-notes">
              <div>
                <h3>个人核查结论 · 已封存</h3>
                <div class="answer">${esc(snap.conclusion)}</div>
              </div>
              <div>
                <h3>自评反思（20%）· 已锁定</h3>
                ${checkedLabels.length ? `<p class="meta" style="margin:0 0 6px;">自评勾选：${esc(checkedLabels.join(' · '))}</p>` : ''}
                <div class="answer">${esc(snap.reflection)}</div>
              </div>
            </div>
            <div class="action-row">${btn('download-svg', '下载封存知识图谱 SVG', 'secondary')}</div>
          </div>`
        : `<div class="trace-panel">
            <div class="trace-grid">
              <div class="trace-card"><span>门槛资质状态</span><strong>${s.qualPassed ? '已通过 · 法器与老猴子启封' : '未达启封门槛 · 独立核查通关'}</strong></div>
              <div class="trace-card"><span>老猴子思辨互动</span><strong>${aiRounds} 轮（教学演示离线网关）</strong></div>
              <div class="trace-card"><span>三主体评阅状态</span><strong>自评 20% 已封存 · 双师 60% 待评 · AI 20% 待评（未生成总分）</strong></div>
              <div class="trace-card"><span>正式呈卷时间</span><strong>${esc(new Date(s.submission.at).toLocaleString('zh-CN'))}</strong></div>
            </div>
            <div class="trace-log">
              <h3>过程修习留痕</h3>
              <p>${s.log.map(item => esc(`${new Date(item.at).toLocaleTimeString('zh-CN')} · ${item.event}`)).join('<br>')}</p>
            </div>
          </div>`;

    return `<div class="eyebrow">终 · 辨伪归真</div>
      <h2>镜明心定</h2>
      <p class="lead">你已完成卷三个人核查与知识图谱呈卷。现统一展开门槛原答、四条宣传语三阶追问对照与封存图谱。</p>
      <div class="root-award">
        <img src="../assets/root_03_nose.png" alt="根器鼻嗅爱">
        <div>
          <h3>根器 · 鼻嗅爱</h3>
          <p class="meta">个人成果已钤印呈卷 · 卷四《把脉通衢》已解锁${host.isPreview() ? '（仅教师备课预览隔离存档）' : ''}</p>
        </div>
      </div>
      <div class="tabs review-tabs" role="tablist" aria-label="终幕回顾页签">
        ${[['compare', '原答与参考'], ['graph', '个人知识图谱'], ['trace', '修习留痕']].map(([id, name]) =>
          `<button type="button" role="tab" class="tab" data-review="${id}" aria-selected="${reviewTab === id}">${name}</button>`).join('')}
      </div>
      ${tabContent}
      <div class="action-row end-actions">
        ${btn('next', '启程卷四 · 把脉通衢 →', 'btnScrollOrder')}
        ${btn('home', '返回六境首页', 'secondary')}
        ${btn('export', '导出完整个人卷宗', 'secondary')}
        ${btn('restart-now', '重开本关', 'secondary')}
      </div>
      <p class="pending">本章使用虚构教学演示样本，参考解析仅作课程辨析示范，不作为真实车型性能、法规条文或事故责任依据。</p>`;
  }

  /* ======== Floating In-Game Old Monkey Bot + Right-Side AI Drawer ======== */
  function renderMonkeyDock(aiState = host.ai?.getState()) {
    if (!monkeyDock || !aiState) return;
    const unlocked = !!aiState.unlocked;
    if (!unlocked) monkeyOpen = false;
    const ctxLine = aiState.context.claimTitle
      ? `当前感知：${aiState.context.sceneLabel} · 正在看「${aiState.context.claimTitle}」`
      : `当前感知：${aiState.context.sceneLabel}`;
    const welcome = aiState.messages.length ? '' : `<div class="md-msg is-assistant"><span class="md-who">老猴子 · 思辨推演</span>门槛已过，法器同启！不用离开当前画面，遇到拿不准的宣传语、ODD 边界或知识图谱分类，随时点我聊两句——我只给查证方向，绝不提前泄题落印。</div>`;
    const listHtml = aiState.messages.map(m => `<div class="md-msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}"><span class="md-who">${m.role === 'user' ? `天命人 · ${esc(m.source || '右侧老猴子')}` : '老猴子 · 思辨推演'}</span>${esc(m.text)}</div>`).join('');

    monkeyDock.classList.toggle('is-open', monkeyOpen && unlocked);
    monkeyDock.classList.toggle('is-unlocked', unlocked);
    monkeyDock.innerHTML = `
      <button type="button" class="monkey-fab ${unlocked ? 'is-unlocked' : 'is-locked'}" data-monkey="toggle" aria-expanded="${monkeyOpen && unlocked}" aria-label="${unlocked ? '呼出老猴子思辨对话' : '老猴子尚未启封，须通过门槛资质'}">
        <span class="monkey-fab-ring">
          <img src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子头像">
          ${unlocked ? '<span class="monkey-fab-dot" aria-hidden="true"></span>' : '<span class="monkey-fab-lock" aria-hidden="true">锁</span>'}
        </span>
        <span class="monkey-fab-label">${unlocked ? '老猴子' : '未启封'}</span>
      </button>
      <section class="monkey-drawer ${monkeyOpen && unlocked ? 'is-open' : ''}" role="dialog" aria-label="老猴子思辨推演右侧抽屉" aria-hidden="${!(monkeyOpen && unlocked)}">
        <header class="md-head">
          <img class="md-avatar" src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子">
          <div class="md-head-info">
            <div class="md-title">老猴子 · 思辨推演</div>
            <div class="md-sub">与行囊「法器」实时共享会话 · 已用 ${aiState.quotaUsed}/${aiState.quotaMax}</div>
          </div>
          <button type="button" class="md-close" data-monkey="close" aria-label="收起老猴子对话">关闭 ✕</button>
        </header>
        <div class="md-ctx">${esc(ctxLine)}</div>
        <div class="md-log" id="mdLog" role="log" aria-live="polite">${welcome}${listHtml}</div>
        <div class="md-chips">
          ${aiState.quickPrompts.map((p, i) => `<button type="button" class="md-chip" data-monkey-chip="${i}">${esc(p)}</button>`).join('')}
        </div>
        <form class="md-form" id="mdForm">
          <textarea class="md-input" id="mdInput" rows="2" placeholder="边看题目边向老猴子发问…（Enter 发送）">${esc(monkeyDraft)}</textarea>
          <button type="submit" class="md-send" ${aiState.quotaUsed >= aiState.quotaMax ? 'disabled' : ''}>发问</button>
        </form>
        <div class="md-foot">${esc(aiState.gatewayLabel)}</div>
      </section>`;

    const log = monkeyDock.querySelector('#mdLog');
    if (log) log.scrollTop = log.scrollHeight;
  }

  /* ======== Main Render ======== */
  function render() {
    if (wireResizeObserver) { wireResizeObserver.disconnect(); wireResizeObserver = null; }
    document.body.className = `scene-${s.scene} ${s.scene === 0 ? 'opening' : ''}`;
    document.documentElement.classList.toggle('paused', paused);
    main.classList.toggle('msCanvas', s.scene === 5);

    const renderers = [
      renderOpening,
      renderThreshold,
      renderClaimsScene,
      renderGraphScene,
      renderSubmitScene,
      renderEndScene
    ];
    main.innerHTML = renderers[s.scene]();
    if (lastRenderedScene !== s.scene) {
      lastRenderedScene = s.scene;
      main.classList.remove('arriving');
      void main.offsetWidth;
      main.classList.add('arriving');
    }

    document.querySelector('#edition').textContent = C.badge;

    if (s.scene === 2 && s.activeClaimId) {
      requestAnimationFrame(updateMirrorLens);
    }
    if (s.scene === 3) {
      requestAnimationFrame(() => {
        drawGraphWires();
        const board = main.querySelector('#kgBoard');
        if (board && typeof ResizeObserver !== 'undefined') {
          wireResizeObserver = new ResizeObserver(() => drawGraphWires());
          wireResizeObserver.observe(board);
        }
      });
    }
    publish();
    syncAiContext();
    renderMonkeyDock();
  }

  function download(name, text, mime) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function assignCardToBranch(cardId, branchId) {
    if (s.submission) return;
    if (!C.graphBranches.some(b => b.id === branchId)) return;
    s.graphPlacements[cardId] = branchId;
    selectedCardId = null;
    if (mountedNodesCount() >= 4) s.reached = Math.max(s.reached, 4);
    sound('playConfirm');
    save(`知识卡挂入「${C.graphBranches.find(b => b.id === branchId).label}」`);
    render();
  }

  function handle(action) {
    if (paused) return;
    sound();

    if (action === 'home') return host.home();
    if (action === 'next') return s.submission && host.nextChapter();
    if (action === 'export') return download('智行合一-个人卷宗.json', JSON.stringify(s, null, 2), 'application/json');
    if (action === 'download-svg') return download('智行合一-个人知识图谱.svg', s.submission?.diagram || buildGraphSvg(s, { preview: false }), 'image/svg+xml');

    if (action === 'restart-now') {
      if (!restartPending) {
        restartPending = true;
        updateRestartBtn();
        notify('再次点击「确认重开」将从「序 · 雨夜受命」重新开始本关。');
        clearTimeout(restartTimer);
        restartTimer = setTimeout(() => { restartPending = false; updateRestartBtn(); }, 4500);
        return;
      }
      resetStage();
      return;
    }

    if (action === 'open-order') { orderOpen = true; render(); return; }
    if (action === 'claim') {
      s.claimed ||= Date.now();
      save('领取个人审计令');
      return go(1, true);
    }

    if (action === 'quiz-prev') {
      if (quizIdx > 0) { quizIdx--; render(); }
      return;
    }
    if (action === 'quiz-next') {
      if (s.quiz[quizIdx] === '') return notify('请先选择当前题目的答案。');
      if (quizIdx < C.thresholdQuestions.length - 1) { quizIdx++; render(); }
      return;
    }

    if (action === 'submit-quiz') {
      if (s.quiz.some(v => v === '')) return notify('请完成全部 4 道 ADAS 门槛题后再封存初答。');
      const correctCount = C.thresholdQuestions.reduce((acc, q, i) => acc + (Number(s.quiz[i]) === q.answer ? 1 : 0), 0);
      s.quizAt = Date.now();
      s.qualPassed = correctCount >= C.thresholdPassMin;
      s.reached = Math.max(s.reached, 2);
      sound(s.qualPassed ? 'playConfirm' : 'playSeal');
      save(s.qualPassed ? 'ADAS 门槛资质验明通过 · 法器与老猴子启封' : 'ADAS 门槛资质封存 · 未达启封门槛');
      render();
      return;
    }

    if (action === 'open-monkey') {
      if (!s.qualPassed) return notify('须通过 ADAS 门槛资质后启封');
      monkeyOpen = true;
      renderMonkeyDock();
      return;
    }

    if (action === 'go-claims') return go(2, true);

    if (action === 'sweep-mirror') {
      if (!s.activeClaimId) return;
      mirrorPos = mirrorPos.x > 0.52 ? { x: 0.36, y: 0.48 } : { x: 0.62, y: 0.52 };
      updateMirrorLens();
      return;
    }

    if (action === 'pin-xray') {
      if (!s.activeClaimId) return;
      const rec = s.claims[s.activeClaimId];
      rec.xrayPinned = true;
      claimFrontView = false;
      sound('playConfirm');
      save(`照妖定影显证：${C.claims.find(c => c.id === s.activeClaimId)?.title || ''}`);
      render();
      return;
    }

    if (action === 'toggle-front') {
      if (!s.activeClaimId) return;
      claimFrontView = !claimFrontView;
      render();
      return;
    }

    if (action === 'finish-claim') {
      if (!s.activeClaimId || s.submission) return;
      const claim = C.claims.find(c => c.id === s.activeClaimId);
      const rec = s.claims[claim.id];
      if (!rec.xrayPinned) return notify('请先移青铜鉴透视并点击「定影显证」，再盖印结案。');
      if (!rec.step1.trim()) { s.claimStep = 1; render(); return notify('请完成「一阶 · 追依据」的简短记录。'); }
      if (!rec.step2.trim()) { s.claimStep = 2; render(); return notify('请完成「二阶 · 追边界」的简短记录。'); }
      if (!rec.seal) return notify('请亲手盖下一枚辨伪印章。');
      rec.done = true;
      rec.doneAt = Date.now();
      sound('playSeal');
      const nextUndone = C.claims.find(c => !s.claims[c.id].done);
      if (nextUndone) {
        s.activeClaimId = nextUndone.id;
        s.claimStep = 1;
        claimFrontView = false;
        mirrorPos = { x: 0.72, y: 0.50 };
        save(`宣传语结案盖印：${claim.title}`);
        render();
        notify(`「${claim.shortTitle}」已结案沉淀知识卡，已切至「${nextUndone.shortTitle}」。`);
      } else {
        s.reached = Math.max(s.reached, 3);
        save(`宣传语结案盖印：${claim.title}`);
        go(3, true);
      }
      return;
    }

    if (action === 'go-graph') {
      if (completedClaimsCount() < C.claims.length) {
        return notify(`还有 ${C.claims.length - completedClaimsCount()} 条宣传语未结案，请先完成盖印。`);
      }
      return go(3, true);
    }

    if (action === 'back-graph') return go(3);

    if (action === 'toggle-custom') {
      customFormOpen = !customFormOpen;
      render();
      return;
    }

    if (action === 'add-custom-node') {
      if (s.submission) return;
      if (!customTitle.trim()) return notify('请先填写补充节点标题。');
      s.customNodes.push({
        id: 'custom-' + Date.now(),
        branchId: customBranch,
        title: customTitle.trim(),
        note: customNote.trim()
      });
      customTitle = '';
      customNote = '';
      customFormOpen = false;
      if (mountedNodesCount() >= 4) s.reached = Math.max(s.reached, 4);
      sound('playConfirm');
      save('新增个人知识图谱节点');
      render();
      return;
    }

    if (action === 'go-submit') {
      if (mountedNodesCount() < 4) {
        return notify(`请至少将 4 个节点挂入知识图谱分支（当前已挂 ${mountedNodesCount()} 个）。`);
      }
      return go(4, true);
    }

    if (action === 'submit') {
      if (s.submission) return go(5);
      if (!s.claimed || !s.quizAt || completedClaimsCount() < C.claims.length) {
        return notify('请先完成前序门槛与 4 条宣传语三阶追问，再正式呈卷。');
      }
      if (mountedNodesCount() < 4) {
        return notify(`请至少挂入 4 个知识图谱节点（当前已挂 ${mountedNodesCount()} 个）。`);
      }
      if (!s.conclusion.trim() || !s.reflection.trim()) {
        return notify('请补齐「个人核查结论」与「自评反思（20%）」后再钤印呈卷。');
      }
      const answers = structuredClone({
        quiz: s.quiz,
        qualPassed: s.qualPassed,
        claims: s.claims,
        graphPlacements: s.graphPlacements,
        customNodes: s.customNodes,
        conclusion: s.conclusion,
        selfChecks: s.selfChecks,
        reflection: s.reflection
      });
      s.submission = {
        status: 'SUBMITTED',
        at: Date.now(),
        version: C.version,
        answers,
        diagram: buildGraphSvg(s, { preview: false }),
        rubric: '待配置',
        evaluation: { self: null, dualTeacher: null, ai: null, total: null }
      };
      if (!save('正式钤印呈卷 · 原答与知识图谱锁定')) {
        s.submission = null;
        publish();
        return;
      }
      sound('playSeal');
      main.classList.add('ritual');
      go(5, true);
    }
  }

  /* ======== Stage Events ======== */
  main.addEventListener('click', e => {
    if (paused) return;

    const jumpDot = e.target.closest('[data-quiz-jump]');
    if (jumpDot && !jumpDot.disabled && !s.quizAt) {
      quizIdx = Number(jumpDot.dataset.quizJump);
      sound();
      render();
      return;
    }

    const removeBtn = e.target.closest('[data-remove-node]');
    if (removeBtn && !s.submission) {
      const id = removeBtn.dataset.removeNode;
      if (removeBtn.dataset.removeCustom === '1') {
        s.customNodes = s.customNodes.filter(n => n.id !== id);
        save('移除个人补充节点');
      } else {
        delete s.graphPlacements[id];
        save('知识卡撤回卡槽');
      }
      sound();
      render();
      return;
    }

    const quickBranchBtn = e.target.closest('[data-quick-branch]');
    if (quickBranchBtn && !s.submission) {
      assignCardToBranch(quickBranchBtn.dataset.quickCard, quickBranchBtn.dataset.quickBranch);
      return;
    }

    const poolCard = e.target.closest('[data-pool-card]');
    if (poolCard && !s.submission) {
      const cid = poolCard.dataset.poolCard;
      selectedCardId = selectedCardId === cid ? null : cid;
      sound();
      render();
      return;
    }

    const branchTarget = e.target.closest('[data-branch-target]');
    if (branchTarget && selectedCardId && !s.submission) {
      assignCardToBranch(selectedCardId, branchTarget.dataset.branchTarget);
      return;
    }

    const b = e.target.closest('button');
    if (!b || b.disabled) return;

    if (b.dataset.action) return handle(b.dataset.action);

    if (b.dataset.openClaim) {
      s.activeClaimId = b.dataset.openClaim;
      s.claimStep = 1;
      claimFrontView = false;
      mirrorPos = { x: 0.72, y: 0.50 };
      sound();
      save();
      render();
      return;
    }

    if (b.dataset.claimStep) {
      s.claimStep = Number(b.dataset.claimStep);
      sound();
      save();
      render();
      return;
    }

    if (b.dataset.chipField && s.activeClaimId && !s.submission) {
      const claim = C.claims.find(c => c.id === s.activeClaimId);
      const fieldKey = b.dataset.chipField;
      const chipArr = fieldKey === 'step1' ? claim.step1Chips : fieldKey === 'step2' ? claim.step2Chips : claim.step3Chips;
      const snippet = chipArr[Number(b.dataset.chipIndex)];
      if (snippet) {
        const cur = s.claims[claim.id][fieldKey] || '';
        if (!cur.includes(snippet)) {
          s.claims[claim.id][fieldKey] = cur.trim() ? `${cur.trim()}；${snippet}` : snippet;
          sound();
          save();
          render();
        }
      }
      return;
    }

    if (b.dataset.pickSeal && s.activeClaimId && !s.submission) {
      s.claims[s.activeClaimId].seal = b.dataset.pickSeal;
      sound('playSeal');
      save();
      render();
      return;
    }

    if (b.dataset.review) {
      reviewTab = b.dataset.review;
      sound();
      render();
    }
  });

  main.addEventListener('input', e => {
    const el = e.target;
    if (paused || s.submission) return;
    if (el.dataset.quiz !== undefined && !s.quizAt) {
      const idx = Number(el.dataset.quiz);
      s.quiz[idx] = el.value;
      sound();
      save();
      render();
      return;
    }
    if (el.dataset.selfCheck !== undefined) {
      s.selfChecks[el.dataset.selfCheck] = !!el.checked;
      el.closest('.self-check-chip')?.classList.toggle('is-checked', !!el.checked);
      sound();
      save();
      return;
    }
    if (el.dataset.claimField && s.activeClaimId) {
      s.claims[s.activeClaimId][el.dataset.claimField] = el.value;
      save();
      return;
    }
    if (el.dataset.customInput) {
      if (el.dataset.customInput === 'branch') customBranch = el.value;
      if (el.dataset.customInput === 'title') customTitle = el.value;
      if (el.dataset.customInput === 'note') customNote = el.value;
      return;
    }
    if (el.dataset.field) {
      s[el.dataset.field] = el.value;
      save();
    }
  });

  /* ======== Real-Time Pointer Drag for Bronze Mirror X-Ray ======== */
  function moveMirrorToPointer(e, stage) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mirrorPos = {
      x: Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.14, Math.min(0.86, (e.clientY - rect.top) / rect.height))
    };
    updateMirrorLens();
  }

  main.addEventListener('pointerdown', e => {
    if (paused) return;
    const stage = e.target.closest('#xrayStage');
    if (!stage) return;
    const actor = e.target.closest('#mirrorActor');
    const isTouch = e.pointerType === 'touch';
    if (!actor && !isTouch) return;
    if (s.activeClaimId && s.claims[s.activeClaimId]?.xrayPinned) {
      s.claims[s.activeClaimId].xrayPinned = false;
      claimFrontView = false;
      stage.classList.remove('is-pinned', 'is-front-view');
      main.querySelector('#mirrorActor')?.classList.remove('is-parked');
    }
    mirrorDragging = true;
    (actor || stage).setPointerCapture?.(e.pointerId);
    stage.classList.add('is-scanning');
    moveMirrorToPointer(e, stage);
  });

  main.addEventListener('pointermove', e => {
    if (!mirrorDragging) return;
    const stage = main.querySelector('#xrayStage');
    if (!stage) return;
    moveMirrorToPointer(e, stage);
  });

  function stopMirrorDrag() {
    if (!mirrorDragging) return;
    mirrorDragging = false;
    main.querySelector('#xrayStage')?.classList.remove('is-scanning');
  }
  main.addEventListener('pointerup', stopMirrorDrag);
  main.addEventListener('pointercancel', stopMirrorDrag);

  main.addEventListener('keydown', e => {
    if (paused) return;
    const actor = e.target.closest('#mirrorActor');
    if (actor && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const dx = e.key === 'ArrowLeft' ? -0.08 : e.key === 'ArrowRight' ? 0.08 : 0;
      const dy = e.key === 'ArrowUp' ? -0.08 : e.key === 'ArrowDown' ? 0.08 : 0;
      mirrorPos = {
        x: Math.max(0.1, Math.min(0.9, mirrorPos.x + dx)),
        y: Math.max(0.16, Math.min(0.84, mirrorPos.y + dy))
      };
      updateMirrorLens();
    }
  });

  /* ======== HTML5 Drag & Drop for Radial Mind-Map Assembly ======== */
  main.addEventListener('dragstart', e => {
    if (paused || s.submission) return;
    const card = e.target.closest('[data-pool-card], [data-mounted-id]');
    if (!card) return;
    draggingCardId = card.dataset.poolCard || card.dataset.mountedId;
    e.dataTransfer?.setData('text/plain', draggingCardId);
    e.dataTransfer.effectAllowed = 'move';
    card.classList.add('is-dragging');
  });

  main.addEventListener('dragend', () => {
    draggingCardId = null;
    main.querySelectorAll('.is-dragging, .is-dragover').forEach(el => el.classList.remove('is-dragging', 'is-dragover'));
  });

  main.addEventListener('dragover', e => {
    if (!draggingCardId || s.submission) return;
    const zone = e.target.closest('[data-branch-zone]');
    if (!zone) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    main.querySelectorAll('.is-dragover').forEach(el => { if (el !== zone) el.classList.remove('is-dragover'); });
    zone.classList.add('is-dragover');
  });

  main.addEventListener('drop', e => {
    if (!draggingCardId || s.submission) return;
    const zone = e.target.closest('[data-branch-zone]');
    if (!zone) return;
    e.preventDefault();
    const cid = draggingCardId;
    draggingCardId = null;
    zone.classList.remove('is-dragover');
    assignCardToBranch(cid, zone.dataset.branchZone);
  });

  /* ======== Floating Old Monkey Drawer Events ======== */
  monkeyDock.addEventListener('click', e => {
    if (paused) return;
    const toggle = e.target.closest('[data-monkey="toggle"]');
    if (toggle) {
      const st = host.ai?.getState();
      if (!st?.unlocked) {
        sound('playSeal');
        notify(st?.lockedReason || '须通过 ADAS 门槛资质后启封');
        return;
      }
      sound();
      monkeyOpen = !monkeyOpen;
      renderMonkeyDock(st);
      if (monkeyOpen) monkeyDock.querySelector('#mdInput')?.focus();
      return;
    }
    if (e.target.closest('[data-monkey="close"]')) {
      sound();
      monkeyOpen = false;
      renderMonkeyDock();
      return;
    }
    const chip = e.target.closest('[data-monkey-chip]');
    if (chip) {
      const st = host.ai?.getState();
      const prompt = st?.quickPrompts?.[Number(chip.dataset.monkeyChip)];
      if (prompt) {
        const res = host.ai.sendMessage(prompt, '右侧老猴子');
        if (!res.ok) notify(res.error);
      }
    }
  });

  monkeyDock.addEventListener('input', e => {
    if (e.target.id === 'mdInput') monkeyDraft = e.target.value;
  });

  monkeyDock.addEventListener('submit', e => {
    if (e.target.id !== 'mdForm') return;
    e.preventDefault();
    const text = monkeyDraft.trim();
    if (!text) return;
    monkeyDraft = '';
    const res = host.ai.sendMessage(text, '右侧老猴子');
    if (!res.ok) notify(res.error);
  });

  monkeyDock.addEventListener('keydown', e => {
    if (e.target.id === 'mdInput' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      monkeyDock.querySelector('#mdForm')?.requestSubmit();
    }
  });

  /* ======== Global Keyboard & Footer Buttons ======== */
  document.addEventListener('keydown', e => {
    const pack = parent.DaoanChapterPack;
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest('input,textarea,select,[contenteditable]')) {
      e.preventDefault();
      pack.setCurtain(!pack.getState()?.curtainOpen);
    }
    if (e.key === 'Escape') {
      if (monkeyOpen) { e.preventDefault(); monkeyOpen = false; renderMonkeyDock(); return; }
      if (pack.getState()?.curtainOpen) { e.preventDefault(); pack.setCurtain(false); }
    }
  });

  window.addEventListener('resize', () => {
    if (s.scene === 2 && s.activeClaimId) updateMirrorLens();
    if (s.scene === 3) drawGraphWires();
  });

  document.querySelector('#exportDraft').addEventListener('click', () => handle('export'));
  document.querySelector('#restartStage').addEventListener('click', () => handle('restart-now'));

  window.ZhixingStage = {
    go: id => go(Number(id)),
    pause: value => { paused = !!value; document.documentElement.classList.toggle('paused', paused); },
    snapshot: () => structuredClone(s),
    export: () => handle('export'),
    reset: () => resetStage(),
    syncAi: aiState => renderMonkeyDock(aiState),
    applyAiHistory: (history, eventLabel) => {
      s.aiChat = structuredClone(history);
      save(eventLabel);
      renderMonkeyDock();
    }
  };

  render();
  save();
})();
