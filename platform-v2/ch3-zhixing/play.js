/* Chapter 3 v3: 5-scene flow + threshold-gated dual-entry Old Monkey AI + real-time mirror X-ray + visual KG assembly. */
(() => {
  'use strict';
  const C = window.ZHIXING_CONTENT;
  const host = parent.DaoanCh3;
  const main = document.querySelector('main');
  const monkeyDock = document.querySelector('#monkeyDock');
  const labels = ['序 · 雨夜受命', '一 · 门槛资质', '二 · 宣传语与三阶追问', '三 · 拼知识图谱与呈卷', '终 · 辨伪归真'];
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

  function fresh() {
    return {
      schemaVersion: 3,
      version: C.version,
      scene: 0,
      reached: 0,
      claimed: null,
      quiz: ['', '', '', ''],
      quizAt: null,
      qualPassed: false,
      activeClaimId: null,
      claimStep: 1,
      claims: freshClaims(),
      graphPlacements: {},
      customNodes: [],
      conclusion: '',
      reflection: '',
      aiChat: [],
      submission: null,
      log: []
    };
  }

  function hydrate(raw) {
    const base = fresh();
    if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) return base;
    if (raw.schemaVersion !== 3) {
      base.log.push({ event: '旧版草稿平滑初始化至五幕结构', at: Date.now() });
      return base;
    }
    const merged = { ...base, ...raw, schemaVersion: 3, version: C.version };
    merged.scene = Math.max(0, Math.min(4, Number(merged.scene) || 0));
    merged.reached = Math.max(merged.scene, Math.min(4, Number(merged.reached) || 0));
    if (!Array.isArray(merged.quiz) || merged.quiz.length !== 4) merged.quiz = ['', '', '', ''];
    merged.claims = freshClaims();
    if (raw.claims && typeof raw.claims === 'object') {
      for (const c of C.claims) {
        if (raw.claims[c.id]) merged.claims[c.id] = { ...merged.claims[c.id], ...raw.claims[c.id] };
      }
    }
    if (!merged.graphPlacements || typeof merged.graphPlacements !== 'object') merged.graphPlacements = {};
    if (!Array.isArray(merged.customNodes)) merged.customNodes = [];
    if (!Array.isArray(merged.aiChat)) merged.aiChat = [];
    if (!Array.isArray(merged.log)) merged.log = [];
    if (merged.activeClaimId && !C.claims.some(c => c.id === merged.activeClaimId)) merged.activeClaimId = null;
    merged.claimStep = [1, 2, 3].includes(Number(merged.claimStep)) ? Number(merged.claimStep) : 1;
    if (merged.submission) {
      merged.reached = 4;
      if (merged.scene !== 4) merged.scene = 4;
    }
    return merged;
  }

  let s = hydrate(host.loadForStage());
  let paused = false;
  let statusTimer;
  let orderOpen = false;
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
  let mirrorPos = { x: 0.72, y: 0.50 }; // normalized glass center over xray-stage
  let mirrorDragging = false;
  let wireResizeObserver = null;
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
        disabled: id === 4 ? !s.submission : id > s.reached,
        done: id < s.reached || (id === 4 && !!s.submission)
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
    if (index === 4 && !s.submission) return;
    if (index > s.reached && !advance) return;
    clearTimeout(statusTimer);
    document.querySelector('#notice').classList.remove('visible');
    scrolls[s.scene] = { x: scrollX, y: scrollY };
    s.scene = index;
    s.reached = Math.max(s.reached, index);
    if (index !== 2) s.activeClaimId = null;
    save();
    render();
    scrollTo({ top: scrolls[index]?.y || 0, behavior: 'instant' });
  }

  function heading(kicker, title, description = '') {
    return `<div class="eyebrow">${kicker}</div><h2>${title}</h2>${description ? `<p class="lead">${description}</p>` : ''}`;
  }

  /* ======== Scene 0: 序 · 雨夜受命 ======== */
  function renderOpening() {
    if (orderOpen) {
      return DaoanRitual.mission({
        label: '卷三审计令',
        left: `<div class="msEyebrowRow"><span class="msEyebrow">卷三 · 智行合一 · 鼻嗅爱</span><span class="msSealStamp">审计令</span></div>
          <h1 class="msTitle">照妖辨伪</h1>
          <blockquote class="msQuestion">「高光智驾宣称，能否经得起暴雨夜施工路段的实景检验？」</blockquote>
          <p class="msBrief">一宗围绕汽车主动安全与智驾宣传的个人边界核查委托。先过 ADAS 门槛资质以启封老猴子法器，再执青铜照妖鉴逐条穿透四则宣发语完成三阶追问，终将沉淀的证据卡亲手拼成个人可视化知识图谱。</p>
          <div class="msContract"><span class="msContractLine">个人成果：门槛记录 · 四则三阶追问与盖印 · 可视化知识图谱 SVG</span><span class="msDemoStamp">教学演示情境 · 虚构样本不作真实车型或法规依据</span></div>`,
        right: `<div class="msRightHead"><span class="msRightKicker">本关三步修习路线</span><span class="msRightRule"></span></div>
          <ol class="msRoadmap">
            <li class="msStep"><span class="msStepNode"><em>壹</em></span><div class="msStepBody"><b>门槛资质启封法器</b><p>完成 4 道 ADAS 核心概念核验；达标即同步启封行囊「法器」与舞台右侧悬浮「老猴子」，未达标亦可凭照妖鉴独立完成。</p></div></li>
            <li class="msStep"><span class="msStepNode"><em>贰</em></span><div class="msStepBody"><b>宣传语三阶追问照妖</b><p>点开 4 条真假混杂宣传语，移青铜鉴透视底层证据，依次完成追依据、追边界、追来源与实体盖印。</p></div></li>
            <li class="msStep"><span class="msStepNode"><em>叁</em></span><div class="msStepBody"><b>拼知识图谱钤印呈卷</b><p>将沉淀的知识卡拖挂至四条主干分支自动连线成图，支持补充节点与导出图谱 SVG，钤朱砂印呈卷后展开原答对照。</p></div></li>
          </ol>
          <div class="msFooterAction">${btn('claim', s.claimed ? '<span class="orderSeal">令</span>循迹继续 <span class="orderArrow">→</span>' : '<span class="orderSeal">令</span>领命 · 封入案卷 <span class="orderArrow">→</span>', 'btnScrollOrder')}</div>`
      });
    }
    return `<div class="opening-copy">
      <div class="eyebrow">第三回 · 鼻嗅爱 · 汽车主动安全前沿</div>
      <h1>智行合一</h1>
      <p class="opening-sub">照妖辨伪</p>
      <p class="lead">高光智驾宣称遇上暴雨夜施工实景——<br>执青铜鉴透视底片，以三阶追问辨析真伪边界。</p>
      <div class="opening-clash">
        <div class="clash-pill"><span>宣称话术</span><b>「全天候遇障必停 · 上车脱手更轻松」</b></div>
        <div class="clash-pill is-real"><span>雨夜实景</span><b>湿滑反光 · 静止施工锥桶 · ODD 边界未明</b></div>
      </div>
      <div class="action-row">${btn('open-order', '展开审计令 →', 'btnScrollOrder')}</div>
    </div>
    <div class="opening-relic">
      <img src="assets/bronze-mirror.png" alt="青铜照妖鉴">
      <span class="eyebrow">门槛启法器 · 照妖辨伪 · 成图呈卷</span>
    </div>`;
  }

  /* ======== Scene 1: 一 · 门槛资质 ======== */
  function renderThreshold() {
    const locked = !!s.quizAt;
    const answered = s.quiz.filter(v => v !== '').length;
    let verdictBanner = '';
    if (locked) {
      verdictBanner = s.qualPassed
        ? `<div class="gate-verdict is-passed" role="status">
            <div class="gate-verdict-head"><span class="gate-badge">门槛验明通过</span><strong>法器与悬浮老猴子已启封</strong></div>
            <p>顶部行囊「法器」与舞台右侧悬浮「老猴子头像」已同步点亮且共享对话记录。现在即可点击右侧老猴子头像试问，或直接进入二幕展开宣传语照妖。</p>
            <div class="action-row">
              ${btn('go-claims', '进入二幕 · 宣传语与三阶追问 →', 'btnScrollOrder')}
              ${btn('open-monkey', '先向老猴子请教 →', 'secondary')}
            </div>
          </div>`
        : `<div class="gate-verdict is-locked" role="status">
            <div class="gate-verdict-head"><span class="gate-badge">未达启封门槛</span><strong>本关法器与老猴子暂不可用</strong></div>
            <p>未达启封门槛 · 本关法器与老猴子暂不可用，请凭照妖鉴与典籍独立完成（不影响继续推进，呈卷后统一对照原答）。</p>
            <div class="action-row">
              ${btn('go-claims', '凭照妖鉴独立进入二幕 →', 'btnScrollOrder')}
            </div>
          </div>`;
    }
    return `${heading('一 · 门槛资质 · ADAS 基础核验', '启封法器之门', '完成 4 道主动安全与 ODD 基础题，直接决定本关老猴子 AI 法器是否启封。过程不判单题对错、不剧透答案，原答忠实封存至终幕回看。')}
      ${verdictBanner}
      <section class="threshold-grid" aria-label="ADAS 门槛资质四题">
        ${C.thresholdQuestions.map((q, i) => `
          <section class="q-card ${s.quiz[i] !== '' ? 'is-answered' : ''}" role="group" aria-labelledby="tq-head-${i}">
            <div class="q-card-head" id="tq-head-${i}"><span class="q-dim">第 ${i + 1} 题 · ${esc(q.dim)}</span><span class="q-title">${esc(q.title)}</span></div>
            <div class="quiz-options">
              ${q.options.map((opt, j) => `
                <label class="${s.quiz[i] === String(j) ? 'is-picked' : ''}">
                  <input type="radio" name="tq${i}" data-quiz="${i}" value="${j}" ${s.quiz[i] === String(j) ? 'checked' : ''} ${locked ? 'disabled' : ''}>
                  <span>${esc(opt)}</span>
                </label>`).join('')}
            </div>
          </section>`).join('')}
      </section>
      ${!locked ? `<div class="threshold-footer">
        <span class="meta">已选 ${answered} / 4 题 · 答对 3 题及以上启封行囊法器与悬浮老猴子；未达标仍可独立通关。</span>
        <div class="action-row">${btn('submit-quiz', '交卷验明门槛 →', 'btnScrollOrder')}</div>
      </div>` : `<p class="meta" style="margin-top:14px;">原答已忠实封存，终幕呈卷后统一展开各题参考解析。</p>`}`;
  }

  /* ======== Scene 2: 二 · 宣传语与三阶追问 ======== */
  function renderClaimsScene() {
    const doneCount = completedClaimsCount();
    const allDone = doneCount === C.claims.length;

    if (!s.activeClaimId) {
      return `${heading('二 · 宣传语与三阶追问', '照妖辨伪', '四条真假混杂的智驾宣传语（教学演示样本）。点开任一条，执青铜照妖鉴透视底层证据，围绕该宣传语依次完成一阶追依据、二阶追边界、三阶追来源与盖印。')}
        <div class="claims-status-bar">
          <div class="claims-progress">已结案 <strong>${doneCount} / ${C.claims.length}</strong> 条 · 沉淀知识卡 <strong>${doneCount}</strong> 张</div>
          <span class="meta">${s.qualPassed ? '老猴子已就位：点开宣传语后可随时拉起右侧对话探讨' : '独立核查模式：可随时通过顶栏行囊翻阅典籍与核验尺'}</span>
        </div>
        <section class="claim-overview-grid" aria-label="四条智驾宣传语总览">
          ${C.claims.map((c, idx) => {
            const rec = s.claims[c.id];
            const stateTag = rec.done ? `已结案 · ${rec.seal}` : (rec.xrayPinned || rec.step1 || rec.step2 ? '追问中' : '待查');
            const stateCls = rec.done ? 'is-done' : (rec.xrayPinned || rec.step1 || rec.step2 ? 'is-working' : '');
            return `<article class="claim-card ${stateCls}">
              <div class="claim-card-head">
                <span class="claim-source">案卷 ${['壹', '贰', '叁', '肆'][idx]} · ${esc(c.source)}</span>
                <span class="claim-state-pill ${stateCls}">${esc(stateTag)}</span>
              </div>
              <h3>${esc(c.title)}</h3>
              <blockquote class="claim-quote">「${esc(c.quote)}」</blockquote>
              <p class="claim-card-foot">${rec.done ? `已沉淀知识卡 · 依据与边界追问已入卷` : '点开执青铜照妖鉴透视底片，展开三阶追问与盖印'}</p>
              <div class="claim-card-act">
                <button type="button" class="claim-open-btn" data-open-claim="${c.id}">${rec.done ? '复看 / 修订案卷 →' : '点开照妖追问 →'}</button>
              </div>
            </article>`;
          }).join('')}
        </section>
        <div class="action-row claims-next-row">
          ${btn('go-graph', allDone ? '携带 4 张知识卡 · 拼知识图谱 →' : `尚有 ${C.claims.length - doneCount} 条待结案 · 完成后拼图谱`, 'btnScrollOrder', allDone ? '' : '')}
        </div>`;
    }

    const claim = C.claims.find(c => c.id === s.activeClaimId) || C.claims[0];
    const rec = s.claims[claim.id];
    const locked = !!s.submission;
    const step = s.claimStep;

    const stepBody = step === 1 ? `
      <div class="inquiry-panel">
        <div class="inquiry-prompt"><strong>一阶 · 追依据：</strong>宣称背后缺少哪些可复核原始数据、重复记录或试验协议？</div>
        <div class="angle-chips" aria-label="一阶启发角度">
          ${claim.step1Chips.map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step1" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <label class="field">
          <span>我的依据追问（可点选角度快速引入，再结合底片补充）</span>
          <textarea data-claim-field="step1" placeholder="写下这条宣传语缺少或已具备哪些可复核原始依据…" ${locked ? 'readonly' : ''}>${esc(rec.step1)}</textarea>
        </label>
        <div class="inquiry-nav">
          <span class="meta">${rec.xrayPinned ? '已定影显证，可对照左侧底片作答' : '提示：先拖移青铜鉴透视并点「定影显证」看清底片'}</span>
          <button type="button" class="secondary" data-claim-step="2">下一阶 · 追边界 →</button>
        </div>
      </div>`
      : step === 2 ? `
      <div class="inquiry-panel">
        <div class="inquiry-prompt"><strong>二阶 · 追边界：</strong>系统在雨夜、静止异形目标或接管权责上存在什么 ODD 局限？</div>
        <div class="angle-chips" aria-label="二阶启发角度">
          ${claim.step2Chips.map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step2" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <label class="field">
          <span>我的边界追问（写清工况局限或人机权责边界）</span>
          <textarea data-claim-field="step2" placeholder="写下暴雨夜、静止异形目标、分级权责等适用边界…" ${locked ? 'readonly' : ''}>${esc(rec.step2)}</textarea>
        </label>
        <div class="inquiry-nav">
          <button type="button" class="secondary" data-claim-step="1">← 回到一阶</button>
          <button type="button" class="secondary" data-claim-step="3">下一阶 · 追来源与盖印 →</button>
        </div>
      </div>`
      : `
      <div class="inquiry-panel">
        <div class="inquiry-prompt"><strong>三阶 · 追来源与盖印：</strong>核对出处/版本（选填简记），并亲手盖下你的辨伪印章（过程绝不判对错）。</div>
        <div class="angle-chips" aria-label="三阶出处核验参考">
          ${claim.step3Chips.map((chip, i) => `<button type="button" class="angle-chip" data-chip-field="step3Source" data-chip-index="${i}" ${locked ? 'disabled' : ''}>+ ${esc(chip)}</button>`).join('')}
        </div>
        <label class="field">
          <span>核对出处与版本（选填简记）</span>
          <textarea class="compact-area" data-claim-field="step3Source" placeholder="例如：核对随车手册版本、第三方完整报告日期与测试协议…" ${locked ? 'readonly' : ''}>${esc(rec.step3Source)}</textarea>
        </label>
        <div class="seal-picker-block">
          <span class="seal-picker-label">亲手盖下辨伪印（四选一 · 忠实封存原判）</span>
          <div class="seal-grid" role="group" aria-label="辨伪实体印章">
            ${C.seals.map(sealName => `
              <button type="button" class="seal-stamp-btn ${rec.seal === sealName ? 'is-stamped' : ''}" data-pick-seal="${sealName}" aria-pressed="${rec.seal === sealName}" ${locked ? 'disabled' : ''}>
                <span class="seal-frame">${esc(sealName)}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="inquiry-nav">
          <button type="button" class="secondary" data-claim-step="2">← 回到二阶</button>
          ${!locked ? btn('finish-claim', rec.done ? '更新结案记录 ✓' : '盖印结案 · 沉淀知识卡 ✓', 'btnScrollOrder') : ''}
        </div>
      </div>`;

    return `
      <div class="wb-topbar">
        <button type="button" class="secondary wb-back" data-action="back-overview">← 返回四条总览</button>
        <nav class="wb-switcher" aria-label="切换宣传语">
          ${C.claims.map((c, idx) => `<button type="button" class="wb-pill ${c.id === claim.id ? 'is-active' : ''} ${s.claims[c.id].done ? 'is-done' : ''}" data-open-claim="${c.id}">${['壹', '贰', '叁', '肆'][idx]} · ${esc(c.title)}${s.claims[c.id].done ? ' ✓' : ''}</button>`).join('')}
        </nav>
      </div>
      <div class="wb-grid">
        <section class="xray-column" aria-label="青铜照妖鉴透视台">
          <div class="xray-stage ${rec.xrayPinned ? 'is-pinned' : ''}" id="xrayStage" data-claim-id="${claim.id}">
            <div class="xray-surface">
              <div class="xray-surface-meta"><span class="claim-source">${esc(claim.source)}</span><span class="xray-tag-hint">${rec.xrayPinned ? '已定影显证' : '拖移青铜鉴照向牌面'}</span></div>
              <h3>${esc(claim.title)}</h3>
              <blockquote class="xray-quote">「${esc(claim.quote)}」</blockquote>
              <p class="xray-subhint">将右侧青铜照妖鉴拖移至宣传语牌面上方，镜面玻璃内将实时透视底层真实底片。</p>
            </div>
            <div class="xray-reveal" id="xrayReveal" aria-hidden="${!rec.xrayPinned}">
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
            <button type="button" class="secondary" data-action="sweep-mirror">移镜照影</button>
            <button type="button" class="${rec.xrayPinned ? 'secondary' : 'primary compact-primary'}" data-action="pin-xray">${rec.xrayPinned ? '已定影显证 ✓（可再拖镜复看）' : '定影显证 · 固定底片'}</button>
          </div>
          ${rec.xrayPinned ? `<div class="pinned-evidence-note"><strong>已固定底片证据：</strong>${esc(claim.xrayText)}</div>` : ''}
        </section>

        <section class="inquiry-column case-paper" aria-label="三阶追问工作台">
          <div class="inquiry-head">
            <div class="eyebrow">围绕本条宣传语 · 三阶追问</div>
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

    const mirrorW = Math.min(248, Math.max(150, sw * 0.38));
    const mirrorH = mirrorW * (1312 / 1199);
    // Exact glass center measured on bronze-mirror.png (cx=0.432, cy=0.320, r=0.205*w)
    const offsetX = mirrorW * 0.432;
    const offsetY = mirrorH * 0.320;
    const glassR = mirrorW * 0.206;

    const gx = Math.max(glassR * 0.5, Math.min(sw - glassR * 0.5, mirrorPos.x * sw));
    const gy = Math.max(glassR * 0.5, Math.min(sh - glassR * 0.5, mirrorPos.y * sh));

    actor.style.width = mirrorW + 'px';
    actor.style.height = mirrorH + 'px';
    if (pinned) {
      actor.style.left = (sw - mirrorW * 0.52) + 'px';
      actor.style.top = (sh - mirrorH * 0.48) + 'px';
      reveal.style.clipPath = 'circle(150% at 50% 50%)';
      reveal.style.webkitClipPath = 'circle(150% at 50% 50%)';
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

  /* ======== Scene 3: 三 · 拼知识图谱与呈卷 ======== */
  function buildGraphSvg(data = s) {
    const cards = C.claims.filter(c => data.claims[c.id]?.done).map(c => {
      const rec = data.claims[c.id];
      return {
        id: 'card-' + c.id,
        title: c.title,
        badge: rec.seal || '已结案',
        text: `${c.xrayText}｜追问：${rec.step1 || rec.step2 || ''}`.slice(0, 72)
      };
    });
    const byBranch = Object.fromEntries(C.graphBranches.map(b => [b.id, []]));
    for (const card of cards) {
      const b = data.graphPlacements?.[card.id];
      if (b && byBranch[b]) byBranch[b].push({ ...card, isCustom: false });
    }
    for (const cn of (data.customNodes || [])) {
      if (byBranch[cn.branchId]) {
        byBranch[cn.branchId].push({ id: cn.id, title: cn.title, badge: '自建节点', text: cn.note || '个人补充观察与待查事项', isCustom: true });
      }
    }

    const wrap = (txt, maxChars) => {
      const out = [];
      for (const para of String(txt || '').split('\n')) {
        if (!para.trim()) continue;
        const chunks = Array.from(para.matchAll(new RegExp(`.{1,${maxChars}}`, 'gu')), m => m[0]);
        out.push(...chunks);
      }
      return out.slice(0, 3);
    };

    const topMax = Math.max(byBranch.claim.length, byBranch.evidence.length, 1);
    const botMax = Math.max(byBranch.boundary.length, byBranch.inquiry.length, 1);
    const cardH = 92;
    const cardGap = 14;
    const topBandH = Math.max(250, 76 + topMax * (cardH + cardGap));
    const botBandH = Math.max(250, 76 + botMax * (cardH + cardGap));
    const hubY = 128 + topBandH * 0.56;
    const botStartY = 148 + topBandH;
    const footerY = botStartY + botBandH + 24;
    const conclLines = wrap('个人总结论：' + (data.conclusion || '待完善个人总结论'), 54);
    const svgH = Math.max(920, footerY + 54 + conclLines.length * 24 + 34);
    const svgW = 1400;
    const hubX = svgW / 2;

    const branchCfg = [
      { id: 'claim', x: 350, y: 158, side: 'left', startY: 214, accent: '#e7c68c', label: '宣传宣称' },
      { id: 'evidence', x: 1050, y: 158, side: 'right', startY: 214, accent: '#7bc7b7', label: '实测与手册证据' },
      { id: 'boundary', x: 350, y: botStartY, side: 'left', startY: botStartY + 56, accent: '#df8c6c', label: '风险与 ODD 边界' },
      { id: 'inquiry', x: 1050, y: botStartY, side: 'right', startY: botStartY + 56, accent: '#b8a5e0', label: '三阶追问与待查' }
    ];

    let paths = '';
    let nodes = '';

    for (const br of branchCfg) {
      const bx = br.x;
      const by = br.y;
      const midX = (hubX + bx) / 2;
      paths += `<path d="M ${hubX} ${hubY} C ${midX} ${hubY}, ${midX} ${by}, ${bx} ${by}" fill="none" stroke="${br.accent}" stroke-width="2.4" stroke-opacity="0.82"/>`;
      paths += `<circle cx="${bx}" cy="${by}" r="5" fill="${br.accent}"/>`;

      const headW = 240;
      const headH = 44;
      const hx = bx - headW / 2;
      const hy = by - headH / 2;
      nodes += `<g>
        <rect x="${hx}" y="${hy}" width="${headW}" height="${headH}" rx="8" fill="#0d2327" stroke="${br.accent}" stroke-width="1.6"/>
        <text x="${bx}" y="${by + 6}" text-anchor="middle" fill="${br.accent}" font-size="18" font-weight="700">${esc(br.label)}</text>
      </g>`;

      const list = byBranch[br.id];
      if (!list.length) {
        const ex = br.side === 'left' ? 76 : 860;
        const ey = br.startY + 18;
        nodes += `<rect x="${ex}" y="${ey}" width="464" height="54" rx="6" fill="#091a1e" stroke="#475b5c" stroke-dasharray="5 5"/>
          <text x="${ex + 232}" y="${ey + 32}" text-anchor="middle" fill="#899993" font-size="14">该分支暂未挂入节点</text>`;
      } else {
        list.forEach((item, idx) => {
          const cw = 480;
          const cx = br.side === 'left' ? 56 : 864;
          const cy = br.startY + idx * (cardH + cardGap);
          const anchorX = br.side === 'left' ? cx + cw : cx;
          const anchorY = cy + cardH / 2;
          const startX = br.side === 'left' ? hx + 36 : hx + headW - 36;
          const startY = hy + headH;
          const ctrlY = (startY + anchorY) / 2;
          paths += `<path d="M ${startX} ${startY} C ${startX} ${ctrlY}, ${anchorX} ${ctrlY}, ${anchorX} ${anchorY}" fill="none" stroke="${br.accent}" stroke-width="1.4" stroke-opacity="0.55"/>`;
          paths += `<circle cx="${anchorX}" cy="${anchorY}" r="3.5" fill="${br.accent}"/>`;

          const textLines = wrap(item.text, 27);
          nodes += `<g>
            <rect x="${cx}" y="${cy}" width="${cw}" height="${cardH}" rx="7" fill="#0b1f23" stroke="${br.accent}" stroke-opacity="0.65" stroke-width="1.2"/>
            <rect x="${cx}" y="${cy}" width="5" height="${cardH}" rx="2" fill="${br.accent}"/>
            <text x="${cx + 18}" y="${cy + 26}" fill="#ffedc3" font-size="16" font-weight="700">${esc(item.title)}</text>
            <rect x="${cx + cw - 98}" y="${cy + 10}" width="84" height="22" rx="4" fill="#231912" stroke="${br.accent}" stroke-opacity="0.7"/>
            <text x="${cx + cw - 56}" y="${cy + 25}" text-anchor="middle" fill="${br.accent}" font-size="12">${esc(item.badge)}</text>
            ${textLines.map((ln, li) => `<text x="${cx + 18}" y="${cy + 50 + li * 19}" fill="#dcd5c2" font-size="13.5">${esc(ln)}</text>`).join('')}
          </g>`;
        });
      }
    }

    // Center hub
    nodes += `<g>
      <rect x="${hubX - 134}" y="${hubY - 46}" width="268" height="92" rx="14" fill="url(#hubGrad)" stroke="#f0d295" stroke-width="2.2"/>
      <rect x="${hubX - 126}" y="${hubY - 38}" width="252" height="76" rx="10" fill="none" stroke="#c9a25e" stroke-opacity="0.45" stroke-dasharray="4 4"/>
      <text x="${hubX}" y="${hubY - 6}" text-anchor="middle" fill="#fff2d2" font-size="22" font-weight="700">智驾主动安全</text>
      <text x="${hubX}" y="${hubY + 24}" text-anchor="middle" fill="#e7c68c" font-size="18" font-weight="700">边界核查知识图谱</text>
    </g>`;

    const conclBlock = `<g>
      <rect x="56" y="${footerY}" width="${svgW - 112}" height="${34 + conclLines.length * 24}" rx="8" fill="#0c1d20" stroke="#c9a25e" stroke-opacity="0.5"/>
      ${conclLines.map((ln, i) => `<text x="78" y="${footerY + 28 + i * 24}" fill="#efe6d2" font-size="15">${esc(ln)}</text>`).join('')}
    </g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" role="img" aria-label="智行合一个人知识图谱">
      <defs>
        <radialGradient id="bgGlow" cx="50%" cy="46%" r="58%">
          <stop offset="0%" stop-color="#112b30"/>
          <stop offset="100%" stop-color="#061316"/>
        </radialGradient>
        <linearGradient id="hubGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#223638"/>
          <stop offset="100%" stop-color="#0b1a1e"/>
        </linearGradient>
      </defs>
      <rect width="${svgW}" height="${svgH}" fill="url(#bgGlow)"/>
      <rect x="18" y="18" width="${svgW - 36}" height="${svgH - 36}" rx="12" fill="none" stroke="#c9a25e" stroke-opacity="0.4" stroke-width="1.4"/>
      <g font-family="Songti SC, Noto Serif SC, PingFang SC, serif">
        <text x="56" y="64" fill="#ffedc3" font-size="28" font-weight="700">智行合一 · 个人可视化知识图谱</text>
        <text x="56" y="94" fill="#b7b4a2" font-size="14">${esc(host.owner().name)} · 教学演示样本 · ${esc(C.version)}</text>
        <text x="${svgW - 56}" y="72" text-anchor="end" fill="#e7c68c" font-size="14">已挂节点：${Object.values(byBranch).reduce((a, b) => a + b.length, 0)} 个</text>
        ${paths}
        ${nodes}
        ${conclBlock}
      </g>
    </svg>`;
  }

  function renderGraphScene() {
    const locked = !!s.submission;
    const poolCards = getPoolCards();
    const unplaced = poolCards.filter(c => !s.graphPlacements[c.id]);
    const totalMounted = mountedNodesCount();
    const byBranch = Object.fromEntries(C.graphBranches.map(b => [b.id, []]));
    for (const card of poolCards) {
      const b = s.graphPlacements[card.id];
      if (b && byBranch[b]) byBranch[b].push({ ...card, isCustom: false });
    }
    for (const cn of s.customNodes) {
      if (byBranch[cn.branchId]) byBranch[cn.branchId].push({ ...cn, isCustom: true });
    }

    const renderBranch = (br) => {
      const items = byBranch[br.id];
      const dropHint = selectedCardId && !locked ? '点击挂入此分支 +' : '拖入或点选卡片挂至此分支';
      return `<section class="kg-branch ${selectedCardId && !locked ? 'is-accepting' : ''}" data-branch-zone="${br.id}" style="--branch-accent:${br.accent}">
        <div class="kg-branch-head" data-branch-target="${br.id}" role="button" tabindex="0" aria-label="${esc(br.label)}分支，已挂 ${items.length} 个节点">
          <span class="kg-branch-dot"></span>
          <div class="kg-branch-titles">
            <strong>${esc(br.label)}</strong>
            <small>${esc(br.desc)}</small>
          </div>
          <span class="kg-branch-count">${items.length}</span>
        </div>
        <div class="kg-branch-nodes">
          ${items.length ? items.map(item => `
            <div class="kg-node-chip ${item.isCustom ? 'is-custom' : ''}" draggable="${!locked && !item.isCustom}" data-mounted-id="${esc(item.id)}">
              <div class="kg-node-head">
                <strong>${esc(item.title)}</strong>
                <span class="kg-node-tag">${item.isCustom ? '补充节点' : esc(item.seal)}</span>
                ${!locked ? `<button type="button" class="kg-node-remove" data-remove-node="${esc(item.id)}" data-remove-custom="${item.isCustom ? '1' : '0'}" aria-label="撤回节点 ${esc(item.title)}">×</button>` : ''}
              </div>
              <p>${esc(item.isCustom ? (item.note || '个人补充思考') : item.xray)}</p>
            </div>`).join('') : `<div class="kg-branch-empty" data-branch-target="${br.id}">${dropHint}</div>`}
        </div>
      </section>`;
    };

    const br = Object.fromEntries(C.graphBranches.map(b => [b.id, b]));
    return `${heading('三 · 拼知识图谱与呈卷', '以据成图 · 钤印呈卷', '将二幕沉淀的 4 张知识/证据卡拖拽或点选挂入四条主干分支，自动连线成图；还可补充自定义节点、导出可视化图谱 SVG，写下总结论与自评后正式呈卷。')}
      <section class="kg-canvas" aria-label="暗漆金线可视化知识图谱拼装台">
        <div class="kg-board" id="kgBoard">
          <svg class="kg-wires" id="kgWires" aria-hidden="true"></svg>
          <div class="kg-col kg-col-left">
            ${renderBranch(br.claim)}
            ${renderBranch(br.boundary)}
          </div>
          <div class="kg-col kg-col-center">
            <div class="kg-hub" id="kgHub">
              <span class="kg-hub-kicker">核心主题</span>
              <h3>智驾主动安全<br>边界核查</h3>
              <span class="kg-hub-stat">已挂入 ${totalMounted} 个节点（需 ≥ 4）</span>
            </div>
          </div>
          <div class="kg-col kg-col-right">
            ${renderBranch(br.evidence)}
            ${renderBranch(br.inquiry)}
          </div>
        </div>
      </section>

      <div class="kg-lower-deck">
        <section class="kg-pool-panel" aria-label="待拼知识卡槽与自定义节点">
          <div class="kg-panel-head">
            <div>
              <h3>待拼卡槽（${unplaced.length} / ${poolCards.length} 待挂）</h3>
              <p class="meta">${selectedCardId ? '已选中卡片：请点击上方任意分支标题或空白区挂卡' : '支持直接拖拽卡片到上方分支，或先点选卡片再点目标分支'}</p>
            </div>
            ${!locked ? `<button type="button" class="secondary" data-action="toggle-custom">${customFormOpen ? '收起添加' : '+ 添加个人节点'}</button>` : ''}
          </div>
          ${customFormOpen && !locked ? `
            <div class="custom-node-form">
              <div class="custom-row">
                <label><span>挂入分支</span>
                  <select data-custom-input="branch">
                    ${C.graphBranches.map(b => `<option value="${b.id}" ${customBranch === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                  </select>
                </label>
                <label><span>节点标题</span>
                  <input type="text" data-custom-input="title" value="${esc(customTitle)}" placeholder="如：待查雨夜毫米波雷达衰减">
                </label>
              </div>
              <label><span>补充说明（选填）</span>
                <input type="text" data-custom-input="note" value="${esc(customNote)}" placeholder="简写你想补充的证据线索、国标对照或个人疑问">
              </label>
              <div class="action-row" style="margin-top:10px;">
                ${btn('add-custom-node', '添入图谱', 'primary compact-primary')}
              </div>
            </div>` : ''}
          <div class="kg-pool-list">
            ${unplaced.length ? unplaced.map(card => `
              <article class="kg-pool-card ${selectedCardId === card.id ? 'is-selected' : ''}" draggable="${!locked}" data-pool-card="${card.id}" tabindex="0">
                <div class="kg-pool-card-head">
                  <strong>${esc(card.title)}</strong>
                  <span class="kg-node-tag">${esc(card.seal)}</span>
                </div>
                <p class="kg-pool-xray">底片：${esc(card.xray)}</p>
                <p class="kg-pool-q">追问：${esc(card.step1 || card.step2)}</p>
                ${selectedCardId === card.id && !locked ? `<div class="kg-quick-assign">
                  <span>快捷挂入：</span>
                  ${C.graphBranches.map(b => `<button type="button" data-quick-branch="${b.id}" data-quick-card="${card.id}">${esc(b.label)}</button>`).join('')}
                </div>` : ''}
              </article>`).join('') : `<div class="kg-pool-done">全部 4 张宣传语知识卡均已挂入图谱！你可以继续调整分支、补充个人节点，或在右侧完成总结论并钤印呈卷。</div>`}
          </div>
        </section>

        <section class="kg-submit-desk" aria-label="结论、自评与钤印呈卷">
          <label class="field">
            <span>个人总结论</span>
            <textarea data-field="conclusion" placeholder="综合四条宣传语的照妖发现、ODD 边界局限与待补查证事项，写下你的审计结论…" ${locked ? 'readonly' : ''}>${esc(s.conclusion)}</textarea>
          </label>
          <label class="field">
            <span>自评反思 · 20%</span>
            <textarea class="compact-area" data-field="reflection" placeholder="复盘你在本次照妖追问与图谱拼装中的收获与仍待补强之处…" ${locked ? 'readonly' : ''}>${esc(s.reflection)}</textarea>
          </label>
          <p class="pending">三主体评阅（自评 20% + 双师 60% + AI 20%）呈卷后保持待评态，不虚构演示分数。</p>
          <div class="action-row kg-submit-actions">
            ${btn('download-svg', '下载知识图谱 SVG', 'secondary')}
            ${btn('submit', locked ? '查看终幕回顾 →' : '钤印正式呈卷 →', 'btnScrollOrder report-submit-btn')}
          </div>
          <p class="status-line">${locked ? '原答、图谱与自评已封存锁定；卷四已解锁。' : `已挂节点 ${totalMounted} 个（至少 4 个）· 只检查完整性，绝不以对错阻断呈卷。`}</p>
        </section>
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

    board.querySelectorAll('.kg-branch').forEach(section => {
      const branchId = section.dataset.branchZone;
      const accent = C.graphBranches.find(b => b.id === branchId)?.accent || '#e7c68c';
      const head = section.querySelector('.kg-branch-head');
      if (!head) return;
      const b = rel(head);

      // Determine anchor direction (desktop side-by-side vs narrow stacked)
      if (Math.abs(b.cx - hc.cx) > 90) {
        const isLeft = b.cx < hc.cx;
        const x1 = isLeft ? hc.left : hc.right;
        const y1 = hc.cy;
        const x2 = isLeft ? b.right : b.left;
        const y2 = b.cy;
        const mx = (x1 + x2) / 2;
        paths += `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${accent}" stroke-width="2.2" stroke-opacity="0.72"/>`;
        paths += `<circle cx="${x1}" cy="${y1}" r="3.5" fill="${accent}"/><circle cx="${x2}" cy="${y2}" r="4" fill="${accent}"/>`;
      } else {
        const x1 = hc.cx;
        const y1 = b.cy < hc.cy ? hc.top : hc.bottom;
        const x2 = b.cx;
        const y2 = b.cy < hc.cy ? b.bottom : b.top;
        const my = (y1 + y2) / 2;
        paths += `<path d="M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}" fill="none" stroke="${accent}" stroke-width="1.8" stroke-opacity="0.6"/>`;
      }

      // Secondary curves from branch head down to each mounted node chip
      const chips = section.querySelectorAll('.kg-node-chip');
      chips.forEach(chip => {
        const c = rel(chip);
        const sx = b.left + 18;
        const sy = b.bottom;
        const tx = c.left;
        const ty = c.cy;
        paths += `<path d="M ${sx} ${sy} C ${sx} ${ty}, ${sx + 10} ${ty}, ${tx} ${ty}" fill="none" stroke="${accent}" stroke-width="1.4" stroke-opacity="0.52"/>`;
        paths += `<circle cx="${tx}" cy="${ty}" r="2.8" fill="${accent}"/>`;
      });
    });

    svg.innerHTML = paths;
  }

  /* ======== Scene 4: 终 · 辨伪归真 ======== */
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
    const tabContent = reviewTab === 'compare'
      ? renderCompareTab()
      : reviewTab === 'graph'
        ? `<div class="end-graph-wrap">
            <div class="end-svg-frame">${s.submission.diagram}</div>
            <div class="end-graph-notes">
              <div>
                <h3>个人总结论 · 已封存</h3>
                <div class="answer">${esc(snap.conclusion)}</div>
              </div>
              <div>
                <h3>自评反思（20%）· 已锁定</h3>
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

    return `${heading('终 · 辨伪归真', '镜明心定', '你已完成卷三个人核查与知识图谱呈卷。现统一展开门槛原答、四条宣传语三阶追问对照与封存图谱。')}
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
        ${host.isPreview() ? btn('preview-reset', restartPending ? '确认另开预览卷' : '另开预览卷', 'secondary') : ''}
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

  /* ======== Main Render & Auto-Sizing ======== */
  function sizeConclusion() {
    const editor = main.querySelector('textarea[data-field="conclusion"]');
    if (!editor) return;
    editor.style.height = 'auto';
    editor.style.height = Math.max(120, editor.scrollHeight + 2) + 'px';
  }

  function render() {
    if (wireResizeObserver) { wireResizeObserver.disconnect(); wireResizeObserver = null; }
    document.body.className = `scene-${s.scene} ${s.scene === 0 ? 'opening' : ''}`;
    document.documentElement.classList.toggle('paused', paused);
    main.classList.toggle('msCanvas', s.scene === 4);
    main.innerHTML = [renderOpening, renderThreshold, renderClaimsScene, renderGraphScene, renderEndScene][s.scene]();
    main.classList.remove('arriving');
    void main.offsetWidth;
    main.classList.add('arriving');

    document.querySelector('#edition').textContent = C.badge;
    sizeConclusion();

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
    if (action === 'download-svg') return download('智行合一-个人知识图谱.svg', s.submission?.diagram || buildGraphSvg(), 'image/svg+xml');

    if (action === 'preview-reset' && host.isPreview()) {
      if (!restartPending) {
        restartPending = true;
        notify('再次点击确认，仅清除当前教师的卷三预览存档。');
        render();
        return;
      }
      s = fresh();
      restartPending = false;
      orderOpen = false;
      reviewTab = 'compare';
      monkeyOpen = false;
      selectedCardId = null;
      clearTimeout(statusTimer);
      document.querySelector('#notice')?.classList.remove('visible');
      save('教师另开独立预览卷');
      render();
      scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    if (action === 'open-order') { orderOpen = true; render(); return; }
    if (action === 'claim') {
      s.claimed ||= Date.now();
      save('领取个人审计令');
      return go(Math.max(1, s.reached), true);
    }

    if (action === 'submit-quiz') {
      if (s.quiz.some(v => v === '')) return notify('请完成全部 4 道 ADAS 门槛题后再交卷。');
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
    if (action === 'back-overview') { s.activeClaimId = null; save(); render(); return; }

    if (action === 'sweep-mirror') {
      if (!s.activeClaimId) return;
      mirrorPos = mirrorPos.x > 0.55 ? { x: 0.36, y: 0.48 } : { x: 0.62, y: 0.52 };
      updateMirrorLens();
      notify('青铜照妖鉴已移至牌面 · 镜内可见底层底片，点「定影显证」可固定阅读。');
      return;
    }

    if (action === 'pin-xray') {
      if (!s.activeClaimId) return;
      const rec = s.claims[s.activeClaimId];
      rec.xrayPinned = true;
      sound('playConfirm');
      save(`照妖定影显证：${C.claims.find(c => c.id === s.activeClaimId)?.title || ''}`);
      render();
      return;
    }

    if (action === 'finish-claim') {
      if (!s.activeClaimId || s.submission) return;
      const claim = C.claims.find(c => c.id === s.activeClaimId);
      const rec = s.claims[claim.id];
      if (!rec.xrayPinned) return notify('请先移青铜鉴透视并点击「定影显证」，再结案盖印。');
      if (!rec.step1.trim()) { s.claimStep = 1; render(); return notify('请完成「一阶 · 追依据」的简短记录。'); }
      if (!rec.step2.trim()) { s.claimStep = 2; render(); return notify('请完成「二阶 · 追边界」的简短记录。'); }
      if (!rec.seal) return notify('请在下方四枚实体印章中亲手盖下一枚辨伪印。');
      rec.done = true;
      rec.doneAt = Date.now();
      sound('playSeal');
      const nextUndone = C.claims.find(c => !s.claims[c.id].done);
      if (nextUndone) {
        notify(`「${claim.title}」已结案并沉淀知识卡！已自动切至下一条待查宣传语。`);
        s.activeClaimId = nextUndone.id;
        s.claimStep = 1;
        mirrorPos = { x: 0.72, y: 0.50 };
      } else {
        s.reached = Math.max(s.reached, 3);
        s.activeClaimId = null;
        notify('全部 4 条宣传语均已三阶追问结案！可前往三幕拼装个人知识图谱。');
      }
      save(`宣传语结案盖印：${claim.title}`);
      render();
      return;
    }

    if (action === 'go-graph') {
      if (completedClaimsCount() < C.claims.length) {
        return notify(`还有 ${C.claims.length - completedClaimsCount()} 条宣传语未完成三阶追问与盖印，请先结案。`);
      }
      return go(3, true);
    }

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
      sound('playConfirm');
      save('新增个人知识图谱节点');
      render();
      return;
    }

    if (action === 'submit') {
      if (s.submission) return go(4);
      if (!s.claimed || !s.quizAt || completedClaimsCount() < C.claims.length) {
        return notify('请先完成前序门槛与 4 条宣传语三阶追问，再正式呈卷。');
      }
      if (mountedNodesCount() < 4) {
        return notify(`请至少将 4 张知识卡或节点挂入知识图谱分支（当前已挂 ${mountedNodesCount()} 个）。`);
      }
      if (!s.conclusion.trim() || !s.reflection.trim()) {
        return notify('请补齐「个人总结论」与「自评反思（20%）」后再钤印呈卷。');
      }
      const answers = structuredClone({
        quiz: s.quiz,
        qualPassed: s.qualPassed,
        claims: s.claims,
        graphPlacements: s.graphPlacements,
        customNodes: s.customNodes,
        conclusion: s.conclusion,
        reflection: s.reflection
      });
      s.submission = {
        status: 'SUBMITTED',
        at: Date.now(),
        version: C.version,
        answers,
        diagram: buildGraphSvg(),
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
      go(4, true);
    }
  }

  /* ======== Stage Events ======== */
  main.addEventListener('click', e => {
    if (paused) return;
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
      mirrorPos = { x: 0.72, y: 0.50 };
      sound();
      save();
      render();
      scrollTo({ top: 0, behavior: 'instant' });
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
      s.quiz[Number(el.dataset.quiz)] = el.value;
      const card = el.closest('.q-card');
      card?.classList.add('is-answered');
      card?.querySelectorAll('label').forEach(lb => lb.classList.toggle('is-picked', lb.contains(el)));
      const answered = s.quiz.filter(v => v !== '').length;
      const meta = main.querySelector('.threshold-footer .meta');
      if (meta) meta.textContent = `已选 ${answered} / 4 题 · 答对 3 题及以上启封行囊法器与悬浮老猴子；未达标仍可独立通关。`;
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
      if (el.dataset.field === 'conclusion') sizeConclusion();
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
    // If pinned, dragging the mirror temporarily lets the player inspect with lens again
    if (s.activeClaimId && s.claims[s.activeClaimId]?.xrayPinned) {
      s.claims[s.activeClaimId].xrayPinned = false;
      stage.classList.remove('is-pinned');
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

  /* ======== HTML5 Drag & Drop for Knowledge Graph Assembly ======== */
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

  /* ======== Global Keyboard & Window Resize ======== */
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

  window.ZhixingStage = {
    go: id => go(Number(id)),
    pause: value => { paused = !!value; document.documentElement.classList.toggle('paused', paused); },
    snapshot: () => structuredClone(s),
    export: () => handle('export'),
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
