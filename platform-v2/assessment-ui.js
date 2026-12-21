/* Shared student, teacher and industry rubric workbench. No sample grades. */
(function (g) {
  'use strict';
  const C = g.DaoanAssessmentCore, Store = g.DaoanAssessmentStore, S = C.schema;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const roleNames = { ai:'AI评分', teacher:'教师评分', industry:'行业评分', self:'自评' };
  const show = n => n == null ? '待评' : C.round(n).toFixed(1);
  const pct = n => Math.round(n * 100) + '%';
  let selectedChapter = 1, selectedSubmission = '', openRole = '', mounted, profileContext = null, selectedProfileStudent = '', selectedEvaluationStudent = '';
  const drafts = new Map();
  function scopeOf(row) {
    return Object.fromEntries(['courseId','classId','studentId','chapterId','submissionId','submittedAt','studentName'].map(k => [k, row[k]]));
  }
  function latestFor(records, row) {
    return S.chapters.map(ch => records.filter(r => r.courseId === row.courseId && r.classId === row.classId && r.studentId === row.studentId && r.chapterId === ch.id).sort((a,b) => b.submittedAt.localeCompare(a.submittedAt))[0]).filter(Boolean);
  }
  function radar(profile) {
    const points = profile.dimensions.map((d,i) => {
      const a = i * Math.PI / 2 - Math.PI / 2, r = (d.value || 0) * 1.12;
      return `${160+Math.cos(a)*r},${153+Math.sin(a)*r}`;
    }).join(' ');
    return `<figure class="as-radar"><svg viewBox="0 0 320 320" role="img" aria-label="四维能力画像，${profile.dimensions.map(d => d.label+show(d.value)).join('，')}">
      ${[.25,.5,.75,1].map(r => `<polygon points="160,${153-112*r} ${160+112*r},153 160,${153+112*r} ${160-112*r},153" fill="none" stroke="currentColor" opacity=".22"/>`).join('')}
      <path d="M160 41V265M48 153H272" stroke="currentColor" opacity=".2"/>
      ${profile.dimensions.every(d => d.value != null) ? `<polygon points="${points}" fill="currentColor" fill-opacity=".13" stroke="currentColor" stroke-width="2"/>` : '<text x="160" y="156" text-anchor="middle">证据待齐</text>'}
      ${profile.dimensions.map((d,i) => {const pos=[[160,18],[280,147],[160,292],[40,147]][i];return `<text x="${pos[0]}" y="${pos[1]}" text-anchor="middle">${d.label}<tspan x="${pos[0]}" dy="17">${show(d.value)}</tspan></text>`;}).join('')}</svg>
      <figcaption>四维结构与游戏修为、摘箍条件分别计算</figcaption></figure>`;
  }
  function profileHtml(profile) {
    return `<section class="as-profile"><div>${radar(profile)}</div><div><h3>四维四方数字画像</h3><p>课程总评 <strong>${show(profile.course)}</strong> · 已评关卡权重 ${profile.coverage}%</p>
      <p>画像观察指数 <strong>${show(profile.index)}</strong> · 知识25% / 工程30% / 数字25% / 价值20%</p>
      ${profile.dimensions.map(d => `<details><summary>${d.label} <strong>${show(d.value)}</strong> · 证据覆盖 ${pct(d.coverage)}</summary><p>${d.actors.filter(a=>a.applicable).map(a=>`${roleNames[a.role]} ${show(a.value)}（${pct(a.coverage)}）`).join('；')}</p><p>映射指标 ${d.actors.filter(a=>a.applicable).flatMap(a=>a.items).filter((x,i,a)=>a.indexOf(x)===i).join('、')}</p></details>`).join('')}
      <p class="as-note">适用主体缺分时保持待评，不把缺项记零；仅在某维度无对应指标时才排除该主体。画像指数不重复计入课程总评。</p>
      <div class="as-badges">${profile.badges.map(b=>`<span>${b.label} · ${b.met===null?'待核':b.met?'已达成':'继续修习'}</span>`).join('')}</div><p class="as-note">发展性称号不代替自动摘箍条件。</p></div></section>`;
  }
  function studentContext() {
    const a = g.__DAOAN_AUTH__?.studentSession || {};
    return { mode:'student', account:a.account, studentId:g.DAOAN_DATA.student.accountId, studentName:a.name, classId:a.classId || 'c1' };
  }
  function draftFor(scope, role, record) {
    const key = Store.key(scope) + ':' + role;
    if (!drafts.has(key)) drafts.set(key, structuredClone(record?.reviews?.[role] || { version:S.version, status:'draft', items:{}, reflection:'' }));
    return drafts.get(key);
  }
  async function mount(host, context = studentContext()) {
    const token = {};
    host.assessmentToken = token;
    mounted = { host, context };
    host.innerHTML = '<p class="as-note" role="status">正在读取个人成果与评价记录……</p>';
    let rows;
    try { rows = await Store.submissions(context); }
    catch (_) { host.innerHTML = '<p role="alert">无法读取成果与评价，请检查浏览器存储后重试。</p>'; return; }
    if (!host.isConnected || host.assessmentToken !== token) return;
    const redraw = () => mount(host, context);
    const ch = C.chapter(selectedChapter);
    const candidates = rows.filter(r => r.chapterId === ch.id && (!selectedEvaluationStudent || context.mode!=='teacher' || [selectedEvaluationStudent,'stu_'+selectedEvaluationStudent].includes(r.studentId)));
    const row = candidates.find(r => r.submissionId === selectedSubmission) || candidates[0];
    selectedSubmission = row?.submissionId || '';
    const scope = row ? scopeOf(row) : null, record = scope ? Store.read(scope) : null;
    const actor = Store.actor();
    const editable = !!record && (context.mode === 'student' ? actor.role === 'self' : ['teacher','industry'].includes(actor.role));
    const allowedRole = context.mode === 'student' ? 'self' : actor.role;
    if (!C.roles.includes(openRole)) openRole = allowedRole || 'teacher';
    const role = openRole;
    const values = C.chapterResult(ch.id, record);
    const people = row ? latestFor(rows,row) : [];
    const profile = C.profile(people.map(r => Store.read(scopeOf(r))).filter(Boolean));
    const rubricItems = C.itemsFor(ch.id, role);
    const review = record?.reviews?.[role];
    const locked = role === 'self' && review?.status === 'submitted';
    const canEdit = editable && allowedRole === role && role !== 'ai' && !locked;
    const draft = scope ? draftFor(scope, role, record) : { items:{} };
    const policy = S.chapters.map(c=>`${c.title}${c.weight}%`).join(' / ');
    const seatLabel = allowedRole === 'teacher' ? '教师评分' : allowedRole === 'industry' ? '行业评分' : roleNames[allowedRole];
    const viewingLabel = role === 'teacher' ? '教师评分' : role === 'industry' ? '行业评分' : roleNames[role];
    const selectedStudent = context.roster?.find(s => [s.no, 'stu_'+s.no].includes(selectedEvaluationStudent));
    host.innerHTML = `<section class="as-workbench ${context.mode === 'student' ? '' : 'as-light'}" aria-label="六关四方评价工作台">
      <header class="as-heading"><div><h2>六关评价与数字画像</h2></div><button type="button" data-as="refresh">刷新评价</button></header>
      ${context.mode==='teacher' ? `<label class="as-selector as-student-picker">选择学生<select data-as="student"><option value="">全部学生</option>${context.roster.map(s=>`<option value="${esc(s.no)}" ${selectedStudent?.no===s.no?'selected':''}>${esc(s.name)} · ${esc(s.no)}</option>`).join('')}</select></label>` : ''}
      <p class="as-seat-label">当前登录席位：<strong>${esc(seatLabel)}</strong>${context.mode==='teacher'?` · 当前查看：${esc(viewingLabel)}${allowedRole===role?'（可提交）':'（只读）'}。教师与行业导师分别登录、分别提交本人评分。`:''}</p>
      <div class="as-weights">${C.roles.map(r=>`<span>${roleNames[r]} <strong>${S.weights[r]}%</strong></span>`).join('')}</div>
      <p class="as-note">个人独立成果 · 评价异步进行，不影响通关。每项保留证据与理由。 <a href="../docs/requirements/assessment-rubric-v3.docx" download>下载评分量表与画像说明</a></p>
      <nav class="as-chapters" aria-label="评价卷次">${S.chapters.map(c=>`<button type="button" data-as-chapter="${c.id}" aria-pressed="${c.id===ch.id}">卷${'一二三四五六'[c.id-1]} · ${c.title}<small>${c.weight}%</small></button>`).join('')}</nav>
      <p class="as-flow">${esc(ch.flow)}</p>
      ${row ? `<label class="as-selector">${selectedStudent?'学生成果':'学生成果版本'}<select data-as="submission">${candidates.map(r=>`<option value="${esc(r.submissionId)}" ${r.submissionId===row.submissionId?'selected':''}>${esc(r.studentName)} · ${esc(new Date(r.submittedAt).toLocaleString('zh-CN'))} · ${esc(r.submissionId.slice(-18))}</option>`).join('')}</select></label>` : `<p class="as-empty">${selectedStudent?`${esc(selectedStudent.name)} 本卷尚未提交可评成果。请选择其他关卡，或等待该生提交后再评分。`:'本卷暂无可评价的正式成果。请先选择已提交成果的学生和关卡。演示检阅与教师预览不会生成正式评分。'}</p>`}
      ${row && !record ? `<div class="as-empty"><p>该成果尚未按本版量表建立评价，原成果和历史评阅保持原样。</p>${actor.role ? '<button type="button" data-as="create">对该成果启用本版量表</button>' : ''}</div>` : ''}
      <div class="as-summary"><strong>本卷总评 ${show(values.total)}${values.total==null?'':' · '+values.level}</strong><span>作品60分按各真人席位归一；过程40分归一为AI主体分。</span></div>
      <div class="as-role-tabs" aria-label="评价主体">${C.roles.map(r=>`<button type="button" data-as-role="${r}" aria-pressed="${r===role}">${roleNames[r]} ${S.weights[r]}%<small>${show(values.roles[r].value)} · ${values.roles[r].evaluated}/${values.roles[r].count}项</small></button>`).join('')}</div>
      <p class="as-note">${role==='ai' ? 'AI只评价过程板块。未读取的附件、外部查询与缺失资料不推定达标；门槛按正式原答每题2分。' : canEdit ? '在0至满分范围内逐项评分并写证据和理由，留空表示待评。' : locked ? '自评已正式提交并锁定，仅可查看。' : '本席位只读。教师、行业导师和本人分别保存，互不覆盖。'}</p>
      <div class="as-table-wrap"><table class="as-table"><thead><tr><th>指标及评分标准</th><th>满分 / 主维度</th><th>评分</th><th>证据与理由</th></tr></thead><tbody>${rubricItems.map(i => {
        const v = draft.items?.[i.id] || {};
        return `<tr><th scope="row"><span>${esc(i.title)}</span><p>${esc(i.criterion)}</p><small>取证 ${esc(i.evidence)}</small></th><td>${i.max}<small>${S.dimensions.find(d=>d.id===i.dimension).label}</small></td><td>${canEdit ? `<input aria-label="${esc(i.title)}评分" data-score="${i.id}" type="number" min="0" max="${i.max}" step="0.1" placeholder="待评" value="${v.score==null?'':C.round(v.score)}">` : `<strong>${v.score==null?'待评':C.round(v.score)}</strong>`}</td><td>${canEdit ? `<textarea aria-label="${esc(i.title)}证据与理由" data-evidence="${i.id}" rows="3" placeholder="引用具体记录或作品位置；留空表示待评">${esc(v.evidence||'')}</textarea>` : `<p>${esc(v.evidence||'证据待补')}</p>`}</td></tr>`;
      }).join('')}</tbody></table></div>
      ${canEdit ? `<label class="as-reflection">${role==='self'?'本人反思与AI使用说明':'本席位评语'}<textarea data-as="reflection" rows="3" placeholder="说明收获、仍待核实的问题及改进计划">${esc(draft.reflection||'')}</textarea></label><div class="as-actions"><button type="button" data-as="draft">保存草稿</button><button type="button" data-as="submit">${role==='self'?'提交并锁定自评':'提交本人席位评价'}</button></div>` : ''}
      ${role==='ai' && editable && context.mode!=='student' ? `<details class="as-ai"><summary>补充可读证据并请求AI评价</summary><p>系统只发送该成果的文本过程快照，不发送图片或原附件。需要评价附件中的内容时，请粘贴已查阅的原文及页码。不得将补充文字当作已核验的规范原文。</p><textarea data-as="ai-evidence" rows="4" maxlength="20000" placeholder="可选：来源、页码、学生原答或成果文字摘录"></textarea><button type="button" data-as="ai">请求DeepSeek评价过程指标</button><p data-as="ai-status" role="status"></p></details>` : ''}
      ${review?.at ? `<p class="as-note">${review.status==='submitted'?'已提交':'草稿'} · ${esc(review.at)} · ${esc(review.account)}${review.model?' · '+esc(review.model):''} · ${esc(review.version)}</p>` : ''}
      ${row ? `<details class="as-source"><summary>查看本次评价可用的过程文本与附件清单</summary><p>${(row.files||[]).map(f=>esc(f.name||f.filename||'原附件')).join(' / ')||'无单独附件'}。文件名不证明内容达标。</p><pre>${esc(JSON.stringify(Store.plain(row.process),null,2).slice(0,60000))}</pre></details>` : ''}
      ${profileHtml(profile)}
      <p class="as-note">关卡权重 ${policy}。班级与学生数据保存在当前浏览器；AI评分须连接本地代理，线上仍为离线。</p>
      ${record?.history?.length ? `<details><summary>历史评价记录 ${record.history.length} 条</summary>${record.history.map(h=>`<p>${roleNames[h.role]} · ${esc(h.at)} · ${esc(h.status)} · ${esc(h.version)}</p>`).join('')}</details>` : ''}
      <p class="as-feedback" data-as="feedback" role="status"></p>
    </section>`;
    const notice = msg => { const el=host.querySelector('[data-as=feedback]');if(el)el.textContent=msg; };
    host.querySelector('[data-as=refresh]').onclick=redraw;
    host.querySelector('[data-as=student]')?.addEventListener('change',e=>{selectedEvaluationStudent=e.target.value;selectedSubmission='';redraw();});
    host.querySelectorAll('[data-as-chapter]').forEach(b=>b.onclick=()=>{selectedChapter=Number(b.dataset.asChapter);selectedSubmission='';redraw();});
    host.querySelectorAll('[data-as-role]').forEach(b=>b.onclick=()=>{openRole=b.dataset.asRole;redraw();});
    host.querySelector('[data-as=submission]')?.addEventListener('change',e=>{selectedSubmission=e.target.value;redraw();});
    host.querySelector('[data-as=create]')?.addEventListener('click',()=>{try{Store.create(scope);redraw();}catch(e){notice(e.message);}});
    host.querySelectorAll('[data-score]').forEach(input=>input.oninput=()=>{const id=input.dataset.score;draft.items[id]??={};draft.items[id].score=input.value===''?null:input.valueAsNumber;});
    host.querySelectorAll('[data-evidence]').forEach(input=>input.oninput=()=>{draft.items[input.dataset.evidence]??={};draft.items[input.dataset.evidence].evidence=input.value;});
    host.querySelector('[data-as=reflection]')?.addEventListener('input',e=>draft.reflection=e.target.value);
    function save(status) {
      try {
        const payload={...structuredClone(draft),version:S.version,status};
        Store.save(scope,role,payload);
        drafts.delete(Store.key(scope)+':'+role);
        redraw();
      } catch(e) { notice(e.message); }
    }
    host.querySelector('[data-as=draft]')?.addEventListener('click',()=>save('draft'));
    host.querySelector('[data-as=submit]')?.addEventListener('click',()=>save('submitted'));
    host.querySelector('[data-as=ai]')?.addEventListener('click',async e=>{
      const button=e.currentTarget,status=host.querySelector('[data-as=ai-status]');
      button.disabled=true;status.textContent='正在按本卷量表核对过程证据……';
      try {
        const response=await fetch(new URL('../api/ai/evaluate',location.href),{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(65000),body:JSON.stringify({version:S.version,chapterId:ch.id,noAiActive:false,gateLocked:false,process:Store.plain(row.process),supplement:host.querySelector('[data-as=ai-evidence]').value})});
        const result=await response.json();
        if(!response.ok||!result.ok)throw Error(result.message||'AI评价未完成，保留待评。');
        if (result.provider!=='deepseek') throw Error('未收到真实DeepSeek评价，保留待评。');
        Store.save(scope,'ai',{version:S.version,status:'submitted',items:result.items,model:result.model,evidenceSnapshot:Store.plain(row.process),supplement:host.querySelector('[data-as=ai-evidence]').value});
        drafts.delete(Store.key(scope)+':ai');
        redraw();
      } catch(error){status.textContent=error.message;button.disabled=false;}
    });
  }
  function mountStudent(host,id) { selectedChapter=Number(id)||selectedChapter; return mount(host,studentContext()); }
  function mountTeacher(host,context) { return mount(host,{...context,mode:'teacher'}); }
  function classHtml(context) {
    profileContext=context;
    const courseId=g.DAOAN_DATA.course.id,allowed=new Set(context.roster.flatMap(s=>[s.no,'stu_'+s.no]));
    const records=Store.all().filter(r=>r.courseId===courseId&&r.classId===context.classId&&allowed.has(r.studentId));
    const members=context.roster.map(s=>{
      const ids=[s.no,'stu_'+s.no];
      const rows=S.chapters.map(c=>records.filter(r=>ids.includes(r.studentId)&&r.chapterId===c.id).sort((a,b)=>(b.submittedAt||b.createdAt).localeCompare(a.submittedAt||a.createdAt))[0]).filter(Boolean);
      return {id:ids.find(id=>rows.some(r=>r.studentId===id))||'stu_'+s.no,name:s.name,no:s.no,records:rows,profile:C.profile(rows)};
    });
    const student=members.find(s=>s.id===selectedProfileStudent)||members[0];
    if(student)selectedProfileStudent=student.id;
    const completeChapters=student?.profile.chapters.filter(c=>c.total!=null).length||0;
    return `<section class="as-workbench as-light"><header class="as-heading"><div><p class="as-kicker">学生成长记录 · ${esc(S.version)}</p><h2>个人四维画像</h2></div><label class="as-selector">选择学生<select data-as="profile-student" onchange="DaoanAssessmentUI.selectProfile(this.value)">${members.map(s=>`<option value="${esc(s.id)}" ${s.id===student?.id?'selected':''}>${esc(s.name)} · ${esc(s.no)}</option>`).join('')}</select></label></header>
      ${student?`<section class="as-student-profile"><div class="as-student-profile-head"><div><h3>${esc(student.name)}</h3><p>学号 ${esc(student.no)} · 已完整评定 ${completeChapters}/6 关</p></div><button type="button" onclick="DaoanAssessmentUI.openStudentEvaluation()">查看/评分该生成果</button></div>${profileHtml(student.profile)}</section>`:'<p class="as-empty">当前班级暂无学生名册。</p>'}
      <p class="as-note">仅统计当前量表版本的评分。未评或证据不足显示“待评”，不补零，也不换算旧成绩。</p></section>`;
  }
  function selectProfile(id){selectedProfileStudent=id;if(profileContext)g.openSec('analytics');}
  function openStudentEvaluation(){if(!profileContext)return;selectedChapter=1;selectedSubmission='';openRole=profileContext.role==='dual'?'industry':'teacher';g.openSec('eval',selectedProfileStudent.replace(/^stu_/,''));}
  function setEvaluationStudent(id=''){selectedEvaluationStudent=id;}
  g.DaoanAssessmentUI={mountStudent,mountTeacher,classHtml,selectProfile,openStudentEvaluation,setEvaluationStudent};
})(window);
