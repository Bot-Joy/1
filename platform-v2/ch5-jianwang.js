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
    return 'daoan.jianwang.platform.v1:' + encodeURIComponent(identity);
  }
  function read(stage = false) {
    try { const raw = localStorage.getItem(key()); if (stage) { lastStored = raw; conflict = false; } return JSON.parse(raw) || {}; } catch (_) { return {}; }
  }
  function persist(saved) {
    try {
      if (conflict || localStorage.getItem(key()) !== lastStored) { conflict = true; return false; }
      const old = read();
      // A persisted seal/submission cannot be replaced by an older or edited draft.
      if (old.submission && JSON.stringify(saved.submission) !== JSON.stringify(old.submission)) return false;
      if (old.initialSeal && JSON.stringify(saved.initialSeal) !== JSON.stringify(old.initialSeal)) return false;
      const raw = JSON.stringify(saved); localStorage.setItem(key(), raw); lastStored = raw;
      syncProgress(saved); notify(); return true;
    } catch (_) { return false; }
  }
  function isLocked() { const s = read(); return !!s.claimed && !s.initialSeal; }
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
      lockReason: '卷四个人完整成果提交后启程；教师可独立备课预览。', gameStatus: '个人数据调查 · 演示数据', personalTask: '留下独立初判，核验2022—2024年四份演示原表，亲手制图并形成个人数据调查卷。', noQualRequired: true, requiredMeditations: 1, doneMeditations: s.initialSeal ? 1 : 0, noAiPassed: !!s.initialSeal, qualPassed: false, rootLit: done, shrineBlossom: done,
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
    if (!frame) { frame = document.createElement('iframe'); frame.id = 'jianwangStage'; frame.title = '卷五 · 数据侦探'; frame.src = 'ch5-jianwang/index.html?v=1'; frame.addEventListener('load', () => { const p = g.DaoanChapterPack.getState(); pause(!p.active || p.curtainOpen || !!p.activeTool); }); }
    const body = document.getElementById('projBody'); if (frame.parentElement !== body) body.replaceChildren(frame);
    syncProgress(); g.DaoanChapterPack.setActive(true); g.DaoanChapterPack.setGateLock(false); pause(false);
    if (latest) g.DaoanChapterPack.update(latest);
  }
  function aiState() { const s = read(); return { unlocked: !!s.initialSeal && !g.state?.noAiActive, messages: s.aiChat || [], label: 'DeepSeek 接口待接入 · 当前为离线方法演示', reason: '落笔初判须足时300秒并封存；跨页法器与老猴子同步封禁。' }; }
  function notify() { for (const fn of subscribers) fn(aiState()); frame?.contentWindow?.JianwangStage?.syncAi?.(aiState()); }
  function sendMessage(q) {
    if (!aiState().unlocked) return { ok: false, error: aiState().reason };
    if (!String(q).trim()) return { ok: false, error: '请填写问题。' };
    const reply = /代写|答案|高危|选哪|结论|对不对/.test(q)
      ? '这份调查由你独立判断。我可以说明指标和计算方法；不代选类别、不判原答、不代写结论。请把观察、证据出处与待核查事项分别记下。'
      : /同比/.test(q) ? '同比 =（本期数－上期数）÷上期数×100%。先核对对象、范围、单位和年份。上期为0时百分比不定义；任一期缺失时保留缺失。'
      : '先核对表号、版本、年份、单位、统计范围与分类规则。事故起数和伤亡人数应分别表达；构成比的分母须写清。没有暴露量不能计算个体风险；两个边际汇总不能生成联合分布，相关也不能直接证明原因。';
    const s = read(), messages = [...(s.aiChat || []), { role: 'user', text: String(q).trim(), at: Date.now() }, { role: 'assistant', text: reply, at: Date.now(), gateway: 'offline-method-demo' }];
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
    host.innerHTML = `<article style="max-width:800px;margin:36px auto;line-height:1.9;color:#eee0c5"><h2>${id === 'cailiao' ? '暮馆演示数据包' : id === 'zhuangbei' ? '勘数尺 · 统计边界' : '个人调查留痕'}</h2><p>演示数据·非真实事故统计 · demo-1.0。四份原表为内部构造，不是待提供的21张正式原表。</p><p>事故起数、伤亡人数、构成比和暴露风险分别记录。零值不是缺失；没有暴露量不算个体风险，两个边际表不能拼联合结论。</p><p>回到本关「开卷核数」可检索、阅读与追溯单元格。${read().submission ? '已呈卷快照保留原答，评分待正式量表。' : '呈卷后统一开放原答与参考；过程仅检查完整性。'}</p></article>`;
    return true;
  }
  g.DaoanCh5 = { storageKey: key, isPreview: preview, owner: () => preview() ? auth().teacherSession : auth().studentSession, getState: read, loadForStage: () => read(true), persist, receive, syncProgress, syncLock, renderProject, pause, safeTools, getHeader: () => latest, goStep: id => frame?.contentWindow?.JianwangStage?.go(Number(id)),
    newPreview: () => { if (!preview()) return; const url = new URL(location.href); url.searchParams.set('chapter', '5'); url.searchParams.set('trial', 'preview-' + Date.now()); location.assign(url); },
    nextChapter: () => { if (read().submission) { syncProgress(); const url = new URL(location.href); url.searchParams.set('chapter', '6'); history.replaceState(null, '', url); g.openProject(6); } }, ai: { getState: aiState, sendMessage, notify } };
  g.addEventListener('storage', e => { if (!auth() || e.key !== key() || e.newValue === lastStored) return; conflict = true; syncProgress(); notify(); g.updateChrome?.(); frame?.contentWindow?.JianwangStage?.conflict?.(); });
})(window);
