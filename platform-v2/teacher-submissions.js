(function (global) {
  'use strict';
  const store=global.DaoanSubmissions, esc=store.escape;
  let records=[], selected=null, loading=true, error='', refreshToken=0;
  const roles=['机动车驾驶员','电动车骑乘者','行人','道路环境','调查者'];
  const dimensions=['生理','心理','行为'];
  const active=()=>global.teacherSubmissionContext?.();
  async function refresh() {
    const token=++refreshToken;
    try { const all=await store.list(); if(token!==refreshToken)return; records=all;error=''; }
    catch {error='无法读取本地成果，请检查浏览器存储权限。';}
    loading=false;
    if(active()?.sec==='submissions') global.renderAll();
  }
  const filtered=()=>records.filter(r=>r.courseId===global.DAOAN_DATA.course.id&&r.classId===active()?.classId&&r.chapterId===2).sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
  function processView(p={}) {
    return `<details class="submission-process"><summary>展开取证与分析过程</summary>
      <h4>四类线索辨析</h4><p>${Object.entries(p.decisions||{}).map(([id,value])=>esc(id)+'：'+esc(({fact:'可核事实',verify:'待核线索',exclude:'排除材料'})[value]||value)).join(' · ')}</p>
      <h4>五方证据关联</h4>${roles.map((role,i)=>`<p>${role}：${esc((p.assignments?.[i]||[]).join(' / '))||'未记录'}</p>`).join('')}
      <h4>经过链与待核链</h4><p>${esc(p.chain?.event)}</p><p>${esc(p.chain?.gap)}</p>
      <h4>独立首判</h4><p>${esc(p.judgment)}</p><p>依据：${esc(p.rationale)}</p><p>待核与边界：${esc(p.boundary)}</p>
      <h4>三维分析矩阵</h4>${roles.slice(0,3).map((role,i)=>`<strong>${role}</strong>${dimensions.map((dim,j)=>`<p>${dim}：${esc(p.matrix?.[i+'-'+j])}</p>`).join('')}`).join('')}
      <h4>改善对策</h4>${p.strategyInAttachments?'<p>人、车、路、管改善对策已整理在学生上传的 PPT 与音频讲解中，请查看原文件。</p>':['人','车','路','管'].some((_,i)=>p.plans?.[i])?['人','车','路','管'].map((label,i)=>`<p>${label}：${esc(p.plans?.[i])}</p>`).join(''):'<p>请查看学生上传的成果附件。</p>'}
      <h4>辨伪尝试记录</h4>${(p.attempts||[]).map(a=>`<p>${esc(new Date(a.time).toLocaleString('zh-CN'))} · ${esc(a.id)} · ${esc(a.value)} · ${a.correct?'核验一致':'已记录修正机会'}</p>`).join('')}</details>`;
  }
  function render() {
    const rows=filtered();
    const chosen=rows.find(r=>r.id===selected);
    return `<div class="submission-toolbar"><p class="note">卷二个人成果仅供教师查看，不触发 AI 评分。此处读取同一浏览器、同一地址下保存的原文件，尚未接入跨设备收件服务。</p><button class="btn-outline" onclick="DaoanTeacherSubmissions.refresh()">刷新成果列表</button></div>
      ${loading?'<p class="note">正在打开成果匣…</p>':error?`<p role="alert">${esc(error)}</p>`:!rows.length?'<p class="note">本班尚未收到卷二成果。学生上传后，文件与过程记录会出现在这里。</p>':`<div class="submission-table"><table><thead><tr><th>学生 / 学号</th><th>卷次 / 提交时间</th><th>附件</th><th>状态</th><th>操作</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${esc(r.studentName)}</strong><div class="note">${esc(r.studentNo)}</div></td><td>${esc(r.chapterTitle)}<div class="note">${esc(new Date(r.submittedAt).toLocaleString('zh-CN'))}</div></td><td>${r.files.map(f=>esc(f.name)).join('<br>')}</td><td>${r.viewedAt?'已查看':'待查看'}</td><td><button class="btn-outline" onclick="DaoanTeacherSubmissions.select('${esc(r.id)}')">查看成果</button></td></tr>`).join('')}</tbody></table></div>`}
      ${chosen?`<article class="submission-detail"><div class="card-title"><span>${esc(chosen.studentName)} · 卷二成果</span><span class="pill jade">已上传</span></div><p class="note">保留学生原文件与原始判断，未生成 AI 评价。</p>${chosen.files.map((f,i)=>`<div class="submission-file"><div><strong>${esc(f.name)}</strong><p class="note">${f.kind==='slides'?'改善对策 PPT':'音频讲解'} · ${store.size(f.size)}</p></div><button class="btn-outline" onclick="DaoanTeacherSubmissions.download(${i})">下载原文件</button>${f.kind==='audio'?`<button class="btn-outline" onclick="DaoanTeacherSubmissions.listen(${i})">播放讲解</button>`:''}</div>`).join('')}<div id="submissionAudio"></div>${processView(chosen.process)}</article>`:''}`;
  }
  const urls=new Set();
  function getFile(i) { return filtered().find(r=>r.id===selected)?.files[i]; }
  function urlFor(blob) { const url=URL.createObjectURL(blob);urls.add(url);return url; }
  global.DaoanTeacherSubmissions={refresh,render,
    async select(id){selected=id;try{await store.markViewed(id);}catch{global.notify('成果可查看，但查看状态保存失败。');}await refresh();},
    download(i){const f=getFile(i);if(!f?.blob)return;const url=urlFor(f.blob);const a=document.createElement('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url);},60000);},
    listen(i){const f=getFile(i);const target=document.getElementById('submissionAudio');if(!f?.blob||!target)return;const audio=document.createElement('audio');audio.controls=true;audio.src=urlFor(f.blob);audio.setAttribute('aria-label',f.name);target.replaceChildren(audio);audio.play().catch(()=>global.notify('请点击播放器播放；若浏览器不支持此格式，可下载后收听。'));}
  };
  store.subscribe(refresh);
  global.addEventListener('focus',refresh);
  global.addEventListener('pagehide',()=>urls.forEach(url=>URL.revokeObjectURL(url)));
  document.addEventListener('DOMContentLoaded',refresh);
})(window);
