/* Host-owned, account-isolated chapter five adapter. */
(function (g) {
  let frame, latest, lastStored, conflict = false;
  const subscribers = new Set();
  const auth = () => g.__DAOAN_AUTH__;
  const preview = () => auth()?.mode === 'teacher_preview';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function key() {
    const trial = new URLSearchParams(location.search).get('trial')?.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const identity = preview() ? 'preview:' + auth()?.teacherSession?.account + (trial ? ':trial:' + trial : '') : auth()?.studentSession?.account;
    if (!identity) throw Error('Course session required');
    return 'daoan.jianwang.platform.v2:' + encodeURIComponent(identity);
  }
  function read(stage = false) {
    try { const raw = localStorage.getItem(key()); if (stage) { lastStored = raw; conflict = false; } return JSON.parse(raw) || {}; } catch (_) { return {}; }
  }
  function persist(saved) {
    try {
      if (conflict || localStorage.getItem(key()) !== lastStored) { conflict = true; return false; }
      const old = read();
      if (old.submission && JSON.stringify(saved) !== JSON.stringify(old)) return false;
      // A persisted seal/submission cannot be replaced by an older or edited draft.
      if (old.submission && JSON.stringify(saved.submission) !== JSON.stringify(old.submission)) return false;
      if (old.initialSeal && JSON.stringify(saved.initialSeal) !== JSON.stringify(old.initialSeal)) return false;
      const raw = JSON.stringify(saved); localStorage.setItem(key(), raw); lastStored = raw;
      syncProgress(saved); notify(); return true;
    } catch (_) { return false; }
  }
  function isLocked() { const s = read(); return (s.schemaVersion === 2 || !!s.claimed) && !s.initialSeal; }
  function syncLock() {
    if (!g.state) return;
    const one = g.DaoanCh1?.getState();
    const lock1 = !!one?.started && !one.sealed;
    const lock5 = isLocked();
    g.state.noAiActive = lock1 || lock5 || (g.state.noAiActive && !['ch1_meditate', 'ch5_meditate'].includes(g.state.noAiMode));
    if (lock5) g.state.noAiMode = 'ch5_meditate';
    else if (lock1) g.state.noAiMode = 'ch1_meditate';
    else if (['ch1_meditate', 'ch5_meditate'].includes(g.state.noAiMode)) { g.state.noAiActive = false; g.state.noAiMode = 'jinzifa'; }
    g.DaoanChapterPack?.setNoAiLock(g.state.noAiActive);
  }
  function syncProgress(s = read()) {
    if (!g.D || !g.state) return;
    const ch = g.D.chapters.find(c => c.id === 5), next = g.D.chapters.find(c => c.id === 6);
    const done = !!s.submission;
    const available = preview() || g.D.chapters.find(c => c.id === 4).status === 'completed' || !!s.claimed;
    Object.assign(ch, { status: done ? 'completed' : available ? 'in_progress' : 'locked', access: available ? '已解锁' : '未解锁', statusLabel: done ? '已呈卷 · 成绩待评' : available ? '数据侦探可玩' : '待卷四呈卷',
      lockReason: '卷四个人完整成果提交后启程；教师可独立备课预览。', gameStatus: '六环节调查 · 教学示例·待替换', personalTask: '独立预判、21图身份辨错、四项辨读与Excel、跨表及表13、定案建议、对照呈卷。', noQualRequired: true, requiredMeditations: 1, doneMeditations: s.initialSeal ? 1 : 0, noAiPassed: !!s.initialSeal, qualPassed: false, rootLit: done, shrineBlossom: done,
      score: { self: null, selfSubmitted: done, selfLocked: done, dualTeacherLead: null, dualTeacherIndustry: null, dualTeacher: null, ai: null, total: null, state: '成绩待评', rubricPending: true } });
    if (done) Object.assign(next, { status: 'unlocked', access: '已解锁', statusLabel: '已解锁 · 未开始', lockReason: '' });
    syncLock();
  }
  function receive(info) {
    latest = { title: '卷五 · 鉴往知来', currentStep: String(info.step), sceneLabel: info.label, steps: info.steps, gateLocked: false };
    syncProgress();
    if (g.state.view === 'project' && g.state.activeChapterId === 5) g.DaoanChapterPack.update(latest);
  }
  function pause(value) { if (frame?.isConnected) { frame.inert = !!value; frame.contentWindow?.JianwangStage?.pause(value); } }
  function renderProject() {
    document.body.classList.add('has-jianwang-stage');
    const url = new URL(location.href); url.searchParams.set('chapter', '5'); history.replaceState(null, '', url);
    if (!frame) { frame = document.createElement('iframe'); frame.id = 'jianwangStage'; frame.title = '卷五 · 数据侦探'; frame.src = 'ch5-jianwang/index.html?v=3'; frame.addEventListener('load', () => { const p = g.DaoanChapterPack.getState(); pause(!p.active || p.curtainOpen || !!p.activeTool); }); }
    const body = document.getElementById('projBody'); if (frame.parentElement !== body) body.replaceChildren(frame);
    syncProgress(); g.DaoanChapterPack.setActive(true); g.DaoanChapterPack.setGateLock(false); pause(false);
    if (latest) g.DaoanChapterPack.update(latest);
  }
  function aiState() { const s = read(); return { unlocked: !!s.initialSeal && !s.submission && !g.state?.noAiActive, messages: s.aiChat || [], label: '本地预设追问 · 未连接真实AI / DeepSeek', reason: s.submission ? '案卷已封存，追问留痕只读。' : '独立预判中 · 老猴子暂不介入；初判封存后开放。' }; }
  function notify() { for (const fn of subscribers) fn(aiState()); frame?.contentWindow?.JianwangStage?.syncAi?.(aiState()); }
  function sendMessage(q) {
    if (!aiState().unlocked) return { ok: false, error: aiState().reason };
    if (!String(q).trim()) return { ok: false, error: '请填写问题。' };
    const reply = /建议|结论|代写|答案|评分|放行/.test(q)
      ? '道安天命人，此言凭哪幅图、哪一格数？此策所指何人何事，施行后又查何种变化？'
      : /同比|基数/.test(q) ? '道安天命人，基期与现期可曾分清？增减之号、单位与零基数，你准备如何查验？'
      : /制图|图表/.test(q) ? '道安天命人，本题独立读数可已提交？欲比较何物，横纵轴与单位又将如何安置？'
      : /因果|相关|重合/.test(q) ? '道安天命人，要知道两表个案是否重合，还需什么记录？现有证据支持到哪一步？'
      : '道安天命人，图有来处，数有边界；其年份、范围、单位与分母，你准备从何处查验？';
    const s = read(), messages = [...(s.aiChat || []), { role: 'user', text: String(q).trim(), at: Date.now() }, { role: 'assistant', text: reply, at: Date.now(), gateway: 'local-preset-question' }];
    if (frame?.isConnected && frame.contentWindow?.JianwangStage) return { ok: frame.contentWindow.JianwangStage.applyAi(messages), reply };
    s.aiChat = messages; return { ok: persist(s), reply };
  }
  function mountChat(container) {
    function render(st = aiState()) {
      container.innerHTML = `<section class="dcp-monkey-shell"><header class="dcp-monkey-head"><img class="dcp-monkey-avatar" src="ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子"><div><h3>老猴子 · 方法问答</h3><p>${esc(st.label)}</p></div></header>${!st.unlocked ? `<p>${esc(st.reason)}</p>` : `<div class="dcp-monkey-log">${st.messages.map(m => `<p class="dcp-monkey-msg ${m.role === 'user' ? 'is-user' : 'is-assistant'}">${esc(m.role === 'user' ? '天命人：' : '老猴子：')}${esc(m.text)}</p>`).join('') || '<p>可问口径、单位、读表与计算方法；原答与参考在呈卷后对照。</p>'}</div><form class="dcp-monkey-form"><textarea aria-label="向老猴子发问" rows="2" maxlength="2000"></textarea><button class="dcp-monkey-send">发问</button></form>`}</section>`;
      container.querySelector('form')?.addEventListener('submit', e => { e.preventDefault(); const r = sendMessage(container.querySelector('textarea').value); if (!r.ok) g.toast('尚未记录', r.error || '存档失败，请刷新后重试'); });
    }
    render(); subscribers.add(render); return () => subscribers.delete(render);
  }
  function safeTools(id, host) {
    if (id === 'faqi') return mountChat(host);
    if (!['cailiao', 'zhuangbei', 'yingshentu'].includes(id)) return false;
    host.innerHTML = `<article style="max-width:800px;margin:36px auto;line-height:1.9;color:#eee0c5"><h2>${id === 'cailiao' ? '二十一图教学数据包' : id === 'zhuangbei' ? '勘数尺 · 统计边界' : '个人调查留痕'}</h2><p>教学示例·待替换 · six-stage-2026-12-14。21份替代表为内部教学构造，待正式原表替换。</p><p>事故起数、死亡人数、受伤人数、直接财产损失各有单位；派生比例与人/起另列。图01与03为同年全项大样本；表13为独立小样本，不得混算。边际表不能自动证明个案关联或因果。</p><p>回到本关可逐图核验、导入Excel绘图数据与作品，并直接引用合格证据。${read().submission ? '已呈卷，原稿与程序参考可只读对照。' : '程序执行确定性核验与资格控制；完整计算参考呈卷后开放。'}</p><p>过程积分不替代课程正式评价；本地预设追问未连接真实AI，锁定与保存仅在本浏览器执行。</p></article>`;
    return true;
  }
  g.DaoanCh5 = { storageKey: key, isPreview: preview, owner: () => preview() ? auth().teacherSession : auth().studentSession, getState: read, loadForStage: () => read(true), persist, receive, syncProgress, syncLock, renderProject, pause, safeTools, getHeader: () => latest, goStep: id => frame?.contentWindow?.JianwangStage?.go(Number(id)),
    newPreview: () => { if (!preview()) return; const url = new URL(location.href); url.searchParams.set('chapter', '5'); url.searchParams.set('trial', 'preview-' + Date.now()); location.assign(url); },
    nextChapter: () => { if (read().submission) { syncProgress(); const url = new URL(location.href); url.searchParams.set('chapter', '6'); history.replaceState(null, '', url); g.openProject(6); } }, ai: { getState: aiState, sendMessage, notify } };
  g.addEventListener('storage', e => { if (!auth() || e.key !== key() || e.newValue === lastStored) return; conflict = true; syncProgress(); notify(); g.updateChrome?.(); frame?.contentWindow?.JianwangStage?.conflict?.(); });
})(window);
