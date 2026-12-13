/* Account-owned chapter-three adapter (v5: 6-scene flow + 3-step inquiry-as-mirror progressive reveal + dual-entry Old Monkey AI). */
(function (global) {
  'use strict';
  let frame, latest, lastStored, memory, conflict = false, lastDone;
  let aiContext = { scene: 0, sceneLabel: '序 · 雨夜受命', claimId: null, claimTitle: '', claimSource: '', claimQuote: '', graphMountedCount: 0 };
  const aiSubscribers = new Set();
  const QUOTA_MAX = 12;
  const LOCK_MSG = '须通过 ADAS 门槛资质后启封';

  const auth = () => global.__DAOAN_AUTH__;
  const isPreview = () => auth()?.mode === 'teacher_preview';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function key() {
    const identity = isPreview() ? 'preview:' + auth().teacherSession.account : auth()?.studentSession?.account;
    if (!identity) throw new Error('Course session required');
    return 'daoan.zhixing.platform.v1:' + encodeURIComponent(identity);
  }
  function owner() {
    return {
      name: isPreview() ? '备课预览' : auth().studentSession.name,
      account: isPreview() ? auth().teacherSession.account : auth().studentSession.account
    };
  }
  function read(stage = false) {
    try {
      const raw = localStorage.getItem(key());
      if (stage) { lastStored = raw; conflict = false; }
      return memory || JSON.parse(raw) || {};
    } catch (_) { return memory || {}; }
  }
  function persist(saved) {
    try {
      if (conflict || lastStored !== localStorage.getItem(key())) { conflict = true; return false; }
      const raw = JSON.stringify(saved);
      localStorage.setItem(key(), raw);
      lastStored = raw;
      memory = null;
      syncProgress(saved);
      return true;
    } catch (_) {
      memory = null;
      return false;
    }
  }

  function isAiUnlocked(saved = read()) {
    return saved?.schemaVersion === 5 && !!saved.quizAt && !!saved.qualPassed;
  }

  function syncGateLock(saved = read()) {
    if (!global.DaoanChapterPack) return;
    if (global.state?.view === 'project' && global.state?.activeChapterId === 3) {
      const unlocked = isAiUnlocked(saved);
      global.DaoanChapterPack.setGateLock(!unlocked, {
        message: LOCK_MSG,
        tag: saved?.quizAt && !unlocked ? '未达门槛 · 独立核查' : '门槛未启 · 法器锁定'
      });
    }
  }

  function syncProgress(saved = read()) {
    if (!global.D || !global.state) return;
    const ch = global.D.chapters.find(c => c.id === 3);
    const next = global.D.chapters.find(c => c.id === 4);
    const isV5 = saved?.schemaVersion === 5;
    const done = isV5 && !!saved.submission;
    const available = isPreview() || global.D.chapters.find(c => c.id === 2).status === 'completed' || (isV5 && !!saved.claimed);
    const qualPassed = isAiUnlocked(saved);

    ch.status = done ? 'completed' : available ? 'in_progress' : 'locked';
    ch.access = available ? '已解锁' : '未解锁';
    ch.statusLabel = done ? '已呈卷 · 成绩待评' : available ? '照妖可玩' : '待卷二呈卷';
    ch.lockReason = '卷二个人完整成果提交后启程；教师可从书院独立预览。';
    ch.gameStatus = '六幕照妖辨伪（教学演示）';
    ch.rootLit = done;
    ch.shrineBlossom = done;
    ch.quizRecorded = isV5 && !!saved.quizAt;
    ch.qualPassed = qualPassed;
    ch.noAiPassed = false;
    ch.doneMeditations = 0;
    ch.requiredMeditations = 0;
    ch.submittedAt = done ? saved.submission?.at || null : null;
    ch.score = {
      self: null, selfLocked: done, selfSubmitted: done,
      dualTeacherLead: null, dualTeacherIndustry: null, dualTeacher: null,
      ai: null, total: null, state: '成绩待评', rubricPending: true
    };
    if (lastDone !== done) {
      next.status = done ? 'unlocked' : 'locked';
      next.statusLabel = done ? '已解锁 · 未开始' : '待卷三呈卷';
      next.access = done ? '已解锁' : '未解锁';
      next.lockReason = '卷三个人完整成果提交后启程。';
      lastDone = done;
    }

    // Chapter 3 NEVER triggers meditation/noAi locks. Clean up any legacy ch3_meditate marker safely.
    if (global.state.noAiMode === 'ch3_meditate') {
      global.state.noAiActive = false;
      global.state.noAiMode = 'jinzifa';
      global.DaoanChapterPack?.setNoAiLock(false);
    }
    syncGateLock(saved);
  }

  /* ======== Shared Old Monkey AI Agent (Dual-Entry Sync: Pack Faqi + In-Stage Right Drawer) ======== */
  function quickPromptsFor(ctx = aiContext) {
    if (ctx.scene === 2 && ctx.claimId) {
      const byClaim = {
        aeb: [
          '暴雨夜静止施工锥桶为什么容易让 AEB 感知置信度下降？',
          '对照 GB/T 39901，核验这条宣称最该追问哪两项试验工况？',
          '怎么区分“未记录该工况”与“直接断定系统失效”？'
        ],
        noa: [
          '现行驾驶自动化分级下，L2 与 L4 的责任边界差在哪？',
          '面对“脱手更轻松”的话术，应当查证用户手册的哪类条款？',
          '这条宣称里最容易误导驾驶员的关键词是什么？'
        ],
        demo: [
          '为什么一次公开刹停短视频不能外推到全场景安全能力？',
          '要复核单次演示的含金量，至少该索取哪些原始试验参数？',
          '三阶追问里“追来源”时，应该记下哪些版本与出处要素？'
        ],
        dms: [
          '电容方向盘与 DMS 视线监测在人机共驾中起什么作用？',
          '判断技术手册描述是否克制合理，可以从哪两个角度核对？',
          '这类座舱监测功能本身是否也存在边界与局限？'
        ]
      };
      return byClaim[ctx.claimId] || [
        '如何针对当前宣传语展开“一阶追依据、二阶追边界”？',
        '三阶追问显影出的三层底片和宣传原文之间，最值得对比的落差是什么？'
      ];
    }
    if (ctx.scene === 3) {
      return [
        '四条知识图谱分支各自最适合放哪类证据或追问？',
        '如何把宣传话术与实测底片的落差在图谱中串联起来？',
        '如果我还想补充一个个人节点，什么角度最有审计价值？'
      ];
    }
    if (ctx.scene === 4) {
      return [
        '写“个人核查结论”时，怎样同时交代已知依据与待查边界？',
        '自评反思（20%）从哪些角度复盘更有工程审计深度？',
        '呈卷前如何最后核对四条宣传语的证据链是否完整？'
      ];
    }
    return [
      '核查智驾宣传语时，“依据、边界、来源”三阶追问各看什么？',
      '什么是 ODD（运行设计域），它和宣传话术有什么关系？',
      '为什么说照妖辨伪既要敢质疑，也不能凭空编造结论？'
    ];
  }

  // Offline teaching-demo gateway responder. Structured so a real DeepSeek proxy can replace this function.
  function demoResponder(question, ctx) {
    const q = String(question || '').trim();
    const low = q.toLowerCase();
    const askAnswer = /(标准答案|正确答案|选哪|选什么|盖哪个印|应该盖|印章是|直接告诉我结果|帮我写结论|帮我选)/.test(q);
    if (askAnswer) {
      return '老猴子可不替你落印写卷——以三阶追问为鉴，要靠你自己执据立言。\n\n你可以按三步自查：\n1. 先完成右侧「一阶追依据、二阶追边界」，看左侧逐层显影的底片里「实测或手册究竟写了什么」；\n2. 再比对宣传语里「有没有把限定工况说成全天候，或把辅助说成接管」；\n3. 依据、边界、来源三阶都照见了，你自然知道该盖哪枚印、该下什么结论。';
    }
    if (ctx.scene === 2 && ctx.claimId === 'aeb') {
      if (/gb|39901|试验|工况|依据/.test(low)) {
        return '好问题！查 AEB 宣传的依据，不妨紧盯三件事：\n• 试验环境：是日间干燥路面，还是暴雨夜低照度与积水反光？\n• 目标类型：常规尾车目标，还是静止异形施工锥桶/水马？\n• 复核条件：120 km/h 下的目标速度差、重复次数与适用软件版本是否公开？\n把这几项缺口写进「一阶追依据」和「二阶追边界」，左侧底片就会逐层显影（具体落哪枚印，由你亲手裁定）。';
      }
      return '雨夜施工路段正是 AEB 感知最脆弱的复合场景：雨滴散射、路面镜面反光叠加静止异形锥桶，都会拉低摄像头与毫米波雷达的识别置信度。\n\n建议你先完成右侧追问，对照左侧逐层显影的底片细看：试验记录覆盖了哪些工况、没覆盖哪些工况？区分「宣传超出实测边界」与「凭空断言系统完全无效」，才是严谨的工程思维。';
    }
    if (ctx.scene === 2 && ctx.claimId === 'noa') {
      if (/手册|条款|来源|脱手/.test(low)) {
        return '翻查城市领航的用户手册时，重点核对三栏：\n1. 系统正式分级表述（现行标准下属哪一级辅助）；\n2. 驾驶员监管义务与方向盘握持/接管提示策略；\n3. 发生突发接管或碰撞时的法定责任归属。\n把话术里的承诺逐词与手册原文对照，再决定你的追问重点与印章判断。';
      }
      return '拆解领航辅助话术时，最核心的一刀是「分级与权责」：组合驾驶辅助要求人类驾驶员持续监控并随时接管，而高度自动驾驶对系统接管边界与法规准入有严格门槛。\n\n你可以追问：直播间口播有没有对应的正式车型公告与手册版本支撑？脱手表述在雨夜复杂路况下会制造什么认知错位？';
    }
    if (ctx.scene === 2 && ctx.claimId === 'demo') {
      return '单次公开视频就像一张“抓拍快照”，只能说明在那一刻、那组未知条件下出现过一次刹停动作。\n\n往深处追问，不妨列一份「最小可复核清单」：\n• 车速、相对距离与目标物参数；\n• 样本量与重复成功率（是一次成功还是多次一致？）；\n• 测试场地、天气、车辆状态与软件版本号。\n没有协议与复现记录，外推到“全场景”的逻辑链条就缺了关键一环。';
    }
    if (ctx.scene === 2 && ctx.claimId === 'dms') {
      return '以三阶追问为鉴，不止能照出“夸大”，也能照见“克制而有据”的工程表述。\n\n审视这条座舱监测说明时，可以双向核查：\n• 正向看：是否明确交代了传感手段、分级预警机制与最小风险策略，且未夸口替代驾驶？\n• 边界看：戴墨镜、夜间强逆光、遮挡或手套握持时，监测系统自身是否存在误报或漏报边界？\n既不盲信，也不为了质疑而质疑，由你结合三层显影底片独立定夺。';
    }
    if (ctx.scene === 3) {
      return '拼知识图谱时，把零散证据收拢成「看得见的因果骨架」就成功了一半：\n• 「宣传宣称」放高光话术与核心承诺；\n• 「实测与手册证据」放三阶追问显影出的客观记录与标准出处；\n• 「风险与 ODD 边界」放雨夜、静止异形目标、接管权责等局限；\n• 「三阶追问与待查」放你还需要进一步索证的版本、协议或自建补充节点。\n挂齐节点后，点击右下按钮即可进入第四幕写总结与自评。';
    }
    if (ctx.scene === 4) {
      return '写个人核查结论与自评反思时，不妨紧扣三点：\n1. **已核实与未证实分开说**：哪些有国标/手册明文支撑，哪些缺乏雨夜或重复试验依据；\n2. **明确 ODD 边界提示**：给真实驾驶员最关键的接管与使用边界提醒；\n3. **复盘自身思维变化**：自评里坦诚记录你在三阶追问与拼图谱时最难拿捏的判断点。';
    }
    if (/odd|运行设计域|边界/.test(low)) {
      return 'ODD（运行设计域）可以理解成主动安全系统的“安全说明书边界”——它规定系统在哪些道路类型、车速区间、天气光照、目标形态下经过设计验证。\n\n凡是跳过 ODD 谈“全天候、全场景”的宣传，都值得你以三阶追问为鉴，层层追查它的原始试验工况和手册限制条款。';
    }
    return `老猴子听见你的疑问了（当前场景：${ctx.sceneLabel || '卷三照妖辨伪'}）。\n\n给你三个追问抓手，不妨顺着往下查：\n1. **追依据**：这条说法背后，有没有可复核的原始试验参数、重复次数或国标工况？\n2. **追边界**：换到暴雨夜、静止施工锥桶或突发接管情境，它的 ODD 限制在哪？\n3. **追来源**：信息出自宣发口播还是正式随车手册/检验报告？版本号能否一一对应？\n\n你可以点开任意一条宣传语，把你的具体困惑抛给我，咱们一起拆解。`;
  }

  function getAiState() {
    const saved = read();
    const unlocked = isAiUnlocked(saved);
    const messages = Array.isArray(saved.aiChat) ? saved.aiChat : [];
    const quotaUsed = messages.filter(m => m.role === 'user').length;
    return {
      unlocked: unlocked && !global.state?.noAiActive,
      lockedReason: global.state?.noAiActive ? '打坐静思中 · AI 暂退，请回到原无 AI 环节完成封签。' : saved?.quizAt && !unlocked
        ? '未达启封门槛（须答对至少 3 题）· 本关法器与老猴子暂不可用，请以三阶追问为鉴，结合典籍独立完成。'
        : LOCK_MSG,
      quotaMax: QUOTA_MAX,
      quotaUsed,
      messages,
      context: { ...aiContext },
      quickPrompts: quickPromptsFor(aiContext),
      gatewayLabel: '教学演示 · 离线模拟网关（已预留 DeepSeek 代理接口）'
    };
  }

  function notifyAiListeners() {
    const snapshot = getAiState();
    for (const fn of aiSubscribers) {
      try { fn(snapshot); } catch (_) {}
    }
    try { frame?.contentWindow?.ZhixingStage?.syncAi?.(snapshot); } catch (_) {}
  }

  function setAiContext(next = {}) {
    aiContext = { ...aiContext, ...next };
    notifyAiListeners();
  }

  function sendAiMessage(text, source = '右侧老猴子') {
    const clean = String(text || '').trim();
    if (!clean) return { ok: false, error: '请先输入你想与老猴子探讨的问题。' };
    const saved = read();
    if (global.state?.noAiActive || !isAiUnlocked(saved)) {
      return { ok: false, error: global.state?.noAiActive ? '打坐静思中 · AI 暂退' : LOCK_MSG };
    }
    const history = Array.isArray(saved.aiChat) ? [...saved.aiChat] : [];
    const used = history.filter(m => m.role === 'user').length;
    if (used >= QUOTA_MAX) {
      return { ok: false, error: `本关思辨推演额度（${QUOTA_MAX} 轮）已用满，请整理已有启发继续作答。` };
    }
    const now = Date.now();
    const reply = demoResponder(clean, aiContext);
    history.push(
      { id: 'u-' + now, role: 'user', text: clean, at: now, source, sceneLabel: aiContext.sceneLabel, claimTitle: aiContext.claimTitle || '' },
      { id: 'a-' + (now + 1), role: 'assistant', text: reply, at: now + 1, source, gateway: 'offline-demo-deepseek-adapter' }
    );
    saved.aiChat = history;
    saved.log = Array.isArray(saved.log) ? saved.log : [];
    saved.log.push({ event: `老猴子思辨推演（${source}）`, at: now });
    // Sync into live stage memory if mounted, else persist directly.
    if (frame?.contentWindow?.ZhixingStage?.applyAiHistory) {
      frame.contentWindow.ZhixingStage.applyAiHistory(history, `老猴子思辨推演（${source}）`);
    } else {
      persist(saved);
    }
    global.DaoanSFX?.playConfirm?.();
    notifyAiListeners();
    return { ok: true, reply };
  }

  function subscribeAi(fn) {
    aiSubscribers.add(fn);
    return () => aiSubscribers.delete(fn);
  }

  function mountPackFaqiChat(container) {
    const root = document.createElement('div');
    container.replaceChildren(root);

    function renderChat(st = getAiState()) {
      if (!st.unlocked) {
        root.innerHTML = `<section class="dcp-monkey-locked">
          <h3>法器 · 老猴子思辨推演（未启封）</h3>
          <p>${esc(st.lockedReason)}</p>
          <p style="font-size:13px;color:rgba(210,196,168,.76);">通过「一 · 门槛资质」4 道 ADAS 基础核验（答对至少 3 题）后，行囊「法器」与舞台右侧悬浮「老猴子头像」将同步启封，且共享全部对话记录。</p>
        </section>`;
        return;
      }
      const ctxLine = st.context.claimTitle
        ? `当前感知：${st.context.sceneLabel} · 正在核查「${st.context.claimTitle}」`
        : `当前感知：${st.context.sceneLabel}`;
      const welcome = st.messages.length ? '' : `<div class="dcp-monkey-msg is-assistant"><span class="dcp-monkey-who">老猴子 · 思辨推演（与舞台右侧抽屉实时同步）</span>门槛已过，法器已启。你在照妖追问或拼装知识图谱时拿不准的方向，随时问我——老猴子只指查证门道、拆解 ODD 与依据缺口，绝不替你泄题落印。</div>`;
      const items = st.messages.map(m => `<div class="dcp-monkey-msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}"><span class="dcp-monkey-who">${m.role === 'user' ? `天命人 · ${esc(m.source || '行囊法器')}` : '老猴子 · 思辨推演'}</span>${esc(m.text)}</div>`).join('');

      root.innerHTML = `<section class="dcp-monkey-shell" aria-label="老猴子 AI 思辨推演">
        <header class="dcp-monkey-head">
          <img class="dcp-monkey-avatar" src="ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子" />
          <div class="dcp-monkey-meta">
            <div class="dcp-monkey-title">老猴子 · DeepSeek 思辨推演</div>
            <div class="dcp-monkey-sub">行囊法器与舞台右侧老猴子共享同一会话 · 只指方向，不剧透印章与答案</div>
          </div>
          <span class="dcp-monkey-quota">已用 ${st.quotaUsed} / ${st.quotaMax} 轮</span>
        </header>
        <div class="dcp-monkey-ctx">${esc(ctxLine)}</div>
        <div class="dcp-monkey-log" role="log" aria-live="polite">${welcome}${items}</div>
        <div class="dcp-monkey-chips">${st.quickPrompts.map((p, i) => `<button type="button" class="dcp-monkey-chip" data-chip="${i}">${esc(p)}</button>`).join('')}</div>
        <form class="dcp-monkey-form">
          <textarea class="dcp-monkey-input" rows="2" placeholder="向老猴子请教依据、ODD 边界或图谱整理思路…（Enter 发送）"></textarea>
          <button type="submit" class="dcp-monkey-send" ${st.quotaUsed >= st.quotaMax ? 'disabled' : ''}>发问</button>
        </form>
        <div class="dcp-monkey-foot"><span>${esc(st.gatewayLabel)}</span><span>双入口实时同步</span></div>
      </section>`;

      const log = root.querySelector('.dcp-monkey-log');
      if (log) log.scrollTop = log.scrollHeight;

      const form = root.querySelector('.dcp-monkey-form');
      const input = root.querySelector('.dcp-monkey-input');
      const submitText = (txt) => {
        const res = sendAiMessage(txt, '行囊法器');
        if (!res.ok) global.toast?.('法器提示', res.error);
      };
      root.querySelectorAll('.dcp-monkey-chip').forEach(btn => {
        btn.addEventListener('click', () => submitText(st.quickPrompts[Number(btn.dataset.chip)]));
      });
      form?.addEventListener('submit', e => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return;
        input.value = '';
        submitText(val);
      });
      input?.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          form.requestSubmit();
        }
      });
    }

    renderChat();
    return subscribeAi(renderChat);
  }

  function receive(saved) {
    latest = { title: '卷三 · 智行合一', sceneLabel: saved.label, steps: saved.steps, currentStep: saved.currentStep };
    syncProgress(saved);
    if (global.state.view === 'project' && global.state.activeChapterId === 3) {
      global.state.projTab = saved.currentStep;
      global.DaoanChapterPack.update(latest);
    }
  }

  function renderProject() {
    document.body.classList.add('has-zhixing-stage');
    const url = new URL(location.href);
    url.searchParams.set('chapter', '3');
    history.replaceState(null, '', url);
    const body = document.getElementById('projBody');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'zhixingStage';
      frame.title = '卷三 · 智行合一 · 六幕照妖辨伪舞台';
      frame.src = 'ch3-zhixing/index.html?v=8';
      frame.addEventListener('load', () => {
        const p = global.DaoanChapterPack.getState();
        pause(!p.active || p.curtainOpen || !!p.activeTool);
      });
    }
    if (frame.parentElement !== body) body.replaceChildren(frame);
    syncProgress();
    global.DaoanChapterPack.setActive(true);
    pause(false);
    global.DaoanChapterPack.update(latest || { title: '卷三 · 智行合一', steps: [], currentStep: '0', sceneLabel: '序 · 雨夜受命' });
  }

  function pause(value) {
    if (!frame?.isConnected) return;
    frame.inert = !!value;
    frame.contentWindow?.ZhixingStage?.pause(value);
  }

  function nextChapter() {
    if (read().submission) {
      syncProgress();
      global.openProject(4);
    }
  }

  function safeTools(id, container) {
    if (id === 'faqi') {
      return mountPackFaqiChat(container);
    }
    if (!['cailiao', 'zhuangbei', 'yingshentu'].includes(id)) return false;
    const saved = read();
    const doneClaims = Object.values(saved.claims || {}).filter(c => c && c.done).length;
    const mountedCount = Object.values(saved.graphPlacements || {}).filter(Boolean).length + (saved.customNodes?.length || 0);
    const titles = {
      cailiao: '雨夜案卷 · 教学演示典籍',
      zhuangbei: '核验尺 · 智驾宣传三阶审计法',
      yingshentu: '雨夜照妖 · 个人进度案卷'
    };
    const bodies = {
      cailiao: [
        '本关收编 4 条真假混杂的智驾主动安全教学演示宣传语（均不对应真实车型公告或事故）：',
        '1. 暴雨夜 AEB 宣称（发布会海报）—— 重点核对 GB/T 39901 试验工况与雨夜静止异形锥桶 ODD 边界；',
        '2. 城市 NOA 话术（直播间种草）—— 重点核对 L2 组合驾驶辅助法定分级与驾驶员接管责任；',
        '3. 单次演示外推（宣发短视频）—— 重点核对原始参数、重复次数、软件版本与完整试验协议；',
        '4. 座舱监测白皮书（技术手册）—— 重点核对触发条件、分级预警与人机共驾安全冗余说明。'
      ],
      zhuangbei: [
        '三阶追问核验尺（供照妖与拼图谱时随时对照）：',
        '• 一阶 · 追依据：宣称背后是否有可复核的原始试验记录、重复样本量与协议参数？',
        '• 二阶 · 追边界：雨雾反光、静止异形目标与突发接管权责等 ODD 局限是否如实告知？',
        '• 三阶 · 追来源：出处是否来自正式随车用户手册/完整检验报告，版本与时间能否对应？'
      ],
      yingshentu: [
        `当前进度：门槛资质 ${saved.quizAt ? (saved.qualPassed ? '已通过（法器与老猴子已启封）' : '未达启封门槛（独立核查中）') : '待完成'}`,
        `宣传语三阶追问：已完成 ${doneClaims} / 4 条`,
        `知识图谱拼装：已挂入 ${mountedCount} 个节点`,
        '全部原答忠实封存，正式钤印呈卷后在终幕统一展开参考解析，绝不提前剧透判断结果。'
      ]
    };
    const article = document.createElement('article');
    article.style.cssText = 'max-width:740px;margin:28px auto;line-height:1.95;font-size:16px;color:#ebe0ca;';
    const h = document.createElement('h2');
    h.textContent = titles[id];
    h.style.cssText = 'color:#f0d295;margin:0 0 14px;font-size:22px;';
    article.append(h);
    for (const line of bodies[id]) {
      const p = document.createElement('p');
      p.textContent = line;
      p.style.margin = '10px 0';
      article.append(p);
    }
    container.replaceChildren(article);
    return true;
  }

  global.DaoanCh3 = {
    storageKey: key,
    owner,
    isPreview,
    loadForStage: () => read(true),
    getState: () => read(),
    persist,
    receive,
    syncProgress,
    syncGateLock,
    renderProject,
    pause,
    nextChapter,
    getHeader: () => latest,
    goStep: id => frame?.contentWindow?.ZhixingStage?.go(id),
    safeTools,
    home: () => global.openView('home'),
    ai: {
      getState: getAiState,
      setContext: setAiContext,
      sendMessage: sendAiMessage,
      subscribe: subscribeAi,
      notify: notifyAiListeners
    }
  };

  global.addEventListener('storage', event => {
    if (!auth() || event.key !== key() || event.newValue === lastStored) return;
    conflict = true;
    memory = null;
    syncProgress();
    notifyAiListeners();
    global.updateChrome?.();
    if (global.state.view === 'home') global.renderHome();
  });
})(window);
