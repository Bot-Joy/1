/* Seven-scene personal inquiry. No answer comparison is rendered before a committed submission. */
(() => {
  'use strict';
  const C = window.ZHIXING_CONTENT, host = parent.DaoanCh3;
  const main = document.querySelector('main');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fresh = () => ({ schema: 1, version: C.version, scene: 0, reached: 0, claimed: null, quiz: ['', '', ''], quizAt: null,
    material: 'promo', opened: [], lit: [], evidence: [], judgments: ['', '', ''], reasons: ['', '', ''], mirrorAt: null,
    quietAt: null, quietSealed: null, thought: '', questions: ['', '', ''], asked: [], questionsAt: null,
    branches: ['', '', ''], links: ['promo', 'test', 'manual'], conclusion: '', reflection: '', submission: null, log: [] });
  let s = { ...fresh(), ...host.loadForStage() }, paused = false, statusTimer, reviewTab = 'compare', scrolls = {}, restartPending = false;
  const labels = ['序 · 雨夜受命','一 · 问道初答','二 · 照妖取证','三 · 禁字静思','四 · 三签叩问','五 · 织卷呈卷','终 · 辨伪归真'];
  const btn = (action, text, cls = 'primary', extra = '') => `<button type="button" class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
  const field = (key, label, value, placeholder = '', locked = !!s.submission) => `<label class="field"><span>${label}</span><textarea data-field="${key}" placeholder="${placeholder}" ${locked ? 'readonly' : ''}>${esc(value)}</textarea></label>`;
  const speech = (text, who = '老猴子') => `<div class="speech"><img src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="${who}"><p><span class="eyebrow">${who}</span><br>${text}</p></div>`;
  function notify(message) { const el = document.querySelector('#notice'); el.textContent = message; el.classList.add('visible'); clearTimeout(statusTimer); statusTimer = setTimeout(() => el.classList.remove('visible'), 3200); }
  function publish() { host.receive({ ...s, label: labels[s.scene], steps: labels.map((label, id) => ({ id: String(id), label, disabled: id > s.reached, done: id < s.reached })), currentStep: String(s.scene) }); }
  function save(event) {
    if (event) s.log.push({ event, at: Date.now() });
    const ok = host.persist(s);
    const el = document.querySelector('#saveStatus');
    el.textContent = ok ? (host.isPreview() ? '备课预览 · 独立存档' : '本机存档已保存') : '保存失败 · 请导出草稿后刷新';
    if (!ok) notify('本次未能保存。可能是存储空间不足或另一标签已更新，请先导出草稿。');
    publish(); return ok;
  }
  function sound(method = 'playNavClick') { parent.DaoanSFX?.[method]?.(); }
  function go(index, advance = false) {
    if (index === 6 && !s.submission) return;
    if (index > s.reached && !advance) return;
    clearTimeout(statusTimer);document.querySelector('#notice').classList.remove('visible');
    scrolls[s.scene] = { x: scrollX, y: scrollY };
    s.scene = index; s.reached = Math.max(s.reached, index);
    save(); render(); scrollTo({ top: scrolls[index]?.y || 0, behavior: 'instant' });
  }
  function heading(kicker, title, description = '') { return `<div class="eyebrow">${kicker}</div><h2>${title}</h2>${description ? `<p class="lead">${description}</p>` : ''}`; }
  function opening() {
    return `<div class="opening-copy"><div class="chapter-mark"><img src="../assets/root_03_nose.png" alt="鼻嗅爱"><span class="eyebrow">第三回 · 汽车主动安全技术前沿</span></div><h1>智行合一</h1><p class="lead">雨夜迷途，莫信浮言。<br>执一面照妖鉴，问宣传以证据。</p><div class="rule"></div><p>个人审计令 · C07</p><p class="hint">围绕暴雨夜、静止施工锥桶与主动制动宣传，查阅三份材料，保留初答、取证与追问，织成你自己的边界核查导图。</p>${speech('镜能照见文字，不能替你下判断。先记所想，再寻所据。')}
    <div class="action-row">${btn('claim',s.claimed ? '循迹继续' : '执镜领命')}</div><p class="meta">${host.isPreview() ? '教师备课预览 · 与学生进度隔离' : esc(host.owner().name) + ' · 个人独立探究'}<br>教学样本与离线角色均为演示，正式资料与评分量表待补。</p></div>
    <figure class="relic-plate"><img class="mirror-art" src="../assets/artifact_bronze_mirror.jpg" alt="古铜云纹照妖鉴，置于乌木镜架"><figcaption>照 妖 辨 伪 · 以 据 为 鉴</figcaption></figure>`;
  }
  function quiz() {
    return heading('问道 · 封存初答', '先问己心', '三问只记录此刻所想。参考对照待正式呈卷后开启。') + `<div class="questions">${C.questions.map((q,i) => `<fieldset><legend>${i+1}. ${q.title}</legend><div class="quiz-options">${q.options.map((o,j) => `<label><input type="radio" name="quiz-${i}" data-quiz="${i}" value="${j}" ${s.quiz[i]===String(j)?'checked':''} ${s.quizAt ? 'disabled':''}>${o}</label>`).join('')}</div></fieldset>`).join('')}</div><div class="action-row">${btn('quiz', s.quizAt ? '前往照妖镜台' : '封存初答 · 前往镜台')}</div><p class="hint">${s.quizAt ? '初答已封存，呈卷时保留原样。' : '须三问均留答；作答内容不阻断后续个人探究。'}本地演示不接入联网 AI，所有角色提示均为离线预置。</p>`;
  }
  function mirror() {
    const m = C.materials.find(m => m.id === s.material), lit = s.lit.includes(m.id), quoted = s.evidence.includes(m.id);
    return heading('照妖 · 原文入鉴', '借镜寻证', '翻开三卷，点镜照见原文，将你要保留的依据收入证据笺。') + `<div class="split"><section><div class="tabs" role="tablist" aria-label="教学材料">${C.materials.map(m => `<button class="tab" role="tab" aria-selected="${m.id===s.material}" data-material="${m.id}">${m.title}${s.evidence.includes(m.id)?' · 已摘':''}</button>`).join('')}</div><div class="scroll reading" tabindex="0"><div class="eyebrow">${m.role}</div><h3>${m.title}</h3>${lit ? esc(m.text) : '原卷尚合。请在右侧执镜，照见这一卷的全部原文。'}<p class="meta">来源：${esc(C.version)} / ${m.id} · 客户原始资料待补</p></div>${lit ? `<div class="excerpt">摘录笺：${m.quote}</div>${btn('quote', quoted ? '已收入证据笺' : '收录这一条证据','secondary',quoted?'disabled':'')}` : ''}</section><aside><div class="mirror-desk"><img src="../assets/artifact_bronze_mirror.jpg" alt="青铜照妖鉴"><button type="button" class="${lit?'is-lit':''}" data-action="light">${lit ? '镜中已见<br>再读原卷' : '执镜照卷<br>点击启鉴'}</button></div><p class="evidence-count">证据笺 ${s.evidence.length} / 3 · 仅表示材料收录数量</p>${speech('原卷写下的，与原卷没有写下的，都值得留意。你会如何查证这句话？','土地公')}</aside></div><section class="claims"><h3>三句浮言 · 留下你的初判</h3><p class="meta">选择只是判断记录，不会即时判定对错。每句均需写下理由。</p>${C.claims.map((claim,i) => `<div class="claim"><blockquote>「${claim}」</blockquote><div class="choices" role="group" aria-label="第${i+1}条宣传判断">${['证据支持','尚待核验','与材料有冲突'].map(v => `<button type="button" class="choice" data-judgment="${i}" data-value="${v}" aria-pressed="${s.judgments[i]===v}" ${s.mirrorAt?'disabled':''}>${v}</button>`).join('')}</div>${field('reasons.'+i,'判断依据 '+(i+1),s.reasons[i],'用自己的话说明你依据哪卷、还缺什么。',!!s.mirrorAt)}</div>`).join('')}</section><div class="action-row">${btn('mirror','收镜入定 · 独立辨析')}</div>`;
  }
  function quiet() {
    return `<section class="quiet-focus">${heading('禁字 · 独立辨析','雨声入定','让角色与法器暂退，独立写下你此刻的判断。')}${!s.quietAt ? `<div class="scroll">${speech('若把宣传当作承诺，会发生怎样的认知偏差？不急着找结论，把仍需查证的地方留下。')}<p>本演示采用无倒计时的独立静思。点击落符后，跨页法器持续封禁，直到你提交思考并封签。</p></div><div class="action-row">${btn('start-quiet','落禁字诀 · 开始独思')}</div>` : `<span class="seal">${s.quietSealed ? '独思已封签' : '禁字诀 · AI 暂退'}</span>${field('thought','我的独立辨析',s.thought,'如果将辅助功能当作“全场景接管”，风险如何发生？哪些证据仍需补查？',!!s.quietSealed)}<p class="hint">此处留存原答，不在过程中给参考或修改建议。</p><div class="action-row">${btn('seal-quiet',s.quietSealed ? '前往三签叩问' : '封签出定 · 前往叩问')}</div>`}</section>`;
  }
  function questions() {
    return heading('叩问 · 追溯三签','问有所据','分别写出你要向资料保管人提出的追问。角色只指出查找位置，由你完成核验。')+`<div class="split"><section>${C.prompts.map((prompt,i) => `${field('questions.'+i,['依据问签','边界问签','来源问签'][i],s.questions[i],prompt,!!s.questionsAt)}${btn('ask-'+i,s.asked.includes(i)?'再看资料索引':'展开这道问签','secondary')}${s.asked.includes(i)?`<div class="excerpt"><span class="eyebrow">资料保管人 · 离线预置</span><p>${['请把索取的原始资料名称写具体，再查看试验卷末尾的缺项记录。','请比较宣传卷和试验卷记载的条件，列出你还想核验的条件。','请查看手册卷的来源待补栏，记录版本、页码或时间码等溯源字段。'][i]}</p></div>`:''}`).join('')}</section><aside><img src="../assets/aeb_baimiao_scroll.png" alt="雨夜山路、青铜镜与锥桶的白描教学卷" style="width:100%;max-height:590px;object-fit:contain;opacity:.7;mask-image:linear-gradient(transparent,#000 8%,#000 88%,transparent)"><p class="meta">三道问签只保存个人追问，不生成联网回复。</p></aside></div><div class="action-row">${btn('questions','连缀证据 · 织成个人导图')}</div>`;
  }
  function diagramSvg(data = s) {
    const lines = text => String(text).split('\n').flatMap(line => Array.from(line.matchAll(/.{1,24}/gu), m => m[0]));
    let y = 160, nodes = '';
    data.branches.forEach((text,i) => {
      const parts = lines(text || '尚未填写');
      const h = Math.max(110,parts.length*28+68);
      const sourceTitle=C.materials.find(m=>m.id===data.links[i])?.title || '待补材料';
      nodes += `<path d="M95 100 V${y+30} H150" fill="none" stroke="#a98447"/><rect x="150" y="${y}" width="680" height="${h}" fill="#0f2528" stroke="#736749"/><text x="175" y="${y+32}" fill="#e7c68c" font-size="20">${['宣传与证据','工况与边界','来源与待查'][i]} · 引用 ${esc(sourceTitle)}</text>${parts.map((line,j) => `<text x="175" y="${y+65+j*28}" fill="#ece7d5" font-size="18">${esc(line)}</text>`).join('')}`;
      y += h+28;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${y+50}" width="900" height="${y+50}" role="img" aria-label="个人边界核查思维导图"><rect width="900" height="${y+50}" fill="#071618"/><g font-family="serif"><text x="65" y="63" fill="#ffedc3" font-size="32">智行合一 · 个人边界核查导图</text><text x="65" y="103" fill="#c4c4b5" font-size="16">${esc(host.owner().name)} · C07 教学演示 · ${esc(C.version)}</text>${nodes}</g></svg>`;
  }
  function report() {
    const locked = !!s.submission;
    return heading('织卷 · 个人完整成果','以据成卷','将三卷证据连成个人思维导图，再写下结论与自评。完整提交后统一开启参考对照。')+`<div class="split"><section><div class="thread-map"><div class="thread-head">C07 · 宣传边界核查</div>${['宣传与证据','工况与边界','来源与待查'].map((label,i) => `<div class="thread"><h3>${label}</h3><label class="meta">关联材料<select data-link="${i}" ${locked?'disabled':''}>${C.materials.map(m => `<option value="${m.id}" ${s.links[i]===m.id?'selected':''}>${m.title} · ${m.role}</option>`).join('')}</select></label>${field('branches.'+i,'导图分支 '+(i+1),s.branches[i],'写下你的发现、证据关系或待查事项。',locked)}</div>`).join('')}</div>${btn('preview-diagram','预览我的导图','secondary')} ${btn('download-svg','下载导图 SVG','secondary')}<div id="diagramPreview"></div></section><section>${field('conclusion','个人核查结论',s.conclusion,'综合判断、证据局限和下一步核验建议。',locked)}${field('reflection','个人自评与反思 · 20%',s.reflection,'你如何评价本次取证和独立判断？还需要补什么？',locked)}<p class="pending">正式量表待客户补齐。自评先保存反思，双师 60% 与 AI 20% 均待评；AI 服务尚未接入，不生成分数。导图以你填写的三支脉络生成 SVG，随个人成果封存。</p><div class="rule"></div><p class="meta">随卷记录：三问初答 · 三卷证据 · 宣传判断 · 独思封签 · 三道追问 · 导图与个人结论。</p><div class="action-row">${btn('submit',locked ? '查看已呈卷回顾' : '钤印正式呈卷')}</div><p class="status-line">${locked?'原答与自评已锁定；卷四已解锁。':'只检查完整性；不以判断或分数阻断呈卷。'}</p></section></div>`;
  }
  function compare() {
    const snap = s.submission?.answers;
    if (!snap) return '';
    const refs = [
      '参考：AEB 属于紧急制动辅助功能；不能将名称扩展为全程自动驾驶承诺。',
      '参考：先描述演示已覆盖的工况。对其他环境、目标与版本的外推，需要对应证据。',
      '参考：追溯完整原报告、适用版本和工况，同时保留页码或时间码。'
    ];
    const row = (title, answer, reference) => `<section class="review-row"><div><h3>${title} · 我的原答</h3><div class="answer">${esc(answer)}</div></div><div><h3>参考对照与解析</h3><p>${reference}</p></div></section>`;
    return C.questions.map((q,i)=>row('初答 '+(i+1),q.options[Number(snap.quiz[i])],refs[i])).join('') + C.claims.map((claim,i)=>row('宣传 '+(i+1),`「${claim}」\n${snap.judgments[i]}\n${snap.reasons[i]}`,[
      '演示宣传中的“全场景”覆盖范围很宽，现有试验摘页未提供雨夜锥桶工况。可将其列为待核验，不能据此确认或否定真实车型表现。',
      '一次演示只支持对已记录现象的描述。缺少完整协议、参数和重复记录，不能直接形成普遍性能结论。',
      '“更轻松”不能替代驾驶人职责说明。应索取对应版本手册，并核查宣传是否模糊功能边界。不同判断只要有证据和明确局限，均应由正式量表评阅。'
    ][i])).join('') + row('独立静思',snap.thought,'参考思路：把宣传承诺、实际功能、运行条件和人的职责分开核验。缺少原始材料时保留疑问，不虚构失效机理。') + C.prompts.map((_,i)=>row(['依据追问','边界追问','来源追问'][i],snap.questions[i],['明确索取原报告与适用版本，而非只要一张宣传截图。','检查工况、目标和使用职责的记录是否完整，不把缺证直接当成失效。','核实一手来源、获取日期、页码或时间码，并保留版本。'][i])).join('');
  }
  function end() {
    if (!s.submission) return '';
    const snap = s.submission.answers;
    return heading('终卷 · 辨伪归真','镜明心定','你已完成个人核查。现在展开原答与参考，回看判断如何被证据支撑。')+`<div class="root-award"><img src="../assets/root_03_nose.png" alt="根器鼻嗅爱"><div><h3>根器 · 鼻嗅爱</h3><p class="meta">个人成果已呈卷 · 卷四《把脉通衢》已解锁${host.isPreview()?'（仅备课预览）':''}</p></div></div><div class="tabs review-tabs" role="tablist" aria-label="章末回顾">${[['compare','原答与参考'],['work','个人成果'],['trace','修习留痕']].map(([id,name])=>`<button role="tab" class="tab" data-review="${id}" aria-selected="${reviewTab===id}">${name}</button>`).join('')}</div>${reviewTab==='compare'?compare():reviewTab==='work'?`<div class="split"><section>${s.submission.diagram}</section><section><h3>个人结论 · 已封存</h3><p class="answer">${esc(snap.conclusion)}</p><h3>自评反思 · 已锁定</h3><p class="answer">${esc(snap.reflection)}</p><p class="pending">自评 20% + 双师 60% + AI 20%。客户量表待补，缺项待评，未生成总分。</p>${btn('download-svg','下载封存导图','secondary')}</section></div>`:`<div class="scroll">材料版本：${esc(s.submission.version)}<br>正式呈卷：${new Date(s.submission.at).toLocaleString('zh-CN')}<br>${s.log.map(item=>esc(new Date(item.at).toLocaleTimeString('zh-CN')+' · '+item.event)).join('<br>')}</div>`}<div class="action-row">${btn('next','启程卷四 · 把脉通衢')}${btn('home','返回六境首页','secondary')}${btn('export','导出完整个人卷宗','secondary')}${host.isPreview()?btn('preview-reset',restartPending?'确认另开预览卷':'另开预览卷','secondary'):''}</div><p class="pending">本章使用虚构教学材料，参考为演示解析，不作为法规、车辆性能或真实事故判断依据。</p>`;
  }
  function render() {
    document.body.className = s.scene===0?'opening':s.scene===3?'quiet':'';
    document.documentElement.classList.toggle('paused',paused);
    main.innerHTML = [opening,quiz,mirror,quiet,questions,report,end][s.scene]();
    sizeConclusion();
    document.querySelector('#edition').textContent = C.badge;
    publish();
  }
  function sizeConclusion() {
    const editor=main.querySelector('textarea[data-field="conclusion"]');
    if (!editor) return;
    editor.style.height='auto';editor.style.height=Math.max(220,editor.scrollHeight+2)+'px';
  }
  function hasAll(values) { return values.every(v=>typeof v==='string'&&v.trim()); }
  function download(name, text, mime) { const a=document.createElement('a'), url=URL.createObjectURL(new Blob([text],{type:mime})); a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500); }
  function handle(action) {
    if (paused) return;
    sound();
    if (action==='home') return host.home();
    if (action==='next') return s.submission && host.nextChapter();
    if (action==='export') return download('智行合一-C07-个人卷宗.json',JSON.stringify(s,null,2),'application/json');
    if (action==='preview-reset' && host.isPreview()) {
      if (!restartPending) { restartPending=true; notify('再次点击确认，只清除当前教师的卷三预览存档。'); render(); return; }
      s=fresh();restartPending=false;scrolls={};reviewTab='compare';clearTimeout(statusTimer);document.querySelector('#notice').classList.remove('visible');save('教师另开独立预览卷');render();scrollTo({top:0,behavior:'instant'});return;
    }
    if (action==='download-svg') return download('智行合一-C07-个人导图.svg',s.submission?.diagram || diagramSvg(),'image/svg+xml');
    if (action==='preview-diagram') { document.querySelector('#diagramPreview').innerHTML=diagramSvg();return; }
    if (s.submission && action==='submit') return go(6);
    if (action==='claim') { s.claimed ||= Date.now(); save('领取个人审计令 C07'); return go(s.reached || 1,true); }
    if (action==='quiz') { if(!hasAll(s.quiz)) return notify('请给三问都留下初答，再封存试笺。');s.quizAt ||= Date.now();s.qualEligible=s.quiz.every((value,i)=>value===String([0,1,2][i]));save('ADAS 初答封存');return go(2,true); }
    if (action==='light') { if(!s.lit.includes(s.material))s.lit.push(s.material);if(!s.opened.includes(s.material))s.opened.push(s.material);save('照见'+s.material+'原卷');render();return; }
    if (action==='quote') { if(s.lit.includes(s.material)&&!s.evidence.includes(s.material))s.evidence.push(s.material);save('材料证据收录');render();return; }
    if (action==='mirror') { if(s.evidence.length<3||!hasAll(s.judgments)||!hasAll(s.reasons))return notify('请收录三卷证据，并给三句宣传都留下判断与理由。');s.mirrorAt ||= Date.now();save('宣传初判封存');return go(3,true); }
    if (action==='start-quiet') { s.quietAt ||= Date.now();save('落禁字诀 · 独立静思开始');sound('playSeal');render();return; }
    if (action==='seal-quiet') { if(!s.thought.trim())return notify('请先留下你的独立辨析。');s.quietSealed ||= Date.now();if(!save('独立思考封签'))return;sound('playSeal');return go(4,true); }
    if (action.startsWith('ask-')) { const i=Number(action.slice(4));if(!s.questions[i].trim())return notify('先写下你要提出的追问，再展开问签。');if(!s.asked.includes(i))s.asked.push(i);save('展开'+['依据','边界','来源'][i]+'问签');render();return; }
    if (action==='questions') { if(!hasAll(s.questions)||s.asked.length<3)return notify('请写好三道追问，并展开各自的资料索引。');s.questionsAt ||=Date.now();save('三签追问留痕');return go(5,true); }
    if (action==='submit') {
      if(!s.claimed||!s.quizAt||!s.mirrorAt||!s.quietSealed||!s.questionsAt||!hasAll(s.branches)||!s.conclusion.trim()||!s.reflection.trim())return notify('请补齐三支导图、个人结论、自评和前序过程记录，再正式呈卷。');
      const answers=structuredClone({quiz:s.quiz,judgments:s.judgments,reasons:s.reasons,evidence:s.evidence.map(id=>({id,quote:C.materials.find(m=>m.id===id).quote})),thought:s.thought,questions:s.questions,branches:s.branches,links:s.links,conclusion:s.conclusion,reflection:s.reflection});
      s.submission={status:'SUBMITTED',at:Date.now(),version:C.version,answers,diagram:diagramSvg(),rubric:'待客户补齐',evaluation:{self:null,dualTeacher:null,ai:null,total:null}};
      if(!save('正式钤印呈卷 · 原答及自评锁定')) { s.submission=null;publish();return; }
      sound('playSeal');main.classList.add('ritual');go(6,true);
    }
  }
  main.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled||paused)return;
    if(b.dataset.action)return handle(b.dataset.action);
    if(b.dataset.material){s.material=b.dataset.material;save();render();return;}
    if(b.dataset.judgment!==undefined&&!s.mirrorAt){s.judgments[Number(b.dataset.judgment)]=b.dataset.value;save();const group=b.parentElement;group.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));sound();return;}
    if(b.dataset.review){reviewTab=b.dataset.review;render();}
  });
  main.addEventListener('input',e=>{
    const el=e.target;if(paused||s.submission)return;
    if(el.dataset.quiz!==undefined&&!s.quizAt)s.quiz[Number(el.dataset.quiz)]=el.value;
    if(el.dataset.link!==undefined)s.links[Number(el.dataset.link)]=el.value;
    if(el.dataset.field){const [key,i]=el.dataset.field.split('.');if((key==='reasons'&&s.mirrorAt)||(key==='thought'&&s.quietSealed)||(key==='questions'&&s.questionsAt))return;if(i!==undefined)s[key][Number(i)]=el.value;else s[key]=el.value;}
    if(el.dataset.field==='conclusion')sizeConclusion();
    save();
  });
  document.addEventListener('keydown',e=>{
    const pack=parent.DaoanChapterPack;
    if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();pack.setCurtain(!pack.getState()?.curtainOpen);}
    if(e.key==='Escape'&&pack.getState()?.curtainOpen){e.preventDefault();pack.setCurtain(false);}
  });
  document.querySelector('#exportDraft').addEventListener('click',()=>handle('export'));
  window.ZhixingStage={go:id=>go(Number(id)),pause:value=>{paused=!!value;document.documentElement.classList.toggle('paused',paused);},snapshot:()=>structuredClone(s),export:()=>handle('export')};
  if(s.submission&&s.scene!==6)s.scene=6;
  render();save();
})();
